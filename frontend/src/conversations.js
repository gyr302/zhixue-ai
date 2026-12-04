export const conversationsStorageKey = 'zhixue-ai.conversations.v1';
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

export function readConversations(subjects, stored, includeSamples, session, resolveSubjectId) {
  const validSubjectIds = new Set(subjects.map((subject) => subject.id));
  const items = stored
    ? stored.items
      .filter((item) => typeof item?.id === 'string' && typeof item.title === 'string'
        && Number.isFinite(item.updatedAt) && Array.isArray(item.messages))
      .map((item) => ({ ...item, subjectId: resolveSubjectId(item.subjectId) }))
      .filter((item) => validSubjectIds.has(item.subjectId))
    : includeSamples ? subjects.filter((subject) => subject.chapter).map((subject) => makeConversation(subject.id, subject.chapter)) : [];
  const lastSubject = resolveSubjectId(session?.activeSubjectId);
  const lastConversation = items.find((item) => item.id === (session?.activeConversationId ?? stored?.activeId));
  if (validSubjectIds.has(lastSubject)) {
    if (lastConversation?.subjectId === lastSubject) return { items, activeId: lastConversation.id };
    return selectSubjectConversation(items, lastSubject);
  }
  const current = lastConversation ?? (includeSamples ? items[0] : newestConversations(items)[0]);
  return current ? { items, activeId: current.id } : selectSubjectConversation(items, subjects[0].id);
}

export function selectSubjectConversation(items, subjectId) {
  const recent = newestConversations(items.filter((item) => item.subjectId === subjectId))[0];
  if (recent) return { items, activeId: recent.id };
  const blank = makeConversation(subjectId);
  return { items: [blank, ...items], activeId: blank.id };
}

export function writeConversations(state) {
  const stored = JSON.stringify(state, (key, value) => {
    if (key === 'url' && typeof value === 'string' && value.startsWith('blob:')) return null;
    return value;
  });
  localStorage.setItem(conversationsStorageKey, stored);
  return stored;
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
