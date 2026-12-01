const storageKey = 'zhixue-ai.conversations.v1';
const graphemes = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh', { granularity: 'grapheme' }) : null;

export const newestConversations = (items) => [...items].sort((left, right) => right.updatedAt - left.updatedAt);
export const makeId = () => crypto.randomUUID?.() ?? Array.from(
  crypto.getRandomValues(new Uint32Array(4)), (value) => value.toString(16).padStart(8, '0'),
).join('');

export function makeConversation(subjectId, sampleTitle = '') {
  return {
    id: makeId(), subjectId, title: sampleTitle, sample: Boolean(sampleTitle),
    updatedAt: Date.now(), messages: [], answers: {}, marked: false, selection: null,
  };
}

export function readStoredConversations() {
  try {
    const state = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(state?.items) ? state : null;
  } catch {
    return null;
  }
}

export function readConversations(subjects, includeSamples, resolveSubjectId = (id) => id) {
  const validSubjectIds = new Set(subjects.map((subject) => subject.id));
  const stored = readStoredConversations();
  if (stored) {
    const items = stored.items
      .filter((item) => typeof item?.id === 'string' && typeof item.title === 'string'
        && Number.isFinite(item.updatedAt) && Array.isArray(item.messages))
      .map((item) => ({ ...item, subjectId: resolveSubjectId(item.subjectId) }))
      .filter((item) => validSubjectIds.has(item.subjectId));
    if (items.length) {
      return { items, activeId: items.find((item) => item.id === stored.activeId)?.id ?? newestConversations(items)[0].id };
    }
    includeSamples = false;
  }
  const samples = includeSamples
    ? subjects.filter((subject) => subject.chapter).map((subject) => makeConversation(subject.id, subject.chapter))
    : [];
  const items = samples.length ? samples : [makeConversation(subjects[0].id)];
  return { items, activeId: items[0].id };
}

export function writeConversations(state) {
  localStorage.setItem(storageKey, JSON.stringify(state, (key, value) => {
    if (key === 'url' && typeof value === 'string' && value.startsWith('blob:')) return null;
    return value;
  }));
}

export function appendConversationMessages(conversation, messages, updatedAt) {
  let title = conversation.title;
  const firstUserText = !title && messages.find((message) => message.user)?.text;
  if (firstUserText) {
    const text = firstUserText.trim().replace(/\s+/gu, ' ');
    const characters = graphemes ? Array.from(graphemes.segment(text), ({ segment }) => segment) : Array.from(text);
    title = characters.slice(0, 12).join('');
  }
  return { ...conversation, title, updatedAt, messages: [...conversation.messages, ...messages] };
}
