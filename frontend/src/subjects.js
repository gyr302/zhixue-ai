import { makeId, readStoredConversations } from './conversations.js';

const storageKey = 'zhixue-ai.subjects.v1';
const oldPresetNames = new Set(['高等数学', '考研政治', '四六级英语']);
const nameKey = (name) => name.normalize('NFKC').trim().toLowerCase();

const hasUploads = (subject) => subject.hasUploads === true
  || [subject.uploadedFiles, subject.documents].some((files) => Array.isArray(files) && files.length > 0)
  || (Array.isArray(subject.files) && subject.files.some((file) =>
    (typeof file?.id === 'string' && file.id.startsWith('upload-'))
    || (typeof file?.url === 'string' && file.url.startsWith('blob:'))));

export function readSubjectCatalog(defaults) {
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    stored = null;
  }

  if (stored?.version === 2 && Array.isArray(stored.items)) {
    const saved = stored.items.filter((row) => typeof row?.id === 'string' && typeof row.name === 'string' && row.name.trim());
    if (saved.length) return saved;
  }

  const items = defaults.map(({ id, name, backendName }) => ({ id, name, backendName }));
  const entries = Array.isArray(stored) ? stored : stored?.items ?? stored?.subjects;
  const conversations = readStoredConversations()?.items ?? [];
  const activeSubjects = new Set(conversations.filter((item) => item?.messages?.some?.((message) => message?.user)).map((item) => item.subjectId));
  for (const entry of Array.isArray(entries) ? entries : []) {
    const row = typeof entry === 'string' ? { name: entry } : entry;
    if (typeof row?.name !== 'string' || !row.name.trim()) continue;
    const name = row.name.trim();
    const key = nameKey(name);
    const id = typeof row.id === 'string' && row.id ? row.id : name;
    const existing = items.find((item) => [item.name, item.backendName, item.id].some((value) => value && nameKey(value) === key)
      || item.id === id);
    if (existing) {
      if (id !== existing.id) (existing.aliases ??= []).push(id);
      if (hasUploads(row)) existing.hasUploads = true;
      continue;
    }
    const uploaded = hasUploads(row);
    const custom = row.custom === true || row.isCustom === true || row.origin === 'custom'
      || (typeof entry === 'string' && !oldPresetNames.has(key));
    if (!uploaded && !custom && !activeSubjects.has(id)) continue;
    const backendName = typeof row.backendName === 'string' && row.backendName.trim() ? row.backendName : name;
    items.push({ ...row, id, name, backendName, custom, hasUploads: uploaded });
  }
  return items;
}

export function updateSubjectName(items, input, id) {
  const name = input.trim().replace(/\s+/gu, ' ');
  if (!name) throw new Error('请输入学科名称。');
  if (items.some((item) => item.id !== id && nameKey(item.name) === nameKey(name))) throw new Error('这个学科已存在。');
  if (id) return { items: items.map((item) => item.id === id ? { ...item, name } : item), id };
  const newId = 'custom-' + makeId();
  return { items: [...items, { id: newId, name, backendName: newId, custom: true }], id: newId };
}

export function writeSubjectCatalog(items) {
  localStorage.setItem(storageKey, JSON.stringify({ version: 2, items }));
}

export function resolveSubjectId(items, id) {
  if (typeof id !== 'string' || items.some((item) => item.id === id)) return id;
  const key = nameKey(id);
  return items.find((item) => [item.name, item.backendName, ...(Array.isArray(item.aliases) ? item.aliases : [])]
    .some((value) => typeof value === 'string' && nameKey(value) === key))?.id ?? id;
}
