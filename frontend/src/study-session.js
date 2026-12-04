import { useEffect, useRef, useState } from 'react';
import { conversationsStorageKey, readConversations, writeConversations } from './conversations.js';
import { readSubjectCatalog, resolveSubjectId, subjectsStorageKey, writeSubjectCatalog } from './subjects.js';
import { readWeakPoints, weakPointsStorageKey, writeWeakPoints } from './weak-points.js';
import { tutorModes } from './prompts/tutorPrompts.js';

const sessionStorageKey = 'zhixue_last_session';
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isMode = (mode) => Object.hasOwn(tutorModes, mode);

function readKey(key, validate) {
  try {
    const raw = localStorage.getItem(key);
    const value = raw === null ? null : JSON.parse(raw);
    const readable = raw === null || validate(value);
    return { raw, readable, value: readable ? value : null };
  } catch {
    return { readable: false, value: null };
  }
}

const writers = {
  subjectCatalog: [subjectsStorageKey, writeSubjectCatalog],
  conversations: [conversationsStorageKey, writeConversations],
  weakPoints: [weakPointsStorageKey, writeWeakPoints],
  session: [sessionStorageKey, (value) => {
    localStorage.setItem(sessionStorageKey, value);
    return value;
  }],
};

function readWorkspace(defaults, demo) {
  const stored = {
    subjectCatalog: readKey(subjectsStorageKey, (value) =>
      value?.version === 2 ? Array.isArray(value.items) && value.items.length > 0
        && value.items.every((item) => typeof item?.id === 'string' && typeof item.name === 'string' && item.name.trim())
        : Array.isArray(value) || Array.isArray(value?.items) || Array.isArray(value?.subjects)),
    conversations: readKey(conversationsStorageKey, (value) => Array.isArray(value?.items)
      && value.items.every((item) => typeof item?.id === 'string' && typeof item.title === 'string'
        && typeof item.subjectId === 'string' && Number.isFinite(item.updatedAt) && Array.isArray(item.messages))),
    weakPoints: readKey(weakPointsStorageKey, Array.isArray),
    session: readKey(sessionStorageKey, isRecord),
  };
  const existingConversations = stored.conversations.value?.items ?? [];
  const subjectCatalog = readSubjectCatalog(defaults, stored.subjectCatalog.value, existingConversations);
  const subjects = subjectCatalog.map((item) => ({ ...defaults.find((preset) => preset.id === item.id), ...item }));
  const resolveId = (id) => resolveSubjectId(subjectCatalog, id);
  const firstRun = Object.values(stored).every(({ raw }) => raw === null);
  const lastSession = stored.session.value;
  const conversations = readConversations(subjects, stored.conversations.value, firstRun && demo, lastSession, resolveId);
  if (conversations.activeId === lastSession?.activeConversationId && isMode(lastSession.learningMode)) {
    conversations.items = conversations.items.map((item) => item.id === conversations.activeId
      ? { ...item, mode: lastSession.learningMode } : item);
  }
  const drafts = Object.fromEntries(conversations.items.flatMap(({ id }) => {
    const text = lastSession?.drafts?.[id];
    return typeof text === 'string' && text ? [[id, text]] : [];
  }));
  if (lastSession?.activeConversationId === conversations.activeId && typeof lastSession.inputDraft === 'string') {
    if (lastSession.inputDraft) drafts[conversations.activeId] = lastSession.inputDraft;
  }
  // Preserve histories whose custom subjects cannot be reconstructed from the catalog.
  const knownSubjects = new Set(subjectCatalog.map(({ id }) => id));
  if (!stored.subjectCatalog.readable || existingConversations.some((item) => !knownSubjects.has(resolveId(item.subjectId)))) {
    stored.conversations.readable = false;
    stored.weakPoints.readable = false;
  }
  const snapshot = {
    subjectCatalog, conversations, drafts,
    weakPoints: readWeakPoints(conversations.items, subjects, stored.weakPoints.value, stored.weakPoints.raw === null),
  };
  return { snapshot, stored };
}

export function useStudySession(defaultSubjects, demo) {
  // The workspace is mounted after the document-store read settles.
  const [initial] = useState(() => readWorkspace(defaultSubjects, demo));
  const [snapshot, setSnapshot] = useState(initial.snapshot);
  const latest = useRef(initial.snapshot);
  const committed = useRef({});
  const [storageError, setStorageError] = useState(false);

  function flush() {
    const next = latest.current;
    const current = next.conversations.items.find(({ id }) => id === next.conversations.activeId);
    const session = JSON.stringify({
      activeSubjectId: current.subjectId,
      activeConversationId: current.id,
      learningMode: isMode(current.mode) ? current.mode : 'deep',
      inputDraft: next.drafts[current.id] ?? '',
      drafts: next.drafts,
    });
    const values = { ...next, session };
    let failed = false;
    for (const [field, [key, write]] of Object.entries(writers)) {
      const record = initial.stored[field];
      if (!record.readable) {
        failed = true;
        continue;
      }
      if (committed.current[field] === values[field]) continue;
      try {
        if (localStorage.getItem(key) !== record.raw) {
          record.readable = false;
          failed = true;
          continue;
        }
        record.raw = write(values[field]);
        committed.current[field] = values[field];
      } catch {
        failed = true;
      }
    }
    setStorageError(failed);
  }

  function change(field, update) {
    const previous = latest.current;
    const value = typeof update === 'function' ? update(previous[field]) : update;
    if (value === previous[field]) return;
    const next = { ...previous, [field]: value };
    if (field === 'conversations') {
      const drafts = Object.entries(previous.drafts);
      const remaining = drafts.filter(([id]) => value.items.some((item) => item.id === id));
      if (remaining.length !== drafts.length) next.drafts = Object.fromEntries(remaining);
    }
    latest.current = next;
    flush();
    setSnapshot(next);
  }

  useEffect(() => {
    flush();
    function flushWhenHidden() {
      if (document.visibilityState === 'hidden') flush();
    }
    document.addEventListener('visibilitychange', flushWhenHidden);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', flushWhenHidden);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  return {
    ...snapshot, storageError,
    setSubjectCatalog: (update) => change('subjectCatalog', update),
    setConversations: (update) => change('conversations', update),
    setWeakPoints: (update) => change('weakPoints', update),
    setConversationDraft: (id, text) => change('drafts', (previous) => {
      if ((previous[id] ?? '') === text) return previous;
      const next = { ...previous };
      if (text) next[id] = text;
      else delete next[id];
      return next;
    }),
  };
}
