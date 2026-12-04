import { makeId } from './conversations.js';

export const weakPointsStorageKey = 'zhixue-ai.weak-points.v1';

export function weakPointLabel(text, size = 25) {
  const clean = text.replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
  return Array.from(clean).slice(0, size).join('');
}

export function makeWeakPoint(subjectId, sourceMessageId, text) {
  return { id: makeId(), subjectId, sourceMessageId, summary: weakPointLabel(text), createdAt: Date.now() };
}

export function readWeakPoints(conversations, subjects, saved, missing) {
  if (!missing) {
    return (saved ?? []).filter((item) => item && typeof item.id === 'string' &&
      typeof item.sourceMessageId === 'string' && typeof item.summary === 'string' &&
      Number.isFinite(item.createdAt) && subjects.some(({ id }) => id === item.subjectId));
  }
  return conversations.flatMap((item) => {
    const quiz = item.sample && item.marked && subjects.find(({ id }) => id === item.subjectId)?.quizzes[0];
    return quiz ? [makeWeakPoint(item.subjectId, item.id + ':initial', quiz.question)] : [];
  });
}

export function writeWeakPoints(items) {
  const stored = JSON.stringify(items);
  localStorage.setItem(weakPointsStorageKey, stored);
  return stored;
}
