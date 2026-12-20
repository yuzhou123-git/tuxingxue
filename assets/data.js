/* 计算机图形学 · 章节框架、7 大考纲槽位、公式速查、易错清单、复习路线与精炼知识地图 */

const CHAPTERS = [
  {
    id: 'ch1', num: '01', label: '第 1 章', title: '渲染管线与图元绘制',
    short: '管线全流程 · 直线光栅化', priority: 'S', weight: 96,
    accent: '#0f6b75', soft: '#e3f2f3',
    exam: '必考流程 + 画线手算',
    summary: '现代实时渲染管线核心阶段与坐标空间变换链；顶点图元装配模式、DDA 与 Bresenham / 中点画线整数递推。',
    keywords: ['渲染管线', '坐标空间链', '图元模式', 'Bresenham'],
    formula: '<span class="math" data-tex="d_0 = 2\\Delta y - \\Delta x,\\quad d_{k+1} = d_k + 2\\Delta y - 2\\Delta x\\cdot \\mathbb{I}(d_k \\ge 0)">d₀ = 2Δy − Δx</span>'
  },
  {
    id: 'ch2', num: '02', label: '第 2 章', title: '坐标变换与投影',
    short: '齐次复合变换 · 透视投影', priority: 'S', weight: 98,
    accent: '#1e4b7a', soft: '#e5eef7',
    exam: '核心计算：变换 + 投影',
    summary: '齐次坐标、2D/3D 复合变换（绕任意点/轴旋转缩放）、LookAt 观察矩阵、正交与透视投影矩阵及透视除法。',
    keywords: ['齐次坐标', '复合变换', 'LookAt 观察', '透视除法'],
    formula: '<span class="math" data-tex="\\mathbf{p}_{\\text{clip}} = M_{\\text{proj}} M_{\\text{view}} M_{\\text{model}} \\mathbf{p},\\quad \\mathbf{p}_{\\text{ndc}} = \\dfrac{(x_c, y_c, z_c)}{w_c}">p_clip = P·V·M·p</span>'
  },
  {
    id: 'ch3', num: '03', label: '第 3 章', title: '多边形填充与裁剪',
    short: '取正取反 · 编码/逐边裁剪', priority: 'S', weight: 95,
    accent: '#c96a2b', soft: '#fbf0e6',
    exam: '必考原理 + 算法手算',
    summary: '多边形内外判定（奇偶取反、顶点同侧异侧、非零环绕 +1/−1）、扫描线 ET/AET、正反面 CCW/CW，及 CS/LB/SH 裁剪与 3D 裁剪空间。',
    keywords: ['奇偶取反', '非零环绕', '扫描线 AET', 'Cohen-Sutherland'],
    formula: '<span class="math" data-tex="-w_c \\le x_c, y_c, z_c \\le w_c,\\quad p_k t \\le q_k">−w_c ≤ x_c, y_c, z_c ≤ w_c</span>'
  },
  {
    id: 'ch4', num: '04', label: '第 4 章', title: '几何表示与构造几何',
    short: '三角形网格 · CSG 树', priority: 'A', weight: 84,
    accent: '#6357b5', soft: '#eeecfa',
    exam: '表示对比 + 拓扑/CSG',
    summary: '独立三角形、三角形带（Strip）与三角形扇（Fan）顶点复用；索引网格与半边拓扑；CSG 正则布尔树与 B-Rep 对比。',
    keywords: ['Strip / Fan', '顶点索引表', '半边结构', 'CSG 布尔树'],
    formula: '<span class="math" data-tex="V_{\\text{ind}} = 3N,\\quad V_{\\text{strip}} = V_{\\text{fan}} = N + 2">独立 3N，带/扇 N+2</span>'
  },
  {
    id: 'ch5', num: '05', label: '第 5 章', title: '光照模型与真实感',
    short: '漫反射计算 · 雾气混合', priority: 'S', weight: 94,
    accent: '#b94e3c', soft: '#faeae6',
    exam: '必考计算：漫反射 + 雾化',
    summary: 'Lambert 朗伯余弦漫反射与 Phong/Blinn-Phong 模型、Gouraud/Phong 着色对比；真实感雾气衰减（Linear/Exp/Exp2）与混合。',
    keywords: ['Lambert 漫反射', 'Phong 着色', '雾气衰减', 'Alpha / 阴影'],
    formula: '<span class="math" data-tex="I_d = k_d I_l \\max(0, \\mathbf{n}\\cdot\\mathbf{l}),\\quad C = f C_s + (1-f) C_f">I_d = k_d I_l max(0, n·l)</span>'
  },
  {
    id: 'ch6', num: '06', label: '第 6 章', title: '参数曲线与 B 样条',
    short: 'de Boor-Cox · 局部控制', priority: 'S', weight: 90,
    accent: '#2e7d5b', soft: '#e5f4ec',
    exam: '递推手算 + 性质辨析',
    summary: 'B 样条引入动机、k 阶（k−1 次）de Boor-Cox 递推、局部支撑与节点重数连续性、均匀/准均匀分类及张量积曲面。',
    keywords: ['de Boor-Cox', '局部支撑', '节点重数', '张量积曲面'],
    formula: '<span class="math" data-tex="C(u) = \\sum_{i=0}^{n} P_i N_{i,k}(u),\\quad u \\in [u_{k-1}, u_{n+1}]">C(u) = Σ P_i N_{i,k}(u)</span>'
  }
];

const QUESTION_TYPES = {
  short: { label: '原理与辨析', fullLabel: '一、概念原理与辨析题', color: '#1e4b7a', soft: '#e5eef7' },
  calc: { label: '计算与推导', fullLabel: '二、数学计算与推导题', color: '#c96a2b', soft: '#fbf0e6' },
  algo: { label: '算法与构造', fullLabel: '三、图形算法与构造题', color: '#0f6b75', soft: '#e3f2f3' }
};

