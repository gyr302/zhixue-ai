import React, { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import {
  ArrowUpRight, BookOpen, Bookmark, Check, ChevronDown, ChevronRight, CircleCheck,
  Clock3, ExternalLink, FileText, Layers, Lightbulb, Menu, MessageCircle,
  MoreHorizontal, Paperclip, PenLine, Plus, Send, Sparkles, SquarePen, UserRound, X,
} from 'lucide-react';

const subjects = [
  {
    id: 'structures',
    name: '数据结构与算法',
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
    name: '计算机网络',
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
    ],
    reply: '复习 TCP 时，可以把连接建立与可靠传输分开记忆：前者关注三次握手，后者关注序号、确认与重传。',
  },
];

const iconButton = 'inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500';
const outlineButton = 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-400 hover:bg-blue-50/60 hover:text-blue-700';
const uploadButton = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#DCE8FF] px-4 py-3 text-sm font-semibold text-[#2563EB] transition hover:bg-[#D0E0FF]';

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

function splitRagQuiz(markdown) {
  const section = /(?:^|\n)### 自测题[ \t]*\r?\n/.exec(markdown);
  if (!section) return { text: markdown };
  const lines = markdown.slice(section.index + section[0].length).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const correctLetter = /^答案[：:]\s*([A-D])$/.exec(lines.at(-1))?.[1];
  const optionStart = lines.findIndex((line) => /^A\.\s+/.test(line));
  if (!correctLetter || optionStart < 1) return { text: markdown };
  const options = lines.slice(optionStart, -1).map((line, index) => {
    const prefix = String.fromCharCode(65 + index) + '. ';
    return line.startsWith(prefix) ? line.slice(prefix.length).trim() : '';
  });
  const correct = correctLetter.charCodeAt(0) - 65;
  if (options.length < 2 || options.length > 4 || options.some((option) => !option) || correct >= options.length) {
    return { text: markdown };
  }
  return {
    text: markdown.slice(0, section.index).trim(),
    quiz: { question: lines.slice(0, optionStart).join('\n'), options, correct },
  };
}

