import React, { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowUpRight, BookOpen, Bookmark, Check, ChevronDown, ChevronRight, CircleCheck,
  Clock3, ExternalLink, FileText, Layers, Lightbulb, Menu, MessageCircle,
  MoreHorizontal, Paperclip, PenLine, Plus, Send, Settings, Sparkles, SquarePen, Trash2, UserRound, X,
} from 'lucide-react';
import { appendConversationMessages, makeConversation, makeId, newestConversations, selectSubjectConversation } from './frontend/src/conversations.js';
import { demoAnswer, demoFollowups } from './frontend/src/demo-study.js';
import { readUploadedDocuments, removeSubjectDocuments, saveUploadedDocument } from './frontend/src/document-storage.js';
import { useStudySession } from './frontend/src/study-session.js';
import { updateSubjectName } from './frontend/src/subjects.js';
import { tutorModes, tutorStage } from './frontend/src/prompts/tutorPrompts.js';
import { makeWeakPoint } from './frontend/src/weak-points.js';
import {
  chapterNumber, fileNameKey, findLocalReferences, isQuizRequest, pageReference, readApiSettings, requestLocalStudy,
  saveApiSettings, splitFollowups, splitRagQuiz, summarizeWeakPoint, tutorHistory,
} from './frontend/src/local-study.js';

const defaultSubjects = [
  {
    id: 'structures',
    name: '数据结构',
    backendName: '数据结构与算法',
    chapter: '第三章 栈和队列',
    prompt: '帮我总结【栈】的核心考点，并出一道测试题。',
    heading: '【栈 (Stack)】核心考点',
    points: ['特点：后进先出（LIFO）。', '基本操作：入栈（Push）、出栈（Pop），均在栈顶进行。'],
    files: [
      { id: 'stack-pdf', name: '第三章_栈和队列.pdf', badge: 'pdf' },
      { id: 'outline-doc', name: '期末复习大纲.docx', badge: 'word' },
      { id: 'outline-pdf', name: '期末复习大纲.pdf', badge: 'word' },
    ],
    sources: [
      { page: 5, lead: '栈（Stack）', excerpt: '是限制仅在表尾进行插入或删除操作的线性表。允许插入和删除的一端称为栈顶，另一端称为栈底。栈遵循后进先出（LIFO）的原则。' },
      { page: 6, lead: '入栈与出栈', excerpt: '都在栈顶进行。入栈（Push）将新元素放到当前栈顶，出栈（Pop）移除并返回栈顶元素。出栈前应判断栈是否为空。' },
    ],
    quizzes: [
      { question: '若入栈顺序为 A → B → C，不可能的出栈顺序是？', options: ['C-B-A', 'C-A-B'], correct: 1, explanation: 'C 最先出栈时，A、B 都已经入栈。此时 B 在 A 上面，必须先弹出 B，再弹出 A，所以 C-A-B 不可能。' },
      { question: '依次将 A 和 B 入栈，出栈一次，再将 C 入栈。此时栈顶是？', options: ['C', 'A'], correct: 0, explanation: '第一次出栈移除了 B，随后 C 入栈，成为新的栈顶。' },
      { question: '以下哪种数据结构适合实现「撤销上一步」？', options: ['队列', '栈'], correct: 1, explanation: '最后执行的操作应最先撤销，符合栈的后进先出原则。' },
    ],
    reply: '可以用三个依次放入的元素 A、B、C 来记忆：如果三者都已入栈，下一次出栈一定取出 C。复习时也可以对比队列，它遵循先进先出。',
  },
  {
    id: 'networks',
    name: '计网',
    backendName: '计算机网络',
    chapter: '第四章 运输层',
    prompt: '帮我总结【TCP】的核心考点，并出一道测试题。',
    heading: '【TCP】核心考点',
    points: ['特点：面向连接，提供可靠的字节流服务。', '连接建立：使用三次握手同步双方的初始序号。'],
    files: [{ id: 'network-pdf', name: '第四章_运输层.pdf', badge: 'pdf' }],
    sources: [
      { page: 7, lead: 'TCP', excerpt: '是一种面向连接的运输层协议。它利用序号、确认与重传等机制，为应用提供可靠、按序的字节流服务。' },
      { page: 8, lead: '三次握手', excerpt: '依次交换 SYN、SYN-ACK 与 ACK 报文，用于建立 TCP 连接并同步通信双方的初始序号。' },
    ],
    quizzes: [
      { question: '建立一个 TCP 连接通常需要交换几次握手报文？', options: ['两次', '三次'], correct: 1, explanation: 'TCP 依次交换 SYN、SYN-ACK 与 ACK，共三次。' },
      { question: 'TCP 提供的是哪种服务？', options: ['可靠的字节流', '无连接的数据报'], correct: 0, explanation: 'TCP 提供可靠的字节流服务；UDP 提供无连接的数据报服务。' },
      { question: 'TCP 三次握手的第二个报文带有什么标志？', options: ['SYN 和 ACK', '只有 FIN'], correct: 0, refId: 2, explanation: '服务器用 SYN-ACK 回应客户端的 SYN。' },
      { question: 'TCP 发送方发现数据未被确认时，可以采取什么机制？', options: ['跳过丢失的数据', '重传未确认的数据'], correct: 1, explanation: '重传机制有助于实现可靠传输。' },
      { question: 'TCP 三次握手时，最后一个 ACK 由哪一方发出？', options: ['发起连接的一方', '接收连接请求的一方'], correct: 0, refId: 2, explanation: '发起方在收到 SYN-ACK 后回送 ACK。' },
    ],
    reply: '复习 TCP 时，可以把连接建立与可靠传输分开记忆：前者关注三次握手，后者关注序号、确认与重传。',
  },
];

const iconButton = 'inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500';
const outlineButton = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-400 hover:bg-blue-50/60 hover:text-blue-700';
const uploadButton = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#DCE8FF] px-4 py-3 text-sm font-semibold text-[#2563EB] transition hover:bg-[#D0E0FF]';
const historyTime = new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const newTitle = '新对话';

function ConversationTitleEditor({ value, onChange, onSave, onCancel }) {
  return (
    <form className="flex min-w-0 flex-1 items-center gap-1" onSubmit={(event) => {
      event.preventDefault();
      onSave();
    }} onKeyDown={(event) => {
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        if (event.key === 'Enter') event.preventDefault();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }
    }}>
      <input autoFocus aria-label="对话名称" autoComplete="off" placeholder={newTitle} value={value} onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 rounded-lg border border-blue-200 bg-white px-2 py-2 text-base outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
      <button type="submit" disabled={!value.trim()} className="min-h-10 shrink-0 rounded-lg bg-blue-50 px-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50">保存</button>
      <button type="button" onClick={onCancel} className="min-h-10 shrink-0 rounded-lg px-2 text-xs font-medium text-slate-600 hover:bg-blue-50">取消</button>
    </form>
  );
}