/* 老师划定的 7 大高频考纲槽位 */
const SYLLABUS_SLOTS = [
  {
    id: 'pipeline', code: '01', shortLabel: '渲染管线与图元',
    title: '渲染管线完整流程与顶点图元装配',
    detail: '必考核心主线：应用 → 顶点处理 → 图元装配与齐次裁剪 → 光栅化 → 片元处理与 Z-Buffer，及 GL_LINES/STRIP/LOOP 图元模式。',
    chapters: ['ch1'], color: '#0f6b75', soft: '#e3f2f3'
  },
  {
    id: 'transform', code: '02', shortLabel: '坐标变换与投影',
    title: '世界坐标变换、观察系与正交/透视投影',
    detail: '齐次坐标、绕任意点/轴复合变换、LookAt 观察矩阵、正交 vs 透视投影矩阵与透视除法计算。',
    chapters: ['ch2'], color: '#1e4b7a', soft: '#e5eef7'
  },
  {
    id: 'raster', code: '03', shortLabel: '画线与多边形填充',
    title: '直线光栅化与多边形填充“取正取反”',
    detail: 'DDA / Bresenham / 中点画线手算；奇偶规则标志取反、顶点同侧异侧、非零环绕 +1/−1、扫描线 ET/AET 与 CCW/CW 正反面。',
    chapters: ['ch1', 'ch3'], color: '#c96a2b', soft: '#fbf0e6'
  },
  {
    id: 'clip', code: '04', shortLabel: '2D / 3D 裁剪',
    title: 'Cohen-Sutherland、Liang-Barsky 与逐边裁剪',
    detail: 'TBRL 编码简取简弃求交、参数化出入边界 t 区间、Sutherland-Hodgman 4 情形手算及 3D 齐次裁剪空间。',
    chapters: ['ch3'], color: '#a84f32', soft: '#faeae4'
  },
  {
    id: 'geometry', code: '05', shortLabel: '三角形与 CSG',
    title: '三角形表示方式与构造实体几何（CSG）',
    detail: '独立三角形 vs Strip / Fan 顶点数与绕序、顶点索引表与半边拓扑、CSG 正则布尔树与 B-Rep 对比。',
    chapters: ['ch4'], color: '#6357b5', soft: '#eeecfa'
  },
  {
    id: 'lighting', code: '06', shortLabel: '漫反射与雾气真实感',
    title: 'Lambert 漫反射光照与真实感雾气原理',
    detail: '法线/光线归一化点积漫反射计算、Phong/Blinn-Phong 与着色对比；雾气物理机制与 Linear/Exp/Exp2 混合计算。',
    chapters: ['ch5'], color: '#b94e3c', soft: '#faeae6'
  },
  {
    id: 'curve', code: '07', shortLabel: 'B 样条曲线曲面',
    title: 'B 样条基函数递推、性质与张量积曲面',
    detail: 'k 阶 B 样条 de Boor-Cox 手算、局部支撑性、节点重数与连续性、准均匀退化为 Bézier 及双参数曲面。',
    chapters: ['ch6'], color: '#2e7d5b', soft: '#e5f4ec'
  }
];
const SYLLABUS_MAP = Object.fromEntries(SYLLABUS_SLOTS.map((s) => [s.id, s]));

const PLAN = [
  { day: 1, chapter: 'ch1', title: '管线总览 + 直线绘制（Bresenham / 中点法）', task: '默画渲染管线与 6 级坐标空间链；手算 0<k<1 与 k>1 的 Bresenham 像素表。', output: '管线图一次默写 + 画线手算 0 错' },
  { day: 2, chapter: 'ch2', title: '齐次变换 + LookAt + 正交/透视投影计算', task: '刷透绕定点旋转/缩放、3D 复合矩阵、LookAt 基向量及透视投影 + 透视除法。', output: 'MVP 与 NDC 计算全对' },
  { day: 3, chapter: 'ch3', title: '多边形填充“取正取反” + 扫描线 ET/AET', task: '分清奇偶取反、顶点同侧/异侧、非零环绕 +1/−1 与五角星差异；手算凹多边形 ET/AET。', output: '填充规则 + AET 表完整通关' },
  { day: 4, chapter: 'ch3', title: '三大裁剪算法 + 3D 齐次裁剪空间', task: '手算 Cohen-Sutherland、Liang-Barsky 与 Sutherland-Hodgman，牢记 −w ≤ x,y,z ≤ w。', output: '3 类裁剪手算一次通过' },
  { day: 5, chapter: 'ch4', title: '三角形表示 + 拓扑结构 + CSG 构造几何', task: '熟记 Strip/Fan 顶点数与绕序翻转、索引网格 vs 半边结构、CSG 正则布尔树。', output: '网格复用与 CSG 树清晰作答' },
  { day: 6, chapter: 'ch5', title: '漫反射光照计算 + 真实感雾气衰减混合', task: '手算 Lambert 归一化点积与衰减、对比 Gouraud/Phong、算透 Linear/Exp/Exp2 雾化。', output: '光照与雾气计算题拿满分' },
  { day: 7, chapter: 'ch6', title: 'B 样条递推与曲面 + 全真 100 分模考', task: '手算均匀二次/三次 B 样条基函数与局部支撑性质；限时 120 分钟完成模拟卷 A。', output: '限时 ≥ 85 分，清空错题' }
];

const PLAN_FAST = [
  { day: 1, chapter: 'ch1', title: 'Day 1：渲染管线 + 坐标变换投影 + 直线绘制', task: '背熟渲染管线主线；刷透绕定点复合变换、LookAt、透视矩阵与 Bresenham 递推。', output: '拿下 ch1–ch2 核心大题' },
  { day: 2, chapter: 'ch3', title: 'Day 2：多边形取正取反 + 三大裁剪 + 三角形/CSG', task: '掌握奇偶取反与非零环绕、ET/AET 扫描线、CS/LB/SH 裁剪及 Strip/Fan/CSG 概念。', output: '拿下 ch3–ch4 算法与辨析' },
  { day: 3, chapter: 'ch5', title: 'Day 3：漫反射光照 + 雾气原理 + B 样条 + 模考', task: '算透 Lambert 漫反射、Linear/Exp/Exp2 雾混合与 de Boor-Cox 递推，限时跑一遍模拟卷。', output: '3 天冲刺稳过 80+ 分' }
];

