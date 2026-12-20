/* CG · 图形学冲刺舱 —— 主交互逻辑 */
(function () {
  'use strict';

  const E = window.CGEngine || null;
  const D = window.CGDiagrams || null;
  const M = window.CGMath || null;
  const AI = window.CGAI || null;
  const AIUI = window.CGAIUI || null;
  const N = window.CGNotes || null;

  const STORAGE_KEY = 'cg_sprint_progress_v1';
  const EXAM_SECONDS = 120 * 60;
  const TYPE_ORDER = { short: 0, calc: 1, algo: 2 };

  const ALL_CHAPTERS = typeof CHAPTERS !== 'undefined' && Array.isArray(CHAPTERS) ? CHAPTERS : [];
  const ALL_QUESTIONS = typeof QUESTIONS !== 'undefined' && Array.isArray(QUESTIONS) ? QUESTIONS : [];
  const ALL_SLOTS = typeof SYLLABUS_SLOTS !== 'undefined' && Array.isArray(SYLLABUS_SLOTS) ? SYLLABUS_SLOTS : [];
  const ALL_TYPES = typeof QUESTION_TYPES !== 'undefined' && QUESTION_TYPES ? QUESTION_TYPES : {
    short: { label: '原理与辨析', color: '#2452a0', soft: '#e6eefb' },
    calc: { label: '计算与推导', color: '#ba4828', soft: '#fceae3' },
    algo: { label: '算法与构造', color: '#0b5d57', soft: '#e2f3f0' }
  };

  const CHAPTER_MAP = Object.fromEntries(ALL_CHAPTERS.map((c, index) => [c.id, Object.assign({ index: index }, c)]));
  const CHAPTER_ORDER = Object.fromEntries(ALL_CHAPTERS.map((c, index) => [c.id, index]));
  const SLOT_MAP = Object.fromEntries(ALL_SLOTS.map((s) => [s.id, s]));
  const QUESTION_MAP = Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q]));
  const TOTAL_Q = ALL_QUESTIONS.length;

  const VIEWS = [
    { id: 'dashboard', label: '总览', icon: 'dashboard' },
    { id: 'knowledge', label: '知识图谱', icon: 'knowledge' },
    { id: 'practice', label: '专项练习', icon: 'practice' },
    { id: 'lab', label: '交互实验室', icon: 'lab' },
    { id: 'exam', label: '模拟考场', icon: 'exam' },
    { id: 'wrong', label: '错题本', icon: 'wrong' },
    { id: 'notes', label: '学习笔记', icon: 'notes' }
  ];
  const VIEW_MAP = Object.fromEntries(VIEWS.map((v) => [v.id, v]));

  const ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/></svg>',
    knowledge: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    practice: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m8 11 3 3 5-6"/></svg>',
    lab: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v5.5L5.2 17A2.2 2.2 0 0 0 7.1 20h9.8a2.2 2.2 0 0 0 1.9-3L14 8.5V3"/><path d="M8 14h8"/></svg>',
    exam: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    wrong: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg>',
    notes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z"/><path d="M8 10h8M8 14h8M8 18h5"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3h5v5M4 20l17-17M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    arrowLeft: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
    arrowUpRight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
    layers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5"/></svg>',
    sparkles: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.2 4.2L19 6"/></svg>',
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7V5z"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    print: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/></svg>'
  };
  function icon(name) { return ICONS[name] || ''; }

  const DEFAULT_LAB = {
    transform: { px: '4', py: '2', cx: '2', cy: '1', deg: '90', sx: '1', sy: '1', tx: '0', ty: '0' },
    bresenham: { x0: '1', y0: '2', x1: '9', y1: '5' },
    clip: { xmin: '2', xmax: '8', ymin: '2', ymax: '6', x0: '0', y0: '1', x1: '10', y1: '7' },
    shading: {
      sub: 'lambert',
      nx: '0', ny: '1', nz: '0', lx: '1', ly: '1', lz: '0', kd: '0.8', il: '1.0', ambient: '0.1',
      fogMode: 'linear', d: '30', start: '10', end: '50', density: '0.04',
      sr: '0.85', sg: '0.35', sb: '0.25', fr: '0.88', fg: '0.91', fb: '0.93'
    },
    bspline: { k: '3', knotType: 'clamped', u: '1.5', moveIdx: '2', moveDy: '1.2' }
  };

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  /* ================= 模拟试卷获取（含容错兜底） ================= */
  function validPapers() {
    const raw = (typeof EXAM_PAPERS !== 'undefined' && Array.isArray(EXAM_PAPERS)) ? EXAM_PAPERS : [];
    const list = raw
      .map((p) => {
        const items = (p && Array.isArray(p.items) ? p.items : []).filter((it) => it && QUESTION_MAP[it.id]);
        return items.length ? { id: p.id, name: p.name, desc: p.desc || '', items: items } : null;
      })
      .filter(Boolean);
    if (list.length) return list;
    return [{
      id: 'autoA',
      name: '标准模拟卷 A',
      desc: '覆盖 6 大章节、兼顾原理辨析、计算推导与算法构造的 100 分综合卷。',
      items: buildBalancedPaperItems()
    }];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function buildBalancedPaperItems(randomize) {
    const chosen = [];
    const used = new Set();
    const pickFrom = (predicate, count) => {
      let pool = ALL_QUESTIONS.filter((q) => !used.has(q.id) && predicate(q));
      pool = randomize ? shuffle(pool) : pool.slice().sort((a, b) => (b.star || 3) - (a.star || 3));
      for (const q of pool.slice(0, count)) {
        used.add(q.id);
        chosen.push(q);
      }
    };
    // 每章先保底抽 1 道，确保 6 章全覆盖
    ALL_CHAPTERS.forEach((ch) => pickFrom((q) => q.chapter === ch.id, 1));
    // 补足到 10 题，优先覆盖计算与算法题
    pickFrom((q) => q.type === 'calc', 2);
    pickFrom((q) => q.type === 'algo', 1);
    pickFrom(() => true, Math.max(0, 10 - chosen.length));
    // 排序：short -> calc -> algo
    chosen.sort((a, b) => (TYPE_ORDER[a.type] - TYPE_ORDER[b.type]) || (CHAPTER_ORDER[a.chapter] - CHAPTER_ORDER[b.chapter]));
    const count = chosen.length;
    if (!count) return [];
    // 规范分配到恰好 100 分
    const rawPts = chosen.map((q) => (q.type === 'short' ? 8 : 11));
    const items = chosen.map((q, i) => ({ id: q.id, points: rawPts[i] }));
    let sum = items.reduce((acc, it) => acc + it.points, 0);
    let idx = items.length - 1;
    while (sum !== 100 && idx >= 0) {
      const step = sum < 100 ? 1 : -1;
      if (items[idx].points + step >= 6 && items[idx].points + step <= 16) {
        items[idx].points += step;
        sum += step;
      }
      idx = idx === 0 ? items.length - 1 : idx - 1;
    }
    return items;
  }

  const PAPERS = validPapers();

  /* ================= 本地进度持久化 ================= */
  function blankProgress() {
    return {
      records: {},
      planDone: [],
      fastPlanDone: [],
      pitfallsDone: [],
      drafts: {},
      aiCache: {},
      bestExamPrev: 0,
      bestExam: 0,
      exam: null
    };
  }

  function sanitizeProgress(raw) {
    if (!raw || typeof raw !== 'object') return blankProgress();
    const p = blankProgress();
    if (raw.records && typeof raw.records === 'object') {
      Object.keys(raw.records).forEach((id) => {
        if (QUESTION_MAP[id]) p.records[id] = raw.records[id];
      });
    }
    if (Array.isArray(raw.planDone)) p.planDone = raw.planDone.map(Number).filter((n) => n >= 1 && n <= 14);
    if (Array.isArray(raw.fastPlanDone)) p.fastPlanDone = raw.fastPlanDone.map(Number).filter((n) => n >= 1 && n <= 7);
    if (Array.isArray(raw.pitfallsDone)) p.pitfallsDone = raw.pitfallsDone.map(String).filter(Boolean);
    if (raw.drafts && typeof raw.drafts === 'object') {
      Object.keys(raw.drafts).forEach((id) => {
        if (QUESTION_MAP[id]) p.drafts[id] = raw.drafts[id];
      });
    }
    if (raw.aiCache && typeof raw.aiCache === 'object') p.aiCache = raw.aiCache;
    p.bestExam = Number(raw.bestExam) || 0;
    p.bestExamPrev = raw.bestExamPrev != null ? (Number(raw.bestExamPrev) || 0) : (raw.exam && raw.exam.submitted ? 0 : p.bestExam);
    if (raw.exam && typeof raw.exam === 'object' && Array.isArray(raw.exam.items) && raw.exam.items.length) {
      if (raw.exam.items.every((item) => item && QUESTION_MAP[item.id])) p.exam = raw.exam;
    }
    return p;
  }

  function loadProgress() {
    try {
      return sanitizeProgress(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
    } catch (err) {
      return blankProgress();
    }
  }

  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress)); } catch (err) { /* ignore */ }
  }

  const initialProgress = loadProgress();
  const state = {
    view: 'dashboard',
    planMode: '7day',
    knowledgeChapter: ALL_CHAPTERS[0] ? ALL_CHAPTERS[0].id : 'ch1',
    labTab: 'transform',
    lab: clone(DEFAULT_LAB),
    examSelectedPaper: PAPERS[0] ? PAPERS[0].id : 'autoA',
    practice: {
      filterChapter: 'all', filterType: 'all', filterSyllabus: 'all', filterStatus: 'all',
      queue: [], idx: 0, drawerOpen: false,
      revealed: {}, drafts: Object.assign({}, initialProgress.drafts || {})
    },
    aiAnswers: {},
    progress: initialProgress
  };

  /* ================= 通用辅助 ================= */
  function escapeHtml(v) {
    return M ? M.escapeHtml(v) : String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function math(source, fallback, opts) {
    if (M && M.tex) return M.tex(source, fallback, opts);
    return fallback || escapeHtml(source);
  }
  function renderMath(root) {
    if (M && M.render) M.render(root || document.getElementById('main'));
  }
  function stemPreview(html, limit) {
    const div = document.createElement('div');
    div.innerHTML = html || '';
    div.querySelectorAll('[data-tex]').forEach((el) => {
      const tex = el.getAttribute('data-tex') || '';
      const readable = M && M.plainFromTex ? M.plainFromTex(tex) : tex;
      el.replaceWith(document.createTextNode(readable));
    });
    const text = (div.textContent || '').replace(/\s+/g, ' ').trim();
    const max = limit || 120;
    return text.length > max ? text.slice(0, max - 1) + '…' : text;
  }
  function htmlToPromptText(html) {
    const div = document.createElement('div');
    div.innerHTML = html || '';
    div.querySelectorAll('script,style,svg').forEach((el) => el.remove());
    div.querySelectorAll('[data-tex]').forEach((el) => {
      const tex = el.getAttribute('data-tex') || '';
      el.replaceWith(document.createTextNode(' $' + tex + '$ '));
    });
    div.querySelectorAll('br').forEach((br) => br.replaceWith(document.createTextNode('\n')));
    Array.from(div.querySelectorAll('tr')).forEach((tr) => {
      const cells = Array.from(tr.children).map((cell) => (cell.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
      tr.replaceWith(document.createTextNode(cells.join(' | ') + '\n'));
    });
    div.querySelectorAll('h3,h4,p,li,div').forEach((el) => { el.appendChild(document.createTextNode('\n')); });
    return (div.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function formatClock(seconds) {
    const sec = Math.max(0, Math.ceil(seconds));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0 ? h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0')
      : String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function formatNumber(v, digits) {
    const n = Number(v);
    if (!Number.isFinite(n)) return '0';
    return String(Number(n.toFixed(digits == null ? 3 : digits)));
  }
  function matrixToTex(mat) {
    const rows = (mat || []).map((r) => r.map((v) => formatNumber(v, 3)).join(' & '));
    return '\\begin{pmatrix}' + rows.join(' \\\\ ') + '\\end{pmatrix}';
  }

  function renderStemHTML(q) {
    if (!q) return '';
    const spec = q.questionDiagram || q.stemDiagram || null;
    const fig = (D && spec) ? D.renderFigure(spec, 'stem') : '';
    return (q.stem || '') + fig;
  }
  function renderAnswerHTML(q) {
    if (!q) return '';
    const fig = (D && q.answerDiagram) ? D.renderFigure(q.answerDiagram, 'answer') : '';
    return fig + (q.answer || '');
  }
  function typeBadge(q) {
    const t = ALL_TYPES[q.type] || { label: q.type, color: '#2452a0', soft: '#e6eefb' };
    return '<span class="badge" style="background:' + t.soft + ';color:' + t.color + '">' + escapeHtml(t.label) + '</span>';
  }
  function sortQuestions(list) {
    return list.slice().sort((a, b) => {
      const ca = CHAPTER_ORDER[a.chapter] != null ? CHAPTER_ORDER[a.chapter] : 99;
      const cb = CHAPTER_ORDER[b.chapter] != null ? CHAPTER_ORDER[b.chapter] : 99;
      if (ca !== cb) return ca - cb;
      if ((TYPE_ORDER[a.type] || 0) !== (TYPE_ORDER[b.type] || 0)) return (TYPE_ORDER[a.type] || 0) - (TYPE_ORDER[b.type] || 0);
      return a.id.localeCompare(b.id, undefined, { numeric: true });
    });
  }
  function currentRecord(id) { return state.progress.records[id] || null; }
  function writeRecord(id, status, rating) {
    const old = state.progress.records[id] || { attempts: 0 };
    state.progress.records[id] = {
      status: status, rating: rating || old.rating || '',
      attempts: (old.attempts || 0) + 1, last: Date.now()
    };
    saveProgress();
  }
  function statusOf(q) {
    if (!q) return 'new';
    const rec = currentRecord(q.id);
    return rec ? rec.status : 'new';
  }
  function masteryCount() { return ALL_QUESTIONS.filter((q) => statusOf(q) === 'mastered').length; }
  function weakQuestions() { return ALL_QUESTIONS.filter((q) => statusOf(q) === 'weak'); }
  function chapterStats(chapterId) {
    const list = ALL_QUESTIONS.filter((q) => q.chapter === chapterId);
    return {
      total: list.length,
      mastered: list.filter((q) => statusOf(q) === 'mastered').length,
      weak: list.filter((q) => statusOf(q) === 'weak').length
    };
  }
  function currentExamItems() {
    const ex = state.progress.exam;
    if (ex && Array.isArray(ex.items) && ex.items.length) return ex.items;
    const found = PAPERS.find((p) => p.id === state.examSelectedPaper) || PAPERS[0];
    return found ? found.items : [];
  }
  function examPointsFor(qid) {
    const item = currentExamItems().find((p) => p.id === qid);
    return item ? item.points : 0;
  }
  function ensureExamScores(ex) {
    if (!ex) return;
    ex.scores = ex.scores || {};
    (ex.items || []).forEach((it) => { if (ex.scores[it.id] == null) ex.scores[it.id] = 0; });
  }
  function examTotal() {
    const ex = state.progress.exam;
    if (!ex || !ex.scores) return 0;
    return currentExamItems().reduce((sum, it) => sum + (Number(ex.scores[it.id]) || 0), 0);
  }
  function examMaxTotal() {
    return currentExamItems().reduce((sum, it) => sum + (Number(it.points) || 0), 0) || 100;
  }
  function effectiveBestExam() {
    const prev = Number(state.progress.bestExamPrev) || 0;
    const ex = state.progress.exam;
    if (ex && ex.submitted) return Math.max(prev, examTotal());
    return Math.max(prev, Number(state.progress.bestExam) || 0);
  }
  function recommendation() {
    const weak = weakQuestions().sort((a, b) => ((b.star || 3) - (a.star || 3)) || ((b.points || 10) - (a.points || 10)));
    if (weak.length) return { q: weak[0], reason: '错题本还有 ' + weak.length + ' 道待巩固，优先攻克这道题。', action: '重做这道' };
    const unseen = ALL_QUESTIONS.filter((q) => statusOf(q) === 'new').sort((a, b) => ((b.star || 3) - (a.star || 3)) || ((b.points || 10) - (a.points || 10)));
    if (unseen.length) return { q: unseen[0], reason: '高权重核心必考题，先理清思路再对照解析与图解。', action: '开始练习' };
    return null;
  }
  function pageHead(eyebrow, title, desc, actions) {
    return '<div class="page-head"><div><div class="eyebrow"><span class="dot"></span>' + eyebrow + '</div><h1>' + title + '</h1>' +
      (desc ? '<p>' + desc + '</p>' : '') + '</div>' +
      (actions ? '<div class="page-head-actions">' + actions + '</div>' : '') + '</div>';
  }
  function progressRing(percent) {
    return '<div class="ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="ring-track" cx="32" cy="32" r="27" pathLength="100"></circle><circle class="ring-value" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="100" stroke-dashoffset="' + (100 - percent) + '"></circle></svg><span class="ring-text">' + percent + '%</span></div>';
  }
  function closeSidebar() { document.body.classList.remove('sidebar-open'); }
  function openSidebar() { document.body.classList.add('sidebar-open'); }
  function navigate(view) {
    if (!VIEW_MAP[view]) view = 'dashboard';
    if (location.hash === '#' + view) {
      state.view = view;
      render({ scroll: true });
    } else {
      location.hash = view;
    }
  }
  function infoToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(infoToast._timer);
    infoToast._timer = setTimeout(() => el.classList.remove('show'), 2400);
  }
  function activeExam() {
    const ex = state.progress.exam;
    return ex && ex.active && !ex.submitted ? ex : null;
  }
  function examRemaining(ex) {
    return ex ? Math.max(0, Math.ceil((Number(ex.endAt) - Date.now()) / 1000)) : 0;
  }

  /* ================= 侧栏 / 顶栏 ================= */
  function renderSidebar() {
    const mastered = masteryCount();
    const percent = TOTAL_Q ? Math.round(mastered / TOTAL_Q * 100) : 0;
    const wrong = weakQuestions().length;
    document.getElementById('sidebarNav').innerHTML = VIEWS.map((v) => {
      const active = state.view === v.id;
      const badgeHtml = v.id === 'wrong' && wrong ? '<span class="nav-badge">' + wrong + '</span>' : '';
      return '<a class="nav-item' + (active ? ' active' : '') + '" href="#' + v.id + '"' + (active ? ' aria-current="page"' : '') + '>' +
        icon(v.icon) + '<span class="nav-label">' + v.label + '</span>' + badgeHtml + '</a>';
    }).join('');
    document.getElementById('sidebarProgress').innerHTML =
      '<div class="progress-card">' + progressRing(percent) +
      '<div class="progress-copy"><strong>刷题进度</strong><span>' + mastered + ' / ' + TOTAL_Q + ' 已掌握</span></div></div>';
    const crumb = document.getElementById('crumb');
    if (crumb) crumb.innerHTML = '<span>图形学冲刺舱</span><span>/</span><strong>' + VIEW_MAP[state.view].label + '</strong>';
  }

  function renderTopbar() {
    const ex = activeExam();
    let right = '';
    right += '<button class="topbar-chip" type="button" data-action="open-cheatsheet">' + icon('book') + '<span>公式速查</span></button>';
    right += '<button class="topbar-chip" type="button" data-action="random-question">' + icon('shuffle') + '<span>随机一题</span></button>';
    if (ex) {
      right += '<a class="topbar-chip exam-live" href="#exam">' + icon('clock') + '<span id="liveExamTimer">' + formatClock(examRemaining(ex)) + '</span></a>';
    }
    document.getElementById('topbarRight').innerHTML = right;
  }

  /* ================= 首页雷达图 & 3D 六章立方体 ================= */
  function radarSVG() {
    const list = ALL_CHAPTERS.length ? ALL_CHAPTERS : [];
    if (!list.length) return '';
    const width = 440, height = 390, cx = 220, cy = 195, R = 126;
    const n = list.length;
    const shortNames = { ch1: '管线与直线', ch2: '变换与投影', ch3: '填充与裁剪', ch4: '几何与CSG', ch5: '光照与雾气', ch6: '曲线与曲面' };
    const angle = (i) => -Math.PI / 2 + i * 2 * Math.PI / n;
    const point = (i, r) => [cx + Math.cos(angle(i)) * r, cy + Math.sin(angle(i)) * r];
    let out = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="六章考点权重雷达图"><defs><radialGradient id="cgRadarFill" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#0f766e" stop-opacity=".30"/><stop offset="100%" stop-color="#0f766e" stop-opacity=".08"/></radialGradient></defs>';
    [0.25, 0.5, 0.75, 1].forEach((f) => {
      const pts = Array.from({ length: n }, (_, i) => point(i, R * f).map((v) => v.toFixed(1)).join(',')).join(' ');
      out += '<polygon points="' + pts + '" fill="none" stroke="#d8cfc0" stroke-width="1"/>';
    });
    for (let i = 0; i < n; i++) {
      const p = point(i, R);
      out += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#dfd7c8" stroke-width="1"/>';
      const lp = point(i, R + 28);
      const anchor = Math.cos(angle(i)) > 0.3 ? 'start' : (Math.cos(angle(i)) < -0.3 ? 'end' : 'middle');
      const yFix = Math.sin(angle(i)) > 0.5 ? 12 : (Math.sin(angle(i)) < -0.5 ? -8 : 4);
      const label = shortNames[list[i].id] || list[i].title;
      out += '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + yFix).toFixed(1) + '" text-anchor="' + anchor + '" fill="#243b46" font-size="13" font-weight="600" font-family="Microsoft YaHei, sans-serif">' + escapeHtml(label) + '</text>';
    }
    const pts = list.map((ch, i) => point(i, R * (Number(ch.weight) || 85) / 100).map((v) => v.toFixed(1)).join(',')).join(' ');
    out += '<polygon points="' + pts + '" fill="url(#cgRadarFill)" stroke="#0f766e" stroke-width="2.4" stroke-linejoin="round"/>';
    list.forEach((ch, i) => {
      const p = point(i, R * (Number(ch.weight) || 85) / 100);
      out += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.5" fill="#fffdf9" stroke="#d95d39" stroke-width="2.2"/>';
    });
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="3.5" fill="#0f766e"/></svg>';
    return out;
  }

  function cubeShowcaseHTML() {
    if (ALL_CHAPTERS.length < 6) return '';
    const faceOrder = ['front', 'right', 'back', 'left', 'top', 'bottom'];
    const faceHtml = faceOrder.map((face, idx) => {
      const ch = ALL_CHAPTERS[idx];
      return '<div class="cube-face cube-face-' + face + '" data-cube-chapter="' + ch.id + '" style="--face-accent:' + (ch.accent || '#0f766e') + '">' +
        '<span class="cf-num">CH ' + escapeHtml(ch.num) + '</span>' +
        '<strong class="cf-title">' + escapeHtml(ch.title) + '</strong>' +
        '<span class="cf-short">' + escapeHtml(ch.short || ch.exam || '') + '</span>' +
      '</div>';
    }).join('');
    const jumps = ALL_CHAPTERS.map((ch) =>
      '<button class="cube-fact" type="button" data-action="chapter-practice" data-chapter="' + ch.id + '" style="--accent:' + (ch.accent || '#0f766e') + '">' +
        '<i></i>' + escapeHtml(ch.label) + ' ' + escapeHtml(ch.title) +
      '</button>'
    ).join('');
    return '<section class="cube-showcase" aria-label="六章 3D 考点立方体">' +
      '<div class="cube-showcase-copy">' +
        '<span class="eyebrow"><span class="dot"></span>3D 章节导航</span>' +
        '<h2>六个章节，<em>正好转成一个立方体</em></h2>' +
        '<p>按住拖动自由旋转，点击任意一面或下方章节直达对应专项刷题。</p>' +
        '<div class="cube-facts">' + jumps + '</div>' +
      '</div>' +
      '<div class="exam-cube-stage" data-cube-scene role="region" aria-label="3D 立方体交互区">' +
        '<div class="cube-scene"><div class="cube-orbit" data-cube-orbit><div class="exam-cube" data-cube>' + faceHtml + '</div></div></div>' +
        '<div class="cube-shadow" aria-hidden="true"></div>' +
        '<span class="cube-hint">拖动旋转 · 点击任意面进入练习</span>' +
      '</div>' +
    '</section>';
  }

  /* ================= 首页 Dashboard ================= */
  function dashboardHTML() {
    const mastered = masteryCount();
    const percent = TOTAL_Q ? Math.round(mastered / TOTAL_Q * 100) : 0;
    const weak = weakQuestions().length;
    const best = effectiveBestExam();
    const rec = recommendation();

    const isFast = state.planMode === '3day';
    const planList = isFast
      ? (typeof PLAN_FAST !== 'undefined' && Array.isArray(PLAN_FAST) ? PLAN_FAST : [])
      : (typeof PLAN !== 'undefined' && Array.isArray(PLAN) ? PLAN : []);
    const planDone = new Set(isFast ? (state.progress.fastPlanDone || []) : (state.progress.planDone || []));

    const topicsHtml = ALL_SLOTS.map((s) => {
      const list = ALL_QUESTIONS.filter((q) => q.syllabus === s.id);
      const done = list.filter((q) => statusOf(q) === 'mastered').length;
      return '<button class="topic-card" type="button" data-action="slot-practice" data-syllabus="' + s.id + '">' +
        '<div class="topic-top"><span class="topic-code" style="background:' + (s.soft || '#e2f3f0') + ';color:' + (s.color || '#0b5d57') + '">' + escapeHtml(s.code || '') + ' · ' + escapeHtml(s.shortLabel) + '</span>' +
        '<span class="topic-count">' + done + ' / ' + list.length + ' 题</span></div>' +
        '<h3>' + escapeHtml(s.title) + '</h3>' +
        '<p>' + escapeHtml(s.detail) + '</p>' +
      '</button>';
    }).join('');

    const planRows = planList.map((p) => {
      const done = planDone.has(p.day);
      const jumpLabel = p.chapter === 'exam' ? '去模考' : '去复习';
      return '<div class="plan-row' + (done ? ' done' : '') + '">' +
        '<label class="plan-check"><input type="checkbox" data-plan-day="' + p.day + '" data-plan-mode="' + state.planMode + '"' + (done ? ' checked' : '') + ' aria-label="完成第 ' + p.day + ' 天"><span></span></label>' +
        '<div class="plan-day"><div class="plan-day-head"><span class="plan-day-tag">DAY ' + p.day + '</span><strong>' + escapeHtml(p.title) + '</strong></div><p>' + escapeHtml(p.task) + '</p></div>' +
        '<button class="plan-jump" type="button" data-action="plan-jump" data-chapter="' + p.chapter + '">' + jumpLabel + '</button>' +
      '</div>';
    }).join('');

    const labShortcuts = [
      { tab: 'transform', title: '2D 齐次变换矩阵', desc: '平移、绕定点旋转与缩放复合计算' },
      { tab: 'bresenham', title: 'Bresenham 直线步进', desc: '实时像素网格与每步判别式推演' },
      { tab: 'clip', title: 'Cohen-Sutherland 裁剪', desc: 'TBRL 4 位编码与交点求取可视化' },
      { tab: 'shading', title: 'Lambert 漫反射 & 雾气', desc: '法线归一化点积与三种雾化混合' },
      { tab: 'bspline', title: 'B 样条基函数与曲线', desc: 'de Boor-Cox 求值与局部控制演示' }
    ].map((t) =>
      '<button class="tool-link" type="button" data-action="open-lab" data-tab="' + t.tab + '">' +
        '<span class="tool-icon">' + icon('lab') + '</span>' +
        '<span><strong>' + t.title + '</strong><small>' + t.desc + '</small></span>' +
        '<span class="tool-arrow">' + icon('arrowUpRight') + '</span>' +
      '</button>'
    ).join('');

    return '<div class="page-enter">' +
      '<section class="hero">' +
        '<div class="hero-copy">' +
          '<span class="eyebrow"><span class="dot"></span>计算机图形学 · 冲刺舱</span>' +
          '<h1><span class="line">六大核心模块，</span><span class="line accent">看图刷透图形学。</span></h1>' +
          '<p class="hero-lead">覆盖渲染管线、坐标变换与投影、直线与多边形填充、裁剪、三角形与 CSG、漫反射与雾气、B 样条曲线曲面，全题配高清晰 SVG 图解与规范公式。</p>' +
          '<div class="hero-actions">' +
            '<a class="btn btn-primary btn-lg" href="#practice">' + icon('practice') + '开始专项刷题</a>' +
            '<a class="btn btn-accent btn-lg" href="#exam">' + icon('clock') + '模拟考场</a>' +
            '<button class="btn btn-secondary btn-lg" type="button" data-action="open-cheatsheet">' + icon('book') + '公式速查</button>' +
          '</div>' +
        '</div>' +
        '<div class="radar-card">' +
          '<div class="radar-card-head"><strong>六章复习权重</strong><span>按课堂重点整理</span></div>' +
          '<div class="radar-wrap">' + radarSVG() + '</div>' +
        '</div>' +
      '</section>' +

      '<section class="stat-strip">' +
        '<div class="stat-card"><span class="stat-icon teal">' + icon('book') + '</span><div class="stat-copy"><small>考点框架</small><strong>' + ALL_CHAPTERS.length + ' <span>章 · ' + ALL_SLOTS.length + ' 考点</span></strong></div></div>' +
        '<div class="stat-card"><span class="stat-icon coral">' + icon('layers') + '</span><div class="stat-copy"><small>全图解题库</small><strong>' + TOTAL_Q + ' <span>道主观题</span></strong></div></div>' +
        '<div class="stat-card dark"><span class="stat-icon">' + icon('target') + '</span><div class="stat-copy"><small>当前掌握率</small><strong>' + percent + '% <span>' + mastered + '/' + TOTAL_Q + ' · 错题 ' + weak + '</span></strong></div></div>' +
        '<div class="stat-card"><span class="stat-icon amber">' + icon('clock') + '</span><div class="stat-copy"><small>模考最佳</small><strong>' + (best ? formatNumber(best, 1) : '—') + ' <span>/ 100 分</span></strong></div></div>' +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><div><h2>七大核心考点，<em>直达专项练习</em></h2><p>点击任意考点卡片，直接进入该模块题目与图解解析。</p></div></div>' +
        '<div class="topic-grid">' + topicsHtml + '</div>' +
      '</section>' +

      cubeShowcaseHTML() +

      '<section class="section"><div class="dash-grid">' +
        '<div class="panel">' +
          '<div class="panel-head"><div><h2>' + (isFast ? '3 天急救路线' : '冲刺复习路线') + '</h2><p>勾选进度自动保存本机</p></div>' +
            '<div class="route-head-right"><div class="plan-switch">' +
              '<button class="plan-tab' + (!isFast ? ' active' : '') + '" type="button" data-action="plan-mode" data-mode="7day">标准版</button>' +
              '<button class="plan-tab' + (isFast ? ' active' : '') + '" type="button" data-action="plan-mode" data-mode="3day">3 天急救</button>' +
            '</div></div>' +
          '</div>' + planRows +
        '</div>' +
        '<div class="dash-side">' +
          '<div class="panel focus-card">' +
            '<span class="badge badge-coral">今日推荐</span>' +
            (rec
              ? '<h3>' + escapeHtml(rec.q.title) + '</h3><p>' + escapeHtml(rec.reason) + '</p><button class="btn btn-primary" type="button" data-action="recommendation" data-id="' + rec.q.id + '">' + icon('play') + rec.action + '</button>'
              : '<h3>题库已全部掌握</h3><p>直接去模拟考场限时检验一遍吧。</p><a class="btn btn-primary" href="#exam">' + icon('play') + '进入模考</a>') +
          '</div>' +
          '<div class="panel"><div class="panel-head"><div><h3>图形学交互实验室</h3><p>动手验证变换、画线、裁剪、光照与曲线</p></div></div><div class="tool-list">' + labShortcuts + '</div></div>' +
        '</div>' +
      '</div></section>' +
    '</div>';
  }

  /* ================= 知识图谱 & 公式速查 ================= */
  function cheatsheetHTML() {
    const doneSet = new Set(state.progress.pitfallsDone || []);
    const sheet = typeof FORMULA_SHEET !== 'undefined' && Array.isArray(FORMULA_SHEET) ? FORMULA_SHEET : [];
    const pitfallsData = typeof PITFALL_CHECKLIST !== 'undefined' && Array.isArray(PITFALL_CHECKLIST) ? PITFALL_CHECKLIST : [];
    const templatesData = typeof ANSWER_TEMPLATES !== 'undefined' && Array.isArray(ANSWER_TEMPLATES) ? ANSWER_TEMPLATES : [];

    const formulas = sheet.map((f) =>
      '<tr><td><strong>' + escapeHtml(f.chapter) + '</strong></td><td>' + escapeHtml(f.name) + '</td><td>' + math(f.tex, f.fallback ? escapeHtml(f.fallback) : '') + '</td></tr>'
    ).join('');
    const pitfalls = pitfallsData.map((item) => {
      const checked = doneSet.has(item.id);
      return '<label class="pitfall-item' + (checked ? ' done' : '') + '"><input type="checkbox" data-pitfall-id="' + item.id + '"' + (checked ? ' checked' : '') + '><span>' + item.text + '</span></label>';
    }).join('');
    const templates = templatesData.map((tpl) =>
      '<div class="template-card"><h4>' + escapeHtml(tpl.title) + '</h4><ul>' + (tpl.steps || []).map((s) => '<li>' + s + '</li>').join('') + '</ul></div>'
    ).join('');

    return '<article class="panel knowledge-detail" style="--accent:#d95d39">' +
      '<div class="k-detail-head">' +
        '<div class="k-detail-top"><span class="badge badge-coral">考前速查卡</span><span class="badge badge-teal">' + sheet.length + ' 组核心公式</span></div>' +
        '<h2>公式速查与高危易错自检</h2>' +
        '<p>考前集中复核全部变换矩阵、光栅化判别式、裁剪规则、漫反射/雾化公式与 B 样条性质。</p>' +
      '</div>' +
      '<div class="k-detail-body">' +
        '<div class="k-section"><h3>一、核心公式总表</h3>' +
        '<table class="compare-table formula-table"><thead><tr><th>章节</th><th>名称</th><th>公式</th></tr></thead><tbody>' + formulas + '</tbody></table></div>' +
        (pitfalls ? '<div class="k-section"><h3>二、高频易错点自查（已核对 ' + doneSet.size + ' / ' + pitfallsData.length + '）</h3><div class="pitfall-list">' + pitfalls + '</div></div>' : '') +
        (templates ? '<div class="k-section"><h3>三、答题模板与考场复核</h3><div class="template-grid">' + templates + '</div></div>' : '') +
      '</div>' +
      '<div class="k-detail-foot"><button class="btn btn-primary" type="button" data-action="print-page">' + icon('print') + '打印速查卡</button><a class="btn btn-secondary" href="#exam">' + icon('clock') + '进入模拟考场</a></div>' +
    '</article>';
  }

  function knowledgeHTML() {
    const isCheat = state.knowledgeChapter === 'cheatsheet';
    const activeId = (!isCheat && CHAPTER_MAP[state.knowledgeChapter]) ? state.knowledgeChapter : (ALL_CHAPTERS[0] ? ALL_CHAPTERS[0].id : 'ch1');
    const active = CHAPTER_MAP[activeId] || {};
    const donePitfalls = (state.progress.pitfallsDone || []).length;
    const totalPitfalls = typeof PITFALL_CHECKLIST !== 'undefined' && Array.isArray(PITFALL_CHECKLIST) ? PITFALL_CHECKLIST.length : 0;

    const picker = ALL_CHAPTERS.map((ch) => {
      const st = chapterStats(ch.id);
      const pct = st.total ? Math.round(st.mastered / st.total * 100) : 0;
      return '<button class="chapter-picker-item' + (!isCheat && ch.id === activeId ? ' active' : '') + '" type="button" data-action="knowledge-chapter" data-id="' + ch.id + '" style="--accent:' + (ch.accent || '#0f766e') + '">' +
        '<span class="cp-num">' + escapeHtml(ch.num) + '</span>' +
        '<span class="cp-copy"><strong>' + escapeHtml(ch.title) + '</strong><small>已掌握 ' + st.mastered + ' / ' + st.total + ' 题</small></span>' +
        '<span class="cp-progress"><span style="width:' + pct + '%"></span></span>' +
      '</button>';
    }).join('') +
      '<button class="chapter-picker-item' + (isCheat ? ' active' : '') + '" type="button" data-action="knowledge-chapter" data-id="cheatsheet" style="--accent:#d95d39">' +
        '<span class="cp-num">★</span>' +
        '<span class="cp-copy"><strong>公式速查与易错自检</strong><small>已核对 ' + donePitfalls + ' / ' + totalPitfalls + ' 项</small></span>' +
        '<span class="cp-progress"><span style="width:' + (totalPitfalls ? Math.round(donePitfalls / totalPitfalls * 100) : 0) + '%"></span></span>' +
      '</button>';

    const detail = isCheat ? cheatsheetHTML() : (() => {
      const stats = chapterStats(activeId);
      const kDiagMap = typeof KNOWLEDGE_DIAGRAMS !== 'undefined' ? KNOWLEDGE_DIAGRAMS : {};
      const kMap = typeof KNOWLEDGE !== 'undefined' ? KNOWLEDGE : {};
      const kFigs = (D && kDiagMap[activeId]) ? '<div class="k-diagrams">' + D.renderFigure(kDiagMap[activeId], 'knowledge') + '</div>' : '';
      return '<article class="panel knowledge-detail" style="--accent:' + (active.accent || '#0f766e') + '">' +
        '<div class="k-detail-head">' +
          '<div class="k-detail-top"><span class="badge" style="background:' + (active.soft || '#e2f3f0') + ';color:' + (active.accent || '#0b5d57') + '">' + escapeHtml(active.label || '') + '</span>' +
          (active.priority ? '<span class="badge ' + (active.priority === 'S' ? 'badge-coral' : 'badge-neutral') + '">' + escapeHtml(active.priority) + ' 级重点</span>' : '') + '</div>' +
          '<h2>' + escapeHtml(active.title || '') + '</h2>' +
          '<p>' + escapeHtml(active.summary || '') + '</p>' +
          (active.formula ? '<div class="k-formula-banner">' + active.formula + '</div>' : '') +
        '</div>' +
        '<div class="k-detail-body">' + kFigs + (kMap[activeId] || '') + '</div>' +
        '<div class="k-detail-foot">' +
          '<button class="btn btn-primary" type="button" data-action="chapter-practice" data-chapter="' + active.id + '">' + icon('practice') + '刷本章题目（' + stats.total + '）</button>' +
          (stats.weak ? '<button class="btn btn-secondary" type="button" data-action="chapter-weak" data-chapter="' + active.id + '">' + icon('target') + '刷本章错题（' + stats.weak + '）</button>' : '') +
          '<button class="btn btn-ghost" type="button" data-action="print-page">' + icon('print') + '打印本章</button>' +
        '</div>' +
      '</article>';
    })();

    return '<div class="page-enter">' +
      pageHead('知识图谱', '六章重点与公式总览', '紧扣课堂重点，梳理核心流程、对比表格与必背公式。') +
      '<div class="knowledge-layout"><div class="chapter-picker">' + picker + '</div>' + detail + '</div>' +
    '</div>';
  }

  /* ================= 专项练习 ================= */
  function filteredQuestions() {
    const p = state.practice;
    return sortQuestions(ALL_QUESTIONS.filter((q) => {
      if (p.filterChapter !== 'all' && q.chapter !== p.filterChapter) return false;
      if (p.filterType !== 'all' && q.type !== p.filterType) return false;
      if (p.filterSyllabus !== 'all' && q.syllabus !== p.filterSyllabus) return false;
      if (p.filterStatus !== 'all' && statusOf(q) !== p.filterStatus) return false;
      return true;
    }));
  }

  function rebuildPracticeQueue(opts) {
    const keep = opts && opts.keep;
    const oldId = currentPracticeQuestion() ? currentPracticeQuestion().id : null;
    const ids = filteredQuestions().map((q) => q.id);
    state.practice.queue = ids;
    if (!ids.length) { state.practice.idx = 0; return; }
    if (keep && oldId && ids.indexOf(oldId) !== -1) state.practice.idx = ids.indexOf(oldId);
    else state.practice.idx = Math.max(0, Math.min(state.practice.idx, ids.length - 1));
  }

  function currentPracticeQuestion() {
    const id = state.practice.queue[state.practice.idx];
    return id ? QUESTION_MAP[id] : null;
  }

  function practiceAt(id, reset) {
    state.practice.filterChapter = 'all';
    state.practice.filterType = 'all';
    state.practice.filterSyllabus = 'all';
    state.practice.filterStatus = 'all';
    const ids = sortQuestions(ALL_QUESTIONS).map((q) => q.id);
    state.practice.queue = ids;
    state.practice.idx = Math.max(0, ids.indexOf(id));
    if (reset) {
      delete state.practice.revealed[id];
      delete state.practice.drafts[id];
      if (state.progress.drafts) { delete state.progress.drafts[id]; saveProgress(); }
    }
    navigate('practice');
  }

  function practiceFilterRow(label, group, options) {
    const active = state.practice[group];
    return '<div class="filter-row"><span class="filter-label">' + label + '</span><div class="filter-pills">' +
      options.map((o) => '<button class="filter-pill' + (active === o.value ? ' active' : '') + '" type="button" data-action="practice-filter" data-group="' + group + '" data-value="' + o.value + '">' + escapeHtml(o.label) + '</button>').join('') +
      '</div></div>';
  }

  function referenceHTML(q, showRate) {
    const rec = currentRecord(q.id);
    let rate = '';
    if (showRate) {
      const active = (key) => {
        if (!rec || rec.status !== (key === 'mastered' ? 'mastered' : 'weak')) return '';
        if (key === 'mastered') return ' active';
        return rec.rating === (key === 'fuzzy' ? '模糊' : '不会') ? ' active' : '';
      };
      rate = '<div class="self-rate"><span>自评掌握度</span>' +
        '<button class="rate-btn' + active('mastered') + '" type="button" data-action="practice-rate" data-rate="mastered" data-id="' + q.id + '">掌握</button>' +
        '<button class="rate-btn' + active('fuzzy') + '" type="button" data-action="practice-rate" data-rate="fuzzy" data-id="' + q.id + '">模糊</button>' +
        '<button class="rate-btn' + active('weak') + '" type="button" data-action="practice-rate" data-rate="weak" data-id="' + q.id + '">不会</button>' +
      '</div>';
    }
    return '<div class="reference">' +
      '<div class="reference-head"><strong>参考答案与解析</strong></div>' +
      '<div class="reference-body">' + renderAnswerHTML(q) + '</div>' +
      (q.rubric && q.rubric.length ? '<div class="rubric-list">' + q.rubric.map((r) => '<span>' + r + '</span>').join('') + '</div>' : '') +
      rate +
    '</div>';
  }

  function aiCacheKey(source, qid) { return source + ':' + qid; }
  function getAICache(source, qid) { return (state.progress.aiCache || {})[aiCacheKey(source, qid)] || null; }
  function setAICache(source, qid, outcome) {
    if (!outcome || !outcome.data) return;
    state.progress.aiCache = state.progress.aiCache || {};
    state.progress.aiCache[aiCacheKey(source, qid)] = { data: outcome.data, meta: outcome.meta || {} };
    const keys = Object.keys(state.progress.aiCache);
    if (keys.length > 40) {
      keys.sort((a, b) => ((state.progress.aiCache[a].meta || {}).gradedAt || 0) - ((state.progress.aiCache[b].meta || {}).gradedAt || 0));
      while (keys.length > 40) delete state.progress.aiCache[keys.shift()];
    }
    saveProgress();
  }

  function practiceHTML() {
    if (!state.practice.queue.length) rebuildPracticeQueue();
    const p = state.practice;
    const q = currentPracticeQuestion();
    const chapters = [{ value: 'all', label: '全部' }].concat(ALL_CHAPTERS.map((c) => ({ value: c.id, label: c.label })));
    const slots = [{ value: 'all', label: '全部' }].concat(ALL_SLOTS.map((s) => ({ value: s.id, label: s.shortLabel })));
    const types = [{ value: 'all', label: '全部' }].concat(['short', 'calc', 'algo'].map((t) => ({ value: t, label: ALL_TYPES[t].label })));
    const statuses = [{ value: 'all', label: '全部' }, { value: 'new', label: '未练' }, { value: 'weak', label: '待巩固' }, { value: 'mastered', label: '已掌握' }];

    const filters = '<div class="panel filter-panel">' +
      practiceFilterRow('章节', 'filterChapter', chapters) +
      practiceFilterRow('考点', 'filterSyllabus', slots) +
      practiceFilterRow('题型', 'filterType', types) +
      practiceFilterRow('状态', 'filterStatus', statuses) +
      '<div class="filter-actions"><span class="filter-hint">快捷键：← / → 切题，空格展开答案</span><div class="foot-right">' +
        '<button class="btn btn-soft btn-sm' + (p.drawerOpen ? ' active' : '') + '" type="button" data-action="practice-toggle-drawer">' + icon('list') + '题目目录（' + p.queue.length + '）</button>' +
        '<button class="btn btn-soft btn-sm" type="button" data-action="practice-reset">' + icon('reset') + '重置</button>' +
        '<button class="btn btn-primary btn-sm" type="button" data-action="practice-random10">' + icon('shuffle') + '随机 10 题</button>' +
      '</div></div></div>';

    if (!q) {
      return '<div class="page-enter">' +
        pageHead('专项练习', '按章按考点刷题', '先理清思路写出要点，再展开参考答案与图解自评。') +
        filters +
        '<div class="panel practice-empty"><div class="empty-icon">' + icon('book') + '</div><h2>当前筛选下暂无题目</h2><p>切换其他章节或重置筛选条件即可继续练习。</p><button class="btn btn-primary" type="button" data-action="practice-reset">重置筛选</button></div>' +
      '</div>';
    }

    const totalInQueue = p.queue.length;
    const progressPct = Math.round((p.idx + 1) / totalInQueue * 100);
    const queueMastered = p.queue.filter((id) => statusOf(QUESTION_MAP[id]) === 'mastered').length;
    const drawer = p.drawerOpen ? ('<div class="panel question-drawer"><div class="drawer-grid">' +
      p.queue.map((id, index) => {
        const item = QUESTION_MAP[id];
        return '<button class="drawer-item' + (index === p.idx ? ' active' : '') + ' st-' + statusOf(item) + '" type="button" data-action="practice-jump" data-index="' + index + '">' +
          '<span class="drawer-id">' + escapeHtml(item.id) + '</span><span class="drawer-title">' + escapeHtml(item.title) + '</span><span class="drawer-dot"></span></button>';
      }).join('') + '</div></div>') : '';

    const ch = CHAPTER_MAP[q.chapter];
    const revealed = !!p.revealed[q.id];
    const draft = p.drafts[q.id] || '';
    const st = statusOf(q);
    const statusBadge = st === 'mastered' ? '<span class="badge badge-green">已掌握</span>' : (st === 'weak' ? '<span class="badge badge-red">待巩固</span>' : '');
    const cachedAI = getAICache('practice', q.id);
    const aiLabel = cachedAI && cachedAI.data ? ('AI 评卷 · ' + formatNumber(cachedAI.data.score, 1) + '/' + formatNumber(cachedAI.data.full, 1)) : 'AI 评卷';
    const aiBtn = '<button class="btn btn-ai" type="button" data-action="open-ai" data-qid="' + q.id + '" data-source="practice">' + icon('sparkles') + aiLabel + '</button>';
    const noteCount = N && N.countForQuestion ? N.countForQuestion(q.id) : 0;
    const noteBtn = N ? '<button class="btn btn-soft" type="button" data-action="open-question-note" data-qid="' + q.id + '">' + icon('notes') + (noteCount ? '笔记 (' + noteCount + ')' : '记笔记') + '</button>' : '';

    return '<div class="page-enter">' +
      pageHead('专项练习', '按章按考点刷题', '先独立写下关键步骤与结论，再对照标准推导与 SVG 图解自评。') +
      filters + drawer +
      '<div class="practice-bar"><span class="practice-count">第 ' + (p.idx + 1) + ' / ' + totalInQueue + ' 题</span><div class="progress-track"><span style="width:' + progressPct + '%"></span></div><span class="practice-count">已掌握 ' + queueMastered + ' / ' + totalInQueue + '</span></div>' +
      '<article class="panel question-card">' +
        '<div class="question-head">' +
          '<div class="question-meta"><span class="badge badge-dark">' + escapeHtml(q.id) + ' · ' + escapeHtml(ch ? ch.label : '') + '</span>' + typeBadge(q) + statusBadge + '</div>' +
          '<h2 class="question-title">' + escapeHtml(q.title) + '</h2>' +
        '</div>' +
        '<div class="question-stem">' + renderStemHTML(q) + '</div>' +
        '<div class="question-body">' +
          '<textarea class="answer-input" data-draft="' + q.id + '" placeholder="在这里写下你的核心步骤、公式推导或结论（草稿自动保存本机）…" aria-label="我的作答">' + escapeHtml(draft) + '</textarea>' +
          '<div class="answer-actions">' +
            (!revealed ? '<button class="btn btn-primary" type="button" data-action="practice-reveal" data-id="' + q.id + '">' + icon('book') + '查看参考答案与图解</button>' : '') +
            aiBtn + noteBtn +
          '</div>' +
          (revealed ? referenceHTML(q, true) : '') +
        '</div>' +
        '<div class="question-foot">' +
          '<span class="tip">' + (q.points || 10) + ' 分 · 建议 ' + (q.minutes || 8) + ' 分钟' + (q.tip ? ' · ' + escapeHtml(q.tip) : '') + '</span>' +
          '<div class="foot-right">' +
            '<button class="btn btn-secondary btn-sm" type="button" data-action="practice-prev"' + (p.idx === 0 ? ' disabled' : '') + '>' + icon('arrowLeft') + '上一题</button>' +
            '<button class="btn btn-primary btn-sm" type="button" data-action="practice-next"' + (p.idx === totalInQueue - 1 ? ' disabled' : '') + '>下一题' + icon('arrowRight') + '</button>' +
          '</div>' +
        '</div>' +
      '</article>' +
    '</div>';
  }

  /* ================= 图形学交互实验室 ================= */
  function labField(label, group, field, value, opts) {
    opts = opts || {};
    const id = 'lab-' + group + '-' + field;
    const type = opts.type || 'number';
    return '<div class="field' + (opts.full ? ' full' : '') + '"><label for="' + id + '">' + label + '</label>' +
      '<input id="' + id + '" type="' + type + '" data-lab-group="' + group + '" data-lab-field="' + field + '" value="' + escapeHtml(value) + '"' +
      (opts.step ? ' step="' + opts.step + '"' : '') + (opts.min != null ? ' min="' + opts.min + '"' : '') + (opts.max != null ? ' max="' + opts.max + '"' : '') + '></div>';
  }

  function labHTML() {
    const tabs = [
      { id: 'transform', label: '2D 齐次变换' },
      { id: 'bresenham', label: 'Bresenham 直线' },
      { id: 'clip', label: 'Cohen-Sutherland 裁剪' },
      { id: 'shading', label: '漫反射与雾气' },
      { id: 'bspline', label: 'B 样条曲线' }
    ];
    const bar = '<div class="tab-bar" role="tablist">' + tabs.map((t) =>
      '<button class="tab' + (state.labTab === t.id ? ' active' : '') + '" type="button" role="tab" data-action="lab-tab" data-tab="' + t.id + '">' + t.label + '</button>'
    ).join('') + '</div>';

    let form = '';
    const L = state.lab;
    if (state.labTab === 'transform') {
      const t = L.transform;
      form = '<h2>2D 复合齐次变换</h2><p>按“绕定点缩放 → 绕定点旋转 → 平移”顺序左乘（列向量约定）。</p>' +
        '<div class="preset-row">' +
          '<button class="btn btn-soft btn-sm" type="button" data-action="lab-preset" data-preset="rot90">绕 (2,1) 转 90°</button>' +
          '<button class="btn btn-soft btn-sm" type="button" data-action="lab-preset" data-preset="scaleRot">放大 2× 并转 45°</button>' +
        '</div>' +
        '<div class="form-grid">' +
          labField('点 x', 'transform', 'px', t.px, { step: '0.5' }) +
          labField('点 y', 'transform', 'py', t.py, { step: '0.5' }) +
          labField('基准点 cx', 'transform', 'cx', t.cx, { step: '0.5' }) +
          labField('基准点 cy', 'transform', 'cy', t.cy, { step: '0.5' }) +
          labField('逆时针旋转 (°)', 'transform', 'deg', t.deg, { step: '15' }) +
          labField('平移 tx', 'transform', 'tx', t.tx, { step: '0.5' }) +
          labField('缩放 sx', 'transform', 'sx', t.sx, { step: '0.5' }) +
          labField('缩放 sy', 'transform', 'sy', t.sy, { step: '0.5' }) +
          labField('平移 ty', 'transform', 'ty', t.ty, { step: '0.5', full: true }) +
        '</div>';
    } else if (state.labTab === 'bresenham') {
      const b = L.bresenham;
      form = '<h2>Bresenham 整数画线</h2><p>输入整数端点，实时生成每步判别式、选点决策与像素网格。</p>' +
        '<div class="preset-row">' +
          '<button class="btn btn-soft btn-sm" type="button" data-action="lab-preset" data-preset="b1">(1,2) → (9,5)</button>' +
          '<button class="btn btn-soft btn-sm" type="button" data-action="lab-preset" data-preset="b2">(0,0) → (7,3)</button>' +
          '<button class="btn btn-soft btn-sm" type="button" data-action="lab-preset" data-preset="b3">(2,1) → (5,8)</button>' +
        '</div>' +
        '<div class="form-grid">' +
          labField('起点 x₀', 'bresenham', 'x0', b.x0, { step: '1' }) +
          labField('起点 y₀', 'bresenham', 'y0', b.y0, { step: '1' }) +
          labField('终点 x₁', 'bresenham', 'x1', b.x1, { step: '1' }) +
          labField('终点 y₁', 'bresenham', 'y1', b.y1, { step: '1' }) +
        '</div>';
    } else if (state.labTab === 'clip') {
      const c = L.clip;
      form = '<h2>Cohen-Sutherland 裁剪</h2><p>按 TBRL（上 8 / 下 4 / 右 2 / 左 1）4 位编码逐次求交。</p>' +
        '<div class="preset-row">' +
          '<button class="btn btn-soft btn-sm" type="button" data-action="lab-preset" data-preset="c1">穿窗两交点</button>' +
          '<button class="btn btn-soft btn-sm" type="button" data-action="lab-preset" data-preset="c2">同侧简弃</button>' +
          '<button class="btn btn-soft btn-sm" type="button" data-action="lab-preset" data-preset="c3">角区二次裁剪</button>' +
        '</div>' +
        '<div class="form-grid">' +
          labField('窗口 xmin', 'clip', 'xmin', c.xmin, { step: '1' }) +
          labField('窗口 xmax', 'clip', 'xmax', c.xmax, { step: '1' }) +
          labField('窗口 ymin', 'clip', 'ymin', c.ymin, { step: '1' }) +
          labField('窗口 ymax', 'clip', 'ymax', c.ymax, { step: '1' }) +
          labField('线段 x₀', 'clip', 'x0', c.x0, { step: '0.5' }) +
          labField('线段 y₀', 'clip', 'y0', c.y0, { step: '0.5' }) +
          labField('线段 x₁', 'clip', 'x1', c.x1, { step: '0.5' }) +
          labField('线段 y₁', 'clip', 'y1', c.y1, { step: '0.5' }) +
        '</div>';
    } else if (state.labTab === 'shading') {
      const s = L.shading;
      const isFog = s.sub === 'fog';
      form = '<h2>光照与真实感实验</h2>' +
        '<div class="preset-row">' +
          '<button class="btn btn-soft btn-sm' + (!isFog ? ' active' : '') + '" type="button" data-action="lab-shading-sub" data-sub="lambert">Lambert 漫反射</button>' +
          '<button class="btn btn-soft btn-sm' + (isFog ? ' active' : '') + '" type="button" data-action="lab-shading-sub" data-sub="fog">雾气混合 (Linear/Exp/Exp2)</button>' +
        '</div>';
      if (!isFog) {
        form += '<div class="form-grid three">' +
          labField('法线 nx', 'shading', 'nx', s.nx, { step: '0.5' }) +
          labField('法线 ny', 'shading', 'ny', s.ny, { step: '0.5' }) +
          labField('法线 nz', 'shading', 'nz', s.nz, { step: '0.5' }) +
          labField('光源 lx', 'shading', 'lx', s.lx, { step: '0.5' }) +
          labField('光源 ly', 'shading', 'ly', s.ly, { step: '0.5' }) +
          labField('光源 lz', 'shading', 'lz', s.lz, { step: '0.5' }) +
          labField('漫反射 kd', 'shading', 'kd', s.kd, { step: '0.1', min: 0, max: 1 }) +
          labField('光强 Il', 'shading', 'il', s.il, { step: '0.1', min: 0 }) +
          labField('环境光项', 'shading', 'ambient', s.ambient, { step: '0.05', min: 0 }) +
        '</div>';
      } else {
        form += '<div class="form-grid">' +
          '<div class="field full"><label for="lab-fog-mode">雾化模型</label><select id="lab-fog-mode" data-lab-group="shading" data-lab-field="fogMode">' +
            '<option value="linear"' + (s.fogMode === 'linear' ? ' selected' : '') + '>Linear 线性雾</option>' +
            '<option value="exp"' + (s.fogMode === 'exp' ? ' selected' : '') + '>Exp 指数雾 (比尔-朗伯)</option>' +
            '<option value="exp2"' + (s.fogMode === 'exp2' ? ' selected' : '') + '>Exp2 指数平方雾</option>' +
          '</select></div>' +
          labField('视距深度 d', 'shading', 'd', s.d, { step: '2', min: 0 }) +
          labField('密度 ρ (Exp/Exp2)', 'shading', 'density', s.density, { step: '0.01', min: 0 }) +
          labField('起始深度 d_min', 'shading', 'start', s.start, { step: '5', min: 0 }) +
          labField('结束深度 d_max', 'shading', 'end', s.end, { step: '5', min: 1 }) +
          labField('物体红 Cs.R', 'shading', 'sr', s.sr, { step: '0.05', min: 0, max: 1 }) +
          labField('雾色红 Cf.R', 'shading', 'fr', s.fr, { step: '0.05', min: 0, max: 1 }) +
          labField('物体绿 Cs.G', 'shading', 'sg', s.sg, { step: '0.05', min: 0, max: 1 }) +
          labField('雾色绿 Cf.G', 'shading', 'fg', s.fg, { step: '0.05', min: 0, max: 1 }) +
          labField('物体蓝 Cs.B', 'shading', 'sb', s.sb, { step: '0.05', min: 0, max: 1 }) +
          labField('雾色蓝 Cf.B', 'shading', 'fb', s.fb, { step: '0.05', min: 0, max: 1 }) +
        '</div>';
      }
    } else {
      const bs = L.bspline;
      form = '<h2>B 样条基函数与局部控制</h2><p>调整阶数 k、节点类型、参数 u 与控制点偏移，观察局部支撑性与单位分解。</p>' +
        '<div class="form-grid">' +
          '<div class="field full"><label for="lab-bs-k">阶数 k（次数 k−1）</label><select id="lab-bs-k" data-lab-group="bspline" data-lab-field="k">' +
            '<option value="3"' + (String(bs.k) === '3' ? ' selected' : '') + '>k = 3（二次 B 样条）</option>' +
            '<option value="4"' + (String(bs.k) === '4' ? ' selected' : '') + '>k = 4（三次 B 样条）</option>' +
          '</select></div>' +
          '<div class="field full"><label for="lab-bs-type">节点类型</label><select id="lab-bs-type" data-lab-group="bspline" data-lab-field="knotType">' +
            '<option value="clamped"' + (bs.knotType === 'clamped' ? ' selected' : '') + '>准均匀（插值端点）</option>' +
            '<option value="uniform"' + (bs.knotType === 'uniform' ? ' selected' : '') + '>均匀节点</option>' +
          '</select></div>' +
          labField('求值参数 u', 'bspline', 'u', bs.u, { step: '0.25' }) +
          labField('移动 P₂ 纵向偏移 Δy', 'bspline', 'moveDy', bs.moveDy, { step: '0.4' }) +
        '</div>';
    }

    return '<div class="page-enter">' +
      pageHead('交互实验室', '图形学可视化验算台', '亲手调参数、看图解、核对每一步推导结果。') +
      bar +
      '<div class="lab-layout">' +
        '<section class="panel lab-card">' + form + '</section>' +
        '<section class="panel lab-card"><h2>实时推演与可视化</h2><div id="labOutput"></div></section>' +
      '</div>' +
    '</div>';
  }

  function rgbCss(arr) {
    const c = (arr || [0, 0, 0]).map((v) => Math.max(0, Math.min(255, Math.round((Number(v) <= 1 ? Number(v) * 255 : Number(v))))));
    return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
  }

  function updateLabOutput() {
    const out = document.getElementById('labOutput');
    if (!out) return;
    if (!E) { out.innerHTML = '<p class="muted">计算引擎未加载。</p>'; return; }
    try {
      const L = state.lab;
      if (state.labTab === 'transform') {
        const t = L.transform;
        const pt = [Number(t.px) || 0, Number(t.py) || 0];
        const cx = Number(t.cx) || 0, cy = Number(t.cy) || 0;
        const sx = Number(t.sx), sy = Number(t.sy);
        const deg = Number(t.deg) || 0, tx = Number(t.tx) || 0, ty = Number(t.ty) || 0;
        const ops = [];
        if (sx !== 1 || sy !== 1) ops.push({ type: 'scaleAround', cx: cx, cy: cy, sx: Number.isFinite(sx) ? sx : 1, sy: Number.isFinite(sy) ? sy : 1 });
        if (deg !== 0) ops.push({ type: 'rotateAround', cx: cx, cy: cy, deg: deg });
        if (tx !== 0 || ty !== 0) ops.push({ type: 'translate', tx: tx, ty: ty });
        if (!ops.length) ops.push({ type: 'translate', tx: 0, ty: 0 });
        const res = E.compose2D(ops, pt);
        const fig = D ? D.renderFigure({ kind: 'transform2d', point: pt, ops: ops, pivot: [cx, cy], blank: false, caption: '2D 齐次复合变换可视化轨迹' }, 'answer') : '';
        out.innerHTML =
          '<div class="result-grid two">' +
            '<div class="result-card"><small>原始点 P</small><strong>(' + formatNumber(res.input[0], 2) + ', ' + formatNumber(res.input[1], 2) + ')</strong></div>' +
            '<div class="result-card good"><small>变换后 P′</small><strong>(' + formatNumber(res.output[0], 3) + ', ' + formatNumber(res.output[1], 3) + ')</strong></div>' +
          '</div>' +
          math('\\mathbf{M} = ' + matrixToTex(res.matrix) + ',\\quad \\mathbf{P}\' = \\mathbf{M}\\mathbf{P} = \\begin{pmatrix}' + formatNumber(res.output[0], 3) + '\\\\' + formatNumber(res.output[1], 3) + '\\\\1\\end{pmatrix}', '', { display: true }) +
          fig;
      } else if (state.labTab === 'bresenham') {
        const b = L.bresenham;
        const res = E.bresenham(Number(b.x0), Number(b.y0), Number(b.x1), Number(b.y1));
        const fig = D ? D.renderFigure({ kind: 'bresenham', x0: res.x0, y0: res.y0, x1: res.x1, y1: res.y1, blank: false, showError: true, caption: 'Bresenham 光栅化逐像素选点图' }, 'answer') : '';
        const rows = res.steps.map((st) =>
          '<tr><td>' + st.step + '</td><td>(' + st.x + ', ' + st.y + ')</td><td>' + st.d + '</td><td>' + escapeHtml(st.decision) + '</td></tr>'
        ).join('');
        out.innerHTML =
          '<div class="result-grid">' +
            '<div class="result-card"><small>初始判别式 d₀</small><strong>' + res.d0 + '</strong></div>' +
            '<div class="result-card"><small>增量 Δd (d&lt;0 / d≥0)</small><strong>+' + res.incLow + ' / ' + res.incHigh + '</strong></div>' +
            '<div class="result-card good"><small>总像素数</small><strong>' + res.points.length + ' 格</strong></div>' +
          '</div>' + fig +
          '<table class="step-table"><thead><tr><th>步数</th><th>点亮像素</th><th>判别式 d</th><th>下一步决策</th></tr></thead><tbody>' + rows + '</tbody></table>';
      } else if (state.labTab === 'clip') {
        const c = L.clip;
        const rect = { xmin: Number(c.xmin), xmax: Number(c.xmax), ymin: Number(c.ymin), ymax: Number(c.ymax) };
        const res = E.cohenSutherland(Number(c.x0), Number(c.y0), Number(c.x1), Number(c.y1), rect);
        const fig = D ? D.renderFigure({ kind: 'cohenSutherland', rect: rect, x0: Number(c.x0), y0: Number(c.y0), x1: Number(c.x1), y1: Number(c.y1), blank: false, showCodes: true, caption: 'Cohen-Sutherland 9 区编码与裁剪结果' }, 'answer') : '';
        const stepRows = res.steps.map((s) =>
          '<tr><td>第 ' + s.iter + ' 步</td><td><code>' + s.bits0 + '</code> / <code>' + s.bits1 + '</code></td><td>' + escapeHtml(s.note) + '</td></tr>'
        ).join('');
        const clippedStr = res.accepted && res.clipped
          ? '(' + formatNumber(res.clipped.x0, 2) + ', ' + formatNumber(res.clipped.y0, 2) + ') → (' + formatNumber(res.clipped.x1, 2) + ', ' + formatNumber(res.clipped.y1, 2) + ')'
          : '整段舍弃';
        out.innerHTML =
          '<div class="result-grid">' +
            '<div class="result-card"><small>初始编码 P₀ / P₁</small><strong>' + res.original.bits0 + ' / ' + res.original.bits1 + '</strong></div>' +
            '<div class="result-card ' + (res.accepted ? 'good' : 'warn') + '"><small>裁剪结论</small><strong>' + (res.accepted ? '保留可见段' : '完全舍弃') + '</strong></div>' +
            '<div class="result-card"><small>保留端点</small><strong style="font-size:15px">' + clippedStr + '</strong></div>' +
          '</div>' + fig +
          '<table class="step-table"><thead><tr><th>迭代</th><th>编码 P₀/P₁</th><th>裁剪与求交说明</th></tr></thead><tbody>' + stepRows + '</tbody></table>';
      } else if (state.labTab === 'shading') {
        const s = L.shading;
        if (s.sub !== 'fog') {
          const normal = [Number(s.nx) || 0, Number(s.ny) || 0, Number(s.nz) || 0];
          const light = [Number(s.lx) || 0, Number(s.ly) || 0, Number(s.lz) || 0];
          const kd = Number(s.kd) || 0, il = Number(s.il) || 0, amb = Number(s.ambient) || 0;
          const res = E.lambert({ normal: normal, light: light, kd: kd, lightIntensity: il, ambient: amb });
          const fig = D ? D.renderFigure({ kind: 'lambert', normal: normal, light: light, kd: kd, lightIntensity: il, ambient: amb, blank: false, caption: 'Lambert 朗伯余弦漫反射几何示意' }, 'answer') : '';
          out.innerHTML =
            '<div class="result-grid">' +
              '<div class="result-card"><small>夹角 θ</small><strong>' + res.angleDeg + '°</strong></div>' +
              '<div class="result-card"><small>max(0, n·l)</small><strong>' + res.cosTheta + '</strong></div>' +
              '<div class="result-card good"><small>漫反射 Id / 总光强</small><strong>' + res.diffuse + ' / ' + res.total + '</strong></div>' +
            '</div>' +
            math('I_d = k_d I_l \\max(0, \\hat{\\mathbf{n}}\\cdot\\hat{\\mathbf{l}}) = ' + kd + ' \\times ' + il + ' \\times ' + res.cosTheta + ' = ' + res.diffuse, '', { display: true }) +
            fig;
        } else {
          const cs = [Number(s.sr), Number(s.sg), Number(s.sb)];
          const cf = [Number(s.fr), Number(s.fg), Number(s.fb)];
          const params = { mode: s.fogMode, d: Number(s.d), start: Number(s.start), end: Number(s.end), density: Number(s.density), surfaceColor: cs, fogColor: cf };
          const res = E.fog(params);
          const fig = D ? D.renderFigure({ kind: 'fog', mode: 'all', start: params.start, end: params.end, density: params.density, d: params.d, surfaceColor: cs, fogColor: cf, caption: '三种雾化衰减曲线与深度 d 处混合效果' }, 'answer') : '';
          out.innerHTML =
            '<div class="result-grid">' +
              '<div class="result-card"><small>深度 d</small><strong>' + res.d + '</strong></div>' +
              '<div class="result-card good"><small>雾化因子 f</small><strong>' + res.factor + '</strong></div>' +
              '<div class="result-card"><small>雾色权重 (1−f)</small><strong>' + res.oneMinusF + '</strong></div>' +
            '</div>' +
            '<div class="color-swatch-row">' +
              '<span class="color-swatch"><i style="background:' + rgbCss(cs) + '"></i>物体色 Cs</span>' +
              '<span class="color-swatch"><i style="background:' + rgbCss(cf) + '"></i>雾色 Cf</span>' +
              '<span class="color-swatch"><i style="background:' + rgbCss(res.blended) + '"></i>混合结果 (' + res.blended.join(', ') + ')</span>' +
            '</div>' +
            math('C = f C_s + (1 - f) C_f = (' + res.blended.join(',\\ ') + ')', '', { display: true }) +
            fig;
        }
      } else {
        const bs = L.bspline;
        const k = Number(bs.k) || 3;
        const pts = [[0, 0], [1.5, 3.2], [3.5, 0.8], [5.5, 3.4], [7.5, 1.0]];
        const knots = E.bsplineKnots(pts.length, k, bs.knotType, false);
        const uMin = knots[k - 1], uMax = knots[pts.length];
        const uVal = E.clamp(Number(bs.u), uMin, uMax);
        const weights = pts.map((_, i) => E.round(E.bsplineBasis(i, k, uVal, knots), 4));
        const sumW = E.round(weights.reduce((a, b) => a + b, 0), 4);
        const dy = Number(bs.moveDy) || 0;
        const figCurve = D ? D.renderFigure({ kind: 'bspline', mode: 'curve', k: k, knotType: bs.knotType, controlPoints: pts, highlightU: uVal, moveIndex: 2, moveDelta: [0, dy], caption: '移动 P₂ 观察 B 样条的局部修改特性（仅影响支撑区间内曲线段）' }, 'answer') : '';
        const figBasis = D ? D.renderFigure({ kind: 'bspline', mode: 'basis', k: k, knotType: bs.knotType, controlPoints: pts, highlightU: uVal, caption: '各基函数 Nᵢ,ₖ(u) 的局部支撑区间与 u 处切片值' }, 'knowledge') : '';
        out.innerHTML =
          '<div class="result-grid">' +
            '<div class="result-card"><small>有效定义域</small><strong>[' + uMin + ', ' + uMax + ']</strong></div>' +
            '<div class="result-card"><small>当前参数 u</small><strong>' + formatNumber(uVal, 2) + '</strong></div>' +
            '<div class="result-card good"><small>单位分解 ΣNᵢ,ₖ(u)</small><strong>' + sumW + '</strong></div>' +
          '</div>' +
          math('U = [' + knots.join(',\\ ') + '],\\quad N_{i,' + k + '}(' + formatNumber(uVal, 2) + ') = [' + weights.join(',\\ ') + ']', '', { display: true }) +
          figCurve + figBasis;
      }
      renderMath(out);
    } catch (err) {
      out.innerHTML = '<div class="ai-error-box"><p class="ai-error-message">' + escapeHtml(err && err.message ? err.message : '参数无效，请调整输入值。') + '</p></div>';
    }
  }

  /* ================= 模拟考场 ================= */
  function beginExam(paperId) {
    if (state.progress.exam && state.progress.exam.submitted) {
      state.progress.bestExamPrev = Math.max(Number(state.progress.bestExamPrev) || 0, examTotal());
    }
    let chosen;
    if (paperId === 'random') {
      chosen = { id: 'random', name: '随机 100 分全真卷', items: buildBalancedPaperItems(true) };
    } else {
      const found = PAPERS.find((p) => p.id === (paperId || state.examSelectedPaper)) || PAPERS[0];
      chosen = { id: found.id, name: found.name, items: clone(found.items) };
    }
    state.aiAnswers = {};
    state.progress.exam = {
      active: true, paperId: chosen.id, paperName: chosen.name, items: chosen.items,
      startedAt: Date.now(), endAt: Date.now() + EXAM_SECONDS * 1000,
      answers: {}, scores: {}, submitted: false, submittedAt: null
    };
    state.progress.bestExam = effectiveBestExam();
    saveProgress();
    navigate('exam');
  }

  function finishExam(auto, opts) {
    opts = opts || {};
    const ex = state.progress.exam;
    if (!ex || ex.submitted) return;
    ex.active = false; ex.submitted = true; ex.submittedAt = Date.now();
    ex.answers = ex.answers || {};
    ensureExamScores(ex);
    state.progress.bestExam = effectiveBestExam();
    saveProgress();
    if (opts.render !== false) {
      if (state.view === 'exam') render({ scroll: true });
      else renderTopbar();
    }
    if (!opts.quiet) infoToast(auto ? '时间到，已自动交卷' : '已交卷，请对照参考答案自评');
  }

  function examStartHTML() {
    const best = effectiveBestExam();
    const selected = PAPERS.find((p) => p.id === state.examSelectedPaper) || PAPERS[0];
    const paperTabs = PAPERS.map((p) =>
      '<button class="btn btn-soft btn-sm' + (p.id === selected.id ? ' active' : '') + '" type="button" data-action="select-paper" data-paper="' + p.id + '">' + escapeHtml(p.name) + '</button>'
    ).join('');
    const blueprint = selected.items.map((p, i) => {
      const q = QUESTION_MAP[p.id];
      const ch = CHAPTER_MAP[q.chapter];
      return '<tr><td>' + String(i + 1).padStart(2, '0') + '</td><td>' + escapeHtml(ALL_TYPES[q.type].label) + '</td><td><strong>' + escapeHtml(q.title) + '</strong></td><td>' + escapeHtml(ch ? ch.label : '') + '</td><td>' + p.points + ' 分</td></tr>';
    }).join('');
    return '<div class="page-enter"><div class="exam-start-card">' +
      '<div class="exam-start-head"><div><div class="eyebrow"><span class="dot"></span>模拟考场 · 120 分钟</div><h1>全真限时模拟</h1><p>' + escapeHtml(selected.desc) + '</p></div>' +
      '<div class="exam-score-badge"><strong>' + (best ? formatNumber(best, 1) : '—') + '</strong><span>历史最高<br>自评分数</span></div></div>' +
      (PAPERS.length > 1 ? '<div class="preset-row" style="margin-top:20px">' + paperTabs + '</div>' : '') +
      '<div class="exam-blueprint"><table><thead><tr><th>题号</th><th>题型</th><th>题目</th><th>章节</th><th>分值</th></tr></thead><tbody>' + blueprint + '</tbody></table></div>' +
      '<div class="exam-start-actions">' +
        '<button class="btn btn-accent btn-lg" type="button" data-action="start-exam" data-paper="' + selected.id + '">' + icon('play') + '开始本套模考</button>' +
        '<button class="btn btn-primary btn-lg" type="button" data-action="start-exam" data-paper="random">' + icon('shuffle') + '随机组一套 100 分卷</button>' +
      '</div></div></div>';
  }

  function examRunHTML() {
    const ex = state.progress.exam;
    const items = currentExamItems();
    const rem = examRemaining(ex);
    const answers = ex.answers || {};
    const nav = items.map((p, i) => {
      const q = QUESTION_MAP[p.id];
      const done = String(answers[p.id] || '').trim().length > 0;
      return '<button type="button" class="' + (done ? 'answered' : '') + '" data-action="exam-scroll" data-target="exam-q-' + (i + 1) + '" data-exam-nav="' + p.id + '"><span>Q' + (i + 1) + ' · ' + escapeHtml(q.title) + '</span><span class="nav-dot"></span></button>';
    }).join('');
    const questions = items.map((p, i) => {
      const q = QUESTION_MAP[p.id];
      const ch = CHAPTER_MAP[q.chapter];
      return '<article class="panel exam-question" id="exam-q-' + (i + 1) + '">' +
        '<div class="exam-question-head"><div class="exam-qtitle"><span class="exam-qnum">' + String(i + 1).padStart(2, '0') + '</span><div><strong>' + escapeHtml(q.title) + '</strong><small>' + escapeHtml(ch ? ch.label : '') + ' · ' + escapeHtml(ALL_TYPES[q.type].label) + '</small></div></div><span class="exam-points">' + p.points + ' 分</span></div>' +
        '<div class="exam-question-body"><div class="question-stem">' + renderStemHTML(q) + '</div>' +
        '<textarea data-exam-answer="' + q.id + '" placeholder="在这里写下你的解答（手写题交卷后可拍照 AI 评卷）…" aria-label="' + escapeHtml(q.title) + '">' + escapeHtml(answers[q.id] || '') + '</textarea></div></article>';
    }).join('');
    const answered = items.filter((p) => String(answers[p.id] || '').trim()).length;
    return '<div class="exam-layout">' +
      '<aside class="exam-side"><div class="exam-timer-card"><small>剩余时间</small><div class="exam-timer' + (rem <= 600 ? ' warning' : '') + '" id="examTimer">' + formatClock(rem) + '</div><div class="exam-progress"><span id="examProgressFill" style="width:' + Math.round(answered / items.length * 100) + '%"></span></div></div>' +
      '<nav class="exam-nav" aria-label="题目导航"><small>已填 <span id="examAnswered">' + answered + '</span> / ' + items.length + '</small>' + nav + '</nav></aside>' +
      '<div><div class="exam-toolbar"><div><h1>' + escapeHtml(ex.paperName || '模拟考场') + '</h1></div><div class="foot-right"><button class="btn btn-ghost btn-sm" type="button" data-action="abort-exam">放弃</button><button class="btn btn-accent" type="button" data-action="submit-exam">' + icon('check') + '交卷</button></div></div>' +
      questions + '<div class="exam-submit-row"><span class="muted">交卷后可对照参考答案自评或用 AI 评卷</span><button class="btn btn-accent btn-lg" type="button" data-action="submit-exam">' + icon('check') + '交卷并自评</button></div></div></div>';
  }

  function examReviewHTML() {
    const ex = state.progress.exam;
    const items = currentExamItems();
    ensureExamScores(ex);
    const total = examTotal(), maxTotal = examMaxTotal(), best = effectiveBestExam();
    const cards = items.map((p, i) => {
      const q = QUESTION_MAP[p.id];
      const ch = CHAPTER_MAP[q.chapter];
      const ans = String((ex.answers || {})[p.id] || '').trim();
      const isWeak = statusOf(q) === 'weak';
      const cachedAI = getAICache('exam', q.id);
      const aiLabel = cachedAI && cachedAI.data ? ('AI · ' + formatNumber(cachedAI.data.score, 1) + '/' + formatNumber(cachedAI.data.full, 1)) : 'AI 评卷';
      return '<article class="panel exam-review-card" id="exam-review-q-' + (i + 1) + '">' +
        '<div class="exam-review-head"><div class="qleft"><span class="exam-qnum">' + String(i + 1).padStart(2, '0') + '</span><div><strong>' + escapeHtml(q.title) + '</strong><small>' + escapeHtml(ch ? ch.label : '') + ' · 满分 ' + p.points + ' 分</small></div></div>' +
        '<div class="exam-review-actions">' +
          '<label class="score-box">自评 <input type="number" min="0" max="' + p.points + '" step="0.5" value="' + (Number(ex.scores[p.id]) || 0) + '" data-exam-score="' + p.id + '" data-points="' + p.points + '"> / ' + p.points + '</label>' +
          '<button class="btn btn-ai btn-sm" type="button" data-action="open-ai" data-qid="' + q.id + '" data-source="exam">' + icon('sparkles') + aiLabel + '</button>' +
          '<button class="btn ' + (isWeak ? 'btn-danger' : 'btn-soft') + ' btn-sm" type="button" data-action="exam-toggle-weak" data-qid="' + q.id + '">' + (isWeak ? '已在错题本' : '+ 错题本') + '</button>' +
        '</div></div>' +
        '<div class="exam-review-body">' +
          '<details class="exam-stem-details" open><summary>查看题干与题图</summary><div class="question-stem exam-review-stem">' + renderStemHTML(q) + '</div></details>' +
          '<div class="my-answer' + (ans ? '' : ' empty') + '">' + (ans ? escapeHtml(ans) : '（未填写文字作答，可使用 AI 评卷上传手写照片）') + '</div>' +
          referenceHTML(q, false) +
        '</div></article>';
    }).join('');
    return '<div class="page-enter">' +
      '<div class="exam-review-top"><div><h2>模考复盘与自评</h2><p>按采分点输入每题分数（支持 0.5 分），也可使用 AI 评卷一键采纳。</p></div>' +
      '<div><div class="exam-total"><span id="examTotal">' + formatNumber(total, 1) + '</span><small>/ ' + maxTotal + ' 分</small></div><div style="margin-top:6px;font-size:13.5px;color:rgba(255,255,255,.7)">历史最佳 <span id="examBest">' + formatNumber(best, 1) + '</span> 分</div></div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:20px">' +
        '<button class="btn btn-secondary" type="button" data-action="back-exam-start">' + icon('reset') + '重选试卷 / 再考一次</button>' +
        '<button class="btn btn-soft" type="button" data-action="print-page">' + icon('print') + '打印复盘卷</button>' +
      '</div>' + cards + '</div>';
  }

  function examHTML() {
    const ex = state.progress.exam;
    if (!ex) return examStartHTML();
    if (ex.submitted) return examReviewHTML();
    if (ex.active) return examRunHTML();
    return examStartHTML();
  }

  /* ================= 错题本 ================= */
  function wrongHTML() {
    const weak = weakQuestions().sort((a, b) => (((currentRecord(b.id) || {}).last || 0) - ((currentRecord(a.id) || {}).last || 0)));
    const header = pageHead('错题本', '待巩固题目清单', '自评为模糊/不会或模考标记的题目会自动汇总在这里。',
      weak.length ? '<button class="btn btn-primary" type="button" data-action="practice-wrong">' + icon('play') + '逐道刷错题（' + weak.length + '）</button>' : '');
    if (!weak.length) {
      return '<div class="page-enter">' + header + '<div class="panel empty-state"><div class="empty-icon">' + icon('check') + '</div><h2>错题本已清空</h2><p>去专项练习攻克新题，或者开启一场全真模拟考试吧。</p><div style="display:flex;justify-content:center;gap:10px"><a class="btn btn-primary" href="#practice">去专项练习</a><a class="btn btn-secondary" href="#exam">去模拟考场</a></div></div></div>';
    }
    const cards = weak.map((q) => {
      const ch = CHAPTER_MAP[q.chapter];
      const nCount = N && N.countForQuestion ? N.countForQuestion(q.id) : 0;
      const nBtn = N ? '<button class="btn btn-soft btn-sm" type="button" data-action="open-question-note" data-qid="' + q.id + '">' + icon('notes') + (nCount ? '笔记 (' + nCount + ')' : '记笔记') + '</button>' : '';
      return '<article class="wrong-card">' +
        '<div class="wrong-meta"><span class="badge badge-dark">' + escapeHtml(q.id) + ' · ' + escapeHtml(ch ? ch.label : '') + '</span>' + typeBadge(q) + '</div>' +
        '<h3>' + escapeHtml(q.title) + '</h3>' +
        '<p>' + escapeHtml(stemPreview(q.stem, 130)) + '</p>' +
        '<div class="wrong-foot">' +
          nBtn +
          '<button class="btn btn-soft btn-sm" type="button" data-action="remove-weak" data-id="' + q.id + '">' + icon('check') + '标为掌握</button>' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="redo-question" data-id="' + q.id + '">' + icon('play') + '重做</button>' +
        '</div></article>';
    }).join('');
    return '<div class="page-enter">' + header + '<div class="wrong-grid">' + cards + '</div></div>';
  }

  /* ================= AI 评卷入口 ================= */
  function openAIGrading(q, source) {
    if (!q || !AIUI) { infoToast('AI 评卷组件未就绪'); return; }
    const isExam = source === 'exam';
    const points = isExam ? (examPointsFor(q.id) || q.points || 10) : (q.points || 10);
    const ex = state.progress.exam;
    const initial = isExam
      ? (typeof state.aiAnswers[q.id] === 'string' ? state.aiAnswers[q.id] : ((ex && ex.answers && ex.answers[q.id]) || ''))
      : (state.practice.drafts[q.id] || '');
    const ch = CHAPTER_MAP[q.chapter];
    const cached = getAICache(isExam ? 'exam' : 'practice', q.id);
    const initialResult = (cached && cached.data && Number(cached.data.full) === Number(points)) ? cached : null;

    AIUI.open({
      title: q.title,
      typeLabel: (ALL_TYPES[q.type] || {}).label || '',
      chapterLabel: ch ? ch.label + ' · ' + ch.title : '',
      stemHtml: renderStemHTML(q),
      answerHtml: renderAnswerHTML(q),
      rubric: q.rubric || [],
      tip: q.tip || '',
      stemText: htmlToPromptText(q.stem),
      referenceText: htmlToPromptText(q.answer),
      rubricTexts: (q.rubric || []).map((r) => htmlToPromptText(r)),
      points: points,
      origPoints: q.points || 10,
      sourceLabel: isExam ? '模拟考场' : '专项练习',
      initialAnswer: initial,
      initialResult: initialResult,
      onAnswerChange: function (text) {
        if (isExam) state.aiAnswers[q.id] = text;
        else {
          state.practice.drafts[q.id] = text;
          state.progress.drafts = state.progress.drafts || {};
          state.progress.drafts[q.id] = text;
          saveProgress();
          const ta = document.querySelector('[data-draft="' + q.id + '"]');
          if (ta && ta.value !== text) ta.value = text;
        }
      },
      onResult: function (outcome) {
        setAICache(isExam ? 'exam' : 'practice', q.id, outcome);
        if (state.view === 'practice' || state.view === 'exam') render({ scroll: false });
      },
      onAdoptScore: isExam ? function (score) {
        const cur = state.progress.exam;
        if (!cur || !cur.submitted) return;
        const clamped = Math.max(0, Math.min(points, Math.round(Number(score) * 2) / 2));
        cur.scores = cur.scores || {};
        cur.scores[q.id] = clamped;
        const input = document.querySelector('[data-exam-score="' + q.id + '"]');
        if (input) input.value = String(clamped);
        updateExamScoreUI();
      } : null,
      onUpdateMastery: !isExam ? function (rate) {
        if (rate === 'mastered') writeRecord(q.id, 'mastered', '已掌握');
        else writeRecord(q.id, 'weak', rate === 'fuzzy' ? '模糊' : '不会');
        renderSidebar();
        if (state.view === 'practice') render({ scroll: false });
      } : null
    });
  }

  /* ================= 进度导入导出 ================= */
  function exportProgress() {
    try {
      const payload = { app: 'cg-sprint', version: 1, exportedAt: new Date().toISOString(), progress: state.progress };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cg-sprint-progress-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      infoToast('已导出学习进度文件');
    } catch (err) {
      infoToast('导出失败');
    }
  }

  function importProgressFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const incoming = parsed && parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : parsed;
        if (!incoming || typeof incoming !== 'object') throw new Error('无效格式');
        const merged = sanitizeProgress(incoming);
        state.progress = merged;
        state.practice.drafts = Object.assign({}, merged.drafts || {});
        state.aiAnswers = {};
        saveProgress();
        rebuildPracticeQueue();
        render({ scroll: false });
        infoToast('已成功导入学习进度');
      } catch (err) {
        infoToast('导入失败：JSON 文件格式不正确');
      }
    };
    reader.readAsText(file);
  }

  /* ================= 3D 立方体交互 ================= */
  function initCubeStage() {
    const scene = document.querySelector('[data-cube-scene]');
    if (!scene || scene.dataset.bound === '1') return;
    scene.dataset.bound = '1';
    const orbit = scene.querySelector('[data-cube-orbit]');
    if (!orbit || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    let dragging = false, moved = false, startX = 0, startY = 0, baseRx = -16, baseRy = -26, curRx = -16, curRy = -26, downFace = null;
    const apply = () => {
      orbit.style.setProperty('--cube-rx', curRx.toFixed(2) + 'deg');
      orbit.style.setProperty('--cube-ry', curRy.toFixed(2) + 'deg');
    };
    scene.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const cs = window.getComputedStyle(orbit);
      baseRx = parseFloat(cs.getPropertyValue('--cube-rx')) || -16;
      baseRy = parseFloat(cs.getPropertyValue('--cube-ry')) || -26;
      curRx = baseRx; curRy = baseRy; startX = e.clientX; startY = e.clientY;
      dragging = true; moved = false;
      downFace = e.target && e.target.closest ? e.target.closest('[data-cube-chapter]') : null;
      scene.classList.add('is-dragging');
      try { scene.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    scene.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 6) moved = true;
      curRy = baseRy + dx * 0.35;
      curRx = Math.max(-75, Math.min(75, baseRx - dy * 0.32));
      apply();
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false; scene.classList.remove('is-dragging');
      if (!moved && downFace && downFace.dataset.cubeChapter) {
        state.practice.filterChapter = downFace.dataset.cubeChapter;
        state.practice.filterType = 'all'; state.practice.filterSyllabus = 'all'; state.practice.filterStatus = 'all';
        rebuildPracticeQueue();
        navigate('practice');
      }
      downFace = null;
    };
    scene.addEventListener('pointerup', endDrag);
    scene.addEventListener('pointercancel', endDrag);
    scene.addEventListener('lostpointercapture', endDrag);
  }

  /* ================= 渲染总控 ================= */
  function viewHTML() {
    if (state.view === 'dashboard') return dashboardHTML();
    if (state.view === 'knowledge') return knowledgeHTML();
    if (state.view === 'practice') return practiceHTML();
    if (state.view === 'lab') return labHTML();
    if (state.view === 'exam') return examHTML();
    if (state.view === 'wrong') return wrongHTML();
    if (state.view === 'notes') return N ? N.renderView() : '';
    return dashboardHTML();
  }

  function render(opts) {
    opts = opts || {};
    renderSidebar();
    renderTopbar();
    const main = document.getElementById('main');
    main.innerHTML = viewHTML();
    renderMath(main);
    initCubeStage();
    document.title = (VIEW_MAP[state.view] ? VIEW_MAP[state.view].label : '总览') + ' · 图形学冲刺舱';
    if (state.view === 'lab') updateLabOutput();
    if (opts.scroll) window.scrollTo(0, 0);
  }

  function scrollToQuestion() {
    requestAnimationFrame(() => {
      const el = document.querySelector('.question-card');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function updateExamAnsweredUI() {
    if (state.view !== 'exam') return;
    const ex = state.progress.exam;
    if (!ex || ex.submitted) return;
    const items = currentExamItems();
    const answered = items.filter((p) => String((ex.answers || {})[p.id] || '').trim().length > 0).length;
    const count = document.getElementById('examAnswered');
    if (count) count.textContent = String(answered);
    const fill = document.getElementById('examProgressFill');
    if (fill) fill.style.width = Math.round(answered / items.length * 100) + '%';
    document.querySelectorAll('[data-exam-nav]').forEach((btn) => {
      btn.classList.toggle('answered', String((ex.answers || {})[btn.dataset.examNav] || '').trim().length > 0);
    });
  }

  function updateExamScoreUI() {
    const ex = state.progress.exam;
    if (!ex) return;
    ensureExamScores(ex);
    const total = examTotal();
    const totalEl = document.getElementById('examTotal');
    if (totalEl) totalEl.textContent = formatNumber(total, 1);
    const best = effectiveBestExam();
    state.progress.bestExam = best;
    const bestEl = document.getElementById('examBest');
    if (bestEl) bestEl.textContent = formatNumber(best, 1);
    saveProgress();
  }

  function tick() {
    const ex = activeExam();
    if (!ex) return;
    const rem = examRemaining(ex);
    const live = document.getElementById('liveExamTimer');
    if (live) live.textContent = formatClock(rem);
    if (state.view === 'exam') {
      const timer = document.getElementById('examTimer');
      if (timer) { timer.textContent = formatClock(rem); timer.classList.toggle('warning', rem <= 600); }
    }
    if (rem <= 0) finishExam(true);
  }

  /* ================= 事件代理 ================= */
  function handleClick(event) {
    if (event.target.closest('.nav-item')) { closeSidebar(); return; }
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    const p = state.practice;

    switch (action) {
      case 'toggle-sidebar': openSidebar(); return;
      case 'close-sidebar': closeSidebar(); return;
      case 'export-progress': exportProgress(); return;
      case 'import-progress': { const inp = document.getElementById('importProgressInput'); if (inp) inp.click(); return; }
      case 'print-page': window.print(); return;
      case 'reset-progress':
        if (!window.confirm('将清空所有刷题进度、错题本、草稿与模考记录，确定吗？')) return;
        state.progress = blankProgress();
        state.practice.revealed = {}; state.practice.drafts = {}; state.aiAnswers = {};
        rebuildPracticeQueue();
        try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* ignore */ }
        closeSidebar(); render({ scroll: false }); infoToast('已重置本地进度'); return;
      case 'open-cheatsheet': state.knowledgeChapter = 'cheatsheet'; navigate('knowledge'); return;
      case 'plan-mode': state.planMode = el.dataset.mode === '3day' ? '3day' : '7day'; render({ scroll: false }); return;
      case 'plan-jump':
        if (el.dataset.chapter === 'exam') { navigate('exam'); return; }
        if (CHAPTER_MAP[el.dataset.chapter]) { state.knowledgeChapter = el.dataset.chapter; navigate('knowledge'); return; }
        navigate('practice'); return;
      case 'slot-practice':
        p.filterChapter = 'all'; p.filterType = 'all'; p.filterStatus = 'all';
        p.filterSyllabus = el.dataset.syllabus || 'all';
        rebuildPracticeQueue(); navigate('practice'); return;
      case 'open-lab': state.labTab = el.dataset.tab || 'transform'; navigate('lab'); return;
      case 'lab-tab': state.labTab = el.dataset.tab || 'transform'; render({ scroll: false }); return;
      case 'lab-shading-sub': state.lab.shading.sub = el.dataset.sub === 'fog' ? 'fog' : 'lambert'; render({ scroll: false }); return;
      case 'lab-preset': {
        const pr = el.dataset.preset;
        if (pr === 'rot90') state.lab.transform = { px: '4', py: '2', cx: '2', cy: '1', deg: '90', sx: '1', sy: '1', tx: '0', ty: '0' };
        else if (pr === 'scaleRot') state.lab.transform = { px: '3', py: '1', cx: '0', cy: '0', deg: '45', sx: '2', sy: '2', tx: '1', ty: '1' };
        else if (pr === 'b1') state.lab.bresenham = { x0: '1', y0: '2', x1: '9', y1: '5' };
        else if (pr === 'b2') state.lab.bresenham = { x0: '0', y0: '0', x1: '7', y1: '3' };
        else if (pr === 'b3') state.lab.bresenham = { x0: '2', y0: '1', x1: '5', y1: '8' };
        else if (pr === 'c1') state.lab.clip = { xmin: '2', xmax: '8', ymin: '2', ymax: '6', x0: '0', y0: '1', x1: '10', y1: '7' };
        else if (pr === 'c2') state.lab.clip = { xmin: '2', xmax: '8', ymin: '2', ymax: '6', x0: '0', y0: '7', x1: '9', y1: '8' };
        else if (pr === 'c3') state.lab.clip = { xmin: '2', xmax: '8', ymin: '2', ymax: '6', x0: '1', y0: '7', x1: '6', y1: '3' };
        render({ scroll: false }); return;
      }
      case 'recommendation': if (el.dataset.id) practiceAt(el.dataset.id, false); return;
      case 'open-ai': {
        const q = QUESTION_MAP[el.dataset.qid];
        if (q) openAIGrading(q, el.dataset.source === 'exam' ? 'exam' : 'practice');
        return;
      }
      case 'open-question-note': {
        if (N && el.dataset.qid) N.openForQuestion(el.dataset.qid);
        return;
      }
      case 'knowledge-chapter': state.knowledgeChapter = el.dataset.id || 'ch1'; render({ scroll: true }); return;
      case 'chapter-practice':
        p.filterChapter = el.dataset.chapter || 'all'; p.filterType = 'all'; p.filterSyllabus = 'all'; p.filterStatus = 'all';
        rebuildPracticeQueue(); navigate('practice'); return;
      case 'chapter-weak':
        p.filterChapter = el.dataset.chapter || 'all'; p.filterType = 'all'; p.filterSyllabus = 'all'; p.filterStatus = 'weak';
        rebuildPracticeQueue(); navigate('practice'); return;
      case 'practice-filter': {
        const g = el.dataset.group, v = el.dataset.value;
        if (['filterChapter', 'filterType', 'filterSyllabus', 'filterStatus'].includes(g)) {
          p[g] = v; rebuildPracticeQueue(); render({ scroll: false });
        }
        return;
      }
      case 'practice-toggle-drawer': p.drawerOpen = !p.drawerOpen; render({ scroll: false }); return;
      case 'practice-jump': {
        const i = Number(el.dataset.index);
        if (Number.isInteger(i) && i >= 0 && i < p.queue.length) { p.idx = i; p.drawerOpen = false; render({ scroll: false }); scrollToQuestion(); }
        return;
      }
      case 'practice-reset':
        p.filterChapter = 'all'; p.filterType = 'all'; p.filterSyllabus = 'all'; p.filterStatus = 'all';
        rebuildPracticeQueue(); render({ scroll: false }); return;
      case 'practice-random10': {
        const base = filteredQuestions();
        if (!base.length) { infoToast('当前筛选下没有题目'); return; }
        p.queue = shuffle(base.map((q) => q.id)).slice(0, 10); p.idx = 0;
        render({ scroll: false }); scrollToQuestion(); infoToast('已随机抽取 ' + p.queue.length + ' 题'); return;
      }
      case 'practice-reveal': if (el.dataset.id) { p.revealed[el.dataset.id] = true; render({ scroll: false }); } return;
      case 'practice-rate': {
        const id = el.dataset.id, rate = el.dataset.rate;
        if (!id) return;
        if (rate === 'mastered') { writeRecord(id, 'mastered', '已掌握'); infoToast('已标为掌握'); }
        else { writeRecord(id, 'weak', rate === 'fuzzy' ? '模糊' : '不会'); infoToast('已加入错题本'); }
        render({ scroll: false }); return;
      }
      case 'practice-prev': if (p.idx > 0) { p.idx--; render({ scroll: false }); scrollToQuestion(); } return;
      case 'practice-next': if (p.idx < p.queue.length - 1) { p.idx++; render({ scroll: false }); scrollToQuestion(); } return;
      case 'select-paper': state.examSelectedPaper = el.dataset.paper || PAPERS[0].id; render({ scroll: false }); return;
      case 'start-exam': if (activeExam()) { navigate('exam'); return; } beginExam(el.dataset.paper || state.examSelectedPaper); return;
      case 'abort-exam':
        if (!window.confirm('放弃本次模考会清空当前作答，确定吗？')) return;
        state.progress.exam = null; state.aiAnswers = {}; saveProgress(); render({ scroll: true }); return;
      case 'submit-exam': finishExam(false); return;
      case 'back-exam-start':
        if (state.progress.exam && state.progress.exam.submitted) state.progress.bestExamPrev = Math.max(Number(state.progress.bestExamPrev) || 0, examTotal());
        state.progress.exam = null; state.aiAnswers = {}; state.progress.bestExam = effectiveBestExam();
        saveProgress(); render({ scroll: true }); return;
      case 'exam-toggle-weak': {
        const qid = el.dataset.qid, q = QUESTION_MAP[qid];
        if (!q) return;
        if (statusOf(q) === 'weak') { writeRecord(qid, 'mastered', '已掌握'); infoToast('已移出错题本'); }
        else { writeRecord(qid, 'weak', '待巩固'); infoToast('已加入错题本'); }
        render({ scroll: false }); return;
      }
      case 'exam-scroll': { const t = document.getElementById(el.dataset.target || ''); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      case 'redo-question': if (el.dataset.id) practiceAt(el.dataset.id, true); return;
      case 'remove-weak': if (el.dataset.id) { writeRecord(el.dataset.id, 'mastered', '已掌握'); infoToast('已标为掌握'); render({ scroll: false }); } return;
      case 'practice-wrong':
        p.filterChapter = 'all'; p.filterType = 'all'; p.filterSyllabus = 'all'; p.filterStatus = 'weak';
        rebuildPracticeQueue(); navigate('practice'); return;
      case 'random-question': {
        if (!ALL_QUESTIONS.length) return;
        p.filterChapter = 'all'; p.filterType = 'all'; p.filterSyllabus = 'all'; p.filterStatus = 'all';
        const ids = sortQuestions(ALL_QUESTIONS).map((q) => q.id);
        p.queue = ids;
        let i = Math.floor(Math.random() * ids.length);
        const cur = currentPracticeQuestion();
        if (ids.length > 1 && state.view === 'practice' && cur && ids[i] === cur.id) i = (i + 1) % ids.length;
        p.idx = i; navigate('practice'); return;
      }
      default: return;
    }
  }

  function handleInput(event) {
    const el = event.target;
    if (!el || !el.matches) return;
    if (el.matches('[data-draft]')) {
      const qid = el.dataset.draft;
      state.practice.drafts[qid] = el.value;
      state.progress.drafts = state.progress.drafts || {};
      state.progress.drafts[qid] = el.value;
      saveProgress(); return;
    }
    if (el.matches('[data-lab-field]')) {
      const g = el.dataset.labGroup, f = el.dataset.labField;
      if (state.lab[g]) state.lab[g][f] = el.value;
      updateLabOutput(); return;
    }
    if (el.matches('[data-exam-answer]')) {
      const ex = state.progress.exam;
      if (!ex || !ex.active || ex.submitted) return;
      ex.answers = ex.answers || {};
      ex.answers[el.dataset.examAnswer] = el.value;
      saveProgress(); updateExamAnsweredUI(); return;
    }
    if (el.matches('[data-exam-score]')) {
      const ex = state.progress.exam;
      if (!ex || !ex.submitted) return;
      const max = Number(el.dataset.points) || 0;
      let val = Number(el.value);
      if (!Number.isFinite(val)) val = 0;
      if (val < 0) { val = 0; el.value = '0'; }
      if (val > max) { val = max; el.value = String(max); }
      ex.scores = ex.scores || {};
      ex.scores[el.dataset.examScore] = val;
      updateExamScoreUI(); return;
    }
  }

  function handleChange(event) {
    const el = event.target;
    if (!el || !el.matches) return;
    if (el.id === 'importProgressInput') {
      const f = el.files && el.files[0]; el.value = '';
      if (f) importProgressFile(f);
      return;
    }
    if (el.matches('[data-lab-field]') && el.tagName === 'SELECT') {
      const g = el.dataset.labGroup, f = el.dataset.labField;
      if (state.lab[g]) state.lab[g][f] = el.value;
      updateLabOutput(); return;
    }
    if (el.matches('[data-plan-day]')) {
      const day = Number(el.dataset.planDay);
      const key = el.dataset.planMode === '3day' ? 'fastPlanDone' : 'planDone';
      const set = new Set(state.progress[key] || []);
      if (el.checked) set.add(day); else set.delete(day);
      state.progress[key] = [...set].sort((a, b) => a - b);
      saveProgress(); render({ scroll: false }); return;
    }
    if (el.matches('[data-pitfall-id]')) {
      const set = new Set(state.progress.pitfallsDone || []);
      if (el.checked) set.add(el.dataset.pitfallId); else set.delete(el.dataset.pitfallId);
      state.progress.pitfallsDone = [...set];
      saveProgress(); render({ scroll: false }); return;
    }
  }

  function handleKeydown(event) {
    if (N && N.isLightboxOpen && N.isLightboxOpen()) return;
    if (event.key === 'Escape') { closeSidebar(); return; }
    if (AIUI && AIUI.isOpen && AIUI.isOpen()) return;
    if (event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    if (state.view !== 'practice') return;
    const p = state.practice;
    const q = currentPracticeQuestion();
    if (!q) return;
    if (event.key === 'ArrowLeft' && p.idx > 0) {
      event.preventDefault(); p.idx--; render({ scroll: false }); scrollToQuestion();
    } else if (event.key === 'ArrowRight' && p.idx < p.queue.length - 1) {
      event.preventDefault(); p.idx++; render({ scroll: false }); scrollToQuestion();
    } else if (event.key === ' ' && !p.revealed[q.id]) {
      event.preventDefault(); p.revealed[q.id] = true; render({ scroll: false });
    }
  }

  function init() {
    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('change', handleChange);
    document.addEventListener('keydown', handleKeydown);
    window.addEventListener('hashchange', () => {
      const view = location.hash.replace(/^#/, '') || 'dashboard';
      state.view = VIEW_MAP[view] ? view : 'dashboard';
      closeSidebar(); render({ scroll: true });
    });
    const hashView = location.hash.replace(/^#/, '');
    state.view = VIEW_MAP[hashView] ? hashView : 'dashboard';
    rebuildPracticeQueue();
    const ex = state.progress.exam;
    if (ex && ex.active && !ex.submitted && examRemaining(ex) <= 0) finishExam(true, { render: false, quiet: true });
    if (N && N.init) {
      N.init({
        isActiveView: function () { return state.view === 'notes'; },
        getChapters: function () { return ALL_CHAPTERS; },
        getQuestions: function () { return ALL_QUESTIONS; },
        getQuestionById: function (id) { return QUESTION_MAP[id] || null; },
        navigateToNotes: function () { navigate('notes'); },
        openQuestion: function (qid) { practiceAt(qid, false); },
        toast: infoToast,
        onUpdate: function (opts) {
          if (state.view === 'notes' || (opts && opts.fromInit && (state.view === 'practice' || state.view === 'wrong'))) {
            render({ scroll: false });
          } else {
            renderSidebar();
          }
        }
      });
    }
    render({ scroll: false });
    tick();
    setInterval(tick, 1000);
  }

  init();
})();
