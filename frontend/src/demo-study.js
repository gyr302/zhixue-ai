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

const demoLessons = {
  'structures:3': {
    intuition: '把栈想成一摞盘子：最后放上的盘子挡住了下面的盘子，下一次只能先拿它。',
    reasoning: '每次操作只改变栈顶。A、B、C 都入栈以后，先弹出 C，剩下的栈从底到顶是 A、B，因此下一次一定弹出 B。',
    compare: ['栈：后进先出，处理撤销和嵌套匹配', '队列：先进先出，处理按到达顺序调度'],
    trap: '入栈顺序固定不代表入栈操作必须全部做完；验证出栈序列时，要逐步模拟能否从栈顶取出目标元素。',
    network: ['线性表与受限操作', '栈顶操作和后进先出', '括号匹配、递归调用与深度优先搜索'],
    questions: ['只允许从栈顶操作，为什么会得到后进先出？', 'C 已经弹出时，为什么不能绕过 B 直接弹出 A？', '如果允许在 C 入栈前先出栈，你能构造一个不同序列吗？'],
    step: '先把已经入栈的元素按从栈底到栈顶写出来，只检查栈顶。',
  },
  'networks:4': {
    intuition: '把可靠传输想成给快递包裹编号、签收并补发：接收方能按顺序核对，丢了也知道补哪一件。',
    reasoning: '序号标识字节的位置，确认告诉发送方已连续收到哪里，超时等信号驱动重传。建立连接时先同步双方的初始序号。',
    compare: ['流量控制：接收方窗口限制发送量，避免接收缓存过载', '拥塞控制：拥塞窗口限制在途数据，减少网络过载'],
    trap: '可靠字节流不保留应用写入时的消息边界；三次握手同步序号，可靠交付还依赖之后的确认和重传。',
    network: ['IP 尽力交付与序号', 'TCP 握手、确认和滑动窗口', '拥塞控制与应用层可靠通信'],
    questions: ['序号如何帮助接收方识别同一段字节？', '确认报文丢了，发送方和接收方分别会如何处理？', '接收窗口充足但网络拥塞时，哪个机制应先限制发送量？'],
    step: '先圈出题目要判断的是连接建立、可靠性，还是发送速率，再列出对应状态。',
  },
  'networks:1': {
    intuition: '把发送与传播想成车队驶上公路：整队驶过入口需要时间，头车跑到终点也需要时间。',
    reasoning: '发送时延看分组长度 L 和发送速率 R，计算 L/R；传播时延看链路长度 d 和传播速率 v，计算 d/v。两项相加前先统一单位。',
    compare: ['发送时延：改变分组大小或链路发送速率会影响它', '传播时延：改变链路长度或介质传播速率会影响它'],
    trap: 'Mbps 和 bit/s 都是比特速率，要先换算；吞吐量受瓶颈链路限制，高带宽也不会降低传播时延。',
    network: ['比特、发送速率与介质传播速度', '分组时延、吞吐量与瓶颈', '带宽时延积、滑动窗口与拥塞'],
    questions: ['发送时延和传播时延分别从哪一刻开始计？', '分组长度翻倍、链路不变时，有哪一项时延保持不变？', '如何把瓶颈吞吐量与带宽时延积联系起来？'],
    step: '先圈出题目给的是数据长度与发送速率，还是链路长度与传播速度，再选公式。',
  },
  'structures:1': {
    intuition: '数据之间的关系像一张地图，存储结构则是把地图真的装进计算机的方法。',
    reasoning: '同一种逻辑结构可以有多种存储表示；例如线性表可用数组或链表。比较算法时，以输入规模为自变量分析操作次数。',
    compare: ['逻辑结构：元素关系', '存储结构：关系的具体内存表示'],
    trap: '循环次数与复杂度需要结合循环变量和输入规模判断，代码短并不意味着增长慢。',
    network: ['数据元素和关系', '抽象数据类型与存储表示', '线性表实现与复杂度分析'],
    questions: ['同一线性表换成链式存储后，哪些关系会变？', '为什么随机访问和插入代价在数组与链表上不同？', 'n 个元素做两次完整扫描，复杂度如何推导？'],
    step: '先判断题目问的是元素关系、存储表示，还是操作次数。',
  },
  'structures:4': {
    intuition: '把遍历想成依次给每个路口拍照：进路口、走完左边、走完两边都可以拍，位置决定根出现的顺序。',
    reasoning: '先序在进入结点时访问根，中序在左子树返回后访问根，后序在两棵子树都返回后才访问根。',
    compare: ['先序：根→左→右', '中序：左→根→右', '后序：左→右→根'],
    trap: '别把单个左孩子和右孩子当成等价情况；即使结点只有一个孩子，二叉树也区分左右。',
    network: ['树的层次与递归', '二叉树遍历时机', '表达式树、搜索树与遍历序列还原'],
    questions: ['只改变访问根的时机，为什么就改变了整个遍历顺序？', '同样的孩子换到另一侧，哪种遍历最容易看出变化？', '先序与中序如何合作定位左右子树？'],
    step: '先在草稿标出根和左右子树，再确定访问根的时机。',
  },
};