const FORMULA_SHEET = [
  { chapter: '01 管线', name: 'MVP 变换与透视除法', tex: '\\mathbf{p}_c = M_{\\text{proj}} M_{\\text{view}} M_{\\text{model}} \\mathbf{p},\\quad \\mathbf{p}_{\\text{ndc}} = \\left(\\dfrac{x_c}{w_c},\\dfrac{y_c}{w_c},\\dfrac{z_c}{w_c}\\right)', fallback: 'p_c = P·V·M·p，p_ndc = (x_c/w_c, y_c/w_c, z_c/w_c)' },
  { chapter: '01 画线', name: 'Bresenham 整数递推（0 ≤ k ≤ 1）', tex: 'd_0 = 2\\Delta y - \\Delta x,\\quad d_{k+1} = \\begin{cases} d_k + 2\\Delta y, & d_k \\lt 0\\ (y\\text{ 不变}) \\\\ d_k + 2\\Delta y - 2\\Delta x, & d_k \\ge 0\\ (y+1) \\end{cases}', fallback: 'd₀ = 2Δy − Δx；d<0 加 2Δy，d≥0 加 2Δy−2Δx' },
  { chapter: '02 变换', name: '2D 绕定点旋转 / 缩放', tex: 'M = T(x_r, y_r)\\, R(\\theta)\\, T(-x_r, -y_r),\\quad R(\\theta) = \\begin{pmatrix} \\cos\\theta & -\\sin\\theta & 0 \\\\ \\sin\\theta & \\cos\\theta & 0 \\\\ 0 & 0 & 1 \\end{pmatrix}', fallback: 'M = T(x_r,y_r) · R(θ) · T(−x_r,−y_r)' },
  { chapter: '02 观察', name: 'LookAt 观察矩阵（右手 UVN）', tex: '\\mathbf{n} = \\dfrac{\\mathbf{e}-\\mathbf{c}}{\\|\\mathbf{e}-\\mathbf{c}\\|},\\ \\mathbf{u} = \\dfrac{\\mathbf{t}\\times\\mathbf{n}}{\\|\\mathbf{t}\\times\\mathbf{n}\\|},\\ \\mathbf{v} = \\mathbf{n}\\times\\mathbf{u},\\quad M_{\\text{view}} = \\begin{pmatrix} \\mathbf{u}^T & -\\mathbf{u}\\cdot\\mathbf{e} \\\\ \\mathbf{v}^T & -\\mathbf{v}\\cdot\\mathbf{e} \\\\ \\mathbf{n}^T & -\\mathbf{n}\\cdot\\mathbf{e} \\\\ \\mathbf{0}^T & 1 \\end{pmatrix}', fallback: 'n = norm(e−c), u = norm(t×n), v = n×u' },
  { chapter: '02 投影', name: 'OpenGL 正交投影矩阵（n, f > 0）', tex: 'M_{\\text{ortho}} = \\begin{pmatrix} \\frac{2}{r-l} & 0 & 0 & -\\frac{r+l}{r-l} \\\\ 0 & \\frac{2}{t-b} & 0 & -\\frac{t+b}{t-b} \\\\ 0 & 0 & -\\frac{2}{f-n} & -\\frac{f+n}{f-n} \\\\ 0 & 0 & 0 & 1 \\end{pmatrix}', fallback: '映射 [l,r]×[b,t]×[−f,−n] 到 [−1,1]³' },
  { chapter: '02 投影', name: 'OpenGL 透视投影矩阵（平截头体）', tex: 'M_{\\text{persp}} = \\begin{pmatrix} \\frac{2n}{r-l} & 0 & \\frac{r+l}{r-l} & 0 \\\\ 0 & \\frac{2n}{t-b} & \\frac{t+b}{t-b} & 0 \\\\ 0 & 0 & -\\frac{f+n}{f-n} & -\\frac{2fn}{f-n} \\\\ 0 & 0 & -1 & 0 \\end{pmatrix}', fallback: '末行 [0,0,−1,0] 使 w_c = −z' },
  { chapter: '03 填充', name: '多边形正反面（2D 叉积）与扫描线增量', tex: '(\\overrightarrow{AB}\\times\\overrightarrow{AC})_z \\gt 0 \\iff \\text{CCW 正面},\\quad x_{y+1} = x_y + \\dfrac{1}{k}', fallback: 'AB×AC 的 z>0 为 CCW 正面；x_{y+1} = x_y + 1/k' },
  { chapter: '03 裁剪', name: 'Liang-Barsky 与 3D 齐次裁剪空间', tex: 'p_k t \\le q_k\\ (k=1..4),\\quad t_{\\min}=\\max\\limits_{p_k\\lt 0}(0, \\tfrac{q_k}{p_k}),\\ t_{\\max}=\\min\\limits_{p_k\\gt 0}(1, \\tfrac{q_k}{p_k});\\quad -w_c \\le x_c, y_c, z_c \\le w_c', fallback: 'p_k t ≤ q_k；3D 齐次裁剪 −w_c ≤ x_c, y_c, z_c ≤ w_c' },
  { chapter: '04 几何', name: '三角形网格顶点数与正则布尔', tex: 'V_{\\text{独立}} = 3N,\\quad V_{\\text{Strip}} = V_{\\text{Fan}} = N + 2,\\quad A \\cup^* B,\\ A \\cap^* B,\\ A -^* B', fallback: '独立三角形 3N，Strip/Fan 均为 N+2' },
  { chapter: '05 光照', name: 'Lambert 漫反射与 Blinn-Phong 光照', tex: 'I_d = k_d I_l \\max(0, \\mathbf{n}\\cdot\\mathbf{l}),\\quad I = k_a I_a + f_{\\text{att}}\\bigl[k_d I_l \\max(0,\\mathbf{n}\\cdot\\mathbf{l}) + k_s I_l \\max(0,\\mathbf{n}\\cdot\\mathbf{h})^s\\bigr]', fallback: 'I_d = k_d I_l max(0, n·l)，h = normalize(l+v)' },
  { chapter: '05 雾气', name: '雾气颜色混合与三种雾化因子', tex: 'C = f C_s + (1 - f) C_f,\\quad f_{\\text{lin}} = \\mathrm{clamp}\\!\\left(\\dfrac{d_{\\max}-d}{d_{\\max}-d_{\\min}},0,1\\right),\\ f_{\\text{exp}} = e^{-\\rho d},\\ f_{\\text{exp2}} = e^{-(\\rho d)^2}', fallback: 'C = f·C_s + (1−f)·C_f；Linear / Exp / Exp2' },
  { chapter: '05 混合', name: 'Alpha Over 混合（由远及近排序）', tex: 'C_{\\text{out}} = \\alpha C_{\\text{src}} + (1 - \\alpha) C_{\\text{dst}}', fallback: 'C_out = α C_src + (1−α) C_dst' },
  { chapter: '06 曲线', name: 'k 阶 B 样条 de Boor-Cox 递推', tex: 'N_{i,1}(u)=\\begin{cases}1, & u_i\\le u\\lt u_{i+1}\\\\0, & \\text{其他}\\end{cases},\\quad N_{i,k}(u)=\\dfrac{u-u_i}{u_{i+k-1}-u_i}N_{i,k-1}(u)+\\dfrac{u_{i+k}-u}{u_{i+k}-u_{i+1}}N_{i+1,k-1}(u)', fallback: '规定 0/0 = 0，支撑区间 [u_i, u_{i+k})' },
  { chapter: '06 曲面', name: '双参数张量积 B 样条曲面', tex: 'S(u,v) = \\sum_{i=0}^{m}\\sum_{j=0}^{n} P_{i,j}\\, N_{i,k}(u)\\, N_{j,l}(v),\\quad u\\in[u_{k-1},u_{m+1}],\\ v\\in[v_{l-1},v_{n+1}]', fallback: 'S(u,v) = ΣΣ P_{i,j} N_{i,k}(u) N_{j,l}(v)' }
];

