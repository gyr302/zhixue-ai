import { chapterNumber, normalizedQuestion } from './local-study.js';

const extraTopics = {
  networks: {
    1: {
      title: '第一章 计算机网络概论',
      file: '第一章_计算机网络概论.pdf',
      sources: [
        { page: 3, excerpt: '带宽表示链路传输数据的能力。吞吐量表示单位时间内实际通过网络的数据量，受路径中瓶颈链路等因素限制。' },
        { page: 5, excerpt: '发送时延等于数据长度除以发送速率。传播时延等于链路长度除以信号的传播速率。排队时延与网络拥塞程度有关。' },
      ],
      quizzes: [
        { question: '把一个 8,000 bit 的分组送入 2,000 bit/s 的链路，发送时延是多少？', options: ['4 秒', '2 秒'], correct: 0, refId: 2, explanation: '发送时延等于数据长度除以发送速率。' },
        { question: '路径上各链路速率分别为 10、5、20 Mbps，理想传输速率受哪条链路限制？', options: ['20 Mbps 的链路', '5 Mbps 的链路'], correct: 1, explanation: '端到端速率受最慢的瓶颈链路限制。' },
        { question: '光纤长度增加而传播速率不变，哪项时延必然增加？', options: ['传播时延', '发送时延'], correct: 0, refId: 2, explanation: '传播时延等于链路长度除以传播速率。' },
      ],
    },
  },
  structures: {
    1: {
      title: '第一章 数据结构概论',
      file: '第一章_数据结构概论.pdf',
      sources: [
        { page: 2, excerpt: '逻辑结构描述数据元素及其关系。存储结构描述数据和关系在计算机中的具体表示。' },
        { page: 4, excerpt: '时间复杂度关注输入规模增长时运行时间的变化趋势。同一算法可能具有最佳、平均和最坏时间复杂度。' },
      ],
      quizzes: [
        { question: '描述数据元素相互关系的是哪一种结构？', options: ['逻辑结构', '存储结构'], correct: 0, explanation: '逻辑结构关注数据之间的关系及组织方式。' },
        { question: '一个循环从 1 到 n，每次只做常数次操作，时间复杂度是多少？', options: ['O(n²)', 'O(n)'], correct: 1, refId: 2, explanation: '循环执行 n 次，每次开销为常数。' },
        { question: '比较算法随输入规模增长的运行代价时，通常用哪个指标？', options: ['时间复杂度', '源代码行数'], correct: 0, refId: 2, explanation: '时间复杂度描述运行代价随输入规模变化的趋势。' },
      ],
    },
    4: {
      title: '第四章 树与二叉树',
      file: '第四章_树与二叉树.pdf',
      sources: [
        { page: 2, excerpt: '二叉树的每个结点最多有两棵子树，并且区分左子树和右子树。' },
        { page: 6, excerpt: '先序遍历按根、左、右的顺序进行。中序遍历按左、根、右的顺序进行。后序遍历按左、右、根的顺序进行。' },
      ],
      quizzes: [
        { question: '二叉树的一个结点最多有几个孩子？', options: ['两个', '三个'], correct: 0, explanation: '每个结点最多有一棵左子树和一棵右子树。' },
        { question: '哪种遍历最先访问根结点？', options: ['后序遍历', '先序遍历'], correct: 1, refId: 2, explanation: '先序遍历的顺序为根、左、右。' },
        { question: '哪种遍历会在访问左右子树之间访问根结点？', options: ['中序遍历', '先序遍历'], correct: 0, refId: 2, explanation: '中序遍历的顺序为左、根、右。' },
      ],
    },
  },
};

export function demoAnswer(subject, question, thread, requireQuiz) {
  if (!subject.chapter) {
    return { text: '这个学科暂无演示资料。上传 PDF 并配置模型 API 后，就可以根据资料提问。', references: [] };
  }
  const initial = chapterNumber(subject.chapter);
  const requested = chapterNumber(question);
  const lastChapter = thread.findLast((entry) => entry.demoChapter)?.demoChapter;
  const chapter = requested ?? lastChapter ?? initial;
  const chapterInfo = chapter === initial ? {
    title: subject.chapter, file: subject.files[0].name, sources: subject.sources, quizzes: subject.quizzes,
  } : extraTopics[subject.id]?.[chapter];
  if (!chapterInfo) {
    const supported = [subject.chapter, ...Object.values(extraTopics[subject.id] ?? {}).map((topic) => topic.title)];
    return { text: '当前学科的演示内容包括' + supported.join('、') + '。', references: [] };
  }
  const references = chapterInfo.sources.map((item, index) => ({
    ...item, refId: index + 1, name: chapterInfo.file, badge: 'pdf',
  }));
  const seen = new Set([subject.quizzes[0].question, ...thread.flatMap((entry) => entry.quiz ? [entry.quiz.question] : [])].map(normalizedQuestion));
  const quiz = requireQuiz && chapterInfo.quizzes.find((item) => !seen.has(normalizedQuestion(item.question)));
  const text = requireQuiz
    ? quiz ? '' : '本章的演示习题已全部出完，可切换章节继续练习。'
    : chapter === initial && !requested ? subject.reply + ' [1] [2]'
      : chapterInfo.title + '\n\n' + references.map((ref) => '- ' + (ref.lead ?? '') + ref.excerpt + ' [' + ref.refId + ']').join('\n');
  return {
    text, references, demoChapter: chapter, demoTitle: chapterInfo.title,
    ...(quiz ? { quiz: { ...quiz, question: quiz.question + ' [' + (quiz.refId ?? 1) + ']' } } : {}),
  };
}