export function demoFollowups(subject, chapter = chapterNumber(subject.chapter ?? '')) {
  return demoLessons[subject.id + ':' + chapter]?.questions ?? [
    '能用一个反例说明这个概念的边界吗？', '它与本学科哪个易混概念最需要区分？',
  ];
}

function lessonAnswer(lesson, mode, stage, quiz) {
  if (mode === 'feynman') return [
    '我们先看「' + lesson.network[1] + '」。请用自己的话讲机制。\n\n' + lesson.questions[0],
    '刚才的表述还需要交代关键条件。\n\n' + lesson.questions[1],
    '再用一个变化后的场景检验你的解释。\n\n' + lesson.questions[2],
    '### 掌握度参考（1–5 星）\n\n只会背结论可自评 1–2 星，能说清关键条件为 3 星，能解释反例并迁移为 4–5 星。\n\n' + lesson.reasoning + ' ' + lesson.trap,
  ][stage - 1];
  if (mode === 'coach') return [
    '### 核心考点与资料定位\n\n先定位「' + lesson.network[1] + '」及其适用条件 [1]。\n\n### 第一步切入\n\n' + lesson.step + '\n\n你会如何写出下一步？',
    '### 下一步提示\n\n在继续前先检查题目条件和你上一步使用的规则是否一一对应。你能说明哪一个条件决定下一步吗？',
    '### 完整解答\n\n' + lesson.reasoning + (quiz?.explanation ? '\n\n**题目解析**　' + quiz.explanation : '') +
      '\n\n### 举一反三\n\n' + lesson.questions[2],
  ][stage - 1];
  if (mode === 'connect') return '### 知识网络\n\n' + lesson.network.map((value, index) =>
    '- **' + ['前置依赖', '当前机制 [1]', '后续章节'][index] + '**　' + value).join('\n') + '\n\n' + lesson.reasoning;
  return '## 一句话直觉\n\n' + lesson.intuition + '\n\n## 核心原理与推导\n\n' + lesson.reasoning + ' [1]\n\n' +
    '## 易混点对比\n\n| 概念 | 判断依据 |\n| --- | --- |\n' +
    lesson.compare.map((row) => '| ' + row.replace('：', ' | ') + ' |').join('\n') +
    '\n\n## 考场高频坑点\n\n' + lesson.trap;
}

export function demoAnswer(subject, question, thread, { requireQuiz, mode, stage, currentQuiz, weakPoints = [] }) {
  if (!subject.chapter) {
    const followups = mode === 'feynman' ? [] : demoFollowups(subject);
    const sample = {
      deep: '从概念的用途、推导步骤、相邻概念和考场条件四个方向拆解。',
      feynman: '你能用自己的话说出这个概念在解决什么问题吗？',
      coach: '先把题干给定的条件和要求的未知量列出来。你会选哪条公式或规则作为第一步？',
      connect: '先列出理解它所需的知识，再找出由它支持的后续方法，画成有方向的关系图。',
    };
    return { text: '这个学科暂无演示资料。\n\n' + sample[mode], followups, references: [] };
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
    return { text: '当前学科的演示内容包括' + supported.join('、') + '。', references: [],
      followups: mode === 'feynman' ? [] : supported.slice(0, 3).map((title) => '这个章节如何复习：' + title + '？') };
  }
  const references = chapterInfo.sources.map((item, index) => ({
    ...item, refId: index + 1, name: chapterInfo.file, badge: 'pdf',
  }));
  const seen = new Set([subject.quizzes[0].question, ...thread.flatMap((entry) => entry.quiz ? [entry.quiz.question] : [])].map(normalizedQuestion));
  const available = chapterInfo.quizzes.filter((item) => !seen.has(normalizedQuestion(item.question)));
  const score = (item) => weakPoints.reduce((total, point) => total + (normalizedQuestion(item.question + item.explanation)
    .includes(normalizedQuestion(point)) ? 1 : 0), 0);
  const quiz = requireQuiz && available.sort((left, right) => score(right) - score(left))[0];
  const text = requireQuiz
    ? quiz ? '' : '本章的演示习题已全部出完，可切换章节继续练习。'
    : lessonAnswer(demoLessons[subject.id + ':' + chapter], mode, stage, currentQuiz);
  return {
    text, references, demoChapter: chapter, demoTitle: chapterInfo.title,
    followups: mode === 'feynman' ? [] : demoFollowups(subject, chapter),
    ...(quiz ? { quiz: { ...quiz, question: quiz.question + ' [' + (quiz.refId ?? 1) + ']' } } : {}),
  };
}