const PITFALL_CHECKLIST = [
  { id: 'p1', text: '【管线顺序】视锥体裁剪发生在齐次裁剪空间（透视除法之前），而非 NDC 之后，否则 <span class="math" data-tex="w_c \\le 0">w_c ≤ 0</span> 的背面顶点会产生除零或翻转错误。' },
  { id: 'p2', text: '【图元计数】<code>GL_LINES</code> 对奇数个顶点直接丢弃末尾孤立点；<code>GL_LINE_STRIP</code> 连 <span class="math" data-tex="N-1">N−1</span> 条边，<code>GL_LINE_LOOP</code> 闭合连 <span class="math" data-tex="N">N</span> 条边。' },
  { id: 'p3', text: '【画线主轴】<span class="math" data-tex="|k| \\le 1">|k| ≤ 1</span> 以 <span class="math" data-tex="x">x</span> 为主步进轴；<span class="math" data-tex="|k| \\gt 1">|k| &gt; 1</span> 必须改以 <span class="math" data-tex="y">y</span> 为主步进轴，否则出现像素断续空洞。' },
  { id: 'p4', text: '【矩阵顺序】列向量右乘约定下，先执行 <span class="math" data-tex="T_1">T₁</span> 再 <span class="math" data-tex="R">R</span> 再 <span class="math" data-tex="T_2">T₂</span> 写作 <span class="math" data-tex="M = T_2 R T_1">M = T₂·R·T₁</span>（从右向左生效），切勿写反！' },
  { id: 'p5', text: '【观察与投影符号】OpenGL 右手系相机朝 <span class="math" data-tex="-z">−z</span> 方向，近远平面参数 <span class="math" data-tex="n, f \\gt 0">n, f &gt; 0</span> 对应坐标 <span class="math" data-tex="z = -n">z = −n</span> 与 <span class="math" data-tex="z = -f">z = −f</span>，透视矩阵末行为 <span class="math" data-tex="[0, 0, -1, 0]">[0, 0, −1, 0]</span>。' },
  { id: 'p6', text: '【深度非线性】透视投影后 <span class="math" data-tex="z_{\\text{ndc}}">z_ndc</span> 与 <span class="math" data-tex="1/z">1/z</span> 呈线性关系而非与 <span class="math" data-tex="z">z</span> 线性；视锥中点 <span class="math" data-tex="z = -(n+f)/2">z = −(n+f)/2</span> 的 <span class="math" data-tex="z_{\\text{ndc}} \\gt 0">z_ndc &gt; 0</span>，近平面附近精度最高。' },
  { id: 'p7', text: '【填充顶点特例】扫描线穿过共享顶点：两边在扫描线同侧（局部极值）计 0 或 2 个交点（取反两次不变），异侧计 1 个交点（左闭右开缩短上端）。' },
  { id: 'p8', text: '【奇偶 vs 环绕】自相交五角星中心五边形：奇偶规则交点数为偶→空心；非零环绕数非零（<span class="math" data-tex="\\pm 2">±2</span>）→实心填充。' },
  { id: 'p9', text: '【裁剪编码位序】Cohen-Sutherland 默认 4 位码为 <code>TBRL</code>（上 8、下 4、右 2、左 1）；按位或为 0 简取，按位与非 0 简弃，每次求交后须重算编码！' },
  { id: 'p10', text: '【Liang-Barsky】<span class="math" data-tex="p_k \\lt 0">p_k &lt; 0</span> 为入边界（更新 <span class="math" data-tex="t_{\\min} = \\max">t_min = max</span>），<span class="math" data-tex="p_k \\gt 0">p_k &gt; 0</span> 为出边界（更新 <span class="math" data-tex="t_{\\max} = \\min">t_max = min</span>）；若 <span class="math" data-tex="t_{\\min} \\gt t_{\\max}">t_min &gt; t_max</span> 则完全丢弃。' },
  { id: 'p11', text: '【三角形带绕序】Triangle Strip 每新增 1 个顶点翻转一次绕序，渲染时偶数/奇数三角形须交替取顶点顺序以保持一致 CCW 正面法向。' },
  { id: 'p12', text: '【漫反射必做】计算 Lambert 漫反射前必须先将 <span class="math" data-tex="\\mathbf{n}">n</span> 与 <span class="math" data-tex="\\mathbf{l}">l</span> 单位化，且 <span class="math" data-tex="\\mathbf{l}">l</span> 指向光源（不是指向表面），负点积用 <span class="math" data-tex="\\max(0, \\mathbf{n}\\cdot\\mathbf{l})">max(0, n·l)</span> 截断为 0。' },
  { id: 'p13', text: '【雾化混合权重】<span class="math" data-tex="C = f C_s + (1-f) C_f">C = f·C_s + (1−f)·C_f</span> 中 <span class="math" data-tex="f \\in [0,1]">f ∈ [0,1]</span> 是物体原色权重：距离越近 <span class="math" data-tex="f \\to 1">f → 1</span>（清晰），越远 <span class="math" data-tex="f \\to 0">f → 0</span>（趋近雾色 <span class="math" data-tex="C_f">C_f</span>）。' },
  { id: 'p14', text: '【B 样条参数】务必分清阶数 <span class="math" data-tex="k">k</span> 与次数 <span class="math" data-tex="p = k - 1">p = k−1</span>：<span class="math" data-tex="n+1">n+1</span> 个控制点配 <span class="math" data-tex="n+k+1">n+k+1</span> 个节点；内部 <span class="math" data-tex="r">r</span> 重节点处连续性为 <span class="math" data-tex="C^{k-1-r}">C^(k−1−r)</span>；递推规定 <span class="math" data-tex="0/0 = 0">0/0 = 0</span>。' }
];

const ANSWER_TEMPLATES = [
  {
    title: '一、渲染管线与概念辨析题',
    steps: [
      '管线题先按主干列出 5 大阶段（应用 → 顶点 → 图元装配/裁剪 → 光栅化 → 片元/帧缓冲）与 6 级坐标空间链。',
      '异同辨析（如正交 vs 透视、奇偶 vs 非零环绕、Gouraud vs Phong）采用“核心原理 + 分维对比表 + 应用场景”结构。',
      '涉及“为什么”（如为何齐次裁剪在透视除法前、为何漫反射与视线无关）务必落到数学公式或物理定律上。'
    ]
  },
  {
    title: '二、矩阵变换、投影与光照/雾化计算题',
    steps: [
      '先写明坐标系与向量约定（右手系、列向量右乘），再按“分步子矩阵 → 复合矩阵 → 代入坐标”规范书写。',
      '透视投影题显式区分齐次裁剪坐标 <span class="math" data-tex="(x_c, y_c, z_c, w_c)">(x_c, y_c, z_c, w_c)</span> 与除以 <span class="math" data-tex="w_c">w_c</span> 后的 NDC 坐标，并核验是否在 <span class="math" data-tex="[-1, 1]^3">[−1, 1]³</span>。',
      '光照计算先归一化 <span class="math" data-tex="\\mathbf{n}, \\mathbf{l}">n, l</span> 并验算长度；雾化先求 <span class="math" data-tex="f">f</span> 再代入 <span class="math" data-tex="C = f C_s + (1-f) C_f">C = f·C_s + (1−f)·C_f</span> 逐通道计算 R, G, B。'
    ]
  },
  {
    title: '三、光栅化、填充、裁剪与 B 样条算法演算题',
    steps: [
      'Bresenham / 中点法：先判斜率选主轴，写出 <span class="math" data-tex="d_0">d₀</span> 与两个增量，再用“<span class="math" data-tex="k">k</span> | <span class="math" data-tex="d_k">d_k</span> | 决策 | <span class="math" data-tex="(x,y)">(x,y)</span> | <span class="math" data-tex="d_{k+1}">d_{k+1}</span>”表格呈现。',
      '扫描线 ET/AET：先剔除水平边、标明区间规则 <span class="math" data-tex="[y_{\\min}, y_{\\max})">[y_min, y_max)</span>，再画 ET 桶表与逐行 AET 排序配对表。',
      '裁剪与 B 样条：CS 写出每步编码与交点；SH 按边界列 <span class="math" data-tex="S \\to E">S→E</span> 四情形输出；de Boor-Cox 逐阶列出 1 阶到 <span class="math" data-tex="k">k</span> 阶非零基函数。'
    ]
  },
  {
    title: '四、考场防丢分快速复核',
    steps: [
      '复核矩阵最后一列平移项与旋转正负号（逆时针 <span class="math" data-tex="R_z">R_z</span> 左上为 <span class="math" data-tex="\\cos\\theta, -\\sin\\theta">cosθ, −sinθ</span>；绕 <span class="math" data-tex="Y">Y</span> 轴右上为 <span class="math" data-tex="+\\sin\\theta">+sinθ</span>，左下为 <span class="math" data-tex="-\\sin\\theta">−sinθ</span>）。',
      '复核所有向量点积是否在 <span class="math" data-tex="[-1, 1]">[−1, 1]</span>、雾化因子与 B 样条基函数之和是否为 1（规范性校验）。',
      '计算结果优先保留最简分数或精确小数，并在末尾单列一行加粗写出最终结论。'
    ]
  }
];