function distinctFiles(newestFirst) {
  const seen = new Set();
  return newestFirst.filter((file) => {
    const key = fileNameKey(file.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function ragRequest(endpoint, path, options) {
  let response;
  try {
    response = await fetch(endpoint + path, options);
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error(error.message + '（无法连接知学 AI 服务，请检查服务地址与跨域配置）');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const details = Array.isArray(data?.detail) ? data.detail.map((item) => item.msg).join('；') : data?.detail;
    throw new Error(details || 'HTTP ' + response.status + '（知学 AI 服务返回异常）');
  }
  return data;
}

function citationLinks() {
  function transform(node) {
    if (!node.children || node.type === 'link' || node.type === 'linkReference') return;
    node.children = node.children.flatMap((child) => {
      if (child.type !== 'text') {
        transform(child);
        return [child];
      }
      return child.value.split(/(\[[1-9]\d*\])/g).map((text, index) => index % 2 ? {
        type: 'link', url: '#zhixue-ref-' + text.slice(1, -1), children: [{ type: 'text', value: text }],
      } : { type: 'text', value: text });
    });
  }
  return transform;
}

function RagMarkdown({ text, message, onCitation }) {
  return (
    <div className="space-y-2 whitespace-normal break-words [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:whitespace-pre-line [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-50 [&_pre]:p-3 [&_ul]:list-disc [&_ul]:pl-5">
      <Markdown remarkPlugins={[remarkGfm, citationLinks]} components={{
        table({ children }) {
          return <div className="max-w-full overflow-x-auto"><table className="w-full border-collapse text-sm [&_td]:border [&_td]:border-blue-100 [&_td]:p-2 [&_th]:border [&_th]:border-blue-100 [&_th]:bg-blue-50 [&_th]:p-2">{children}</table></div>;
        },
        a({ href, children }) {
          const refId = Number(href?.match(/^#zhixue-ref-(\d+)$/)?.[1]);
          return message.references?.some((item) => item.refId === refId) ? (
            <button type="button" aria-label={'查看引用 ' + refId} onClick={() => onCitation(message.id, refId)}
              className="m-0.5 inline-flex rounded bg-[#E3EEFF] px-1.5 py-0.5 align-middle text-xs font-bold leading-4 text-[#2563EB] transition hover:bg-blue-200">
              {children}
            </button>
          ) : <span>{children}</span>;
        },
        img() { return null; },
      }}>{text}</Markdown>
    </div>
  );
}

function answerContent(message) {
  const { text, followups } = splitFollowups(message.text ?? '');
  return { ...(message.quiz ? { text, quiz: message.quiz } : splitRagQuiz(text)), followups: message.followups ?? followups };
}

function Followups({ items, disabled, onSend }) {
  if (!items.length) return null;
  return (
    <div role="group" aria-label="深度追问" className="mt-3 flex flex-wrap gap-1.5">
      {items.map((question) => (
        <button key={question} type="button" disabled={disabled} onClick={() => onSend(question)}
          className="rounded-2xl bg-[#EBF2FF] px-3 py-1.5 text-left text-xs font-medium leading-5 text-blue-700 transition hover:bg-blue-100 disabled:opacity-50">
          {question}
        </button>
      ))}
    </div>
  );
}

function RagAnswer({ message, content: { text, quiz }, onCitation, selected, onSelect }) {
  return (
    <>
      {text && <RagMarkdown text={text} message={message} onCitation={onCitation} />}
      {quiz && <div className={text ? 'mt-4 border-t border-blue-50 pt-4' : undefined}>
        <Quiz quiz={{ ...quiz, question: <RagMarkdown text={quiz.question} message={message} onCitation={onCitation} /> }}
          selected={selected} onSelect={onSelect} />
      </div>}
    </>
  );
}

function FileBadge({ badge, className = '' }) {
  const color = badge === 'pdf' ? 'from-[#FF8474] to-[#E24745]' : 'from-[#63A2FF] to-[#2563EB]';
  return (
    <span aria-hidden="true" className={`relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br ${color} text-xs font-bold text-white shadow-sm ${className}`}>
      {badge === 'word' ? 'W' : <FileText size={15} strokeWidth={2.25} />}
    </span>
  );
}

function Avatar({ user = false }) {
  return (
    <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full border sm:size-10 ${user ? 'border-[#D8E7FF] bg-[#DFECFF] text-[#5285DA]' : 'border-[#DCE9FB] bg-gradient-to-br from-[#EDF5FF] to-[#DCE9FC] text-[#2E65BC]'}`}>
      {user ? <UserRound size={18} strokeWidth={2.1} /> : <Sparkles size={19} strokeWidth={1.85} />}
    </span>
  );
}

function Quiz({ quiz, selected, onSelect }) {
  const correct = selected === quiz.correct;

  return (
    <div>
      <h3 className="flex items-center gap-2 font-semibold text-[#1E293B]">
        <PenLine aria-hidden="true" size={17} className="text-amber-600" /> 自测题
      </h3>
      <div className="mt-2.5 text-[15px] leading-7 text-slate-700">{quiz.question}</div>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {quiz.options.map((option, index) => {
          const active = selected === index;
          const style = active
            ? index === quiz.correct
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
              : 'border-rose-300 bg-rose-50 text-rose-800'
            : 'border-[#E3ECF8] bg-[#F8FAFF] text-slate-700 hover:border-blue-300 hover:bg-blue-50';
          return (
            <button key={option} type="button" aria-pressed={active} onClick={() => onSelect(index)}
              className={`flex min-h-10 min-w-28 items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition ${style}`}>
              <span className="font-semibold">{String.fromCharCode(65 + index)}.</span> {option}
              {active && (correct ? <Check aria-hidden="true" size={14} /> : <X aria-hidden="true" size={14} />)}
            </button>
          );
        })}
      </div>
      <div role="status">
        {selected !== undefined && (
          <p className={`mt-3 text-sm leading-6 ${correct ? 'text-emerald-800' : 'text-rose-800'}`}>
            <strong>{correct ? '回答正确。' : '回答有误。'}</strong> {quiz.explanation}
          </p>
        )}
      </div>
    </div>
  );
}

export default function ZhixueAI({ apiBaseUrl = import.meta.env?.VITE_ZHIXUE_API_BASE_URL } = {}) {
  const [hydration, setHydration] = useState(null);
  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      try {
        const entries = await readUploadedDocuments();
        if (!cancelled) setHydration({ entries, failed: false });
      } catch {
        if (!cancelled) setHydration({ entries: [], failed: true });
      }
    }
    async function requestPersistence() {
      try {
        await navigator.storage?.persist?.();
      } catch {
        // Browsers may decline or restrict persistent storage.
      }
    }
    hydrate();
    requestPersistence();
    return () => { cancelled = true; };
  }, []);

  const isHydrated = hydration !== null;
  return isHydrated ? <ZhixueWorkspace apiBaseUrl={apiBaseUrl} hydration={hydration} /> : (
    <div className="zhixue-shell grid place-items-center bg-[#EEF4FF] px-4 text-sm text-slate-600" role="status">
      正在恢复上次学习记录…
    </div>
  );
}

function ZhixueWorkspace({ apiBaseUrl, hydration }) {
  const [apiSettings, setApiSettings] = useState(readApiSettings);
  const [apiDraft, setApiDraft] = useState(null);
  const [apiError, setApiError] = useState('');
  const localApi = Boolean(apiSettings.apiKey);
  const live = !localApi && Boolean(apiBaseUrl?.trim());
  const demo = !live && !localApi;
  const endpoint = apiBaseUrl?.trim().replace(/\/+$/, '') ?? '';
  const {
    subjectCatalog, conversations, weakPoints, drafts, storageError,
    setSubjectCatalog, setConversations, setWeakPoints, setConversationDraft,
  } = useStudySession(defaultSubjects, demo);
  const subjects = subjectCatalog.map(({ id, name, backendName }) => ({
    files: [], sources: [], quizzes: [],
    ...defaultSubjects.find((item) => item.id === id), id, name, backendName: backendName || name,
  }));
  const [documentStorageError, setDocumentStorageError] = useState(hydration.failed);
  const [historyScope, setHistoryScope] = useState('subject');
  const [rename, setRename] = useState(null);
  const [subjectMenuOpen, setSubjectMenuOpen] = useState(false);
  const [subjectDraft, setSubjectDraft] = useState('');
  const [subjectError, setSubjectError] = useState('');
  const [view, setView] = useState('chat');
  const [uploads, setUploads] = useState(() => {
    const restored = Object.create(null);
    const subjectIds = new Set(subjectCatalog.map(({ id }) => id));
    for (const { subjectId, file, key: _key, ...entry } of hydration.entries) {
      if (!subjectIds.has(subjectId) || !(file instanceof Blob)) continue;
      (restored[subjectId] ??= []).push({ ...entry, url: URL.createObjectURL(file) });
    }
    return restored;
  });
  const [notes, setNotes] = useState({});
  const [noteDraft, setNoteDraft] = useState('');
  const [dragging, setDragging] = useState(false);
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const [toast, setToast] = useState(null);
  const [documents, setDocuments] = useState({});
  const [documentErrors, setDocumentErrors] = useState({});
  const [reloadDocuments, setReloadDocuments] = useState(0);
  const [uploadStates, setUploadStates] = useState({});
  const [pending, setPending] = useState({});
  const subjectPicker = useRef(null);
  const subjectTrigger = useRef(null);
  const deletedSubjects = useRef(new Set());
  const fileInput = useRef(null);
  const shell = useRef(null);
  const navigationTrigger = useRef(null);
  const navigationClose = useRef(null);
  const titleTrigger = useRef(null);
  const historyRenameTriggers = useRef(new Map());
  const messageInput = useRef(null);
  const scrollArea = useRef(null);
  const dialog = useRef(null);
  const objectUrls = useRef(new Set(Object.values(uploads).flat().map(({ url }) => url)));
  const uploadVersions = useRef(new Map());
  const savedUploads = useRef(uploads);
  const nextId = useRef(0);
  const dragDepth = useRef(0);
  const scrollOnUpdate = useRef(conversations.activeId);
  const requests = useRef(new Set());

  const conversation = conversations.items.find((item) => item.id === conversations.activeId);
  const { id: conversationId, subjectId, messages: thread, selection, answers } = conversation;
  const draft = drafts[conversationId] ?? '';
  const mode = Object.hasOwn(tutorModes, conversation.mode) ? conversation.mode : 'deep';
  const subjectWeakPoints = weakPoints.filter((item) => item.subjectId === subjectId).slice().reverse()
    .sort((left, right) => right.createdAt - left.createdAt);
  const subject = subjects.find((item) => item.id === subjectId);
  const showSample = conversation.sample && Boolean(subject.chapter);
  const localFiles = distinctFiles([...(uploads[subjectId] ?? [])].reverse()).reverse();
  const files = live ? distinctFiles(documents[subjectId] ?? []) : [
    ...(demo ? subject.files.filter((file) => !localFiles.some((item) => fileNameKey(item.name) === fileNameKey(file.name))) : []),
    ...localFiles,
  ];
  const sourceFile = subject.files[0];
  const latestAnswer = thread.findLast((message) => message.references);
  const referenceMessage = selection?.initial ? null
    : selection?.messageId ? thread.find((message) => message.id === selection.messageId) : latestAnswer;
  const openedDocument = !live && localFiles.find((file) => fileNameKey(file.name) === selection?.documentKey);
  const openedPage = openedDocument?.textPages?.[selection.page - 1];
  const demoReferences = subject.sources.map((item, index) => ({
    ...item, refId: index + 1, name: sourceFile?.name, badge: sourceFile?.badge,
  }));
  const references = openedPage ? [{ ...pageReference(openedDocument, openedPage), refId: 1 }]
    : referenceMessage?.references ?? (showSample || selection?.initial ? demoReferences : []);
  const citation = selection?.initial ? selection.refId - 1 : 0;
  const chosenSource = references.find((item) => item.refId === selection?.refId) ?? references[0];
  const source = chosenSource?.documentId
    ? { ...chosenSource, url: localFiles.find((file) => file.id === chosenSource.documentId)?.url ?? null }
    : chosenSource;
  const uploadState = uploadStates[subjectId];
  const initialQuiz = subject.quizzes[0];
  const quizKey = 'initial';
  const initialMessageId = conversationId + ':' + quizKey;
  const latestQuiz = thread.reduceRight((quiz, item) => quiz ?? (item.user ? undefined : answerContent(item).quiz), undefined)
    ?? (showSample ? initialQuiz : undefined);
  const historyItems = newestConversations(conversations.items.filter((item) => historyScope === 'all' || item.subjectId === subjectId));
  const headerRenaming = view === 'chat' && rename?.surface === 'header' && rename.id === conversationId;
  const referenceDrawer = modal?.kind === 'references';

  useEffect(() => {
    const viewport = window.visualViewport;
    const element = shell.current;
    const supportsDynamicHeight = window.CSS?.supports('height', '100dvh');
    function fitViewport() {
      const layoutHeight = window.innerHeight;
      const visibleHeight = viewport?.scale === 1 ? Math.min(viewport.height, layoutHeight) : layoutHeight;
      if (visibleHeight > 0 && (!supportsDynamicHeight || visibleHeight < layoutHeight - 1)) {
        element.style.setProperty('--zhixue-viewport-height', Math.floor(visibleHeight) + 'px');
      } else {
        element.style.removeProperty('--zhixue-viewport-height');
      }
    }
    fitViewport();
    viewport?.addEventListener('resize', fitViewport);
    window.addEventListener('resize', fitViewport);
    return () => {
      viewport?.removeEventListener('resize', fitViewport);
      window.removeEventListener('resize', fitViewport);
    };
  }, []);

  useEffect(() => {
    if (navigationOpen) navigationClose.current?.focus({ preventScroll: true });
  }, [navigationOpen]);

  useEffect(() => {
    if (!subjectMenuOpen) return;
    function closeOutside(event) {
      if (!subjectPicker.current?.contains(event.target)) setSubjectMenuOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [subjectMenuOpen]);

  useEffect(() => {
    if (scrollOnUpdate.current !== conversationId || view !== 'chat' || !scrollArea.current) return;
    scrollOnUpdate.current = null;
    scrollArea.current.scrollTo({
      top: scrollArea.current.scrollHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [conversationId, thread.length, view, pending[conversationId]]);

  useEffect(() => {
    if (!live) return;
    const controller = new AbortController();
    const search = new URLSearchParams({ subject: subject.backendName });
    ragRequest(endpoint, '/api/documents?' + search, { signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) return;
      setDocuments((current) => ({
        ...current,
        [subjectId]: result.map((file) => ({
          id: file.document_id, name: file.name, badge: file.type === 'pdf' ? 'pdf' : 'word',
          url: endpoint + file.source_url, pages: file.pages,
        })),
      }));
      setDocumentErrors((current) => ({ ...current, [subjectId]: '' }));
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setDocumentErrors((current) => ({ ...current, [subjectId]: error.message }));
      }
    });
    return () => controller.abort();
  }, [endpoint, live, reloadDocuments, subjectId, subject.backendName]);

  useEffect(() => {
    const element = dialog.current;
    if (modal && !element.open) element.showModal();
    if (!modal && element.open) element.close();
  }, [modal]);

  useEffect(() => () => {
    for (const url of objectUrls.current) URL.revokeObjectURL(url);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function resetConversationView() {
    setView('chat');
    closeNavigation();
    setMenuOpen(false);
    setRename(null);
  }

  function closeNavigation(restoreFocus = false) {
    setNavigationOpen(false);
    setSubjectMenuOpen(false);
    if (restoreFocus) navigationTrigger.current?.focus();
  }

  function activateConversation(id) {
    scrollOnUpdate.current = id;
    setConversations((current) => ({ ...current, activeId: id }));
    resetConversationView();
    setModal(null);
  }

  function startConversation(id = subjectId) {
    const next = makeConversation(id);
    setConversations((current) => ({ items: [next, ...current.items], activeId: next.id }));
    resetConversationView();
    setModal(null);
    requestAnimationFrame(() => messageInput.current?.focus());
  }

  function switchSubject(id) {
    setSubjectMenuOpen(false);
    if (id === subjectId) {
      chooseView('chat');
      return;
    }
    const latest = newestConversations(conversations.items.filter((item) => item.subjectId === id))[0];
    if (latest) activateConversation(latest.id);
    else startConversation(id);
  }

  function openSubjectEditor(kind, item) {
    setSubjectMenuOpen(false);
    setSubjectError('');
    setSubjectDraft(item?.name ?? '');
    setModal({ kind, subject: item });
  }

  function saveSubject(event) {
    event.preventDefault();
    try {
      const target = modal.subject?.id;
      const { items, id } = updateSubjectName(subjectCatalog, subjectDraft, target);
      setSubjectCatalog(items);
      if (target) {
        setAnnouncement('学科已重命名');
        setModal(null);
      } else {
        startConversation(id);
        setAnnouncement('学科已创建');
      }
    } catch (error) {
      setSubjectError(error.message);
    }
  }

  function confirmSubjectRemoval() {
    const target = modal.subject.id;
    const remaining = subjectCatalog.filter((item) => item.id !== target);
    if (!remaining.length) return;
    deletedSubjects.current.add(target);
    for (const key of uploadVersions.current.keys()) {
      if (key.startsWith(target + ':')) uploadVersions.current.delete(key);
    }
    for (const file of savedUploads.current[target] ?? []) {
      objectUrls.current.delete(file.url);
      URL.revokeObjectURL(file.url);
    }
    delete savedUploads.current[target];
    removeSubjectDocuments(target).catch(() => setDocumentStorageError(true));
    const withoutSubject = ({ [target]: _removed, ...other }) => other;
    setUploads(withoutSubject);
    setDocuments(withoutSubject);
    setDocumentErrors(withoutSubject);
    setUploadStates(withoutSubject);
    setNotes(withoutSubject);
    setWeakPoints((current) => current.filter((item) => item.subjectId !== target));
    setSubjectCatalog(remaining);
    const nextSubjectId = subjectId === target ? remaining[0].id : subjectId;
    setConversations((current) => {
      const items = current.items.filter((item) => item.subjectId !== target);
      if (items.some((item) => item.id === current.activeId)) return { ...current, items };
      return selectSubjectConversation(items, nextSubjectId);
    });
    if (target === subjectId) resetConversationView();
    setModal(null);
    setAnnouncement('学科已删除');
  }

  function rememberSubjectUpload(id) {
    setSubjectCatalog((items) => items.some((item) => item.id === id && !item.hasUploads)
      ? items.map((item) => item.id === id ? { ...item, hasUploads: true } : item)
      : items);
  }

  function openHistory() {
    setHistoryScope('subject');
    setMenuOpen(false);
    setRename(null);
    setModal({ kind: 'history' });
  }

  function beginConversationRename(item, surface) {
    setMenuOpen(false);
    if (surface === 'header') setView('chat');
    setRename({ id: item.id, surface, value: item.title });
  }

  function finishConversationRename() {
    const { id, surface } = rename;
    setRename(null);
    requestAnimationFrame(() => {
      const trigger = surface === 'header' ? titleTrigger.current : historyRenameTriggers.current.get(id);
      trigger?.focus();
    });
  }

  function saveConversationRename() {
    const title = rename.value.trim();
    if (!title) return;
    setConversations((current) => ({
      ...current,
      items: current.items.map((item) => item.id === rename.id ? { ...item, title } : item),
    }));
    finishConversationRename();
    setAnnouncement('对话名称已保存');
  }

  function renderConversationTitleEditor() {
    return <ConversationTitleEditor value={rename.value} onChange={(value) => setRename((current) => ({ ...current, value }))}
      onSave={saveConversationRename} onCancel={finishConversationRename} />;
  }

  function closeDialog() {
    if (rename?.surface === 'history') setRename(null);
    setModal(null);
  }

  function deleteConversation(id) {
    setConversations((current) => {
      const items = current.items.filter((item) => item.id !== id);
      if (id !== current.activeId) return { ...current, items };
      return selectSubjectConversation(items, subjectId);
    });
    if (id === conversationId) resetConversationView();
    if (rename?.id === id) setRename(null);
  }

  function updateConversation(update) {
    setConversations((current) => ({
      ...current,
      items: current.items.map((item) => item.id === conversationId ? update(item) : item),
    }));
  }

  function selectReference(next) {
    updateConversation((item) => ({ ...item, selection: next }));
  }

  function recordAnswer(id, answer) {
    updateConversation((item) => ({ ...item, answers: { ...item.answers, [id]: answer } }));
  }

  function chooseView(nextView) {
    setView(nextView);
    closeNavigation();
    setRename(null);
  }

  function appendMessages(...messages) {
    const batch = messages.map((message) => ({ ...message, id: makeId() }));
    const now = Date.now();
    scrollOnUpdate.current = conversationId;
    setConversations((current) => ({
      ...current,
      items: current.items.map((item) => item.id === conversationId
        ? appendConversationMessages(item, batch, current.items.reduce((time, other) => Math.max(time, other.updatedAt + 1), now))
        : item),
    }));
  }

  async function askQuestion(text, { forceQuiz = false, showUser = true, followup = false, restart = false, currentQuiz = latestQuiz } = {}) {
    if (requests.current.has(conversationId)) return;
    const demoPractice = demo && !followup && mode === 'deep' && chapterNumber(text) !== null
      && /(?:习题|练习|自测|测试题)[。！!？?]?$/u.test(text);
    const requireQuiz = forceQuiz || isQuizRequest(text) || demoPractice;
    const stage = requireQuiz || restart ? 1 : tutorStage(mode, thread, text);
    const recentWeakPoints = subjectWeakPoints.slice(0, 5).map((item) => item.summary);
    const tutor = { mode, stage, requireQuiz, currentQuiz, weakPoints: recentWeakPoints };
    const turn = { mode, ...(requireQuiz ? {} : { tutorStage: stage }) };
    if (showUser) {
      appendMessages({ user: true, text });
      if (!followup) setConversationDraft(conversationId, '');
    }
    selectReference(null);
    if (demo) {
      appendMessages({ ...demoAnswer(subject, text, thread, tutor), ...turn });
      return;
    }
    const previousQuestions = thread.filter((message) => message.user).map((message) => message.text);
    const contextQuestion = !showUser || followup || stage > 1 ? previousQuestions.at(-1) : '';
    const quizQuestion = (mode === 'coach' || /(?:这|该)(?:一|道)?题/u.test(text)) && currentQuiz?.question;
    const searchText = [text, !chapterNumber(text) && contextQuestion, quizQuestion,
      ...(requireQuiz ? recentWeakPoints : [])].filter(Boolean).join(' ');
    requests.current.add(conversationId);
    setPending((current) => ({ ...current, [conversationId]: true }));
    try {
      if (localApi) {
        const references = findLocalReferences(localFiles, searchText, thread.filter((message) => message.modelReply).length);
        const reply = await requestLocalStudy(apiSettings, { ...tutor, subject: subject.name, question: text, references, history: thread });
        appendMessages({ ...reply, ...turn });
      } else {
        const result = await ragRequest(endpoint, '/api/chat', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subject: subject.backendName, question: text, tutor: {
            mode, stage, require_quiz: requireQuiz, weak_points: recentWeakPoints,
            search_text: searchText.slice(0, 4000), history: tutorHistory(thread),
            quiz: currentQuiz && { question: currentQuiz.question.slice(0, 1200), options: currentQuiz.options.map((item) => item.slice(0, 300)) },
          } }),
        });
        const { text: answer, followups } = splitFollowups(result.answer);
        appendMessages({
          text: answer, followups: mode === 'feynman' ? [] : followups, ...turn,
          references: result.references.map((item) => ({
            refId: item.ref_id, name: item.doc_name, page: item.page, excerpt: item.snippet,
            url: endpoint + item.source_url, badge: /\.pdf$/i.test(item.doc_name) ? 'pdf' : 'word',
          })),
        });
      }
      selectReference(null);
    } catch (error) {
      appendMessages({ error: true, text: error.message });
    } finally {
      requests.current.delete(conversationId);
      setPending(({ [conversationId]: _finished, ...other }) => other);
    }
  }

  function sendMessage(value = draft, followup = false) {
    const text = value.trim();
    if (!text) return;
    askQuestion(text, { followup });
  }

  async function addFiles(list) {
    if (!list?.length) return;
    const extensions = live ? ['pdf', 'docx'] : ['pdf', 'md', 'markdown', 'txt', 'doc', 'docx'];
    const picked = Array.from(list);
    const supported = picked.filter((file) => extensions.includes(/\.([^.]+)$/.exec(file.name.toLowerCase())?.[1]));
    const skipped = picked.length - supported.length;
    const warning = skipped ? '已忽略 ' + skipped + ' 个不支持的文件。支持 ' + extensions.map((extension) => '.' + extension).join('、') : '';
    const selected = distinctFiles(supported.reverse()).reverse();
    if (warning) setToast({ text: warning });
    if (!selected.length) {
      setUploadStates((current) => ({
        ...current, [subjectId]: { pending: current[subjectId]?.pending ?? 0, message: warning, failed: true },
      }));
      return;
    }
    const errors = warning ? [warning] : [];
    if (live) {
      setUploadStates((current) => ({
        ...current, [subjectId]: { pending: (current[subjectId]?.pending ?? 0) + selected.length, message: '' },
      }));
      let indexed = 0;
      let partial = 0;
      let replaced = false;
      for (const file of selected) {
        const body = new FormData();
        body.set('file', file);
        if (deletedSubjects.current.has(subjectId)) return;
        body.set('subject', subject.backendName);
        try {
          const result = await ragRequest(endpoint, '/api/documents/upload', { method: 'POST', body });
          indexed += 1;
          if (result.status === 'partial') partial += 1;
          if (files.some((item) => fileNameKey(item.name) === fileNameKey(file.name))) replaced = true;
        } catch (error) {
          errors.push(file.name + '：' + error.message);
        }
      }
      if (deletedSubjects.current.has(subjectId)) return;
      const summary = indexed ? '已入库 ' + indexed + ' 份资料' + (partial ? '，其中 ' + partial + ' 份含无文字页面' : '') : '';
      const message = [summary, ...errors].filter(Boolean).join('。');
      setUploadStates((current) => ({
        ...current, [subjectId]: { pending: current[subjectId].pending - selected.length, message, failed: errors.length > 0 },
      }));
      if (indexed) {
        rememberSubjectUpload(subjectId);
        setReloadDocuments((current) => current + 1);
      }
      if (replaced && !warning) setToast({ text: '已更新同名文档' });
      return;
    }
    if (deletedSubjects.current.has(subjectId)) return;
    setUploadStates((current) => ({
      ...current, [subjectId]: { pending: (current[subjectId]?.pending ?? 0) + selected.length, message: '' },
    }));
    let added = 0;
    let replaced = 0;
    let emptyPdfs = 0;
    const queued = selected.map((file) => {
      const key = fileNameKey(file.name);
      const versionKey = subjectId + ':' + key;
      const version = ++nextId.current;
      uploadVersions.current.set(versionKey, version);
      return { file, key, versionKey, version };
    });
    for (const { file, key, versionKey, version } of queued) {
      if (uploadVersions.current.get(versionKey) !== version) continue;
      const badge = /\.pdf$/i.test(file.name) ? 'pdf' : /\.docx?$/i.test(file.name) ? 'word' : 'file';
      try {
        const textPages = badge === 'pdf' ? await (await import('./frontend/src/pdf-source.js')).readPdfPages(file) : [];
        if (uploadVersions.current.get(versionKey) !== version) continue;
        const entry = { id: 'upload-' + makeId(), name: file.name, badge, textPages, pages: textPages.length };
        try {
          await saveUploadedDocument({ ...entry, subjectId, key, file });
        } catch {
          setDocumentStorageError(true);
          if (uploadVersions.current.get(versionKey) !== version) continue;
        }
        if (deletedSubjects.current.has(subjectId)) continue;
        const url = URL.createObjectURL(file);
        objectUrls.current.add(url);
        const document = { ...entry, url };
        const existing = savedUploads.current[subjectId] ?? [];
        const matches = existing.filter((item) => fileNameKey(item.name) === key);
        for (const old of matches) {
          objectUrls.current.delete(old.url);
          URL.revokeObjectURL(old.url);
        }
        const documents = matches.length
          ? existing.filter((item) => item === matches[0] || fileNameKey(item.name) !== key).map((item) => item === matches[0] ? document : item)
          : [...existing, document];
        savedUploads.current[subjectId] = documents;
        setUploads((current) => ({ ...current, [subjectId]: documents }));
        if (matches.length || (demo && subject.files.some((item) => fileNameKey(item.name) === key))) replaced += 1;
        else added += 1;
        const firstTextPage = textPages.find((page) => page.content);
        if (textPages.length) {
          if (!firstTextPage) emptyPdfs += 1;
          selectReference({ documentKey: key, page: firstTextPage?.page ?? 1 });
        }
      } catch (error) {
        errors.push(file.name + '：' + error.message + '（文件未更新）');
      } finally {
        if (uploadVersions.current.get(versionKey) === version) uploadVersions.current.delete(versionKey);
      }
    }
    if (deletedSubjects.current.has(subjectId)) return;
    if (added || replaced) rememberSubjectUpload(subjectId);
    const message = [
      replaced ? '已替换 ' + replaced + ' 份资料' : '',
      added ? '已添加 ' + added + ' 个文件' : '',
      emptyPdfs ? '部分 PDF 未提取到文字，可能需要先进行 OCR' : '',
      ...errors,
    ].filter(Boolean).join('。');
    setUploadStates((current) => ({
      ...current, [subjectId]: { pending: current[subjectId].pending - selected.length, message: message || current[subjectId].message, failed: errors.length > 0 },
    }));
    if (replaced && !warning) setToast({ text: '已更新同名文档' });
  }

  function selectCitation(index, fromChat = false) {
    selectReference({ initial: true, refId: index + 1 });
    if (fromChat && !window.matchMedia('(min-width: 1280px)').matches) {
      setModal({ kind: 'references' });
    }
  }

  function selectLiveReference(messageId, refId, fromChat = false) {
    selectReference({ messageId, refId });
    if (fromChat && !window.matchMedia('(min-width: 1280px)').matches) {
      setModal({ kind: 'references' });
    }
  }

  function showFile(file) {
    if (navigationOpen) closeNavigation(true);
    if (file.textPages?.length) {
      selectReference({ documentKey: fileNameKey(file.name), page: file.textPages.find((page) => page.content)?.page ?? 1 });
      if (!window.matchMedia('(min-width: 1280px)').matches) setModal({ kind: 'references' });
    } else if (demo && file.id === sourceFile?.id) {
      selectCitation(0);
      setModal({ kind: 'source' });
    } else {
      setModal({ kind: 'file', file });
    }
  }

  function openApiSettings() {
    setApiError('');
    setApiDraft({ ...apiSettings });
    setModal({ kind: 'api' });
  }

  function saveBrowserApi(event) {
    event.preventDefault();
    try {
      setApiSettings(saveApiSettings(apiDraft));
      setModal(null);
      setAnnouncement('API 设置已保存');
    } catch (error) {
      setApiError(error.message);
    }
  }

  function startNote() {
    setNoteDraft(notes[subjectId] ?? '');
    setMenuOpen(false);
    setModal({ kind: 'note' });
  }

  function removeWeakPoint(id) {
    setWeakPoints((current) => current.filter((item) => item.id !== id));
    setAnnouncement('已移除薄弱点');
  }

  function toggleWeakPoint(sourceMessageId, text, quiz, selected) {
    const saved = subjectWeakPoints.find((item) => item.sourceMessageId === sourceMessageId);
    if (saved) {
      removeWeakPoint(saved.id);
      return;
    }
    const entry = makeWeakPoint(subjectId, sourceMessageId, text);
    if (!entry.summary) return;
    setWeakPoints((current) => [...current, entry]);
    setAnnouncement('已记录为薄弱点');
    if (localApi) {
      summarizeWeakPoint(apiSettings, { subject: subject.name, text, quiz, selected }).then((summary) => {
        if (summary) setWeakPoints((current) => current.map((item) => item.id === entry.id ? { ...item, summary } : item));
      }).catch(() => {});
    }
  }

  function addQuiz() {
    askQuestion('生成一道新的单选自测题', { forceQuiz: true, showUser: false });
  }

  function selectSourceReference(refId) {
    if (referenceMessage) selectLiveReference(referenceMessage.id, refId);
    else selectCitation(refId - 1);
  }

  function renderReference(inDrawer = false) {
    return (
      <>
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E9EFF8] pb-3 sm:gap-2.5">
          <BookOpen aria-hidden="true" size={21} className="shrink-0 text-[#2563EB]" />
          <h2 id={inDrawer ? 'zhixue-dialog-title' : undefined} className="whitespace-nowrap text-lg font-bold tracking-tight text-[#1E293B]">原文参考</h2>
          {openedPage ? (
            <select aria-label="原文页码" value={openedPage.page}
              onChange={(event) => {
                const page = Number(event.target.value);
                selectReference({ documentKey: fileNameKey(openedDocument.name), page });
              }}
              className="ml-auto rounded-lg border border-blue-100 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
              {openedDocument.textPages.map((page) => <option key={page.page} value={page.page}>第{page.page}页</option>)}
            </select>
          ) : <div role="group" aria-label="引用编号" className="ml-auto flex gap-1">
            {references.map((item) => (
              <button key={item.refId} type="button" aria-pressed={source.refId === item.refId}
                onClick={() => selectSourceReference(item.refId)}
                className={`rounded-md px-2 py-1 text-xs font-bold transition ${source.refId === item.refId ? 'bg-[#E6EFFF] text-[#1D55B4]' : 'text-slate-500 hover:bg-blue-50 hover:text-blue-700'}`}>
                [{item.refId}]
              </button>
            ))}
          </div>}
          {inDrawer && <button type="button" aria-label="关闭弹窗" title="关闭原文参考" onClick={closeDialog} className={iconButton}><X aria-hidden="true" size={20} /></button>}
        </div>
        <div aria-live="polite" className="mt-5">
          {source ? <div key={source.name + source.refId + source.page} className="overflow-hidden rounded-2xl border border-[#E2ECFB] motion-safe:animate-[zhixue-reveal_230ms_ease-out]">
            <div className="flex items-center gap-3 bg-[#EBF2FF] p-3.5">
              <FileBadge badge={source.badge} />
              <div className="min-w-0">
                <p title={source.name} className="truncate text-sm font-semibold text-[#1E293B]">{source.name}</p>
                <p className="mt-1 text-xs font-medium text-slate-500">第{source.page}页</p>
              </div>
            </div>
            <p className="whitespace-pre-wrap break-words bg-white p-4 text-sm leading-7 text-slate-700">
              {source.lead && <strong className="font-semibold text-[#1E293B]">{source.lead}</strong>}{source.excerpt || '此页没有可提取的文字。'}
            </p>
          </div> : <p className="text-sm leading-6 text-slate-500">含引用的回答会在这里显示原文。</p>}
        </div>
        {source && (
          <div className="mt-auto pt-6">
            {source.url ? (
              <a href={source.url + (source.badge === 'pdf' ? '#page=' + source.page : '')}
                target="_blank" rel="noreferrer" className={`${outlineButton} w-full`}>
                <ExternalLink aria-hidden="true" size={16} className="text-slate-500" /> {source.badge === 'pdf' ? '定位到原文' : '下载原文'}
              </a>
            ) : source.documentId ? (
              <p className="text-xs text-slate-500">原文件当前不可用，仍可查看保存的引用片段。</p>
            ) : (
              <button type="button" onClick={() => setModal({ kind: 'source' })} className={`${outlineButton} w-full`}>
                <ExternalLink aria-hidden="true" size={16} className="text-slate-500" /> 定位到原文
              </button>
            )}
          </div>
        )}
      </>
    );
  }

  const modalTitle = {
    source: source?.name,
    file: modal?.file?.name,
    history: '对话历史',
    'subject-create': '新建学科',
    'subject-rename': '重命名学科',
    'subject-delete': '删除学科',
    note: '学习笔记',
    api: 'API 设置',
    'weak-points': '薄弱点',
    references: '原文参考',
  }[modal?.kind];

  return (
    <div ref={shell} lang="zh-CN" className="zhixue-shell relative flex overflow-hidden bg-gradient-to-br from-[#EEF4FF] via-[#F7FAFF] to-[#FFFFFF] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)] text-[#1E293B] antialiased [font-family:Inter,'Segoe_UI','PingFang_SC','Microsoft_YaHei',sans-serif] selection:bg-blue-100">
      <style>{`
        @keyframes zhixue-reveal { from { opacity: .45; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes zhixue-sheet { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes zhixue-side { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>
      <input ref={fileInput} type="file" multiple hidden onChange={(event) => {
        const selected = event.currentTarget.files;
        if (selected.length) {
          if (navigationOpen) closeNavigation(true);
          addFiles(selected);
        }
        event.currentTarget.value = '';
      }} />
      <div role="status" className="sr-only">{announcement}</div>
      {toast && <div role="status" className="pointer-events-none fixed bottom-24 left-1/2 z-40 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-xl border border-blue-100 bg-white px-4 py-2.5 text-center text-sm text-slate-700 shadow-md">{toast.text}</div>}

      {navigationOpen && <button type="button" aria-label="关闭侧栏" onClick={() => closeNavigation(true)} className="absolute inset-0 z-20 bg-slate-900/20 md:hidden" />}
      <aside id="zhixue-navigation" aria-label="学习导航" onKeyDown={(event) => {
        if (event.key === 'Escape' && navigationOpen) closeNavigation(true);
      }} className={`absolute inset-y-0 left-0 z-30 flex w-64 max-w-[calc(100%-2rem)] shrink-0 flex-col border-r border-[#E3EDFD] bg-[#F2F7FF] p-5 max-md:overflow-y-auto max-md:overscroll-contain max-md:pb-[max(1.25rem,env(safe-area-inset-bottom))] max-md:pl-[max(1.25rem,env(safe-area-inset-left))] max-md:pt-[max(1.25rem,env(safe-area-inset-top))] motion-safe:transition-transform md:static md:z-auto md:translate-x-0 md:bg-blue-50/35 ${navigationOpen ? 'translate-x-0' : '-translate-x-full max-md:invisible'}`}>
        <div className="flex items-center gap-3 px-1 pt-2.5">
          <div className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-[13px] border border-white/55 bg-gradient-to-br from-[#70A6FB] via-[#4389F5] to-[#255DDA] text-white shadow-[0_5px_12px_rgba(37,99,235,0.23)]">
            <BookOpen aria-hidden="true" size={25} strokeWidth={1.75} className="relative z-10 fill-white/20 drop-shadow-sm" />
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1/2 bg-white/15" />
          </div>
          <div>
            <h1 className="text-[23px] font-bold leading-7 tracking-tight text-[#172541]">知学 AI</h1>
            <p className="mt-0.5 whitespace-nowrap text-xs leading-5 text-slate-500">你的专属学习助手</p>
          </div>
          <button ref={navigationClose} type="button" aria-label="收起学习导航" onClick={() => closeNavigation(true)} className={`${iconButton} -mr-2 ml-auto md:hidden`}><X aria-hidden="true" size={18} /></button>
        </div>

        <div ref={subjectPicker} className="relative mt-9" onKeyDown={(event) => {
          if (event.key === 'Escape' && subjectMenuOpen) {
            event.stopPropagation();
            setSubjectMenuOpen(false);
            subjectTrigger.current?.focus();
          }
        }}>
          <button ref={subjectTrigger} type="button" aria-label="切换学科" aria-expanded={subjectMenuOpen}
            aria-controls="zhixue-subject-picker" onClick={() => setSubjectMenuOpen(!subjectMenuOpen)}
            className="flex h-11 w-full items-center gap-2.5 rounded-xl border border-blue-100 bg-white/80 px-3.5 text-left text-sm font-semibold text-slate-700 outline-none transition hover:border-blue-300 focus-visible:ring-2 focus-visible:ring-blue-400">
            <Layers aria-hidden="true" size={18} className="shrink-0 text-[#3470CA]" />
            <span className="min-w-0 flex-1 truncate">{subject.name}</span>
            <ChevronDown aria-hidden="true" size={16} className={`shrink-0 text-slate-500 transition ${subjectMenuOpen ? 'rotate-180' : ''}`} />
          </button>
          {subjectMenuOpen && (
            <div id="zhixue-subject-picker" className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-blue-100 bg-white shadow-lg">
              <ul aria-label="学科列表" className="max-h-[min(13rem,32dvh)] space-y-1 overflow-y-auto p-1">
                {subjects.map((item) => (
                  <li key={item.id} className="group flex items-center gap-0.5 rounded-lg hover:bg-blue-50 focus-within:bg-blue-50">
                    <button type="button" aria-pressed={item.id === subjectId} onClick={() => switchSubject(item.id)}
                      className={`min-w-0 flex-1 truncate rounded-lg py-2 pl-2.5 text-left text-sm font-medium ${item.id === subjectId ? 'text-blue-700' : 'text-slate-700'}`}>
                      {item.name}
                    </button>
                    <div className="flex shrink-0 items-center opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100">
                      <button type="button" aria-label={'重命名学科：' + item.name} title="重命名学科" onClick={() => openSubjectEditor('subject-rename', item)}
                        className={`${iconButton} !size-8`}><PenLine aria-hidden="true" size={14} /></button>
                      <button type="button" aria-label={'删除学科：' + item.name} title={subjects.length === 1 ? '至少保留一个学科' : '删除学科'}
                        disabled={subjects.length === 1} onClick={() => openSubjectEditor('subject-delete', item)}
                        className={`${iconButton} !size-8 enabled:hover:bg-rose-50 enabled:hover:text-rose-700 disabled:opacity-30`}><Trash2 aria-hidden="true" size={14} /></button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="border-t border-blue-50 bg-white p-2">
                <button type="button" onClick={() => openSubjectEditor('subject-create')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700">
                  <Plus aria-hidden="true" size={16} /> 新建学科
                </button>
              </div>
            </div>
          )}
        </div>

        <button type="button" aria-haspopup="dialog" onClick={() => setModal({ kind: 'weak-points' })}
          className="mt-2.5 flex min-h-9 shrink-0 items-center gap-2 rounded-lg px-2 text-left text-xs font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700">
          <Bookmark aria-hidden="true" size={15} className="text-blue-600" /> 薄弱点
          <span className="ml-auto rounded-full bg-[#E5EEFF] px-2 py-0.5 font-semibold text-blue-700">{subjectWeakPoints.length}</span>
        </button>

        <nav aria-label="主要功能" className="mt-2 grid shrink-0 gap-1.5">
          {[{ id: 'chat', label: 'AI 对话', icon: MessageCircle }, { id: 'documents', label: '文档管理', icon: FileText }].map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-current={view === id ? 'page' : undefined} onClick={() => chooseView(id)}
              className={`flex h-11 items-center gap-3 rounded-xl px-3.5 text-left text-sm font-semibold transition ${view === id ? 'bg-gradient-to-r from-[#3B82F6] to-[#2563EB] text-white shadow-[0_5px_13px_rgba(37,99,235,0.24)]' : 'text-slate-600 hover:bg-white/80 hover:text-[#2563EB]'}`}>
              <Icon aria-hidden="true" size={18} /> {label}
            </button>
          ))}
        </nav>

        <section className="mt-5 min-h-0 flex-1 overflow-y-auto border-t border-[#E0EAF9] pt-5 max-md:min-h-20">
          <h2 className="px-1 text-sm font-semibold text-[#334155]">已上传资料 <span className="ml-0.5 font-medium text-slate-500">({files.length})</span></h2>
          {!files.length && !uploadState?.pending && <p className="mt-3 px-1 text-xs leading-5 text-slate-500">{live ? '暂无资料，可上传 PDF 或 DOCX。' : '暂无资料，可上传 PDF、Markdown 或 TXT。'}</p>}
          {documentErrors[subjectId] && <p role="alert" className="mt-3 px-1 text-xs leading-5 text-rose-700">{documentErrors[subjectId]}</p>}
          <ul className="mt-3 space-y-1">
            {files.map((file) => (
              <li key={file.id}>
                <button type="button" title={file.name} onClick={() => showFile(file)} className="flex w-full items-center gap-2.5 rounded-xl px-1.5 py-2 text-left text-sm text-slate-700 transition hover:bg-[#E7F0FF] hover:text-blue-700">
                  <FileBadge badge={file.badge} className="!size-7" />
                  <span className="truncate">{file.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {uploadState && <p role="status" className={`mt-2 max-h-24 overflow-y-auto px-1 text-xs leading-5 ${uploadState.failed ? 'text-rose-700' : 'text-slate-600'}`}>
          {uploadState.pending ? '正在解析并索引资料… ' + uploadState.pending + ' 份' : uploadState.message}
        </p>}
        <button type="button" onClick={openApiSettings} className={`${outlineButton} mt-4 w-full shrink-0`}>
          <Settings aria-hidden="true" size={17} /> API 设置
        </button>
        <button type="button" onClick={() => fileInput.current.click()} className={`${uploadButton} mt-2 w-full shrink-0`}>
          <Plus aria-hidden="true" size={19} /> 上传文件
        </button>
      </aside>

      <main className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col">
        <header className="mx-3 flex min-h-[56px] shrink-0 items-center gap-1 border-b border-[#E4EDF8] sm:mx-7 sm:min-h-[67px] sm:gap-2 lg:mx-8">
          <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2.5">
            <button ref={navigationTrigger} type="button" className={`${iconButton} md:hidden`} aria-label="打开侧栏" aria-expanded={navigationOpen} aria-controls="zhixue-navigation" onClick={() => setNavigationOpen(true)}><Menu aria-hidden="true" size={21} /></button>
            {view === 'chat' ? (
              <>
                <button type="button" aria-label="对话历史" title="对话历史" onClick={openHistory} className="flex min-h-9 min-w-9 shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium text-slate-500 transition hover:text-blue-700">
                  <Clock3 aria-hidden="true" size={17} /> <span aria-hidden="true" className="hidden min-[560px]:max-md:inline lg:inline">对话历史</span>
                </button>
                <ChevronRight aria-hidden="true" size={13} className="shrink-0 text-slate-400" />
                {headerRenaming ? renderConversationTitleEditor() : (
                  <>
                    <h2 className="min-w-0 text-sm font-bold sm:text-base">
                      <button type="button" title={conversation.title || newTitle} onClick={() => beginConversationRename(conversation, 'header')}
                        className="block min-h-9 w-full truncate rounded-md text-left hover:text-blue-700">{conversation.title || newTitle}</button>
                    </h2>
                    <button ref={titleTrigger} type="button" aria-label="重命名当前对话" title="重命名当前对话"
                      onClick={() => beginConversationRename(conversation, 'header')} className={iconButton}><PenLine aria-hidden="true" size={16} /></button>
                  </>
                )}
              </>
            ) : <h2 className="truncate text-base font-bold">文档管理</h2>}
          </div>
          <div className={`relative shrink-0 items-center gap-1 sm:gap-2 ${headerRenaming ? 'hidden sm:flex' : 'flex'}`}>
            <button type="button" aria-label="原文参考" aria-describedby="zhixue-reference-count" aria-haspopup="dialog" title="原文参考"
              className={`${iconButton} relative gap-1 min-[380px]:max-md:w-auto min-[380px]:max-md:pl-2 min-[380px]:max-md:pr-4 min-[900px]:w-auto min-[900px]:pl-2 min-[900px]:pr-4 xl:hidden`} onClick={() => setModal({ kind: 'references' })}>
              <BookOpen aria-hidden="true" size={19} />
              <span aria-hidden="true" className="hidden whitespace-nowrap text-xs font-medium min-[380px]:max-md:inline min-[900px]:inline">原文参考</span>
              <span aria-hidden="true" className="absolute right-0 top-0 grid min-w-3.5 place-items-center rounded-full bg-blue-100 px-0.5 text-[10px] font-bold leading-[14px] text-blue-700">{references.length}</span>
              <span id="zhixue-reference-count" className="sr-only">{references.length} 条引用</span>
            </button>
            <button type="button" aria-label="新建对话" title="新建对话" className={iconButton} onClick={() => startConversation()}><SquarePen aria-hidden="true" size={19} /></button>
            <button type="button" aria-label="更多操作" title="更多操作" aria-expanded={menuOpen} className={iconButton} onClick={() => setMenuOpen(!menuOpen)} onKeyDown={(event) => {
              if (event.key === 'Escape') setMenuOpen(false);
            }}><MoreHorizontal aria-hidden="true" size={23} /></button>
            {menuOpen && (
              <div className="absolute right-0 top-11 z-10 grid w-36 gap-1 rounded-xl border border-blue-100 bg-white p-1.5 shadow-lg" onKeyDown={(event) => {
                if (event.key === 'Escape') setMenuOpen(false);
              }}>
                <button type="button" className="rounded-lg px-3 py-2 text-left text-sm hover:bg-blue-50" onClick={openHistory}>对话历史</button>
                <button type="button" className="rounded-lg px-3 py-2 text-left text-sm hover:bg-blue-50" onClick={() => beginConversationRename(conversation, 'header')}>重命名当前对话</button>
                <button type="button" className="rounded-lg px-3 py-2 text-left text-sm hover:bg-blue-50" onClick={startNote}>编辑笔记</button>
                <button type="button" className="rounded-lg px-3 py-2 text-left text-sm hover:bg-blue-50" onClick={() => { setMenuOpen(false); chooseView(view === 'chat' ? 'documents' : 'chat'); }}>{view === 'chat' ? '文档管理' : 'AI 对话'}</button>
              </div>
            )}
          </div>
        </header>

        {(storageError || documentStorageError) && (
          <p role="alert" className="mx-3 mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 sm:mx-7">
            浏览器存储受限，部分记录或资料可能无法在重新打开后保留。
          </p>
        )}

        {view === 'chat' ? (
          <>
            <section ref={scrollArea} aria-label="对话消息" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div className="mx-auto max-w-3xl px-3 pb-6 pt-5 sm:px-7 sm:pt-10 lg:px-8">
                {!showSample && !thread.length && <p className="rounded-2xl border border-blue-100 bg-white p-5 text-sm leading-6 text-slate-600">{demo ? '输入消息开始对话。' : '可上传本学科的 ' + (live ? 'PDF 或 Word' : 'PDF') + ' 资料，或对已上传的资料提问。'}</p>}
                {!showSample && <button type="button" onClick={addQuiz} disabled={pending[conversationId]} className={`${outlineButton} my-3 disabled:opacity-50`}>
                  <Sparkles aria-hidden="true" size={16} /> 生成更多测试
                </button>}
                {showSample && <>
                <div className="flex items-start justify-end gap-2.5 sm:gap-3">
                  <p className="min-w-0 max-w-[86%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-md bg-[#DCE8FF]/80 px-3 py-3 text-[15px] font-medium leading-7 text-[#253858] sm:px-5">{subject.prompt}</p>
                  <Avatar user />
                </div>
                <div className="mt-6 flex items-start gap-2.5 sm:mt-8 sm:gap-3">
                  <Avatar />
                  <div className="min-w-0 flex-1">
                    <article className="rounded-2xl rounded-tl-md border border-[#E8EFFB] bg-white/95 p-3 shadow-[0_4px_24px_rgba(37,99,235,0.06)] sm:p-6">
                      <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
                        <Lightbulb aria-hidden="true" size={21} className="shrink-0 fill-amber-100 text-amber-600" /> {subject.heading}
                      </h2>
                      <ol className="mt-3.5 list-decimal space-y-2 pl-5 text-[15px] leading-7 text-slate-700 marker:font-medium marker:text-slate-500">
                        {subject.points.map((point, index) => (
                          <li key={point} className="pl-0.5">
                            {point}{' '}
                            <button type="button" aria-label={`查看引用 ${index + 1}`} aria-pressed={!referenceMessage && !openedPage && citation === index} onClick={() => selectCitation(index, true)}
                              className={`inline-flex rounded px-1.5 py-0.5 align-middle text-xs font-bold leading-4 text-[#2563EB] transition hover:bg-blue-200 ${citation === index ? 'bg-[#E3EEFF] ring-1 ring-inset ring-blue-200' : 'bg-[#EDF4FF]'}`}>[{index + 1}]</button>
                          </li>
                        ))}
                      </ol>
                      <div className="my-4 border-t border-[#E8EFF8] sm:my-5" />
                      <Quiz quiz={initialQuiz} selected={answers?.[quizKey]} onSelect={(index) => recordAnswer(quizKey, index)} />
                      {mode !== 'feynman' && <Followups items={demoFollowups(subject)} disabled={pending[conversationId]}
                        onSend={(question) => sendMessage(question, true)} />}
                    </article>
                    <div aria-label="快捷指令" className="mt-4 flex flex-wrap gap-2 sm:mt-5">
                      {[
                        { label: mode === 'coach' ? '拆解此题' : '解答此题', icon: CircleCheck, action: () => askQuestion(
                          (mode === 'coach' ? '请带我拆解这道题：' : '请讲解这道题：') + initialQuiz.question, { currentQuiz: initialQuiz, restart: true },
                        ) },
                        { label: '生成更多测试', icon: Sparkles, action: addQuiz },
                        { label: '错题标记', icon: Bookmark, action: () => toggleWeakPoint(initialMessageId, initialQuiz.question, initialQuiz, answers?.[quizKey]),
                          active: subjectWeakPoints.some((item) => item.sourceMessageId === initialMessageId) },
                      ].map(({ label, icon: Icon, action, active }) => (
                        <button key={label} type="button" onClick={action} aria-pressed={active} disabled={active === undefined && pending[conversationId]}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold shadow-sm transition disabled:opacity-50 sm:gap-2 sm:px-3.5 sm:text-sm ${active ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-[#E3ECFA] bg-white/95 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'}`}>
                          <Icon aria-hidden="true" size={16} className={`text-[#3470CA] ${active ? 'fill-blue-100' : ''}`} /> {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                </>}
                <div aria-live="polite" className="space-y-4">
                  {thread.map((message) => {
                    const content = message.user || message.error ? null : answerContent(message);
                    const active = subjectWeakPoints.some((item) => item.sourceMessageId === message.id);
                    return (
                      <div key={message.id} className={`flex items-start gap-3 ${showSample ? 'first:mt-5' : ''} ${message.user ? 'justify-end' : ''}`}>
                        {!message.user && <Avatar />}
                        <div className={`min-w-0 whitespace-pre-wrap break-words rounded-2xl px-3 text-[15px] leading-7 sm:px-5 ${message.references ? 'w-full' : 'max-w-[86%]'} ${message.user ? 'rounded-tr-md bg-[#DCE8FF]/80 py-3 text-[#253858]' : 'rounded-tl-md border border-[#E8EFFB] bg-white py-4 text-slate-700 shadow-sm'}`}>
                          {content ? <>
                            <RagAnswer message={message} content={content} onCitation={(id, refId) => selectLiveReference(id, refId, true)}
                              selected={answers?.[message.id]} onSelect={(index) => recordAnswer(message.id, index)} />
                            <Followups items={content.followups} disabled={pending[conversationId]} onSend={(question) => sendMessage(question, true)} />
                            <button type="button" aria-pressed={active} onClick={() => toggleWeakPoint(
                              message.id, content.quiz?.question ?? content.text, content.quiz, answers?.[message.id],
                            )} className={`mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs hover:bg-blue-50 ${active ? 'bg-blue-50 text-blue-700' : 'text-slate-500'}`}>
                              <Bookmark aria-hidden="true" size={14} className={active ? 'fill-blue-100' : ''} /> 错题标记
                            </button>
                          </> : message.error ? <span className="text-rose-700">{message.text}</span> : message.text}
                        </div>
                        {message.user && <Avatar user />}
                      </div>
                    );
                  })}
                  {pending[conversationId] && <p className="mt-4 text-sm text-slate-500">正在检索资料并生成回答…</p>}
                </div>
              </div>
            </section>

            <div className="zhixue-composer mx-auto w-full max-w-3xl shrink-0 px-3 pt-2 sm:px-7 lg:px-8">
              <div role="group" aria-label="学习模式" className="mb-2 flex items-center gap-1.5 overflow-x-auto overscroll-x-contain py-0.5">
                <span aria-hidden="true" className="shrink-0 pr-0.5 text-xs font-medium text-slate-500">学习模式</span>
                {Object.entries(tutorModes).map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={mode === id} onClick={() => updateConversation((item) => ({ ...item, mode: id }))}
                    className={`min-h-8 shrink-0 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold transition sm:px-3 ${mode === id ? 'border-blue-200 bg-[#E3EEFF] text-blue-800' : 'border-blue-100 bg-white/90 text-slate-600 hover:bg-blue-50 hover:text-blue-700'}`}>
                    {label}
                  </button>
                ))}
              </div>
              <form onSubmit={(event) => { event.preventDefault(); sendMessage(); }} onDragEnter={(event) => {
                if (!event.dataTransfer.types.includes('Files')) return;
                event.preventDefault();
                dragDepth.current += 1;
                setDragging(true);
              }} onDragOver={(event) => {
                if (event.dataTransfer.types.includes('Files')) event.preventDefault();
              }} onDragLeave={() => {
                dragDepth.current = Math.max(0, dragDepth.current - 1);
                if (!dragDepth.current) setDragging(false);
              }} onDrop={(event) => {
                event.preventDefault();
                dragDepth.current = 0;
                setDragging(false);
                addFiles(event.dataTransfer.files);
              }} className={`flex items-center gap-2 rounded-2xl border p-2 shadow-[0_4px_20px_rgba(37,99,235,0.08)] transition focus-within:border-blue-400 sm:gap-3 ${dragging ? 'border-blue-500 bg-blue-50' : 'border-[#C7DAFA] bg-white'}`}>
                <button type="button" aria-label="添加附件" title="添加附件" onClick={() => fileInput.current.click()} className={iconButton}><Paperclip aria-hidden="true" size={20} /></button>
                <span aria-hidden="true" className="h-5 w-px shrink-0 bg-[#E7EEF8]" />
                <input ref={messageInput} aria-label="输入消息" maxLength={demo ? undefined : 4000} value={draft} onChange={(event) => setConversationDraft(conversationId, event.target.value)} onKeyDown={(event) => {
                  if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault();
                }} placeholder="问 AI，或拖拽文件到这里..." className="min-w-0 flex-1 bg-transparent py-2 text-base text-slate-800 outline-none placeholder:text-slate-500" />
                <button type="submit" aria-label="发送消息" title="发送消息" disabled={!draft.trim() || pending[conversationId]} className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#4C91FA] to-[#2563EB] text-white shadow-[0_3px_8px_rgba(37,99,235,0.25)] transition enabled:hover:brightness-110 disabled:cursor-default">
                  <Send aria-hidden="true" size={17} className="-translate-x-px translate-y-px" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <section aria-label="文档管理" className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto max-w-3xl px-4 py-7 sm:px-7 sm:py-10 lg:px-8">
              <div className="rounded-2xl border border-blue-50 bg-white/95 p-4 shadow-[0_4px_24px_rgba(37,99,235,0.06)] sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-blue-50 pb-4">
                  <h3 className="font-semibold">{subject.name} · {files.length} 份资料</h3>
                  <button type="button" onClick={() => fileInput.current.click()} className={uploadButton}><Plus aria-hidden="true" size={16} /> 上传文件</button>
                </div>
                <ul className="divide-y divide-slate-100">
                  {files.map((file) => (
                    <li key={file.id}>
                      <button type="button" onClick={() => showFile(file)} className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left text-sm transition hover:bg-blue-50">
                        <FileBadge badge={file.badge} />
                        <span className="min-w-0 flex-1 break-words">{file.name}</span>
                        {file.pages ? <span className="shrink-0 text-xs text-slate-500">{file.pages} 页</span>
                          : file.url && <span className="shrink-0 text-xs text-slate-500">本地文件</span>}
                        <ChevronRight aria-hidden="true" size={17} className="shrink-0 text-slate-400" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}
      </main>

      <aside aria-label="原文参考" className="m-4 ml-0 hidden w-80 shrink-0 flex-col overflow-y-auto rounded-3xl border border-[#E8F0FC] bg-white/95 p-5 shadow-[0_4px_24px_rgba(37,99,235,0.06)] xl:flex">
        {renderReference()}
      </aside>

      <dialog ref={dialog} aria-labelledby="zhixue-dialog-title" onCancel={(event) => { event.preventDefault(); closeDialog(); }} onClick={(event) => {
        if (!referenceDrawer || event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) closeDialog();
      }} className={`overflow-y-auto overscroll-contain border border-blue-100 bg-white text-[#1E293B] shadow-xl backdrop:bg-slate-900/30 ${referenceDrawer
        ? 'fixed inset-x-0 bottom-0 top-auto m-0 max-h-[min(82dvh,var(--zhixue-viewport-height,100dvh))] w-full max-w-none rounded-t-3xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] motion-safe:animate-[zhixue-sheet_200ms_ease-out] md:inset-y-0 md:left-auto md:right-0 md:h-full md:max-h-[100dvh] md:w-96 md:rounded-l-3xl md:rounded-tr-none md:p-5 md:motion-safe:animate-[zhixue-side_200ms_ease-out]'
        : 'm-auto max-h-[min(85dvh,calc(var(--zhixue-viewport-height,100dvh)-1rem))] w-[calc(100%-2rem)] max-w-lg rounded-3xl p-5 sm:p-6'}`}>
        {modal && (
          <>
            {referenceDrawer ? renderReference(true) : (
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 id="zhixue-dialog-title" className="min-w-0 break-words text-lg font-bold">{modalTitle}</h2>
                <button type="button" aria-label="关闭弹窗" className={`${iconButton} ml-auto`} onClick={closeDialog}><X aria-hidden="true" size={20} /></button>
              </div>
            )}
            {modal.kind === 'source' && (
              <>
                <p className="text-sm font-medium text-slate-500">示例原文 · 第{source.page}页</p>
                <div className="mt-3 rounded-xl border border-blue-100 bg-[#F7FAFF] p-4 text-[15px] leading-7">
                  <p><strong>{source.lead}</strong>{source.excerpt}</p>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  {references.map((item) => (
                    <button key={item.refId} type="button" aria-pressed={source.refId === item.refId} onClick={() => selectSourceReference(item.refId)}
                      className={`rounded-lg px-3 py-2 text-sm font-medium ${source.refId === item.refId ? 'bg-blue-100 text-blue-800' : 'bg-slate-50 text-slate-600 hover:bg-blue-50'}`}>第{item.page}页</button>
                  ))}
                </div>
              </>
            )}
            {modal.kind === 'file' && (
              modal.file.url ? (
                <div className="flex flex-wrap gap-3">
                  <a className={outlineButton} href={modal.file.url} target="_blank" rel="noreferrer">打开文件 <ArrowUpRight aria-hidden="true" size={15} /></a>
                  <a className={outlineButton} href={modal.file.url + (live ? '?download=true' : '')} download={modal.file.name}>下载文件</a>
                </div>
              ) : <p className="text-sm leading-6 text-slate-600">这是用于展示文件列表的示例资料。</p>
            )}
            {modal.kind === 'weak-points' && (
              <div>
                <p className="mb-3 text-sm font-medium text-slate-500">{subject.name} · {subjectWeakPoints.length} 条</p>
                {subjectWeakPoints.length ? (
                  <ul className="space-y-2">
                    {subjectWeakPoints.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 pl-3 pr-1.5">
                        <span className="min-w-0 break-words py-2 text-sm text-slate-700">{item.summary}</span>
                        <button type="button" aria-label={'删除薄弱点：' + item.summary} title="删除薄弱点" onClick={() => removeWeakPoint(item.id)}
                          className={`${iconButton} hover:bg-rose-50 hover:text-rose-700`}><Trash2 aria-hidden="true" size={16} /></button>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm leading-6 text-slate-600">暂无记录。可在回答或自测题下方选择「错题标记」。</p>}
              </div>
            )}
            {modal.kind === 'history' && (
              <div>
                <div role="group" aria-label="历史范围" className="mb-3 flex gap-2">
                  {[['subject', '当前学科'], ['all', '全部学科']].map(([scope, label]) => (
                    <button key={scope} type="button" aria-pressed={historyScope === scope} onClick={() => { setHistoryScope(scope); setRename(null); }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium ${historyScope === scope ? 'bg-blue-100 text-blue-800' : 'bg-slate-50 text-slate-600 hover:bg-blue-50'}`}>{label}</button>
                  ))}
                </div>
                <ul className="space-y-2">
                  {historyItems.map((item) => (
                    <li key={item.id} className="flex items-center gap-1 rounded-xl border border-blue-100 pr-2 transition hover:bg-blue-50">
                      {rename?.surface === 'history' && rename.id === item.id ? (
                        <div className="flex min-w-0 flex-1 p-2">{renderConversationTitleEditor()}</div>
                      ) : (
                        <>
                          <button type="button" aria-current={item.id === conversationId ? 'true' : undefined} onClick={() => activateConversation(item.id)}
                            className="min-w-0 flex-1 rounded-xl p-3 text-left">
                            <span className="block truncate text-sm font-semibold">{item.title || newTitle}</span>
                            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                              <span>{subjects.find((entry) => entry.id === item.subjectId).name}</span>
                              <time dateTime={new Date(item.updatedAt).toISOString()}>{historyTime.format(item.updatedAt)}</time>
                            </span>
                          </button>
                          <button ref={(element) => {
                            if (element) historyRenameTriggers.current.set(item.id, element);
                            else historyRenameTriggers.current.delete(item.id);
                          }} type="button" aria-label={'重命名对话：' + (item.title || newTitle)} title="重命名对话"
                            onClick={() => beginConversationRename(item, 'history')} className={iconButton}><PenLine aria-hidden="true" size={16} /></button>
                        </>
                      )}
                      <button type="button" aria-label={'删除对话：' + (item.title || newTitle)} title="删除对话"
                        className={`${iconButton} hover:bg-rose-50 hover:text-rose-700`} onClick={() => deleteConversation(item.id)}>
                        <Trash2 aria-hidden="true" size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {['subject-create', 'subject-rename'].includes(modal.kind) && (
              <form onSubmit={saveSubject} className="space-y-4">
                <label className="block text-sm font-semibold text-slate-700">
                  学科名称
                  <input autoFocus value={subjectDraft} maxLength={40} placeholder="例如：操作系统"
                    onChange={(event) => { setSubjectDraft(event.target.value); setSubjectError(''); }}
                    className="mt-1.5 block w-full rounded-xl border border-blue-100 bg-[#F7FAFF] px-3 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-400" />
                </label>
                {subjectError && <p role="alert" className="text-sm text-rose-700">{subjectError}</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setModal(null)} className={outlineButton}>取消</button>
                  <button type="submit" className={uploadButton}>{modal.kind === 'subject-create' ? '创建学科' : '保存名称'}</button>
                </div>
              </form>
            )}
            {modal.kind === 'subject-delete' && (
              <div className="space-y-4">
                <p className="break-words text-sm leading-6 text-slate-700">确定删除「{modal.subject.name}」吗？此学科在本浏览器中的文档和对话将一并清除。</p>
                {live && <p className="text-xs leading-5 text-slate-500">已同步到后端的资料仍保存在服务器上。</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setModal(null)} className={outlineButton}>取消</button>
                  <button type="button" onClick={confirmSubjectRemoval} className="rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800">确认删除</button>
                </div>
              </div>
            )}
            {modal.kind === 'note' && (
              <form onSubmit={(event) => {
                event.preventDefault();
                setNotes((current) => ({ ...current, [subjectId]: noteDraft }));
                setAnnouncement('笔记已保存');
                setModal(null);
              }}>
                <textarea aria-label="笔记内容" value={noteDraft} onChange={(event) => setNoteDraft(event.target.value)} placeholder="记录这一章的重点…" rows={6}
                  className="w-full rounded-xl border border-blue-100 bg-[#F7FAFF] p-3 text-[15px] leading-7 outline-none focus:border-blue-400" />
                <div className="mt-3 flex justify-end"><button type="submit" className={uploadButton}>保存笔记</button></div>
              </form>
            )}
            {modal.kind === 'api' && (
              <form onSubmit={saveBrowserApi} className="space-y-4">
                <p className="text-sm leading-6 text-slate-600">密钥保存在当前浏览器。发送问题时，匹配的资料片段会发送到你填写的模型服务。</p>
                {[
                  { key: 'baseUrl', label: 'Base URL', placeholder: 'https://api.deepseek.com/v1', type: 'url' },
                  { key: 'apiKey', label: 'API Key', placeholder: '粘贴模型服务的密钥', type: 'password' },
                  { key: 'model', label: '模型名称', placeholder: 'deepseek-chat 或 qwen-plus', type: 'text' },
                ].map(({ key, label, type, placeholder }) => (
                  <label key={key} className="block text-sm font-semibold text-slate-700">
                    {label}
                    <input type={type} autoComplete="off" spellCheck={false} value={apiDraft[key]} placeholder={placeholder}
                      onChange={(event) => setApiDraft((current) => ({ ...current, [key]: event.target.value }))}
                      className="mt-1.5 block w-full rounded-xl border border-blue-100 bg-[#F7FAFF] px-3 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-blue-400" />
                  </label>
                ))}
                {apiError && <p role="alert" className="text-sm text-rose-700">{apiError}</p>}
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" className={outlineButton} onClick={() => setApiDraft((current) => ({ ...current, apiKey: '' }))}>清空密钥</button>
                  <button type="submit" className={uploadButton}>保存设置</button>
                </div>
              </form>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
