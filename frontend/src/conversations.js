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

export function readConversations(subjects, includeSamples) {
  const validSubjectIds = new Set(subjects.map((subject) => subject.id));
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored?.items)) {
      const items = stored.items.filter((item) => typeof item?.id === 'string' && validSubjectIds.has(item.subjectId)
        && typeof item.title === 'string' && Number.isFinite(item.updatedAt) && Array.isArray(item.messages));
      if (items.length) {
        return { items, activeId: items.find((item) => item.id === stored.activeId)?.id ?? newestConversations(items)[0].id };
      }
      includeSamples = false;
    }
  } catch {
    // Invalid or unavailable storage leaves a fresh local conversation.
  }
  const items = includeSamples
    ? subjects.map((subject) => makeConversation(subject.id, subject.chapter))
    : [makeConversation(subjects[0].id)];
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