/* 知识地图各章配套高清晰 SVG 图谱（全部对齐 CGDiagrams 基准 ID） */
const KNOWLEDGE_DIAGRAMS = {
  ch1: [
    { kind: 'concept', id: 'pipeline-overview', caption: '图 1-1 现代图形渲染管线五大核心阶段与坐标空间流转图' },
    { kind: 'concept', id: 'vertex-primitives', caption: '图 1-2 点、独立线段、折线带与折线环四种顶点图元装配模式' }
  ],
  ch2: [
    { kind: 'concept', id: 'transform-spaces', caption: '图 2-1 模型 → 世界 → 观察 → 齐次裁剪 → NDC → 屏幕六级坐标变换链' },
    { kind: 'concept', id: 'projection-compare', caption: '图 2-2 正交投影长方体视景体 vs 透视投影平截头体对比图' }
  ],
  ch3: [
    { kind: 'concept', id: 'fill-parity', caption: '图 3-1 奇偶规则扫描线取反与共享顶点同侧/异侧处理示意' },
    { kind: 'concept', id: 'fill-winding', caption: '图 3-2 非零环绕数 +1 / −1 取正取负与五角星填充对比' },
    { kind: 'concept', id: 'clip-sutherland-hodgman', caption: '图 3-3 Sutherland-Hodgman 逐边裁剪四种内外情形示意' }
  ],
  ch4: [
    { kind: 'concept', id: 'triangle-meshes', caption: '图 4-1 独立三角形、三角形带（Strip）与三角形扇（Fan）复用与绕序对比' },
    { kind: 'concept', id: 'mesh-topology', caption: '图 4-2 顶点表 + 索引表（Indexed Face Set）与半边数据结构示意' },
    { kind: 'concept', id: 'csg-tree', caption: '图 4-3 构造实体几何（CSG）正则布尔运算二叉树示意' }
  ],
  ch5: [
    { kind: 'concept', id: 'lambert-cosine', caption: '图 5-1 Lambert 朗伯余弦定律：入射角 θ 与单位面积受光强度关系' },
    { kind: 'concept', id: 'shading-compare', caption: '图 5-2 Flat / Gouraud（双线性颜色插值）/ Phong（法向插值）着色对比' },
    { kind: 'concept', id: 'fog-curves', caption: '图 5-3 Linear / Exp / Exp2 三种雾化衰减因子曲线与颜色混合机制' }
  ],
  ch6: [
    { kind: 'concept', id: 'bspline-basis', caption: '图 6-1 B 样条基函数局部支撑区间与规范性（各点之和恒为 1）' },
    { kind: 'concept', id: 'bspline-local-control', caption: '图 6-2 移动单个控制点：B 样条局部修改 vs Bézier 全局牵动对比' },
    { kind: 'concept', id: 'bspline-knots', caption: '图 6-3 均匀 vs 准均匀（两端 k 重节点插值端点）B 样条对比' }
  ]
};

