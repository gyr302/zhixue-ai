import { makeId } from './conversations.js';

const storageKey = 'zhixue-ai.weak-points.v1';

export function weakPointLabel(text, size = 25) {
  const clean = text.replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
  return Array.from(clean).slice(0, size).join('');
}

export function makeWeakPoint(subjectId, sourceMessageId, text) {
  return { id: makeId(), subjectId, sourceMessageId, summary: weakPointLabel(text), createdAt: Date.now() };
}

export function readWeakPoints(conversations, subjects) {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) {
      const entries = JSON.parse(saved);
      return Array.isArray(entries) ? entries.filter((item) => item && typeof item.id === 'string' &&
        typeof item.sourceMessageId === 'string' && typeof item.summary === 'string' &&
        Number.isFinite(item.createdAt) && subjects.some(({ id }) => id === item.subjectId)) : [];
    }
  } catch {
    return [];
  }
  return conversations.flatMap((item) => {
    const quiz = item.sample && item.marked && subjects.find(({ id }) => id === item.subjectId)?.quizzes[0];
    return quiz ? [makeWeakPoint(item.subjectId, item.id + ':initial', quiz.question)] : [];
  });
}

export function writeWeakPoints(items) {
  localStorage.setItem(storageKey, JSON.stringify(items));
}