function RagMarkdown({ text, message, onCitation }) {
  return (
    <div className="space-y-2 whitespace-normal break-words [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:whitespace-pre-line [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-50 [&_pre]:p-3 [&_ul]:list-disc [&_ul]:pl-5">
      <Markdown remarkPlugins={[citationLinks]} components={{
        a({ href, children }) {
          const refId = Number(href?.match(/^#zhixue-ref-(\d+)$/)?.[1]);
          return message.references.some((item) => item.refId === refId) ? (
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

function RagAnswer({ message, onCitation, selected, onSelect }) {
  const { text, quiz } = splitRagQuiz(message.text);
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
  const live = Boolean(apiBaseUrl?.trim());
  const endpoint = apiBaseUrl?.trim().replace(/\/+$/, '') ?? '';
  const [subjectId, setSubjectId] = useState(subjects[0].id);
  const [view, setView] = useState('chat');
  const [citation, setCitation] = useState(0);
  const [uploads, setUploads] = useState({});
  const [threads, setThreads] = useState({});
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [notes, setNotes] = useState({});
  const [draft, setDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [dragging, setDragging] = useState(false);
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const [documents, setDocuments] = useState({});
  const [documentErrors, setDocumentErrors] = useState({});
  const [reloadDocuments, setReloadDocuments] = useState(0);
  const [uploadStates, setUploadStates] = useState({});
  const [pending, setPending] = useState({});
  const [selections, setSelections] = useState({});
  const fileInput = useRef(null);
  const scrollArea = useRef(null);
  const dialog = useRef(null);
  const objectUrls = useRef([]);
  const nextId = useRef(0);
  const dragDepth = useRef(0);
  const scrollOnUpdate = useRef(null);
  const requests = useRef(new Set());

  const subject = subjects.find((item) => item.id === subjectId);
  const files = live ? documents[subjectId] ?? [] : [...subject.files, ...(uploads[subjectId] ?? [])];
  const thread = threads[subjectId] ?? [];
  const sourceFile = subject.files[0];
  const latestAnswer = thread.findLast((message) => message.references);
  const selection = selections[subjectId];
  const referenceMessage = selection ? thread.find((message) => message.id === selection.messageId) : latestAnswer;
  const references = live ? referenceMessage?.references ?? [] : subject.sources.map((item, index) => ({
    ...item, refId: index + 1, name: sourceFile.name, badge: sourceFile.badge,
  }));
  const source = references.find((item) => item.refId === (live ? selection?.refId : citation + 1)) ?? references[0];
  const uploadState = uploadStates[subjectId];
  const initialQuiz = subject.quizzes[0];
  const quizKey = `${subjectId}-initial`;

  useEffect(() => {
    if (scrollOnUpdate.current !== subjectId || view !== 'chat' || !scrollArea.current) return;
    scrollOnUpdate.current = null;
    scrollArea.current.scrollTo({
      top: scrollArea.current.scrollHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [subjectId, thread.length, view, pending[subjectId]]);

  useEffect(() => {
    if (!live) return;
    const controller = new AbortController();
    const search = new URLSearchParams({ subject: subject.name });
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
  }, [endpoint, live, reloadDocuments, subjectId, subject.name]);

  useEffect(() => {
    const element = dialog.current;
    if (modal && !element.open) element.showModal();
    if (!modal && element.open) element.close();
  }, [modal]);

  useEffect(() => () => {
    for (const url of objectUrls.current) URL.revokeObjectURL(url);
  }, []);

  function switchSubject(id) {
    if (id !== subjectId) {
      setSubjectId(id);
      setCitation(0);
      setDraft('');
      if (scrollArea.current) scrollArea.current.scrollTop = 0;
    }
    setView('chat');
    setNavigationOpen(false);
  }

  function chooseView(nextView) {
    setView(nextView);
    setNavigationOpen(false);
  }

  function appendMessages(...messages) {
    const batch = messages.map((message) => ({ ...message, id: ++nextId.current }));
    scrollOnUpdate.current = subjectId;
    setThreads((current) => ({
      ...current,
      [subjectId]: [...(current[subjectId] ?? []), ...batch],
    }));
  }

  async function sendMessage() {
    const text = draft.trim();
    if (!text) return;
    if (!live) {
      appendMessages({ user: true, text }, { text: subject.reply });
      setDraft('');
      return;
    }
    if (requests.current.has(subjectId)) return;
    requests.current.add(subjectId);
    setPending((current) => ({ ...current, [subjectId]: true }));
    appendMessages({ user: true, text });
    setDraft('');
    try {
      const result = await ragRequest(endpoint, '/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: subject.name, question: text }),
      });
      setSelections((current) => ({ ...current, [subjectId]: null }));
      appendMessages({
        text: result.answer,
        references: result.references.map((item) => ({
          refId: item.ref_id, name: item.doc_name, page: item.page, excerpt: item.snippet,
          url: endpoint + item.source_url, badge: /\.pdf$/i.test(item.doc_name) ? 'pdf' : 'word',
        })),
      });
    } catch (error) {
      appendMessages({ error: true, text: error.message });
    } finally {
      requests.current.delete(subjectId);
      setPending((current) => ({ ...current, [subjectId]: false }));
    }
  }

  async function addFiles(list) {
    if (!list?.length) return;
    const selected = Array.from(list);
    if (live) {
      setUploadStates((current) => ({
        ...current, [subjectId]: { pending: (current[subjectId]?.pending ?? 0) + selected.length, message: '' },
      }));
      const errors = [];
      let indexed = 0;
      let partial = 0;
      for (const file of selected) {
        const body = new FormData();
        body.set('file', file);
        body.set('subject', subject.name);
        try {
          const result = await ragRequest(endpoint, '/api/documents/upload', { method: 'POST', body });
          indexed += 1;
          if (result.status === 'partial') partial += 1;
        } catch (error) {
          errors.push(file.name + '：' + error.message);
        }
      }
      const summary = indexed ? '已入库 ' + indexed + ' 份资料' + (partial ? '，其中 ' + partial + ' 份含无文字页面' : '') : '';
      const message = [summary, ...errors].filter(Boolean).join('。');
      setUploadStates((current) => ({
        ...current, [subjectId]: { pending: current[subjectId].pending - selected.length, message, failed: errors.length > 0 },
      }));
      if (indexed) setReloadDocuments((current) => current + 1);
      return;
    }
    const additions = selected.map((file) => {
      const url = URL.createObjectURL(file);
      objectUrls.current.push(url);
      const badge = /\.pdf$/i.test(file.name) ? 'pdf' : /\.docx?$/i.test(file.name) ? 'word' : 'file';
      return { id: `upload-${++nextId.current}`, name: file.name, badge, url };
    });
    setUploads((current) => ({
      ...current,
      [subjectId]: [...(current[subjectId] ?? []), ...additions],
    }));
    setAnnouncement(`已添加 ${additions.length} 个文件`);
  }

  function selectCitation(index, fromChat = false) {
    setCitation(index);
    if (fromChat && !window.matchMedia('(min-width: 1280px)').matches) {
      setModal({ kind: 'references' });
    }
  }

  function selectLiveReference(messageId, refId, fromChat = false) {
    setSelections((current) => ({ ...current, [subjectId]: { messageId, refId } }));
    if (fromChat && !window.matchMedia('(min-width: 1280px)').matches) {
      setModal({ kind: 'references' });
    }
  }

  function showFile(file) {
    setModal(!live && file.id === sourceFile.id ? { kind: 'source' } : { kind: 'file', file });
  }

  function startNote() {
    setNoteDraft(notes[subjectId] ?? '');
    setMenuOpen(false);
    setModal({ kind: 'note' });
  }

  function markQuestion() {
    if (marked[quizKey]) return;
    setMarked((current) => ({ ...current, [quizKey]: true }));
    appendMessages({ text: `这道题已标记为错题。复习提示：${initialQuiz.explanation}` });
  }

  function addQuiz() {
    const count = thread.filter((message) => message.quiz).length;
    const quiz = subject.quizzes[1 + count % (subject.quizzes.length - 1)];
    appendMessages({ quiz });
  }

  function renderReference() {
    return (
      <>
        <div className="flex items-center gap-2.5 border-b border-[#E9EFF8] pb-4">
          <BookOpen aria-hidden="true" size={21} className="shrink-0 text-[#2563EB]" />
          <h2 className="whitespace-nowrap text-lg font-bold tracking-tight text-[#1E293B]">原文参考</h2>
          <div role="group" aria-label="引用编号" className="ml-auto flex gap-1">
            {references.map((item) => (
              <button key={item.refId} type="button" aria-pressed={source.refId === item.refId}
                onClick={() => live ? selectLiveReference(referenceMessage.id, item.refId) : selectCitation(item.refId - 1)}
                className={`rounded-md px-2 py-1 text-xs font-bold transition ${source.refId === item.refId ? 'bg-[#E6EFFF] text-[#1D55B4]' : 'text-slate-500 hover:bg-blue-50 hover:text-blue-700'}`}>
                [{item.refId}]
              </button>
            ))}
          </div>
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
              {source.lead && <strong className="font-semibold text-[#1E293B]">{source.lead}</strong>}{source.excerpt}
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
    note: '学习笔记',
    references: '原文参考',
  }[modal?.kind];

  return (
    <div lang="zh-CN" className="flex h-screen h-[100dvh] overflow-hidden bg-gradient-to-br from-[#EEF4FF] via-[#F7FAFF] to-[#FFFFFF] text-[#1E293B] antialiased [font-family:Inter,'Segoe_UI','PingFang_SC','Microsoft_YaHei',sans-serif] selection:bg-blue-100">
      <style>{'@keyframes zhixue-reveal { from { opacity: .45; transform: translateY(3px); } to { opacity: 1; transform: translateY(0); } }'}</style>
      <input ref={fileInput} type="file" accept={live ? '.pdf,.docx' : undefined} multiple hidden onChange={(event) => {
        addFiles(event.currentTarget.files);
        event.currentTarget.value = '';
      }} />
      <div role="status" className="sr-only">{announcement}</div>

      {navigationOpen && <button type="button" aria-label="关闭侧栏" onClick={() => setNavigationOpen(false)} className="fixed inset-0 z-20 bg-slate-900/20 md:hidden" />}
      <aside aria-label="学习导航" className={`fixed inset-y-0 left-0 z-30 flex w-64 shrink-0 flex-col border-r border-[#E3EDFD] bg-[#F2F7FF] p-5 transition-transform md:static md:z-auto md:translate-x-0 md:bg-blue-50/35 ${navigationOpen ? 'translate-x-0' : '-translate-x-full max-md:invisible'}`}>
        <div className="flex items-center gap-3 px-1 pt-2.5">
          <div className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-[13px] border border-white/55 bg-gradient-to-br from-[#70A6FB] via-[#4389F5] to-[#255DDA] text-white shadow-[0_5px_12px_rgba(37,99,235,0.23)]">
            <BookOpen aria-hidden="true" size={25} strokeWidth={1.75} className="relative z-10 fill-white/20 drop-shadow-sm" />
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1/2 bg-white/15" />
          </div>
          <div>
            <h1 className="text-[23px] font-bold leading-7 tracking-tight text-[#172541]">知学 AI</h1>
            <p className="mt-0.5 whitespace-nowrap text-xs leading-5 text-slate-500">你的专属学习助手</p>
          </div>
        </div>

        <label className="relative mt-9 block">
          <Layers aria-hidden="true" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#3470CA]" />
          <select aria-label="切换学科" value={subjectId} onChange={(event) => switchSubject(event.target.value)}
            className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-blue-100 bg-white/80 pl-10 pr-8 text-sm font-semibold text-slate-700 outline-none transition hover:border-blue-300 focus-visible:ring-2 focus-visible:ring-blue-400">
            {subjects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <ChevronDown aria-hidden="true" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
        </label>

        <nav aria-label="主要功能" className="mt-5 grid gap-1.5">
          {[{ id: 'chat', label: 'AI 对话', icon: MessageCircle }, { id: 'documents', label: '文档管理', icon: FileText }].map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-current={view === id ? 'page' : undefined} onClick={() => chooseView(id)}
              className={`flex h-11 items-center gap-3 rounded-xl px-3.5 text-left text-sm font-semibold transition ${view === id ? 'bg-gradient-to-r from-[#3B82F6] to-[#2563EB] text-white shadow-[0_5px_13px_rgba(37,99,235,0.24)]' : 'text-slate-600 hover:bg-white/80 hover:text-[#2563EB]'}`}>
              <Icon aria-hidden="true" size={18} /> {label}
            </button>
          ))}
        </nav>

        <section className="mt-5 min-h-0 flex-1 overflow-y-auto border-t border-[#E0EAF9] pt-5">
          <h2 className="px-1 text-sm font-semibold text-[#334155]">已上传资料 <span className="ml-0.5 font-medium text-slate-500">({files.length})</span></h2>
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
        <button type="button" onClick={() => fileInput.current.click()} className={`${uploadButton} mt-5 w-full`}>
          <Plus aria-hidden="true" size={19} /> 上传文件
        </button>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="mx-4 flex min-h-[67px] shrink-0 items-center justify-between gap-2 border-b border-[#E4EDF8] sm:mx-7 lg:mx-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button type="button" className={`${iconButton} md:hidden`} aria-label="打开侧栏" aria-expanded={navigationOpen} onClick={() => setNavigationOpen(true)}><Menu aria-hidden="true" size={21} /></button>
            {view === 'chat' ? (
              <>
                <button type="button" onClick={() => setModal({ kind: 'history' })} className="flex shrink-0 items-center gap-2 rounded-md text-sm font-medium text-slate-500 transition hover:text-blue-700">
                  <Clock3 aria-hidden="true" size={17} /> <span className="hidden min-[400px]:inline">对话历史</span><span className="sr-only min-[400px]:hidden">对话历史</span>
                </button>
                <ChevronRight aria-hidden="true" size={15} className="shrink-0 text-slate-400" />
                <h2 className="truncate text-sm font-bold sm:text-base">{subject.chapter}</h2>
              </>
            ) : <h2 className="truncate text-base font-bold">文档管理</h2>}
          </div>
          <div className="relative flex shrink-0 items-center gap-1 sm:gap-2">
            <button type="button" aria-label="原文参考" title="原文参考" className={`${iconButton} xl:hidden`} onClick={() => setModal({ kind: 'references' })}><BookOpen aria-hidden="true" size={19} /></button>
            <button type="button" aria-label="编辑笔记" title="编辑笔记" className={iconButton} onClick={startNote}><SquarePen aria-hidden="true" size={19} /></button>
            <button type="button" aria-label="更多操作" title="更多操作" aria-expanded={menuOpen} className={iconButton} onClick={() => setMenuOpen(!menuOpen)} onKeyDown={(event) => {
              if (event.key === 'Escape') setMenuOpen(false);
            }}><MoreHorizontal aria-hidden="true" size={23} /></button>
            {menuOpen && (
              <div className="absolute right-0 top-11 z-10 grid w-36 gap-1 rounded-xl border border-blue-100 bg-white p-1.5 shadow-lg" onKeyDown={(event) => {
                if (event.key === 'Escape') setMenuOpen(false);
              }}>
                <button type="button" className="rounded-lg px-3 py-2 text-left text-sm hover:bg-blue-50" onClick={() => { setMenuOpen(false); setModal({ kind: 'history' }); }}>对话历史</button>
                <button type="button" className="rounded-lg px-3 py-2 text-left text-sm hover:bg-blue-50" onClick={startNote}>编辑笔记</button>
                <button type="button" className="rounded-lg px-3 py-2 text-left text-sm hover:bg-blue-50" onClick={() => { setMenuOpen(false); chooseView(view === 'chat' ? 'documents' : 'chat'); }}>{view === 'chat' ? '文档管理' : 'AI 对话'}</button>
              </div>
            )}
          </div>
        </header>

        {view === 'chat' ? (
          <>
            <section ref={scrollArea} aria-label="对话消息" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div className="mx-auto max-w-3xl px-4 pb-6 pt-7 sm:px-7 sm:pt-10 lg:px-8">
                {live && !thread.length && <p className="rounded-2xl border border-blue-100 bg-white p-5 text-sm leading-6 text-slate-600">上传本学科的 PDF 或 Word 资料后，即可向 AI 提问。</p>}
                {!live && <>
                <div className="flex items-start justify-end gap-2.5 sm:gap-3">
                  <p className="max-w-[86%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-md bg-[#DCE8FF]/80 px-4 py-3 text-[15px] font-medium leading-7 text-[#253858] sm:px-5">{subject.prompt}</p>
                  <Avatar user />
                </div>
                <div className="mt-6 flex items-start gap-2.5 sm:mt-8 sm:gap-3">
                  <Avatar />
                  <div className="min-w-0 flex-1">
                    <article className="rounded-2xl rounded-tl-md border border-[#E8EFFB] bg-white/95 p-4 shadow-[0_4px_24px_rgba(37,99,235,0.06)] sm:p-6">
                      <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
                        <Lightbulb aria-hidden="true" size={21} className="shrink-0 fill-amber-100 text-amber-600" /> {subject.heading}
                      </h2>
                      <ol className="mt-3.5 list-decimal space-y-2 pl-5 text-[15px] leading-7 text-slate-700 marker:font-medium marker:text-slate-500">
                        {subject.points.map((point, index) => (
                          <li key={point} className="pl-0.5">
                            {point}{' '}
                            <button type="button" aria-label={`查看引用 ${index + 1}`} aria-pressed={citation === index} onClick={() => selectCitation(index, true)}
                              className={`inline-flex rounded px-1.5 py-0.5 align-middle text-xs font-bold leading-4 text-[#2563EB] transition hover:bg-blue-200 ${citation === index ? 'bg-[#E3EEFF] ring-1 ring-inset ring-blue-200' : 'bg-[#EDF4FF]'}`}>[{index + 1}]</button>
                          </li>
                        ))}
                      </ol>
                      <div className="my-4 border-t border-[#E8EFF8] sm:my-5" />
                      <Quiz quiz={initialQuiz} selected={answers[quizKey]} onSelect={(index) => setAnswers((current) => ({ ...current, [quizKey]: index }))} />
                    </article>
                    <div aria-label="快捷指令" className="mt-4 flex flex-wrap gap-2 sm:mt-5">
                      {[
                        { label: '解答此题', icon: CircleCheck, action: () => appendMessages({ text: initialQuiz.explanation }) },
                        { label: '生成更多测试', icon: Sparkles, action: addQuiz },
                        { label: marked[quizKey] ? '已标记错题' : '错题标记', icon: Bookmark, action: markQuestion, active: marked[quizKey] ?? false },
                      ].map(({ label, icon: Icon, action, active }) => (
                        <button key={label} type="button" onClick={action} aria-pressed={active} disabled={active}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold shadow-sm transition sm:gap-2 sm:px-3.5 sm:text-sm ${active ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-[#E3ECFA] bg-white/95 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'}`}>
                          <Icon aria-hidden="true" size={16} className={`text-[#3470CA] ${active ? 'fill-blue-100' : ''}`} /> {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                </>}
                <div aria-live="polite" className="space-y-4">
                  {thread.map((message) => (
                    <div key={message.id} className={`flex items-start gap-3 ${live ? '' : 'first:mt-5'} ${message.user ? 'justify-end' : ''}`}>
                      {!message.user && <Avatar />}
                      <div className={`min-w-0 whitespace-pre-wrap break-words rounded-2xl text-[15px] leading-7 ${message.references ? 'w-full' : 'max-w-[86%]'} ${message.user ? 'rounded-tr-md bg-[#DCE8FF]/80 px-5 py-3 text-[#253858]' : 'rounded-tl-md border border-[#E8EFFB] bg-white px-5 py-4 text-slate-700 shadow-sm'}`}>
                        {message.quiz ? <Quiz quiz={message.quiz} selected={answers[message.id]} onSelect={(index) => setAnswers((current) => ({ ...current, [message.id]: index }))} />
                          : message.references ? <RagAnswer message={message} onCitation={(id, refId) => selectLiveReference(id, refId, true)}
                            selected={answers[message.id]} onSelect={(index) => setAnswers((current) => ({ ...current, [message.id]: index }))} />
                            : message.error ? <span className="text-rose-700">{message.text}</span> : message.text}
                      </div>
                      {message.user && <Avatar user />}
                    </div>
                  ))}
                  {pending[subjectId] && <p className="mt-4 text-sm text-slate-500">正在检索资料并生成回答…</p>}
                </div>
              </div>
            </section>

            <div className="mx-auto w-full max-w-3xl shrink-0 px-4 pb-5 pt-2 sm:px-7 sm:pb-7 lg:px-8">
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
                <input aria-label="输入消息" maxLength={live ? 4000 : undefined} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => {
                  if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault();
                }} placeholder="问 AI，或拖拽文件到这里..." className="min-w-0 flex-1 bg-transparent py-2 text-base text-slate-800 outline-none placeholder:text-slate-500" />
                <button type="submit" aria-label="发送消息" title="发送消息" disabled={!draft.trim() || pending[subjectId]} className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#4C91FA] to-[#2563EB] text-white shadow-[0_3px_8px_rgba(37,99,235,0.25)] transition enabled:hover:brightness-110 disabled:cursor-default">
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

      <dialog ref={dialog} aria-labelledby="zhixue-dialog-title" onCancel={(event) => { event.preventDefault(); setModal(null); }} className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-blue-100 bg-white p-5 text-[#1E293B] shadow-xl backdrop:bg-slate-900/30 sm:p-6">
        {modal && (
          <>
            <div className={`flex items-center justify-between gap-3 ${modal.kind === 'references' ? 'mb-3' : 'mb-4'}`}>
              <h2 id="zhixue-dialog-title" className={`min-w-0 break-words text-lg font-bold ${modal.kind === 'references' ? 'sr-only' : ''}`}>{modalTitle}</h2>
              <button type="button" aria-label="关闭弹窗" className={`${iconButton} ml-auto`} onClick={() => setModal(null)}><X aria-hidden="true" size={20} /></button>
            </div>
            {modal.kind === 'references' && renderReference()}
            {modal.kind === 'source' && (
              <>
                <p className="text-sm font-medium text-slate-500">示例原文 · 第{source.page}页</p>
                <div className="mt-3 rounded-xl border border-blue-100 bg-[#F7FAFF] p-4 text-[15px] leading-7">
                  <p><strong>{source.lead}</strong>{source.excerpt}</p>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  {subject.sources.map((item, index) => (
                    <button key={item.page} type="button" aria-pressed={citation === index} onClick={() => selectCitation(index)}
                      className={`rounded-lg px-3 py-2 text-sm font-medium ${citation === index ? 'bg-blue-100 text-blue-800' : 'bg-slate-50 text-slate-600 hover:bg-blue-50'}`}>第{item.page}页</button>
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
            {modal.kind === 'history' && (
              <ul className="space-y-2">
                {subjects.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => { switchSubject(item.id); setModal(null); }} className="flex w-full items-center justify-between gap-3 rounded-xl border border-blue-100 p-3 text-left hover:bg-blue-50">
                      <span><span className="block text-sm font-semibold">{item.chapter}</span><span className="mt-1 block text-xs text-slate-500">{item.name}</span></span>
                      <ChevronRight aria-hidden="true" size={16} className="shrink-0 text-slate-400" />
                    </button>
                  </li>
                ))}
              </ul>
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
          </>
        )}
      </dialog>
    </div>
  );
}