const KNOWLEDGE = {
  ch1: `
    <div class="k-section">
      <h3>1.1 图形渲染管线全流程（必考核心）</h3>
      <ol class="steps">
        <li><strong>应用阶段（CPU）：</strong>场景管理、动画更新、视锥体粗剔除，将顶点坐标、法向、纹理坐标与图元模式提交给 GPU。</li>
        <li><strong>顶点处理（几何阶段）：</strong>对每个顶点独立执行 MVP 变换（局部 → 世界 → 观察 → 齐次裁剪空间）与逐顶点属性计算。</li>
        <li><strong>图元装配、裁剪与屏幕映射：</strong>按模式装配为点/线/三角形；在<strong>齐次裁剪空间</strong>执行视锥裁剪与背面剔除；做<strong>透视除法</strong>进入 NDC，再视口映射到屏幕像素坐标。</li>
        <li><strong>光栅化（Rasterization）：</strong>判断几何图元覆盖的离散像素中心，生成片元（Fragment），并对颜色、深度、法向、UV 执行透视校正插值。</li>
        <li><strong>片元处理与逐片元测试：</strong>片元着色器完成纹理采样与逐像素光照；随后通过裁剪/模板/<strong>深度测试（Z-Buffer）</strong>与 Alpha 混合写入帧缓冲。</li>
      </ol>
      <div class="math-block" data-tex="\\text{局部空间} \\xrightarrow{M_{\\text{model}}} \\text{世界空间} \\xrightarrow{M_{\\text{view}}} \\text{观察空间} \\xrightarrow{M_{\\text{proj}}} \\text{齐次裁剪空间} \\xrightarrow{\\div w_c} \\text{NDC } [-1,1]^3 \\xrightarrow{\\text{Viewport}} \\text{屏幕空间}">局部 → 世界 → 观察 → 齐次裁剪 → NDC → 屏幕</div>
    </div>
    <div class="k-section">
      <h3>1.2 顶点图元装配与直线光栅化</h3>
      <table class="compare-table">
        <thead><tr><th>图元模式（输入 n 点）</th><th>连接方式</th><th>生成图元数</th><th>注意点</th></tr></thead>
        <tbody>
          <tr><td><code>GL_POINTS</code></td><td>独立离散点</td><td><span class="math" data-tex="n">n</span> 个点</td><td>每点独立光栅化</td></tr>
          <tr><td><code>GL_LINES</code></td><td>两两配对 <span class="math" data-tex="(V_0,V_1),(V_2,V_3)\\dots">(V₀,V₁)…</span></td><td><span class="math" data-tex="\\lfloor n/2 \\rfloor">⌊n/2⌋</span> 条</td><td>奇数个顶点丢弃末点</td></tr>
          <tr><td><code>GL_LINE_STRIP</code></td><td>首尾相接折线</td><td><span class="math" data-tex="n - 1">n−1</span> 条</td><td>不自动闭合</td></tr>
          <tr><td><code>GL_LINE_LOOP</code></td><td>首尾相接并连 <span class="math" data-tex="(V_{n-1},V_0)">(V_{n-1},V₀)</span></td><td><span class="math" data-tex="n">n</span> 条</td><td>适合闭合多边形线框</td></tr>
        </tbody>
      </table>
      <ul>
        <li><strong>DDA 算法：</strong>沿长轴每次步进 1，另一轴累加浮点斜率并四舍五入；缺点是含浮点加与取整，易累积误差、不利于硬件实现。</li>
        <li><strong>Bresenham / 中点画线法：</strong>基于决策参数消去小数，<strong>仅用整数加减与移位</strong>。对 <span class="math" data-tex="0 \\le k \\le 1">0 ≤ k ≤ 1</span>：初值 <span class="math" data-tex="d_0 = 2\\Delta y - \\Delta x">d₀ = 2Δy − Δx</span>；若 <span class="math" data-tex="d_k \\lt 0">d_k &lt; 0</span> 取 <span class="math" data-tex="(x+1, y)">(x+1,y)</span> 且 <span class="math" data-tex="d \\mathrel{+}= 2\\Delta y">d += 2Δy</span>；若 <span class="math" data-tex="d_k \\ge 0">d_k ≥ 0</span> 取 <span class="math" data-tex="(x+1, y+1)">(x+1,y+1)</span> 且 <span class="math" data-tex="d \\mathrel{+}= 2\\Delta y - 2\\Delta x">d += 2Δy − 2Δx</span>。</li>
      </ul>
      <p class="k-takeaway"><strong>陡斜率规则：</strong>当 <span class="math" data-tex="|k| \\gt 1">|k| &gt; 1</span> 时必须交换 <span class="math" data-tex="x, y">x,y</span> 角色，以 <span class="math" data-tex="y">y</span> 为主步进轴（<span class="math" data-tex="d_0 = 2\\Delta x - \\Delta y">d₀ = 2Δx − Δy</span>），防止像素断裂。</p>
    </div>
  `,
  ch2: `
    <div class="k-section">
      <h3>2.1 齐次坐标与 2D / 3D 世界坐标复合变换</h3>
      <ul>
        <li><strong>引入齐次坐标：</strong>把平移、旋转、缩放、错切与透视投影统一表示为矩阵乘法；点写为 <span class="math" data-tex="(x,y,z,1)^T">(x,y,z,1)ᵀ</span>（受平移影响），方向向量写为 <span class="math" data-tex="(x,y,z,0)^T">(x,y,z,0)ᵀ</span>（平移不变）。</li>
        <li><strong>复合变换顺序（列向量右乘）：</strong>先施加 <span class="math" data-tex="M_1">M₁</span>、再 <span class="math" data-tex="M_2">M₂</span>、最后 <span class="math" data-tex="M_3">M₃</span>，总矩阵为 <span class="math" data-tex="M = M_3 M_2 M_1">M = M₃M₂M₁</span>（从右向左生效，矩阵乘法不可交换）。</li>
        <li><strong>绕任意定点变换：</strong>平移定点至原点 → 原点旋转/缩放 → 逆平移还原：<span class="math" data-tex="M = T(x_r,y_r)\\,R(\\theta)\\,T(-x_r,-y_r)">M = T(x_r,y_r)R(θ)T(−x_r,−y_r)</span>。</li>
        <li><strong>3D 绕任意轴旋转五步法：</strong>平移轴过原点 → 绕 X、Y 旋转使轴与 Z 轴重合 → 绕 Z 轴转 <span class="math" data-tex="\\theta">θ</span> → 逆旋转 → 逆平移：</li>
      </ul>
      <div class="math-block" data-tex="M = T^{-1}\\, R_x(-\\alpha)\\, R_y(-\\beta)\\, R_z(\\theta)\\, R_y(\\beta)\\, R_x(\\alpha)\\, T">M = T⁻¹ R_x(−α) R_y(−β) R_z(θ) R_y(β) R_x(α) T</div>
    </div>
    <div class="k-section">
      <h3>2.2 观察变换（LookAt）与正交 / 透视投影</h3>
      <p>右手相机位于 <span class="math" data-tex="\\mathbf{e}">e</span>、看向 <span class="math" data-tex="\\mathbf{c}">c</span>、参考上向量 <span class="math" data-tex="\\mathbf{t}">t</span>：令 <span class="math" data-tex="\\mathbf{n} = \\widehat{\\mathbf{e}-\\mathbf{c}}">n = norm(e−c)</span>，<span class="math" data-tex="\\mathbf{u} = \\widehat{\\mathbf{t}\\times\\mathbf{n}}">u = norm(t×n)</span>，<span class="math" data-tex="\\mathbf{v} = \\mathbf{n}\\times\\mathbf{u}">v = n×u</span>，则 <span class="math" data-tex="M_{\\text{view}} = R_{\\text{view}} T(-\\mathbf{e})">M_view = R_view·T(−e)</span>。</p>
      <table class="compare-table">
        <thead><tr><th>维度</th><th>正交投影（平行投影）</th><th>透视投影（中心投影）</th></tr></thead>
        <tbody>
          <tr><td>投影线与视景体</td><td>互相平行；长方体 <span class="math" data-tex="[l,r]\\times[b,t]\\times[-f,-n]">[l,r]×[b,t]×[−f,−n]</span></td><td>汇聚于视点；平截头体（Frustum）</td></tr>
          <tr><td>视觉特性</td><td>无近大远小，保持平行与相对长度（CAD/工程图）</td><td>近大远小、平行线汇聚于灭点（真实感 3D）</td></tr>
          <tr><td>矩阵末行与 <span class="math" data-tex="w_c">w_c</span></td><td><span class="math" data-tex="[0, 0, 0, 1]">[0,0,0,1]</span>，<span class="math" data-tex="w_c = 1">w_c=1</span>，无需透视除法</td><td><span class="math" data-tex="[0, 0, -1, 0]">[0,0,−1,0]</span>，<span class="math" data-tex="w_c = -z">w_c=−z</span>，必须除以 <span class="math" data-tex="w_c">w_c</span></td></tr>
          <tr><td>深度分布</td><td><span class="math" data-tex="z_{\\text{ndc}}">z_ndc</span> 与 <span class="math" data-tex="z">z</span> 线性对应</td><td><span class="math" data-tex="z_{\\text{ndc}}">z_ndc</span> 与 <span class="math" data-tex="1/z">1/z</span> 线性，近平面精度高、远平面易 Z-fighting</td></tr>
        </tbody>
      </table>
      <p class="k-takeaway"><strong>透视投影本质：</strong>先利用相似三角形将视锥体挤压为长方体（把 <span class="math" data-tex="-z">−z</span> 存入 <span class="math" data-tex="w_c">w_c</span>），再套用正交投影映射到 <span class="math" data-tex="[-1,1]^3">[-1,1]³</span>。</p>
    </div>
  `,
  ch3: `
    <div class="k-section">
      <h3>3.1 多边形填充“取正取反”与扫描线算法（ET / AET）</h3>
      <table class="compare-table">
        <thead><tr><th>规则 / 机制</th><th>核心判定（取正 / 取反）</th><th>自相交五角星中心</th></tr></thead>
        <tbody>
          <tr><td><strong>奇偶规则 / 边标志取反</strong></td><td>射线交点奇数在内、偶数在外；扫描跨越边标志即<strong>取反</strong>（<code>inside = !inside</code>），与边方向无关</td><td>交点数为偶 → <strong>空心（不填）</strong></td></tr>
          <tr><td><strong>非零环绕数规则</strong></td><td>有向边自右向左（下→上）穿射线记 <strong>+1（取正）</strong>，自左向右（上→下）记 <strong>−1（取负）</strong>；总数 <span class="math" data-tex="W \\neq 0">W≠0</span> 在内</td><td>环绕数 <span class="math" data-tex="|W|=2 \\neq 0">|W|=2</span> → <strong>实心填充</strong></td></tr>
          <tr><td><strong>共享顶点特例</strong></td><td>两边位于扫描线<strong>同侧</strong>（局部极值）计 0 或 2 交点（取反两次不变）；位于<strong>异侧</strong>计 1 交点（左闭右开 <span class="math" data-tex="[y_{\\min}, y_{\\max})">[y_min,y_max)</span>）</td><td>消除极值漏填与多填</td></tr>
        </tbody>
      </table>
      <ul>
        <li><strong>扫描线 ET / AET：</strong>丢弃水平边，按 <span class="math" data-tex="y_{\\min}">y_min</span> 建边表 ET（存 <span class="math" data-tex="y_{\\max}, x, \\Delta x = 1/k">y_max, x, 1/k</span>）；扫描线推进时加入新边、删除 <span class="math" data-tex="y = y_{\\max}">y=y_max</span> 旧边、按 <span class="math" data-tex="x">x</span> 排序并两两配对填充，最后更新 <span class="math" data-tex="x \\mathrel{+}= \\Delta x">x += Δx</span>。</li>
        <li><strong>正反面判定：</strong>观察空间/屏幕空间下顶点呈<strong>逆时针（CCW）为正面</strong>、<strong>顺时针（CW）为反面</strong>；2D 叉积 <span class="math" data-tex="(\\overrightarrow{AB}\\times\\overrightarrow{AC})_z \\gt 0">AB×AC &gt; 0</span> 为逆时针正面，背面剔除判据为 <span class="math" data-tex="\\mathbf{n}\\cdot\\mathbf{v} \\le 0">n·v ≤ 0</span>。</li>
      </ul>
    </div>
    <div class="k-section">
      <h3>3.2 二维与三维裁剪算法</h3>
      <ul>
        <li><strong>Cohen-Sutherland（编码裁剪）：</strong>用 4 位码 <code>TBRL</code>（上 8、下 4、右 2、左 1）划分 9 区；<code>c₀|c₁ == 0</code> 简取，<code>c₀&amp;c₁ != 0</code> 简弃，否则取窗外端点依次求交并重算编码。</li>
        <li><strong>Liang-Barsky（参数裁剪）：</strong>把线段写成 <span class="math" data-tex="P(t)=P_0+t(\\Delta x,\\Delta y)">P(t)=P₀+t(Δx,Δy)</span>，转化为 <span class="math" data-tex="p_k t \\le q_k">p_k t ≤ q_k</span>；用 <span class="math" data-tex="p_k \\lt 0">p_k &lt; 0</span>（入边界）抬高 <span class="math" data-tex="t_{\\min}">t_min</span>，用 <span class="math" data-tex="p_k \\gt 0">p_k &gt; 0</span>（出边界）压低 <span class="math" data-tex="t_{\\max}">t_max</span>，比 CS 求交次数更少。</li>
        <li><strong>Sutherland-Hodgman（逐边多边形裁剪）：</strong>依次以窗口四条边裁剪顶点序列，对每条边 <span class="math" data-tex="S \\to E">S→E</span>：内→内输 <span class="math" data-tex="E">E</span>；内→外输交点 <span class="math" data-tex="I">I</span>；外→外不输出；外→内输 <span class="math" data-tex="I, E">I,E</span>。</li>
        <li><strong>3D 齐次裁剪空间：</strong>在透视除法前判断 <span class="math" data-tex="-w_c \\le x_c, y_c, z_c \\le w_c">−w_c ≤ x_c,y_c,z_c ≤ w_c</span>（<span class="math" data-tex="w_c \\gt 0">w_c &gt; 0</span>），避免视点后方 <span class="math" data-tex="w_c \\le 0">w_c ≤ 0</span> 的顶点除法反转或除零。</li>
      </ul>
    </div>
  `,
  ch4: `
    <div class="k-section">
      <h3>4.1 三角形表示方式与网格拓扑</h3>
      <table class="compare-table">
        <thead><tr><th>表示方式</th><th>绘制 N 个三角形顶点数</th><th>核心特点</th></tr></thead>
        <tbody>
          <tr><td>独立三角形（Triangles）</td><td><span class="math" data-tex="3N">3N</span></td><td>各三角形独立无共享，冗余大但灵活</td></tr>
          <tr><td>三角形带（Triangle Strip）</td><td><span class="math" data-tex="N + 2">N+2</span></td><td>复用前 2 顶点，相邻三角形绕序交替翻转</td></tr>
          <tr><td>三角形扇（Triangle Fan）</td><td><span class="math" data-tex="N + 2">N+2</span></td><td>共用中心枢纽顶点 <span class="math" data-tex="V_0">V₀</span>，适合凸多边形/圆盘</td></tr>
        </tbody>
      </table>
      <ul>
        <li><strong>显式面表 vs 顶点索引表（Indexed Face Set）：</strong>索引表将顶点坐标与面索引分离，大幅压缩内存并保证共享顶点变换一致，避免裂缝。</li>
        <li><strong>半边结构（Half-Edge）：</strong>将每条无向边拆为两条反向有向半边，记录 <code>origin / twin / next / face</code>，支持 <span class="math" data-tex="O(1)">O(1)</span> 邻接面、邻接边与顶点 1-环查询，适用于流形网格编辑。</li>
      </ul>
    </div>
    <div class="k-section">
      <h3>4.2 构造实体几何（CSG）与 B-Rep 对比</h3>
      <ul>
        <li><strong>CSG 原理：</strong>叶节点为基本体素（立方体、球、圆柱、圆锥等）及其刚体/缩放变换，内部节点为<strong>正则布尔运算</strong>（并 <span class="math" data-tex="\\cup^*">∪*</span>、交 <span class="math" data-tex="\\cap^*">∩*</span>、差 <span class="math" data-tex="-^*">−*</span>），用二叉树自底向上构造复杂实体。</li>
        <li><strong>正则化意义：</strong>去除运算产生的悬面、悬边、孤立点等低维退化元素，保证结果为合法封闭三维实体。</li>
        <li><strong>CSG vs 边界表示（B-Rep）：</strong>CSG 存储紧凑、必然实体有效、便于布尔编辑但求交与直接光栅化需转边界；B-Rep 显式存点/边/面，直接适配 GPU 渲染管线但拓扑维护复杂。</li>
      </ul>
    </div>
  `,
  ch5: `
    <div class="k-section">
      <h3>5.1 光照模型与重点：Lambert 漫反射</h3>
      <ul>
        <li><strong>Lambert 朗伯余弦定律：</strong>理想粗糙漫反射表面将入射光向半球各方向均匀散射，单位表面接收的光通量正比于 <span class="math" data-tex="\\cos\\theta = \\mathbf{n}\\cdot\\mathbf{l}">cosθ = n·l</span>，因此<strong>反射光强与观察者视线方向无关</strong>：</li>
      </ul>
      <div class="math-block" data-tex="I_d = k_d I_l \\max(0, \\mathbf{n}\\cdot\\mathbf{l}),\\quad f_{\\text{att}}(d) = \\dfrac{1}{a + bd + cd^2}">I_d = k_d I_l max(0, n·l)</div>
      <ul>
        <li><strong>Phong 与 Blinn-Phong：</strong>在环境光 <span class="math" data-tex="I_a k_a">I_a k_a</span> 与漫反射 <span class="math" data-tex="I_d">I_d</span> 基础上增加镜面高光 <span class="math" data-tex="I_s">I_s</span>；Phong 用反射向量 <span class="math" data-tex="\\mathbf{r}=2(\\mathbf{n}\\cdot\\mathbf{l})\\mathbf{n}-\\mathbf{l}">r = 2(n·l)n−l</span> 与视线点积 <span class="math" data-tex="(\\mathbf{r}\\cdot\\mathbf{v})^s">(r·v)^s</span>，Blinn-Phong 改用半角向量 <span class="math" data-tex="\\mathbf{h}=\\widehat{\\mathbf{l}+\\mathbf{v}}">h = norm(l+v)</span> 与 <span class="math" data-tex="(\\mathbf{n}\\cdot\\mathbf{h})^s">(n·h)^s</span>，计算更高效且避免背向高光截断突变。</li>
        <li><strong>着色频率对比：</strong>Flat 逐面计算（棱角分明）；Gouraud 逐顶点算光照再双线性插值颜色（易漏掉面内高光）；Phong 逐顶点插值法向再逐片元算光照（高光细腻准确）。</li>
      </ul>
    </div>
    <div class="k-section">
      <h3>5.2 真实感关键原理：雾气（Fog）与混合 / 阴影</h3>
      <p><strong>雾气物理机制：</strong>大气微粒对光线的<strong>吸收（衰减原物体辐射）</strong>与<strong>内散射（混入环境雾色）</strong>形成空气透视，增强景深层次并柔和远裁剪面突变。渲染中按视点深度 <span class="math" data-tex="d">d</span> 计算雾化因子 <span class="math" data-tex="f \\in [0, 1]">f∈[0,1]</span>，线性混合表面色 <span class="math" data-tex="C_s">C_s</span> 与雾色 <span class="math" data-tex="C_f">C_f</span>：</p>
      <div class="math-block" data-tex="C = f\\,C_s + (1 - f)\\,C_f">C = f C_s + (1 − f) C_f</div>
      <table class="compare-table">
        <thead><tr><th>雾化模型</th><th>雾化因子公式</th><th>衰减特征与适用场景</th></tr></thead>
        <tbody>
          <tr><td>线性雾（Linear）</td><td><span class="math" data-tex="f = \\mathrm{clamp}\\!\\left(\\dfrac{d_{\\max}-d}{d_{\\max}-d_{\\min}},0,1\\right)">clamp((d_max−d)/(d_max−d_min),0,1)</span></td><td>在 <span class="math" data-tex="[d_{\\min}, d_{\\max}]">[d_min,d_max]</span> 线性衰减，易精确控制可视边界</td></tr>
          <tr><td>指数雾（Exp）</td><td><span class="math" data-tex="f = e^{-\\rho d}">e^(−ρd)</span></td><td>符合比尔-朗伯定律，近处即衰减、远处平滑趋近雾色</td></tr>
          <tr><td>指数平方雾（Exp2）</td><td><span class="math" data-tex="f = e^{-(\\rho d)^2}">e^(−(ρd)²)</span></td><td>近处更清晰、中远距离陡降成浓雾，真实感最强</td></tr>
        </tbody>
      </table>
      <p class="k-takeaway"><strong>其他真实感手段：</strong>半透明 Alpha Over 混合 <span class="math" data-tex="C_{\\text{out}} = \\alpha C_{\\text{src}} + (1-\\alpha)C_{\\text{dst}}">C_out = αC_src + (1−α)C_dst</span>（需由远及近排序）；法线贴图扰动法向表现微观凹凸；Shadow Mapping 两通渲染（光源深度图 + 深度比较）生成阴影。</p>
    </div>
  `,
  ch6: `
    <div class="k-section">
      <h3>6.1 B 样条曲线定义与 de Boor-Cox 递推</h3>
      <p><strong>引入动机：</strong>Bézier 曲线次数与控制点数强绑定（<span class="math" data-tex="n+1">n+1</span> 点必为 <span class="math" data-tex="n">n</span> 次）且缺乏局部控制，移动任意一点会牵动整条曲线。<strong><span class="math" data-tex="k">k</span> 阶（<span class="math" data-tex="p=k-1">p=k−1</span> 次）B 样条</strong>由 <span class="math" data-tex="n+1">n+1</span> 个控制点 <span class="math" data-tex="P_0\\dots P_n">P₀…P_n</span> 与 <span class="math" data-tex="n+k+1">n+k+1</span> 个非递减节点 <span class="math" data-tex="U=[u_0,\\dots,u_{n+k}]">U=[u₀,…,u_{n+k}]</span> 定义，有效参数域为 <span class="math" data-tex="[u_{k-1}, u_{n+1}]">[u_{k-1}, u_{n+1}]</span>：</p>
      <div class="math-block" data-tex="C(u) = \\sum_{i=0}^{n} P_i\\, N_{i,k}(u),\\qquad N_{i,k}(u)=\\dfrac{u-u_i}{u_{i+k-1}-u_i}N_{i,k-1}(u)+\\dfrac{u_{i+k}-u}{u_{i+k}-u_{i+1}}N_{i+1,k-1}(u)">C(u) = Σ P_i N_{i,k}(u)</div>
      <ul>
        <li><strong>局部支撑性：</strong>基函数 <span class="math" data-tex="N_{i,k}(u)">N_{i,k}(u)</span> 仅在 <span class="math" data-tex="[u_i, u_{i+k})">[u_i, u_{i+k})</span> 上非零，移动单个控制点 <span class="math" data-tex="P_i">P_i</span> 至多影响相邻 <span class="math" data-tex="k">k</span> 段曲线。</li>
        <li><strong>非负性、规范性与凸包性：</strong><span class="math" data-tex="N_{i,k}(u)\\ge 0">N ≥ 0</span> 且有效域上 <span class="math" data-tex="\\sum N_{i,k}(u) \\equiv 1">ΣN ≡ 1</span>，任意曲线段落在对应 <span class="math" data-tex="k">k</span> 个连续控制点的强凸包内。</li>
        <li><strong>连续性与重数：</strong>内部重数为 <span class="math" data-tex="r">r</span> 的节点处具有 <span class="math" data-tex="C^{k-1-r}">C^(k−1−r)</span> 连续性；节点重数越高，局部连续性越低，曲线越靠近控制点。</li>
      </ul>
    </div>
    <div class="k-section">
      <h3>6.2 节点向量分类、Bézier 退化与张量积曲面</h3>
      <table class="compare-table">
        <thead><tr><th>类型</th><th>节点向量特征</th><th>端点行为与几何意义</th></tr></thead>
        <tbody>
          <tr><td>均匀 B 样条</td><td>节点等距递增（如 <span class="math" data-tex="[0,1,2,3,4,5]">[0,1,2,3,4,5]</span>）</td><td>一般不经过首尾控制点，基函数互为平移</td></tr>
          <tr><td>准均匀（Clamped）</td><td>首尾各取 <span class="math" data-tex="k">k</span> 重节点，内部等距</td><td>插值首尾控制点且端点切线与首尾控制边相切</td></tr>
          <tr><td>退化为 Bézier</td><td><span class="math" data-tex="n + 1 = k">n+1=k</span> 且无内部节点（两端各 <span class="math" data-tex="k">k</span> 重）</td><td>完全退化为 <span class="math" data-tex="k-1">k−1</span> 次 Bézier 曲线</td></tr>
        </tbody>
      </table>
      <p class="k-takeaway"><strong>B 样条张量积曲面：</strong>由 <span class="math" data-tex="(m+1)\\times(n+1)">(m+1)×(n+1)</span> 控制网格与两组节点向量 <span class="math" data-tex="U, V">U,V</span> 构造 <span class="math" data-tex="S(u,v)=\\sum_i\\sum_j P_{i,j} N_{i,k}(u) N_{j,l}(v)">S(u,v)=ΣΣ P_{i,j}N_{i,k}(u)N_{j,l}(v)</span>，沿 <span class="math" data-tex="u, v">u,v</span> 方向继承局部控制与凸包性。</p>
    </div>
  `
};
