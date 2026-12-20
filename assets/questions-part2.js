/* 计算机图形学题库（下半部分：ch4 几何表示与构造 · ch5 光照与真实感 · ch6 曲线与曲面）
 * 共 16 道精品主客观大题（7 原理辨析 + 6 计算推导 + 3 算法构造），全部计算题均经 Python 独立验算。
 */
const QUESTIONS_PART2 = [
  /* =====================================================================
     第 4 章：几何表示与构造（geometry · 4 题）
     ===================================================================== */
  {
    id: 'G4-1',
    chapter: 'ch4',
    type: 'short',
    syllabus: 'geometry',
    star: 5,
    points: 10,
    minutes: 6,
    title: '三角形图元优势与独立三角形 / 三角形带 / 三角形扇对比',
    badge: '必考重点',
    source: 'OpenGL / 教材高频真题',
    stem: '在三维图形渲染管线中：(1) 为什么普遍采用三角形作为最基本的多边形渲染图元？(2) 说明独立三角形（<code>GL_TRIANGLES</code>）、三角形带（<code>GL_TRIANGLE_STRIP</code>）与三角形扇（<code>GL_TRIANGLE_FAN</code>）的顶点组织方式，并给出绘制 <span class="math" data-tex="N">N</span> 个三角形各自所需的顶点数；(3) 三角形带如何保证相邻三角形的绕序（正面朝向）一致？',
    answerDiagram: {
      kind: 'concept',
      id: 'triangle-meshes',
      caption: '独立三角形、三角形带（Strip）与三角形扇（Fan）的顶点复用与奇偶绕序示意'
    },
    answer: `
      <h4>(1) 采用三角形作为基本图元的三大原因</h4>
      <ul>
        <li><strong>必然共面：</strong>任意不共线三点唯一确定一个平面，不会出现多边形非共面扭曲。</li>
        <li><strong>必然凸性：</strong>三角形恒为凸多边形，扫描线与重心坐标插值简单无歧义，且任意多边形都可三角剖分。</li>
        <li><strong>硬件友好：</strong>边界方程与重心插值规则统一，适合现代 GPU 并行光栅化流水线。</li>
      </ul>
      <h4>(2) 三种三角形图元组织方式与顶点数对比</h4>
      <table class="compare-table">
        <thead>
          <tr><th>图元模式</th><th>顶点组织规则（输入 <span class="math" data-tex="v_0,v_1,v_2,\\dots">v₀, v₁, v₂, …</span>）</th><th>绘制 <span class="math" data-tex="N">N</span> 个三角形顶点数</th><th>典型用途</th></tr>
        </thead>
        <tbody>
          <tr><td>独立三角形<br><code>GL_TRIANGLES</code></td><td>每 3 个顶点独立成面：<span class="math" data-tex="(v_0,v_1,v_2),\\ (v_3,v_4,v_5),\\dots">(v₀,v₁,v₂), (v₃,v₄,v₅), …</span></td><td><span class="math" data-tex="3N">3N</span></td><td>任意离散网格</td></tr>
          <tr><td>三角形带<br><code>GL_TRIANGLE_STRIP</code></td><td>每新增 1 个顶点与前 2 个顶点成面，相邻面共享 1 条边</td><td><span class="math" data-tex="N + 2">N + 2</span></td><td>地形、管状/条带曲面</td></tr>
          <tr><td>三角形扇<br><code>GL_TRIANGLE_FAN</code></td><td>共享首顶点 <span class="math" data-tex="v_0">v₀</span>：<span class="math" data-tex="(v_0,v_1,v_2),\\ (v_0,v_2,v_3),\\dots">(v₀,v₁,v₂), (v₀,v₂,v₃), …</span></td><td><span class="math" data-tex="N + 2">N + 2</span></td><td>圆盘、锥面、凸多边形</td></tr>
        </tbody>
      </table>
      <h4>(3) 三角形带的绕序一致性机制</h4>
      <p>若简单按 <span class="math" data-tex="(v_i, v_{i+1}, v_{i+2})">(vᵢ, vᵢ₊₁, vᵢ₊₂)</span> 组合，相邻三角形会因共用边方向一致而正反面交替翻转。OpenGL 等图形管线对三角形带自动执行<strong>奇偶顶点交换</strong>：</p>
      <ul>
        <li>偶数号三角形（<span class="math" data-tex="i = 0, 2, 4, \\dots">i = 0, 2, 4, …</span>）：保持 <span class="math" data-tex="(v_i, v_{i+1}, v_{i+2})">(vᵢ, vᵢ₊₁, vᵢ₊₂)</span>；</li>
        <li>奇数号三角形（<span class="math" data-tex="i = 1, 3, 5, \\dots">i = 1, 3, 5, …</span>）：自动翻转前两点为 <span class="math" data-tex="(v_{i+1}, v_i, v_{i+2})">(vᵢ₊₁, vᵢ, vᵢ₊₂)</span>（或 <span class="math" data-tex="(v_i, v_{i+2}, v_{i+1})">(vᵢ, vᵢ₊₂, vᵢ₊₁)</span>），使共用边在两个面中方向相反，保证全带法线朝向与背面剔除完全一致。</li>
      </ul>`,
    rubric: [
      '三角形共面、恒凸、易剖分与硬件并行优势（3 分）',
      '三种图元顶点组合规则及顶点数 <span class="math" data-tex="3N">3N</span> 与 <span class="math" data-tex="N+2">N+2</span>（4 分）',
      '三角形带奇偶翻转绕序以保持正面/法线一致的原理（3 分）'
    ],
    tip: '记住：Strip 和 Fan 绘制 N 个三角形都只需 N+2 个顶点，但只有 Strip 需要硬件自动交替翻转奇数面绕序！'
  },
  {
    id: 'G4-2',
    chapter: 'ch4',
    type: 'calc',
    syllabus: 'geometry',
    star: 5,
    points: 10,
    minutes: 7,
    title: '三角形网格存储开销与三角形带顶点带宽计算',
    badge: '高频计算',
    source: '经典期末真题改编',
    stem: '某三维规则地形网格由 <span class="math" data-tex="4 \\times 5">4 × 5</span> 个矩形方格构成（共 <span class="math" data-tex="5 \\times 6 = 30">30</span> 个网格顶点，每个方格沿对角线剖分为 <span class="math" data-tex="2">2</span> 个三角形，合计 <span class="math" data-tex="40">40</span> 个三角形）。设每个三维顶点坐标占 <span class="math" data-tex="12\\text{ B}">12 B</span>（3 个 <code>float</code>），每个顶点索引占 <span class="math" data-tex="4\\text{ B}">4 B</span>（<code>uint32</code>）。求：(1) 显式面表（独立三角形）所需存储顶点数与总字节数；(2) 顶点表 + 索引表（Indexed Face Set）总字节数及相对显式面表的空间节省率；(3) 若按行将网格组织为 <span class="math" data-tex="4">4</span> 条独立三角形带（每条覆盖 <span class="math" data-tex="5">5</span> 个方格），求总传输顶点数及相对独立三角形的顶点数节省率。',
    answerDiagram: {
      kind: 'concept',
      id: 'mesh-topology',
      caption: '显式面表重复存顶点 vs 顶点表+索引表共享坐标的空间优化对比'
    },
    answer: `
      <h4>(1) 显式面表（独立三角形）</h4>
      <p>网格含 <span class="math" data-tex="T = 4 \\times 5 \\times 2 = 40">T = 40</span> 个三角形，每个三角形独立存储 3 个顶点坐标：</p>
      <div class="math-block" data-tex="V_{\\text{ind}} = 3T = 3 \\times 40 = 120\\text{（顶点）},\\qquad S_{\\text{ind}} = 120 \\times 12 = 1440\\text{ B}">V_ind = 120 顶点，S_ind = 1440 B</div>
      <h4>(2) 顶点表 + 索引表（Indexed Face Set）</h4>
      <p>顶点表仅存 <span class="math" data-tex="V = 30">V = 30</span> 个唯一顶点；索引表存 <span class="math" data-tex="3T = 120">120</span> 个整数索引：</p>
      <div class="math-block" data-tex="S_{\\text{idx}} = 30 \\times 12 + 120 \\times 4 = 360 + 480 = 840\\text{ B}">S_idx = 360 + 480 = 840 B</div>
      <div class="math-block" data-tex="\\eta_{\\text{idx}} = \\dfrac{1440 - 840}{1440} = \\dfrac{600}{1440} = \\dfrac{5}{12} \\approx 41.67\\%">节省率 = 5/12 ≈ 41.67%</div>
      <h4>(3) 按行拆分 4 条独立三角形带</h4>
      <p>每行包含 <span class="math" data-tex="5">5</span> 个方格即 <span class="math" data-tex="N_{\\text{row}} = 10">10</span> 个三角形，单条带需 <span class="math" data-tex="N_{\\text{row}} + 2 = 12">12</span> 个顶点，4 条带合计：</p>
      <div class="math-block" data-tex="V_{\\text{strip}} = 4 \\times (10 + 2) = 48\\text{（顶点）},\\qquad \\eta_{\\text{strip}} = \\dfrac{120 - 48}{120} = \\dfrac{3}{5} = 60\\%">V_strip = 48 顶点，节省率 = 60%</div>
      <p class="result-line"><strong>结论：</strong>显式面表占 <strong>1440 B</strong>；索引表占 <strong>840 B</strong>（省 <strong>41.67%</strong>）；4 条三角形带仅需 <strong>48 个顶点</strong>（顶点数省 <strong>60%</strong>）。</p>`,
    rubric: [
      '独立三角形顶点数 120 与存储 1440 B（3 分）',
      '索引表 360 + 480 = 840 B 及节省率 5/12 ≈ 41.67%（4 分）',
      '每行带 12 顶点、共 48 顶点及节省率 60%（3 分）'
    ],
    tip: '顶点坐标每多附带法线、纹理坐标等属性（如 32 B/顶点），索引表与三角形带的空间和带宽优势会更加显著。'
  },
  {
    id: 'G4-3',
    chapter: 'ch4',
    type: 'short',
    syllabus: 'geometry',
    star: 4,
    points: 8,
    minutes: 6,
    title: '三维网格数据结构对比：显式面表、索引表与半边结构',
    badge: '经典辨析',
    source: 'Angel / GAMES101 经典考点',
    stem: '比较显式面表（Polygon Soup）、顶点索引表（Indexed Face Set）与半边数据结构（Half-Edge）的组织方式，说明三者在“查找某顶点的全部邻接面”及“查找某条边相邻的两个面”两类拓扑查询中的效率差异与典型应用场景。',
    answerDiagram: {
      kind: 'concept',
      id: 'mesh-topology',
      caption: '显式面表、顶点索引表与半边数据结构（twin / next / origin / face）拓扑指针示意'
    },
    answer: `
      <h4>1. 三种网格数据结构的组织方式</h4>
      <ul>
        <li><strong>显式面表（Polygon Soup）：</strong>按面直接存储每个三角形的 3 个顶点坐标，无共享表与邻接指针。</li>
        <li><strong>顶点索引表（Indexed Face Set）：</strong>分离存储<strong>顶点表</strong>（唯一坐标）与<strong>面索引表</strong>（每面 3 个顶点下标），消除顶点几何冗余。</li>
        <li><strong>半边结构（Half-Edge）：</strong>将每条无向边拆成方向相反的一对<strong>半边</strong>；每条半边记录 4 个核心指针——起点 <code>origin</code>、所属面 <code>face</code>、同面下一条半边 <code>next</code>、对偶半边 <code>twin</code>（<code>opposite</code>），同时顶点与面各保存 1 条关联半边。</li>
      </ul>
      <h4>2. 拓扑查询复杂度与适用场景对比</h4>
      <table class="compare-table">
        <thead>
          <tr><th>数据结构</th><th>顶点共享</th><th>查边邻接两面</th><th>查顶点所有邻接面</th><th>典型应用场景</th></tr>
        </thead>
        <tbody>
          <tr><td>显式面表</td><td>否（冗余）</td><td><span class="math" data-tex="O(F)">O(F)</span> 需比对浮点坐标</td><td><span class="math" data-tex="O(F)">O(F)</span> 全表扫描</td><td>STL 文件导出、简单一次性绘制</td></tr>
          <tr><td>顶点索引表</td><td>是</td><td><span class="math" data-tex="O(F)">O(F)</span> 扫描索引表</td><td><span class="math" data-tex="O(F)">O(F)</span> 扫描索引表</td><td>GPU 渲染（VBO/IBO）、OBJ 模型</td></tr>
          <tr><td>半边结构</td><td>是</td><td><span class="math" data-tex="O(1)">O(1)</span>（<code>h.face</code> 与 <code>h.twin.face</code>）</td><td><span class="math" data-tex="O(d)">O(d)</span>（<span class="math" data-tex="d">d</span> 为顶点度，沿 <code>twin->next</code> 绕行）</td><td>网格细分、边坍缩简化、几何编辑</td></tr>
        </tbody>
      </table>
      <p><strong>注：</strong>半边结构仅适用于<strong>二维流形（2-Manifold）可定向网格</strong>（每条内部边恰好被 2 个面共享），以额外指针空间换取常数/局部度级拓扑遍历效率。</p>`,
    rubric: [
      '三种数据结构的存储组织方式（含半边四指针）（3 分）',
      '两类拓扑查询的复杂度对比（<span class="math" data-tex="O(F)">O(F)</span> vs <span class="math" data-tex="O(1)/O(d)">O(1)/O(d)</span>）（3 分）',
      '流形限制与典型应用场景（2 分）'
    ],
    tip: '渲染管线传输首选“顶点表 + 索引表”；网格细分、平滑、简化等频繁改拓扑的算法首选“半边结构”。'
  },
  {
    id: 'G4-4',
    chapter: 'ch4',
    type: 'algo',
    syllabus: 'geometry',
    star: 5,
    points: 12,
    minutes: 8,
    title: '构造实体几何（CSG）树建模、正则布尔运算与 B-Rep 对比',
    badge: '核心构造',
    source: '孙家广 / Hearn & Baker 经典',
    stem: '某工程零件由以下基本体素构造：长方体基座 <span class="math" data-tex="B">B</span>（底面 <span class="math" data-tex="10 \\times 6">10×6</span>、高 <span class="math" data-tex="4">4</span>），顶部居中叠放一个半球体 <span class="math" data-tex="S">S</span>（半径 <span class="math" data-tex="2">2</span>），沿竖直中心轴贯穿钻出一个圆柱通孔 <span class="math" data-tex="C">C</span>（半径 <span class="math" data-tex="1">1</span>、高 <span class="math" data-tex="8">8</span>），并在基座底部左侧切去一个长方体凹槽 <span class="math" data-tex="D">D</span>。(1) 写出该零件的 CSG 正则布尔表达式，并说明其 CSG 二叉树的叶节点、变换节点与内部节点构成；(2) 为什么 CSG 必须使用正则布尔运算而非普通集合运算？(3) 从数据结构、几何有效性、渲染显示与局部编辑 4 个维度对比 CSG 与边界表示（B-Rep）。',
    answerDiagram: {
      kind: 'concept',
      id: 'csg-tree',
      caption: 'CSG 构造实体几何二叉树：体素叶节点 + 刚体变换 + 正则布尔运算（并/交/差）'
    },
    answer: `
      <h4>(1) CSG 表达式与二叉树结构</h4>
      <p>先将基座与顶部半球合并，再依次挖去中心通孔与底部凹槽（加平移变换 <span class="math" data-tex="T_i">Tᵢ</span> 对齐体素位姿）：</p>
      <div class="math-block" data-tex="M = \\bigl((B \\cup^* T_S(S)) -^* T_C(C)\\bigr) -^* T_D(D)">M = ((B ∪* T_S(S)) −* T_C(C)) −* T_D(D)</div>
      <ul>
        <li><strong>叶节点：</strong>标准基本体素（长方体 <span class="math" data-tex="B, D">B, D</span>、半球 <span class="math" data-tex="S">S</span>、圆柱 <span class="math" data-tex="C">C</span>），附带尺寸参数。</li>
        <li><strong>变换节点（或边属性）：</strong>记录体素相对坐标系的平移、旋转、缩放刚体变换矩阵 <span class="math" data-tex="T_S, T_C, T_D">T_S, T_C, T_D</span>。</li>
        <li><strong>内部节点：</strong>正则布尔运算符（并 <span class="math" data-tex="\\cup^*">∪*</span>、交 <span class="math" data-tex="\\cap^*">∩*</span>、差 <span class="math" data-tex="-^*">−*</span>），根节点即最终实体 <span class="math" data-tex="M">M</span>。</li>
      </ul>
      <h4>(2) 为什么必须采用正则布尔运算</h4>
      <p>普通集合运算在两实体表面相切或共面相交时，可能产生<strong>孤立点、悬边（1D）或悬面（2D）</strong>等无体积的退化几何，破坏三维实体封闭性。正则布尔运算定义为先取结果集合的内部再取闭包：</p>
      <div class="math-block" data-tex="A \\odot^* B = \\mathrm{closure}\\bigl(\\mathrm{interior}(A \\odot B)\\bigr),\\quad \\odot \\in \\{\\cup,\\ \\cap,\\ -\\}">A ⊙* B = closure(interior(A ⊙ B))</div>
      <p>从而彻底剔除低维悬垂元素，严格保证运算结果仍是合法的正则三维实体。</p>
      <h4>(3) CSG 与边界表示（B-Rep）对比</h4>
      <table class="compare-table">
        <thead>
          <tr><th>比较维度</th><th>构造实体几何（CSG）</th><th>边界表示（B-Rep）</th></tr>
        </thead>
        <tbody>
          <tr><td>数据结构</td><td>二叉树（叶节点为体素，内部节点为布尔运算），结构紧凑</td><td>体-面-环-边-顶点拓扑层次（如半边结构），数据量较大</td></tr>
          <tr><td>几何有效性</td><td>正则布尔运算天然封闭，必然有效、无悬面</td><td>需用欧拉操作与严格求交维护，浮点误差易致拓扑裂缝</td></tr>
          <tr><td>渲染与显示</td><td>无显式表面边界，光栅化前需先转为 B-Rep/三角网格（或直接光线投射求交）</td><td>显式存有表面边界，可直接三角化送 GPU 渲染</td></tr>
          <tr><td>局部编辑</td><td>改体素参数/运算极易，但难以直接拾取某条边倒圆角</td><td>极易做点/边/面拾取与局部倒角、拉伸编辑</td></tr>
        </tbody>
      </table>`,
    rubric: [
      '正确的 CSG 布尔表达式及二叉树叶/变换/内部节点说明（4 分）',
      '正则布尔运算定义 closure(interior(·)) 与消除悬面/悬边作用（3 分）',
      'CSG 与 B-Rep 四维对比表准确完整（5 分）'
    ],
    tip: '现代工业 CAD（如 SolidWorks）通常“双轨并用”：设计历史树用 CSG 思想记录特征操作，实时显示与编辑则求值为 B-Rep 网格。'
  },

  /* =====================================================================
     第 5 章：光照与真实感（lighting · 7 题）
     ===================================================================== */
  {
    id: 'G5-1',
    chapter: 'ch5',
    type: 'short',
    syllabus: 'lighting',
    star: 5,
    points: 10,
    minutes: 6,
    title: 'Lambert 朗伯漫反射物理机理与视线无关性证明',
    badge: '必考重点',
    source: '期末必考核心原理',
    stem: '在局部光照模型中，漫反射是最基础的分量。(1) 简述理想漫反射（Lambertian）表面的物理特征，并结合光照截面积推导朗伯余弦定律 <span class="math" data-tex="I_d = k_d I_l \\max(0,\\, \\mathbf{n}\\cdot\\mathbf{l})">I_d = k_d I_l max(0, n·l)</span>；(2) 从辐射度学角度解释为什么朗伯漫反射亮度与观察者的视线方向 <span class="math" data-tex="\\mathbf{v}">v</span> 无关；(3) 说明公式中 <span class="math" data-tex="\\max(0,\\cdot)">max(0, ·)</span> 截断的几何意义。',
    answerDiagram: {
      kind: 'concept',
      id: 'lambert-cosine',
      caption: '朗伯余弦定律几何示意：斜射角度 θ 越大，同宽光束铺展面积 A/cosθ 越大，单位面积受光量按 cosθ 衰减'
    },
    answer: `
      <h4>(1) 理想漫反射特征与朗伯余弦定律推导</h4>
      <ul>
        <li><strong>物理特征：</strong>粗糙表面微观凹凸随机分布，入射光在表面及次表面经多次散射后向<strong>上半球各个方向均匀反射</strong>（不呈现镜面高光）。</li>
        <li><strong>截面积推导：</strong>设一束截面积为 <span class="math" data-tex="\\Delta A">ΔA</span>、入射光强为 <span class="math" data-tex="I_l">I_l</span> 的平行光以入射角 <span class="math" data-tex="\\theta">θ</span>（入射方向 <span class="math" data-tex="\\mathbf{l}">l</span> 与表面单位法线 <span class="math" data-tex="\\mathbf{n}">n</span> 的夹角）照在表面上，则在表面铺展的受光面积扩大为 <span class="math" data-tex="\\Delta A' = \\Delta A / \\cos\\theta">ΔA' = ΔA / cosθ</span>。</li>
        <li>因此单位表面积接收到的辐照度（Irradiance）与 <span class="math" data-tex="\\cos\\theta = \\mathbf{n}\\cdot\\mathbf{l}">cosθ = n·l</span> 成正比；乘以材质漫反射率 <span class="math" data-tex="k_d \\in [0,1]">k_d</span> 即得朗伯漫反射公式：</li>
      </ul>
      <div class="math-block" data-tex="I_d = k_d I_l \\max(0,\\, \\mathbf{n}\\cdot\\mathbf{l})">I_d = k_d I_l max(0, n · l)</div>
      <h4>(2) 为什么与观察视线方向 <span class="math" data-tex="\\mathbf{v}">v</span> 无关？</h4>
      <p>设观察视线与法线夹角为 <span class="math" data-tex="\\alpha">α</span>。根据朗伯定律，微面元 <span class="math" data-tex="dA">dA</span> 沿方向 <span class="math" data-tex="\\alpha">α</span> 发出的辐射强度按 <span class="math" data-tex="I(\\alpha) = I_0 \\cos\\alpha">I(α) = I₀ cosα</span> 衰减；与此同时，该微面元在垂直视线平面上的<strong>投影可视面积</strong>也缩小为 <span class="math" data-tex="dA_{\\perp} = dA \\cos\\alpha">dA⊥ = dA cosα</span>。决定人眼明暗感受的是辐射亮度（Radiance）：</p>
      <div class="math-block" data-tex="L(\\alpha) = \\dfrac{I(\\alpha)}{dA_{\\perp}} = \\dfrac{I_0 \\cos\\alpha}{dA \\cos\\alpha} = \\dfrac{I_0}{dA} = \\text{常数}">L(α) = I(α) / dA⊥ = 常数</div>
      <p>两个 <span class="math" data-tex="\\cos\\alpha">cosα</span> 因子恰好抵消，因此从上半球任意视角观察，理想漫反射表面的明暗程度完全相同。</p>
      <h4>(3) <span class="math" data-tex="\\max(0,\\, \\mathbf{n}\\cdot\\mathbf{l})">max(0, n·l)</span> 的几何意义</h4>
      <p>当 <span class="math" data-tex="\\mathbf{n}\\cdot\\mathbf{l} \\lt 0">n·l &lt; 0</span> 时，夹角 <span class="math" data-tex="\\theta \\gt 90^\\circ">θ &gt; 90°</span>，表示光源位于表面<strong>背面</strong>，光线无法照射正面。若不截断会产生负光强（错误扣减环境光或另一光源的亮度），故必须截断为 <span class="math" data-tex="0">0</span>。</p>`,
    rubric: [
      '粗糙均匀散射特征 + 截面积扩大至 <span class="math" data-tex="\\Delta A/\\cos\\theta">ΔA/cosθ</span> 推导余弦定律（4 分）',
      '辐射强度 <span class="math" data-tex="\\cos\\alpha">cosα</span> 衰减与投影面积 <span class="math" data-tex="\\cos\\alpha">cosα</span> 缩小抵消，推出辐射亮度恒定（4 分）',
      '背面入射 <span class="math" data-tex="\\mathbf{n}\\cdot\\mathbf{l}\\lt 0">n·l &lt; 0</span> 截断为 0 防止负光强（2 分）'
    ],
    tip: '回答“为什么与视线无关”切忌只背一句“向各方向均匀散射”，写出“辐射强度 cosα ÷ 投影面积 cosα = 常数”立刻满分！'
  },
  {
    id: 'G5-2',
    chapter: 'ch5',
    type: 'calc',
    syllabus: 'lighting',
    star: 5,
    points: 12,
    minutes: 8,
    title: 'Lambert 漫反射综合计算（归一化、距离衰减与背面截断）',
    badge: '必考计算',
    source: '期末高频计算母题',
    stem: '三维场景中某表面点 <span class="math" data-tex="P(1, 2, 1)">P(1, 2, 1)</span> 的未归一化法向量 <span class="math" data-tex="\\mathbf{N} = (0, 3, 4)">N = (0, 3, 4)</span>，材质环境光系数 <span class="math" data-tex="\\mathbf{k}_a = (0.5, 0.5, 0.5)">k_a=(0.5,0.5,0.5)</span>、漫反射系数 <span class="math" data-tex="\\mathbf{k}_d = (0.8, 0.5, 0.2)">k_d=(0.8,0.5,0.2)</span>，全局环境光 <span class="math" data-tex="\\mathbf{I}_a = (0.2, 0.2, 0.2)">I_a=(0.2,0.2,0.2)</span>。场景有两个点光源：<br>• 光源 <span class="math" data-tex="L_1(1, 2, 6)">L₁(1,2,6)</span>，光强 <span class="math" data-tex="\\mathbf{I}_1 = (1.0, 1.0, 0.8)">I₁=(1.0,1.0,0.8)</span>，距离衰减 <span class="math" data-tex="f_{\\text{att}}(d) = \\dfrac{1}{1 + 0.1d + 0.02d^2}">f_att(d)=1/(1+0.1d+0.02d²)</span>；<br>• 光源 <span class="math" data-tex="L_2(1, -1, -3)">L₂(1,-1,-3)</span>，光强 <span class="math" data-tex="\\mathbf{I}_2 = (0.9, 0.9, 0.9)">I₂=(0.9,0.9,0.9)</span>。<br>求：(1) 单位法向量 <span class="math" data-tex="\\mathbf{n}">n</span>、指向两光源的单位向量 <span class="math" data-tex="\\mathbf{l}_1, \\mathbf{l}_2">l₁, l₂</span> 及距离 <span class="math" data-tex="d_1, d_2">d₁, d₂</span>；(2) 判断两光源的正面/背面照射情况；(3) 计算 <span class="math" data-tex="P">P</span> 点最终 RGB 漫反射与环境光合成颜色。',
    questionDiagram: {
      kind: 'lambert',
      normal: [0, 3, 4],
      light: [0, 0, 5],
      kd: [0.8, 0.5, 0.2],
      lightIntensity: [1.0, 1.0, 0.8],
      ambient: [0.1, 0.1, 0.1],
      atten: 0.5,
      blank: true,
      caption: '点 P 处法向量 N=(0,3,4) 与主光源方向 L₁−P=(0,0,5) 的几何配置（展开答案查看验算结果）'
    },
    answerDiagram: {
      kind: 'lambert',
      normal: [0, 3, 4],
      light: [0, 0, 5],
      kd: [0.8, 0.5, 0.2],
      lightIntensity: [1.0, 1.0, 0.8],
      ambient: [0.1, 0.1, 0.1],
      atten: 0.5,
      blank: false,
      caption: 'Lambert 漫反射验算图：n=(0,0.6,0.8)，l₁=(0,0,1)，cosθ=0.8，总光强=(0.42, 0.30, 0.164)'
    },
    answer: `
      <h4>(1) 向量归一化与距离计算</h4>
      <p>表面法向量模长 <span class="math" data-tex="\\|\\mathbf{N}\\| = \\sqrt{0^2 + 3^2 + 4^2} = 5">‖N‖ = 5</span>，故：</p>
      <div class="math-block" data-tex="\\mathbf{n} = \\dfrac{(0, 3, 4)}{5} = (0,\\ 0.6,\\ 0.8)">n = (0, 0.6, 0.8)</div>
      <p>由点 <span class="math" data-tex="P">P</span> 指向两光源的向量（注意方向是 <strong>光源坐标 − 着色点坐标</strong>）：</p>
      <ul>
        <li><span class="math" data-tex="\\mathbf{L}_1 - P = (1-1,\\ 2-2,\\ 6-1) = (0, 0, 5)">L₁−P = (0,0,5)</span>，<span class="math" data-tex="d_1 = 5">d₁ = 5</span>，<span class="math" data-tex="\\mathbf{l}_1 = (0, 0, 1)">l₁ = (0,0,1)</span>；</li>
        <li><span class="math" data-tex="\\mathbf{L}_2 - P = (1-1,\\ -1-2,\\ -3-1) = (0, -3, -4)">L₂−P = (0,-3,-4)</span>，<span class="math" data-tex="d_2 = 5">d₂ = 5</span>，<span class="math" data-tex="\\mathbf{l}_2 = (0, -0.6, -0.8)">l₂ = (0,-0.6,-0.8)</span>。</li>
      </ul>
      <h4>(2) 正面 / 背面照射判断</h4>
      <div class="math-block" data-tex="\\mathbf{n}\\cdot\\mathbf{l}_1 = 0\\times 0 + 0.6\\times 0 + 0.8\\times 1 = 0.8 \\gt 0\\quad\\text{（正面照射）}">n·l₁ = 0.8 &gt; 0（正面照射）</div>
      <div class="math-block" data-tex="\\mathbf{n}\\cdot\\mathbf{l}_2 = 0\\times 0 + 0.6\\times(-0.6) + 0.8\\times(-0.8) = -1.0 \\lt 0\\quad\\text{（背面，截断为 0）}">n·l₂ = −1.0 &lt; 0（背面，截断为 0）</div>
      <h4>(3) 距离衰减与 RGB 颜色合成</h4>
      <p>光源 <span class="math" data-tex="L_1">L₁</span> 衰减系数：<span class="math" data-tex="f_{\\text{att}}(5) = \\dfrac{1}{1 + 0.1\\times 5 + 0.02\\times 25} = \\dfrac{1}{2} = 0.5">f_att(5) = 0.5</span>。</p>
      <ul>
        <li><strong>环境光分量：</strong><span class="math" data-tex="\\mathbf{I}_{\\text{amb}} = \\mathbf{k}_a \\odot \\mathbf{I}_a = (0.5\\times 0.2,\\ 0.5\\times 0.2,\\ 0.5\\times 0.2) = (0.1,\\ 0.1,\\ 0.1)">I_amb = (0.1, 0.1, 0.1)</span></li>
        <li><strong><span class="math" data-tex="L_1">L₁</span> 漫反射分量：</strong>缩放系数 <span class="math" data-tex="f_{\\text{att}}(5)\\cdot(\\mathbf{n}\\cdot\\mathbf{l}_1) = 0.5 \\times 0.8 = 0.4">0.5×0.8 = 0.4</span>，逐通道相乘：
          <div class="math-block" data-tex="\\mathbf{I}_{d,1} = 0.4 \\times (0.8\\times 1.0,\\ 0.5\\times 1.0,\\ 0.2\\times 0.8) = (0.32,\\ 0.20,\\ 0.064)">I_d1 = (0.32, 0.20, 0.064)</div>
        </li>
        <li><strong><span class="math" data-tex="L_2">L₂</span> 漫反射分量：</strong><span class="math" data-tex="\\max(0, -1.0) = 0 \\Rightarrow \\mathbf{I}_{d,2} = (0, 0, 0)">I_d2 = (0, 0, 0)</span></li>
      </ul>
      <p class="result-line"><strong>最终颜色：</strong><span class="math" data-tex="\\mathbf{I} = \\mathbf{I}_{\\text{amb}} + \\mathbf{I}_{d,1} + \\mathbf{I}_{d,2} = (0.42,\\ 0.30,\\ 0.164)">I = (0.42, 0.30, 0.164)</span></p>`,
    rubric: [
      '正确归一化 <span class="math" data-tex="\\mathbf{n}=(0,0.6,0.8)">n</span>、<span class="math" data-tex="\\mathbf{l}_1=(0,0,1)">l₁</span>、<span class="math" data-tex="\\mathbf{l}_2=(0,-0.6,-0.8)">l₂</span> 及 <span class="math" data-tex="d_1=d_2=5">d₁=d₂=5</span>（4 分）',
      '点积判定 <span class="math" data-tex="L_1">L₁</span> 正面（0.8）、<span class="math" data-tex="L_2">L₂</span> 背面（−1.0 截断为 0）（3 分）',
      '衰减因子 0.5、环境光 (0.1, 0.1, 0.1)、漫反射 (0.32, 0.20, 0.064) 及总色 (0.42, 0.30, 0.164)（5 分）'
    ],
    tip: '光照计算三大易错坑：① 忘记先归一化向量；② 光线向量搞反（必须是 L − P 指向光源）；③ 背面负点积忘记截断为 0！'
  },
  {
    id: 'G5-3',
    chapter: 'ch5',
    type: 'calc',
    syllabus: 'lighting',
    star: 4,
    points: 12,
    minutes: 8,
    title: 'Phong 与 Blinn-Phong 局部光照模型定量计算与对比',
    badge: '高频计算',
    source: '经典教材习题 / 期末真题',
    stem: '已知某表面点的单位法向量 <span class="math" data-tex="\\mathbf{n} = (0, 0, 1)">n=(0,0,1)</span>，指向光源单位向量 <span class="math" data-tex="\\mathbf{l} = (0, 0.8, 0.6)">l=(0,0.8,0.6)</span>，指向视点单位向量 <span class="math" data-tex="\\mathbf{v} = (0, 0, 1)">v=(0,0,1)</span>。取单通道光强参数：环境光 <span class="math" data-tex="I_a = 0.2,\\ k_a = 0.5">I_a=0.2, k_a=0.5</span>；光源 <span class="math" data-tex="I_l = 1.0">I_l=1.0</span>，漫反射系数 <span class="math" data-tex="k_d = 0.6">k_d=0.6</span>，镜面反射系数 <span class="math" data-tex="k_s = 0.5">k_s=0.5</span>，高光指数 <span class="math" data-tex="s = 2">s=2</span>。求：(1) 反射向量 <span class="math" data-tex="\\mathbf{r}">r</span> 与经典 Phong 模型总光强 <span class="math" data-tex="I_{\\text{Phong}}">I_Phong</span>；(2) 半角向量 <span class="math" data-tex="\\mathbf{h}">h</span> 与 Blinn-Phong 模型总光强 <span class="math" data-tex="I_{\\text{Blinn}}">I_Blinn</span>；(3) 结合结果说明 Blinn-Phong 的计算优势及与 Phong 高光大小的差异原因。',
    answerDiagram: {
      kind: 'concept',
      id: 'shading-compare',
      caption: 'Phong 局部光照模型三分量（环境光 + 漫反射 + 镜面高光）与反射/半角向量几何关系'
    },
    answer: `
      <h4>(1) 经典 Phong 模型计算</h4>
      <p>环境光与漫反射项（两模型完全相同）：</p>
      <div class="math-block" data-tex="I_{\\text{amb}} = k_a I_a = 0.5 \\times 0.2 = 0.10,\\qquad I_d = k_d I_l \\max(0,\\mathbf{n}\\cdot\\mathbf{l}) = 0.6 \\times 1.0 \\times 0.6 = 0.36">I_amb = 0.10，I_d = 0.36</div>
      <p>求理想反射单位向量 <span class="math" data-tex="\\mathbf{r} = 2(\\mathbf{n}\\cdot\\mathbf{l})\\mathbf{n} - \\mathbf{l}">r = 2(n·l)n − l</span>：</p>
      <div class="math-block" data-tex="\\mathbf{r} = 2(0.6)(0,0,1) - (0, 0.8, 0.6) = (0,\\ -0.8,\\ 0.6)">r = (0, −0.8, 0.6)</div>
      <p>计算 <span class="math" data-tex="\\mathbf{r}\\cdot\\mathbf{v} = 0.6">r·v = 0.6</span>，镜面项与 Phong 总光强为：</p>
      <div class="math-block" data-tex="I_{s,\\text{Phong}} = k_s I_l (\\mathbf{r}\\cdot\\mathbf{v})^2 = 0.5 \\times 1.0 \\times 0.6^2 = 0.18 \\implies I_{\\text{Phong}} = 0.10 + 0.36 + 0.18 = 0.64">I_s,Phong = 0.18，I_Phong = 0.64</div>
      <h4>(2) Blinn-Phong 模型计算</h4>
      <p>求半角单位向量 <span class="math" data-tex="\\mathbf{h} = \\dfrac{\\mathbf{l} + \\mathbf{v}}{\\|\\mathbf{l} + \\mathbf{v}\\|}">h = (l+v)/‖l+v‖</span>：</p>
      <div class="math-block" data-tex="\\mathbf{l} + \\mathbf{v} = (0,\\ 0.8,\\ 1.6),\\quad \\|\\mathbf{l}+\\mathbf{v}\\| = \\sqrt{0.64 + 2.56} = 0.8\\sqrt{5} \\implies \\mathbf{h} = \\left(0,\\ \\dfrac{1}{\\sqrt{5}},\\ \\dfrac{2}{\\sqrt{5}}\\right)">h = (0, 1/√5, 2/√5)</div>
      <p>于是 <span class="math" data-tex="\\mathbf{n}\\cdot\\mathbf{h} = \\dfrac{2}{\\sqrt{5}}">n·h = 2/√5</span>，<span class="math" data-tex="(\\mathbf{n}\\cdot\\mathbf{h})^2 = \\dfrac{4}{5} = 0.80"> (n·h)² = 0.80</span>：</p>
      <div class="math-block" data-tex="I_{s,\\text{Blinn}} = 0.5 \\times 1.0 \\times 0.80 = 0.40 \\implies I_{\\text{Blinn}} = 0.10 + 0.36 + 0.40 = 0.86">I_s,Blinn = 0.40，I_Blinn = 0.86</div>
      <h4>(3) 两者差异分析</h4>
      <ul>
        <li><strong>效率更高：</strong>Blinn-Phong 用半角向量 <span class="math" data-tex="\\mathbf{h}">h</span> 避免逐点求反射向量 <span class="math" data-tex="\\mathbf{r}">r</span>；当光源与视点均为远距离方向光/正交观察时，<span class="math" data-tex="\\mathbf{h}">h</span> 为全局常量，只需算一次。</li>
        <li><strong>高光更宽更亮：</strong>几何上 <span class="math" data-tex="\\mathbf{n}">n</span> 与 <span class="math" data-tex="\\mathbf{h}">h</span> 的夹角约为 <span class="math" data-tex="\\mathbf{r}">r</span> 与 <span class="math" data-tex="\\mathbf{v}">v</span> 夹角的一半（共面时严格为一半），故同高光指数下 <span class="math" data-tex="\\mathbf{n}\\cdot\\mathbf{h} \\ge \\mathbf{r}\\cdot\\mathbf{v}">n·h ≥ r·v</span>（本题 <span class="math" data-tex="0.80 \\gt 0.36">0.80 &gt; 0.36</span>）；工程上常将 Blinn-Phong 的高光指数设为 Phong 的 <span class="math" data-tex="2\\sim 4">2–4</span> 倍以匹配相似高光宽度。</li>
      </ul>`,
    rubric: [
      '环境光 0.10、漫反射 0.36、反射向量 <span class="math" data-tex="\\mathbf{r}=(0,-0.8,0.6)">r</span> 与 <span class="math" data-tex="I_{\\text{Phong}}=0.64">I_Phong=0.64</span>（5 分）',
      '半角向量 <span class="math" data-tex="\\mathbf{h}=(0,1/\\sqrt{5},2/\\sqrt{5})">h</span>、<span class="math" data-tex="(\\mathbf{n}\\cdot\\mathbf{h})^2=0.80">(n·h)²=0.80</span> 与 <span class="math" data-tex="I_{\\text{Blinn}}=0.86">I_Blinn=0.86</span>（4 分）',
      '效率优势与夹角减半导致高光更宽的原因说明（3 分）'
    ],
    tip: '共面情形下 ∠nh = ½∠rv，所以相同高光指数 s 时 Blinn-Phong 高光必然更强更宽，且不会在掠射角发生 r·v < 0 的高光硬截断！'
  },
  {
    id: 'G5-4',
    chapter: 'ch5',
    type: 'short',
    syllabus: 'lighting',
    star: 4,
    points: 8,
    minutes: 6,
    title: 'Flat、Gouraud 与 Phong 明暗处理对比及易混辨析',
    badge: '经典辨析',
    source: '国内高校高频期末简答',
    stem: '(1) 比较平面着色（Flat Shading）、高洛德着色（Gouraud Shading）与冯氏着色（Phong Shading）在光照计算位置、插值对象、计算开销及视觉伪影（高光丢失、马赫带效应）上的区别；(2) 辨析“Phong 光照模型”与“Phong 着色（明暗处理）”两个易混概念。',
    answerDiagram: {
      kind: 'concept',
      id: 'shading-compare',
      caption: 'Flat（逐面常量）、Gouraud（顶点算光+颜色插值）与 Phong（法向插值+逐片元算光）对比'
    },
    answer: `
      <h4>(1) 三种多边形明暗处理（Shading）核心对比</h4>
      <table class="compare-table">
        <thead>
          <tr><th>比较维度</th><th>Flat（平面着色）</th><th>Gouraud（高洛德着色）</th><th>Phong（冯氏着色）</th></tr>
        </thead>
        <tbody>
          <tr><td>光照计算位置</td><td>每个多边形仅算 1 次（面法线）</td><td>仅在各<strong>顶点</strong>计算光照（顶点平均法线）</td><td>在光栅化后的每个<strong>片元/像素</strong>计算光照</td></tr>
          <tr><td>面内插值对象</td><td>无插值（整面同色）</td><td>对顶点<strong>颜色/光强</strong>双线性插值</td><td>对顶点<strong>法向量</strong>插值并重新归一化</td></tr>
          <tr><td>计算开销</td><td>最低</td><td>中等（与顶点数成正比）</td><td>最高（与片元数成正比）</td></tr>
          <tr><td>视觉质量与伪影</td><td>棱角分明、面片感强，马赫带效应明显</td><td>漫反射过渡平滑，但<strong>易丢失落在面内部的高光斑</strong>，强高光下仍有马赫带</td><td>高光平滑精准、曲面真实感强，显著削弱马赫带效应</td></tr>
        </tbody>
      </table>
      <h4>(2) “Phong 光照模型” vs “Phong 着色”辨析</h4>
      <ul>
        <li><strong>Phong 光照模型（Illumination / Reflection Model）：</strong>回答<strong>“怎么算光强”</strong>——把一点的反射光分解为环境光、漫反射与镜面反射三项之和的数学公式。</li>
        <li><strong>Phong 着色（Shading / Interpolation）：</strong>回答<strong>“在哪算光强、插值什么量”</strong>——指在多边形内部逐像素插值法向量（并归一化），再在片元着色器中逐像素调用任意局部光照模型（可配 Phong 模型，也可配 Blinn-Phong 模型）。</li>
      </ul>`,
    rubric: [
      '三种明暗处理在计算位置、插值对象、开销与伪影四维度对比（6 分）',
      '准确区分 Phong 光照模型（公式）与 Phong 着色（法向插值逐片元策略）（2 分）'
    ],
    tip: '考试口诀：“Gouraud 插颜色（快但丢高光），Phong 插法线（慢但保高光）”——高光落在三角形内部时顶点全暗，Gouraud 插值出来也就全暗！'
  },
  {
    id: 'G5-5',
    chapter: 'ch5',
    type: 'short',
    syllabus: 'lighting',
    star: 5,
    points: 10,
    minutes: 6,
    title: '真实感雾气（Fog）的物理机理、大气散射与三种衰减模型',
    badge: '必考重点',
    source: '重点核心 · 大气真实感原理',
    stem: '雾化效果是增强三维场景深度感与真实感的重要手段。(1) 请从大气介质对光线的吸收与散射角度，清晰阐述渲染中“雾气”的物理形成原理，并解释颜色混合公式 <span class="math" data-tex="C = f\\,C_s + (1 - f)\\,C_f">C = f·C_s + (1−f)·C_f</span> 中各项的物理含义；(2) 写出线性雾（Linear）、指数雾（Exp / 比尔-朗伯定律）与指数平方雾（Exp2）的雾化因子公式，比较三者的衰减特点；(3) 说明雾化在渲染管线中的执行阶段及其工程作用。',
    answerDiagram: {
      kind: 'concept',
      id: 'fog-curves',
      caption: 'Linear / Exp / Exp2 三条雾化衰减曲线对比与基于观察深度 d 的颜色混合原理'
    },
    answer: `
      <h4>(1) 雾气的物理形成机理与颜色混合公式</h4>
      <p>自然界中空气悬浮着水滴、气溶胶与尘埃微粒。物体表面反射的光线穿过厚度为 <span class="math" data-tex="d">d</span> 的大气介质到达人眼时，会同时发生两类物理过程（合称<strong>空气透视 Aerial Perspective</strong>）：</p>
      <ul>
        <li><strong>消光（吸收 + 外散射 Out-scattering）：</strong>部分景物光被微粒吸收或散射偏离视线方向，使到达眼睛的原景物光强随距离 <span class="math" data-tex="d">d</span> 衰减为原来的 <span class="math" data-tex="f \\in [0, 1]">f</span> 倍，贡献项为 <span class="math" data-tex="f\\,C_s">f·C_s</span>。</li>
        <li><strong>内散射（In-scattering）：</strong>太阳光与天空环境光经路径上的悬浮微粒散射进入视线方向，路径越长累加的雾气环境光越强，占比为 <span class="math" data-tex="1 - f">1 − f</span>，贡献项为 <span class="math" data-tex="(1 - f)\\,C_f">(1−f)·C_f</span>。</li>
      </ul>
      <p>两者线性叠加即得图形学标准雾化混合公式：</p>
      <div class="math-block" data-tex="C = f\\,C_s + (1 - f)\\,C_f,\\qquad f \\in [0, 1]">C = f·C_s + (1−f)·C_f</div>
      <p>其中 <span class="math" data-tex="C_s">C_s</span> 为片元经光照与纹理计算后的表面色，<span class="math" data-tex="C_f">C_f</span> 为雾色，<span class="math" data-tex="f">f</span> 为<strong>雾化因子（透射率）</strong>：<span class="math" data-tex="f = 1">f = 1</span> 表示无雾完全清晰，<span class="math" data-tex="f = 0">f = 0</span> 表示完全隐没在雾中。</p>
      <h4>(2) 三种经典雾化衰减模型对比（<span class="math" data-tex="d">d</span> 为视点到片元的深度距离）</h4>
      <table class="compare-table">
        <thead>
          <tr><th>雾化模型</th><th>雾化因子 <span class="math" data-tex="f(d)">f(d)</span> 公式</th><th>衰减特征与物理意义</th></tr>
        </thead>
        <tbody>
          <tr><td>线性雾<br><code>Linear</code></td><td><span class="math" data-tex="f = \\mathrm{clamp}\\!\\left(\\dfrac{d_{\\max}-d}{d_{\\max}-d_{\\min}},\\ 0,\\ 1\\right)">f = clamp((d_max−d)/(d_max−d_min), 0, 1)</span></td><td>在 <span class="math" data-tex="[d_{\\min}, d_{\\max}]">[d_min, d_max]</span> 内均匀线性衰减，计算最省、范围可控，但边界处斜率突变不够自然</td></tr>
          <tr><td>指数雾<br><code>Exp</code></td><td><span class="math" data-tex="f = e^{-\\rho d}">f = e^(−ρd)</span></td><td>严格遵循<strong>比尔-朗伯定律（Beer-Lambert）</strong>：均匀介质（浓度 <span class="math" data-tex="\\rho">ρ</span>）中光强随距离呈指数衰减，物理真实感强</td></tr>
          <tr><td>指数平方雾<br><code>Exp2</code></td><td><span class="math" data-tex="f = e^{-(\\rho d)^2}">f = e^(−(ρd)²)</span></td><td>在 <span class="math" data-tex="\\rho d \\lt 1">ρd &lt; 1</span> 的近处衰减更慢（视野通透），越过 <span class="math" data-tex="d = 1/\\rho">d = 1/ρ</span> 后骤然加浓，适合浓雾与大场景远景遮蔽</td></tr>
        </tbody>
      </table>
      <h4>(3) 渲染管线位置与工程作用</h4>
      <p>雾化位于<strong>片元着色阶段（纹理采样与光照计算之后、深度/帧缓冲输出之前）</strong>，根据观察空间深度 <span class="math" data-tex="d">d</span> 混合颜色。除增强纵深立体感外，将雾色设为背景色并令远裁剪面处 <span class="math" data-tex="f \\to 0">f → 0</span>，可自然掩盖远景物体被远裁剪面截断时的<strong>“突然闪现/消失”（Popping）</strong>现象，允许缩短视锥远平面以提升渲染帧率。</p>`,
    rubric: [
      '说清大气吸收/外散射（<span class="math" data-tex="fC_s">f·Cs</span>）与内散射（<span class="math" data-tex="(1-f)C_f">(1−f)·Cf</span>）物理机制及混合公式（4 分）',
      '准确写出 Linear / Exp（比尔-朗伯）/ Exp2 公式并对比衰减特点（4 分）',
      '指出片元着色阶段位置及隐藏远裁剪面 Popping 作用（2 分）'
    ],
    tip: '雾气原理抓牢两条主线：物理上“外散射消光 + 内散射补雾”，数学上“比尔-朗伯指数衰减与线性/指数平方三模型”。'
  },
  {
    id: 'G5-6',
    chapter: 'ch5',
    type: 'calc',
    syllabus: 'lighting',
    star: 5,
    points: 12,
    minutes: 8,
    title: '三种雾化模型（Linear / Exp / Exp2）定量计算与衰减比较',
    badge: '必考计算',
    source: 'OpenGL 雾化经典计算题',
    stem: '某片元经光照与纹理映射后的表面颜色为 <span class="math" data-tex="C_s = (0.8,\\ 0.4,\\ 0.2)">C_s=(0.8, 0.4, 0.2)</span>，场景雾色为 <span class="math" data-tex="C_f = (0.7,\\ 0.7,\\ 0.8)">C_f=(0.7, 0.7, 0.8)</span>。已知参考值：<span class="math" data-tex="e^{-0.25}\\approx 0.7788,\\ e^{-0.5}\\approx 0.6065,\\ e^{-1}\\approx 0.3679,\\ e^{-2}\\approx 0.1353,\\ e^{-4}\\approx 0.0183">e^(-0.25)≈0.7788, e^(-0.5)≈0.6065, e^(-1)≈0.3679, e^(-2)≈0.1353, e^(-4)≈0.0183</span>。<br>(1) 采用<strong>线性雾</strong>（<span class="math" data-tex="d_{\\min} = 10,\\ d_{\\max} = 50">d_min=10, d_max=50</span>），求深度 <span class="math" data-tex="d = 20">d=20</span> 与 <span class="math" data-tex="d_2 = 55">d₂=55</span> 处的雾化因子与最终 RGB 颜色；<br>(2) 采用<strong>指数雾 Exp</strong>（浓度 <span class="math" data-tex="\\rho = 0.05">ρ=0.05</span>），求深度 <span class="math" data-tex="d = 20">d=20</span> 处的雾化因子与最终 RGB 颜色（保留 4 位小数）；<br>(3) 同浓度 <span class="math" data-tex="\\rho = 0.05">ρ=0.05</span> 下，计算<strong>指数平方雾 Exp2</strong> 在近处 <span class="math" data-tex="d = 10">d=10</span> 与远处 <span class="math" data-tex="d = 40">d=40</span> 处的雾化因子与最终颜色，并与 Exp 对比说明 Exp2 的空间变化规律。',
    answerDiagram: {
      kind: 'fog',
      mode: 'all',
      start: 10,
      end: 50,
      density: 0.05,
      d: 20,
      maxD: 60,
      surfaceColor: [0.8, 0.4, 0.2],
      fogColor: [0.7, 0.7, 0.8],
      caption: 'd = 20 处 Linear (f=0.75) 与 Exp / Exp2 (ρd=1, f≈0.3679) 的衰减曲线与混合色块对比'
    },
    answer: `
      <h4>(1) 线性雾（<span class="math" data-tex="d_{\\min}=10,\\ d_{\\max}=50">d_min=10, d_max=50</span>）</h4>
      <ul>
        <li>当 <span class="math" data-tex="d = 20">d = 20</span> 时：<span class="math" data-tex="f_{\\text{lin}} = \\dfrac{50 - 20}{50 - 10} = \\dfrac{30}{40} = 0.75">f = 0.75</span>，<span class="math" data-tex="1 - f = 0.25">1−f = 0.25</span>：
          <div class="math-block" data-tex="C_{\\text{lin}}(20) = 0.75(0.8,\\ 0.4,\\ 0.2) + 0.25(0.7,\\ 0.7,\\ 0.8) = (0.775,\\ 0.475,\\ 0.350)">C_lin(20) = (0.775, 0.475, 0.350)</div>
        </li>
        <li>当 <span class="math" data-tex="d_2 = 55 \\gt d_{\\max}">d₂ = 55 &gt; 50</span> 时：按截断规则 <span class="math" data-tex="f = \\mathrm{clamp}(-0.125, 0, 1) = 0">f = 0</span>，故 <span class="math" data-tex="C_{\\text{lin}}(55) = C_f = (0.7,\\ 0.7,\\ 0.8)">C_lin(55) = (0.7, 0.7, 0.8)</span>（完全雾色）。</li>
      </ul>
      <h4>(2) 指数雾 Exp（<span class="math" data-tex="\\rho = 0.05,\\ d = 20">ρ=0.05, d=20</span>）</h4>
      <p><span class="math" data-tex="\\rho d = 0.05 \\times 20 = 1.0">ρd = 1.0</span>，故 <span class="math" data-tex="f_{\\text{exp}} = e^{-1} \\approx 0.3679">f ≈ 0.3679</span>，<span class="math" data-tex="1 - f \\approx 0.6321">1−f ≈ 0.6321</span>：</p>
      <div class="math-block" data-tex="C_{\\text{exp}}(20) = 0.3679(0.8,\\ 0.4,\\ 0.2) + 0.6321(0.7,\\ 0.7,\\ 0.8) \\approx (0.7368,\\ 0.5896,\\ 0.5793)">C_exp(20) ≈ (0.7368, 0.5896, 0.5793)</div>
      <h4>(3) 指数平方雾 Exp2 在 <span class="math" data-tex="d = 10">d=10</span> 与 <span class="math" data-tex="d = 40">d=40</span> 的计算及与 Exp 对比</h4>
      <ul>
        <li><strong>近处 <span class="math" data-tex="d = 10">d = 10</span>（<span class="math" data-tex="\\rho d = 0.5">ρd = 0.5</span>）：</strong><span class="math" data-tex="f_{\\text{exp2}} = e^{-0.25} \\approx 0.7788">f_exp2 ≈ 0.7788</span>（高于 Exp 的 <span class="math" data-tex="e^{-0.5} \\approx 0.6065">0.6065</span>），
          <div class="math-block" data-tex="C_{\\text{exp2}}(10) = 0.7788(0.8,\\ 0.4,\\ 0.2) + 0.2212(0.7,\\ 0.7,\\ 0.8) \\approx (0.7779,\\ 0.4664,\\ 0.3327)">C_exp2(10) ≈ (0.7779, 0.4664, 0.3327)</div>
        </li>
        <li><strong>远处 <span class="math" data-tex="d = 40">d = 40</span>（<span class="math" data-tex="\\rho d = 2.0">ρd = 2.0</span>）：</strong><span class="math" data-tex="f_{\\text{exp2}} = e^{-4} \\approx 0.0183">f_exp2 ≈ 0.0183</span>（远低于 Exp 的 <span class="math" data-tex="e^{-2} \\approx 0.1353">0.1353</span>），
          <div class="math-block" data-tex="C_{\\text{exp2}}(40) = 0.0183(0.8,\\ 0.4,\\ 0.2) + 0.9817(0.7,\\ 0.7,\\ 0.8) \\approx (0.7018,\\ 0.6945,\\ 0.7890)">C_exp2(40) ≈ (0.7018, 0.6945, 0.7890)</div>
        </li>
      </ul>
      <p class="result-line"><strong>规律总结：</strong>Exp 与 Exp2 在临界深度 <span class="math" data-tex="\\rho d = 1">ρd = 1</span>（本题 <span class="math" data-tex="d = 20">d = 20</span>）相交；在 <span class="math" data-tex="d \\lt 1/\\rho">d &lt; 1/ρ</span> 时 Exp2 的 <span class="math" data-tex="f">f</span> 更大、近景更清透，超过 <span class="math" data-tex="d = 1/\\rho">d = 1/ρ</span> 后 Exp2 的 <span class="math" data-tex="f">f</span> 急剧跌向 0、远景迅速融入雾中。</p>`,
    rubric: [
      '线性雾 <span class="math" data-tex="d=20">d=20</span> 得 <span class="math" data-tex="f=0.75">f=0.75</span>、色值 (0.775, 0.475, 0.350) 及 <span class="math" data-tex="d_2=55">d₂=55</span> 截断 <span class="math" data-tex="f=0">f=0</span>（4 分）',
      '指数雾 <span class="math" data-tex="d=20">d=20</span> 得 <span class="math" data-tex="f\\approx 0.3679">f≈0.3679</span> 与色值 (0.7368, 0.5896, 0.5793)（3 分）',
      'Exp2 在 <span class="math" data-tex="d=10, 40">d=10, 40</span> 的准确颜色计算（3 分）及以 <span class="math" data-tex="\\rho d=1">ρd=1</span> 为界近清远浓对比（2 分）'
    ],
    tip: '混合公式巧算验算：每个通道最终值必在物体色与雾色之间，改写成 雾色 + f·(物体色 − 雾色) 心算极快且不易出错！'
  },
  {
    id: 'G5-7',
    chapter: 'ch5',
    type: 'algo',
    syllabus: 'lighting',
    star: 4,
    points: 10,
    minutes: 7,
    title: '真实感绘制方法：Alpha 混合、纹理 Mipmap / 法线贴图与阴影映射',
    badge: '真实感综合',
    source: '期末高频真实感专题',
    stem: '(1) 帧缓冲中背景色为 <span class="math" data-tex="C_{\\text{bg}} = (0.2,\\ 0.4,\\ 0.8)">C_bg=(0.2, 0.4, 0.8)</span>，其前方依次放置两块半透明玻璃：较远的红玻璃 <span class="math" data-tex="C_1 = (1.0,\\ 0.2,\\ 0.2),\\ \\alpha_1 = 0.5">C₁=(1.0,0.2,0.2), α₁=0.5</span> 与较近的绿玻璃 <span class="math" data-tex="C_2 = (0.2,\\ 1.0,\\ 0.2),\\ \\alpha_2 = 0.4">C₂=(0.2,1.0,0.2), α₂=0.4</span>。用 Over 算子 <span class="math" data-tex="C_{\\text{out}} = \\alpha C_{\\text{src}} + (1 - \\alpha) C_{\\text{dst}}">C_out = α·C_src + (1−α)·C_dst</span> 按“由远及近”顺序求最终像素色，并说明为何半透明物体须先按深度排序；(2) 简述纹理缩小时产生走样的原因，以及 Mipmap 与法线贴图（Normal Mapping）各自解决的问题；(3) 简述阴影映射（Shadow Mapping）的两通渲染步骤及阴影失真（Shadow Acne）的缓解思路。',
    answerDiagram: {
      kind: 'concept',
      id: 'realism-shadow-alpha',
      caption: 'Shadow Mapping 两通深度比较流程与半透明物体由远及近 Alpha Over 混合示意'
    },
    answer: `
      <h4>(1) Alpha 混合计算与顺序依赖性</h4>
      <p>按<strong>由远及近（Back-to-Front）</strong>顺序依次将红玻璃、绿玻璃混合到背景上：</p>
      <ol>
        <li><strong>先混较远红玻璃 <span class="math" data-tex="G_1">G₁</span>（<span class="math" data-tex="\\alpha_1 = 0.5">α₁ = 0.5</span>）：</strong>
          <div class="math-block" data-tex="M_1 = 0.5(1.0,\\ 0.2,\\ 0.2) + 0.5(0.2,\\ 0.4,\\ 0.8) = (0.60,\\ 0.30,\\ 0.50)">M₁ = (0.60, 0.30, 0.50)</div>
        </li>
        <li><strong>再混较近绿玻璃 <span class="math" data-tex="G_2">G₂</span>（<span class="math" data-tex="\\alpha_2 = 0.4">α₂ = 0.4</span>）：</strong>
          <div class="math-block" data-tex="M_2 = 0.4(0.2,\\ 1.0,\\ 0.2) + 0.6(0.60,\\ 0.30,\\ 0.50) = (0.44,\\ 0.58,\\ 0.38)">M₂ = (0.44, 0.58, 0.38)</div>
        </li>
      </ol>
      <p><strong>必须排序原因：</strong>Alpha Over 算子<strong>不满足交换律</strong>（若颠倒顺序先近后远，结果会错算为 <span class="math" data-tex="(0.60, 0.42, 0.38)">(0.60, 0.42, 0.38)</span>）；且若开启深度写入，先画近处半透明面还会错误挡住后方物体，故工程中通常先绘全部不透明体、关闭深度写入，再将半透明体按深度从远到近排序绘制。</p>
      <h4>(2) 纹理走样、Mipmap 与法线贴图</h4>
      <ul>
        <li><strong>缩小走样与 Mipmap：</strong>远处物体一个屏幕像素覆盖大片纹理纹素，单点采样频率不足引发摩尔纹/闪烁；<strong>Mipmap</strong> 预滤波生成逐级减半的纹理金字塔，渲染时按像素覆盖足迹选取对应层级（或三线性插值），以 <span class="math" data-tex="O(1)">O(1)</span> 代价完成范围均值查询，显存仅增 <span class="math" data-tex="1/3">1/3</span>。</li>
        <li><strong>法线贴图：</strong>在纹理中存储逐纹素微表面法线扰动（常位于切线空间），片元着色时用扰动法线替代光滑插值法线计算光照，<strong>无需增加三角形面数</strong>即可表现逼真的凹凸细节。</li>
      </ul>
      <h4>(3) 阴影映射（Shadow Mapping）两通流程</h4>
      <ol>
        <li><strong>Pass 1（光源视角深度预通）：</strong>将虚拟相机置于光源处渲染场景，仅记录每个方向最近遮挡物的深度值，生成阴影贴图（Shadow Map）。</li>
        <li><strong>Pass 2（正常相机渲染）：</strong>将可见片元变换至光源裁剪空间，比较其到光源的实际深度 <span class="math" data-tex="z">z</span> 与 Shadow Map 采样深度 <span class="math" data-tex="z_{\\text{map}}">z_map</span>：若 <span class="math" data-tex="z \\gt z_{\\text{map}} + \\text{bias}">z &gt; z_map + bias</span> 则位于阴影中（仅保留环境光），否则正常叠加直接光照。</li>
      </ol>
      <p><strong>缓解阴影失真（Shadow Acne）：</strong>深度图分辨率有限且存在浮点量化误差，物体表面易“自遮挡”出现条纹；常用<strong>深度偏移（Depth Bias / Slope-Scale Bias）</strong>或 Pass 1 剔除正面仅渲染背面深度来缓解。</p>`,
    rubric: [
      '两步 Alpha 混合得 M₁=(0.60,0.30,0.50)、M₂=(0.44,0.58,0.38) 及非交换/深度排序原因（4 分）',
      'Mipmap 抗缩小走样原理与法线贴图免增面数表现凹凸（3 分）',
      'Shadow Mapping 两通步骤及 Depth Bias 缓解自遮挡失真（3 分）'
    ],
    tip: '牢记实时绘制顺序黄金法则：先画不透明体（开深度测试与写入）→ 再关闭深度写入，按从远到近画半透明体。'
  },

  /* =====================================================================
     第 6 章：曲线与曲面（curve · 重点 B 样条 · 5 题）
     ===================================================================== */
  {
    id: 'G6-1',
    chapter: 'ch6',
    type: 'short',
    syllabus: 'curve',
    star: 5,
    points: 10,
    minutes: 6,
    title: '引入 B 样条解决 Bézier 缺陷与 k 阶 B 样条核心性质',
    badge: '必考重点',
    source: '期末必考核心简答',
    stem: '(1) 在复杂自由曲线造型中，Bézier 曲线存在哪两大固有缺陷？B 样条曲线是如何从根本上克服这些缺陷的？(2) 写出 <span class="math" data-tex="k">k</span> 阶（<span class="math" data-tex="k - 1">k−1</span> 次）B 样条曲线的数学定义，以及控制顶点数 <span class="math" data-tex="n + 1">n+1</span>、阶数 <span class="math" data-tex="k">k</span> 与节点总数 <span class="math" data-tex="m + 1">m+1</span> 之间的关系；(3) 简述 B 样条的局部支撑性、规范性（权性）、非负性与凸包性。',
    answerDiagram: {
      kind: 'concept',
      id: 'bspline-local-control',
      caption: '局部控制对比：拖动单个控制点时 B 样条仅修改局部支撑区间，Bézier 则牵动整条曲线'
    },
    answer: `
      <h4>(1) Bézier 曲线的两大缺陷与 B 样条的突破</h4>
      <table class="compare-table">
        <thead>
          <tr><th>Bézier 曲线的固有缺陷</th><th>B 样条曲线的解决机制</th></tr>
        </thead>
        <tbody>
          <tr><td><strong>次数与控制顶点数强耦合：</strong><span class="math" data-tex="n+1">n+1</span> 个顶点必为 <span class="math" data-tex="n">n</span> 次多项式，点数增多导致高次震荡与计算陡增</td><td><strong>阶数与控制点数解耦：</strong>可固定低阶（常用 <span class="math" data-tex="k=4">k=4</span> 即三次）而自由增减任意数量控制顶点</td></tr>
          <tr><td><strong>缺乏局部修改性：</strong>Bernstein 基函数在 <span class="math" data-tex="(0,1)">(0,1)</span> 全域非零，移动任一顶点会“牵一发而动全身”</td><td><strong>具有局部支撑性：</strong>分段定义基函数，移动顶点 <span class="math" data-tex="P_i">Pᵢ</span> 仅影响局部区间 <span class="math" data-tex="[u_i,\\ u_{i+k})">[uᵢ, uᵢ₊ₖ)</span></td></tr>
        </tbody>
      </table>
      <p>此外，多段 Bézier 拼接需人工约束高阶连续性，而无重节点的 <span class="math" data-tex="k">k</span> 阶 B 样条分段自动满足 <span class="math" data-tex="C^{k-2}">C^(k−2)</span> 连续。</p>
      <h4>(2) <span class="math" data-tex="k">k</span> 阶（<span class="math" data-tex="p = k - 1">p = k−1</span> 次）B 样条曲线定义</h4>
      <p>给定 <span class="math" data-tex="n + 1">n+1</span> 个控制顶点 <span class="math" data-tex="P_0, P_1, \\dots, P_n">P₀,…,Pₙ</span> 与非递减节点向量 <span class="math" data-tex="U = [u_0, u_1, \\dots, u_m]">U = [u₀,…,uₘ]</span>，曲线方程为：</p>
      <div class="math-block" data-tex="C(u) = \\sum_{i=0}^{n} N_{i,k}(u)\\,P_i,\\qquad u \\in [u_{k-1},\\ u_{n+1}]">C(u) = Σ N_{i,k}(u)·P_i, u ∈ [u_{k−1}, u_{n+1}]</div>
      <p>其中节点下标上限满足 <strong><span class="math" data-tex="m = n + k">m = n + k</span></strong>（即节点总数 <span class="math" data-tex="m + 1 = n + k + 1 = (n+1) + p + 1">m+1 = n+k+1</span>）。</p>
      <h4>(3) 核心几何性质</h4>
      <ul>
        <li><strong>局部支撑性：</strong>基函数 <span class="math" data-tex="N_{i,k}(u)">N_{i,k}(u)</span> 仅在 <span class="math" data-tex="[u_i,\\ u_{i+k})">[uᵢ, uᵢ₊ₖ)</span> 上非零，曲线任一段至多受 <span class="math" data-tex="k">k</span> 个相邻控制顶点影响。</li>
        <li><strong>非负性与规范性（单位分解）：</strong>在有效域 <span class="math" data-tex="[u_{k-1}, u_{n+1}]">[u_{k−1}, u_{n+1}]</span> 上恒有 <span class="math" data-tex="N_{i,k}(u) \\ge 0">N_{i,k}(u) ≥ 0</span> 且 <span class="math" data-tex="\\sum_{i=0}^{n} N_{i,k}(u) = 1">Σ N_{i,k}(u) = 1</span>。</li>
        <li><strong>强凸包性（与仿射不变性）：</strong>非负 + 规范性推出对任意 <span class="math" data-tex="u \\in [u_j, u_{j+1})">u ∈ [uⱼ, uⱼ₊₁)</span>，曲线点 <span class="math" data-tex="C(u)">C(u)</span> 严格位于对应 <span class="math" data-tex="k">k</span> 个控制顶点 <span class="math" data-tex="P_{j-k+1},\\dots,P_j">P_{j−k+1},…,Pⱼ</span> 构成的局部凸包内，比 Bézier 全局凸包更紧凑；且对曲线做仿射变换等价于对控制顶点做同一变换。</li>
      </ul>`,
    rubric: [
      '准确指出 Bézier 次数耦合与全局影响两大缺陷及 B 样条对应改进（4 分）',
      '正确写出 k 阶 B 样条定义、有效域与 m = n + k 节点关系（3 分）',
      '局部支撑性、非负性、规范性与强凸包性表述准确（3 分）'
    ],
    tip: '一定分清“阶数 k”与“次数 p = k − 1”：三次 B 样条是 p = 3、k = 4，局部支撑跨 k = 4 个节点区间 [uᵢ, uᵢ₊₄)。'
  },
  {
    id: 'G6-2',
    chapter: 'ch6',
    type: 'calc',
    syllabus: 'curve',
    star: 5,
    points: 12,
    minutes: 9,
    title: 'de Boor-Cox 递推手算均匀二次 B 样条基函数与曲线点',
    badge: '必考计算',
    source: '高校期末经典手算题',
    stem: '已知 <span class="math" data-tex="k = 3">k = 3</span> 阶（二次）均匀 B 样条曲线有 <span class="math" data-tex="4">4</span> 个控制顶点：<span class="math" data-tex="P_0(0,0),\\ P_1(4,8),\\ P_2(8,8),\\ P_3(12,0)">P₀(0,0), P₁(4,8), P₂(8,8), P₃(12,0)</span>，节点向量 <span class="math" data-tex="U = [0, 1, 2, 3, 4, 5, 6]">U = [0,1,2,3,4,5,6]</span>。(1) 验证节点数满足 <span class="math" data-tex="m + 1 = n + k + 1">m+1 = n+k+1</span>，并写出有效参数定义域 <span class="math" data-tex="[u_{k-1},\\ u_{n+1}]">[u_{k−1}, u_{n+1}]</span>；(2) 利用 de Boor-Cox 递推公式，逐阶计算 <span class="math" data-tex="u = 2.5">u = 2.5</span> 处全部非零的 <span class="math" data-tex="1, 2, 3">1, 2, 3</span> 阶基函数值，并检验规范性 <span class="math" data-tex="\\sum_{i=0}^3 N_{i,3}(2.5) = 1">Σ N_{i,3}(2.5) = 1</span>；(3) 求曲线点 <span class="math" data-tex="C(2.5)">C(2.5)</span> 的坐标。',
    answerDiagram: {
      kind: 'bspline',
      mode: 'curve',
      k: 3,
      knots: [0, 1, 2, 3, 4, 5, 6],
      controlPoints: [[0, 0], [4, 8], [8, 8], [12, 0]],
      highlightU: 2.5,
      caption: '均匀二次 B 样条曲线（k=3, U=[0..6]）在 u = 2.5 处的采样点 C(2.5) = (4, 7) 与控制多边形'
    },
    answer: `
      <h4>(1) 参数校验与有效定义域</h4>
      <p>控制顶点数 <span class="math" data-tex="n + 1 = 4 \\Rightarrow n = 3">n = 3</span>，阶数 <span class="math" data-tex="k = 3">k = 3</span>，节点总数 <span class="math" data-tex="n + k + 1 = 7">7</span>（与 <span class="math" data-tex="U = [0,1,2,3,4,5,6]">U</span> 一致）。有效参数定义域为：</p>
      <div class="math-block" data-tex="[u_{k-1},\\ u_{n+1}] = [u_2,\\ u_4] = [2,\\ 4]">定义域 = [2, 4]</div>
      <h4>(2) de Boor-Cox 逐阶递推计算（<span class="math" data-tex="u = 2.5 \\in [u_2, u_3)">u = 2.5 ∈ [2, 3)</span>）</h4>
      <p>递推公式（约定 <span class="math" data-tex="0/0 = 0">0/0 = 0</span>）：</p>
      <div class="math-block" data-tex="N_{i,k}(u) = \\dfrac{u - u_i}{u_{i+k-1} - u_i}N_{i,k-1}(u) + \\dfrac{u_{i+k} - u}{u_{i+k} - u_{i+1}}N_{i+1,k-1}(u)">de Boor-Cox 递推公式</div>
      <ul>
        <li><strong>1 阶（0 次）：</strong>因 <span class="math" data-tex="u_2 = 2 \\le 2.5 \\lt 3 = u_3">2 ≤ 2.5 &lt; 3</span>，仅 1 个非零基函数：
          <span class="math" data-tex="N_{2,1}(2.5) = 1">N_{2,1}(2.5) = 1</span>（其余 <span class="math" data-tex="N_{i,1}(2.5) = 0">N_{i,1}=0</span>）。</li>
        <li><strong>2 阶（1 次）：</strong>只有包含 <span class="math" data-tex="N_{2,1}">N_{2,1}</span> 的两项非零：
          <div class="math-block" data-tex="N_{1,2}(2.5) = \\dfrac{u_3 - 2.5}{u_3 - u_2}N_{2,1}(2.5) = \\dfrac{3 - 2.5}{3 - 2}\\cdot 1 = \\dfrac{1}{2},\\qquad N_{2,2}(2.5) = \\dfrac{2.5 - u_2}{u_3 - u_2}N_{2,1}(2.5) = \\dfrac{2.5 - 2}{3 - 2}\\cdot 1 = \\dfrac{1}{2}">N_{1,2} = 1/2，N_{2,2} = 1/2</div>
        </li>
        <li><strong>3 阶（2 次）：</strong>由 <span class="math" data-tex="N_{1,2},\\ N_{2,2}">N_{1,2}, N_{2,2}</span> 递推得到 3 个非零项（<span class="math" data-tex="N_{3,3}(2.5)=0">N_{3,3}=0</span>）：
          <div class="math-block" data-tex="N_{0,3}(2.5) = \\dfrac{u_3 - 2.5}{u_3 - u_1}N_{1,2} = \\dfrac{3 - 2.5}{3 - 1}\\cdot\\dfrac{1}{2} = \\dfrac{1}{8}">N_{0,3}(2.5) = 1/8</div>
          <div class="math-block" data-tex="N_{1,3}(2.5) = \\dfrac{2.5 - u_1}{u_3 - u_1}N_{1,2} + \\dfrac{u_4 - 2.5}{u_4 - u_2}N_{2,2} = \\dfrac{1.5}{2}\\cdot\\dfrac{1}{2} + \\dfrac{1.5}{2}\\cdot\\dfrac{1}{2} = \\dfrac{3}{4}">N_{1,3}(2.5) = 3/4</div>
          <div class="math-block" data-tex="N_{2,3}(2.5) = \\dfrac{2.5 - u_2}{u_4 - u_2}N_{2,2} = \\dfrac{2.5 - 2}{4 - 2}\\cdot\\dfrac{1}{2} = \\dfrac{1}{8}">N_{2,3}(2.5) = 1/8</div>
        </li>
      </ul>
      <p><strong>规范性检验：</strong><span class="math" data-tex="\\sum_{i=0}^{3} N_{i,3}(2.5) = \\dfrac{1}{8} + \\dfrac{3}{4} + \\dfrac{1}{8} + 0 = 1">1/8 + 3/4 + 1/8 + 0 = 1</span>（验证通过）。</p>
      <h4>(3) 曲线点 <span class="math" data-tex="C(2.5)">C(2.5)</span> 坐标</h4>
      <div class="math-block" data-tex="C(2.5) = \\dfrac{1}{8}(0,0) + \\dfrac{3}{4}(4,8) + \\dfrac{1}{8}(8,8) = (0 + 3 + 1,\\ 0 + 6 + 1) = (4,\\ 7)">C(2.5) = (4, 7)</div>
      <p class="result-line"><strong>答案：</strong>非零基函数为 <span class="math" data-tex="(\\tfrac{1}{8},\\ \\tfrac{3}{4},\\ \\tfrac{1}{8})">(1/8, 3/4, 1/8)</span>，曲线点 <strong><span class="math" data-tex="C(2.5) = (4, 7)">C(2.5) = (4, 7)</span></strong>。</p>`,
    rubric: [
      '节点数检验与有效域 <span class="math" data-tex="[2, 4]">[2, 4]</span>（2 分）',
      '逐阶递推得 1 阶 <span class="math" data-tex="N_{2,1}=1">N₂,₁=1</span>、2 阶 (1/2, 1/2)、3 阶 (1/8, 3/4, 1/8) 及和为 1（7 分）',
      '加权求得 <span class="math" data-tex="C(2.5) = (4, 7)">C(2.5)=(4,7)</span>（3 分）'
    ],
    tip: '递推手算必用三角形“自底向上”法：先定唯一非零的 1 阶基函数，每升一阶非零项只多 1 个，且每阶之和必等于 1，可随时自检！'
  },
  {
    id: 'G6-3',
    chapter: 'ch6',
    type: 'calc',
    syllabus: 'curve',
    star: 5,
    points: 10,
    minutes: 7,
    title: '均匀三次 B 样条矩阵形式、端点与起点切矢计算',
    badge: '高频计算',
    source: '孙家广 / 期末高频计算题',
    stem: '已知一段均匀三次 B 样条曲线（<span class="math" data-tex="k = 4">k = 4</span>）由 4 个控制顶点 <span class="math" data-tex="P_0(0,0),\\ P_1(0,6),\\ P_2(6,6),\\ P_3(6,0)">P₀(0,0), P₁(0,6), P₂(6,6), P₃(6,0)</span> 决定，段内局部参数 <span class="math" data-tex="t \\in [0, 1]">t ∈ [0, 1]</span>。(1) 写出均匀三次 B 样条的矩阵表达式与基矩阵 <span class="math" data-tex="M_{\\mathrm{BS}}">M_BS</span>；(2) 计算曲线起点 <span class="math" data-tex="P(0)">P(0)</span>、中点 <span class="math" data-tex="P(0.5)">P(0.5)</span>、终点 <span class="math" data-tex="P(1)">P(1)</span> 及起点一阶导矢 <span class="math" data-tex="P\'(0)">P\'(0)</span>；(3) 据此说明均匀三次 B 样条的端点几何性质及相邻段连续性。',
    answerDiagram: {
      kind: 'bspline',
      mode: 'curve',
      k: 4,
      knots: [0, 1, 2, 3, 4, 5, 6, 7],
      controlPoints: [[0, 0], [0, 6], [6, 6], [6, 0]],
      highlightU: 3.5,
      caption: '均匀三次 B 样条曲线段：起点 P(0)=(1,5)、中点 P(0.5)=(3, 5.75)、终点 P(1)=(5,5)'
    },
    answer: `
      <h4>(1) 均匀三次 B 样条矩阵形式</h4>
      <div class="math-block" data-tex="P(t) = \\begin{bmatrix} t^3 & t^2 & t & 1 \\end{bmatrix} \\cdot \\dfrac{1}{6}\\begin{bmatrix} -1 & 3 & -3 & 1 \\\\ 3 & -6 & 3 & 0 \\\\ -3 & 0 & 3 & 0 \\\\ 1 & 4 & 1 & 0 \\end{bmatrix} \\begin{bmatrix} P_0 \\\\ P_1 \\\\ P_2 \\\\ P_3 \\end{bmatrix},\\quad t \\in [0, 1]">P(t) = [t³, t², t, 1] · M_BS · [P₀, P₁, P₂, P₃]ᵀ</div>
      <p>等价展开为四个基函数：<span class="math" data-tex="B_0(t)=\\tfrac{1}{6}(1-t)^3">B₀</span>、<span class="math" data-tex="B_1(t)=\\tfrac{1}{6}(3t^3-6t^2+4)">B₁</span>、<span class="math" data-tex="B_2(t)=\\tfrac{1}{6}(-3t^3+3t^2+3t+1)">B₂</span>、<span class="math" data-tex="B_3(t)=\\tfrac{1}{6}t^3">B₃</span>。</p>
      <h4>(2) 端值、中点与起点切矢计算</h4>
      <ul>
        <li><strong>起点 <span class="math" data-tex="t = 0">t = 0</span>：</strong>
          <div class="math-block" data-tex="P(0) = \\dfrac{1}{6}(P_0 + 4P_1 + P_2) = \\dfrac{1}{6}\\bigl((0,0) + (0,24) + (6,6)\\bigr) = (1,\\ 5)">P(0) = (1, 5)</div>
        </li>
        <li><strong>中点 <span class="math" data-tex="t = 0.5">t = 0.5</span>：</strong>基函数为 <span class="math" data-tex="(\\tfrac{1}{48},\\ \\tfrac{23}{48},\\ \\tfrac{23}{48},\\ \\tfrac{1}{48})">(1/48, 23/48, 23/48, 1/48)</span>：
          <div class="math-block" data-tex="P(0.5) = \\dfrac{1}{48}\\bigl((0,0) + 23(0,6) + 23(6,6) + (6,0)\\bigr) = \\left(3,\\ \\dfrac{23}{4}\\right) = (3,\\ 5.75)">P(0.5) = (3, 5.75)</div>
        </li>
        <li><strong>终点 <span class="math" data-tex="t = 1">t = 1</span>：</strong>
          <div class="math-block" data-tex="P(1) = \\dfrac{1}{6}(P_1 + 4P_2 + P_3) = \\dfrac{1}{6}\\bigl((0,6) + (24,24) + (6,0)\\bigr) = (5,\\ 5)">P(1) = (5, 5)</div>
        </li>
        <li><strong>起点切矢 <span class="math" data-tex="P'(0)">P'(0)</span>：</strong>对 <span class="math" data-tex="t">t</span> 求导后令 <span class="math" data-tex="t = 0">t = 0</span>，只剩 <span class="math" data-tex="M_{\\mathrm{BS}}">M_BS</span> 第 3 行：
          <div class="math-block" data-tex="P'(0) = \\dfrac{1}{6}(-3P_0 + 3P_2) = \\dfrac{1}{2}(P_2 - P_0) = \\dfrac{1}{2}(6, 6) = (3,\\ 3)">P'(0) = (3, 3)</div>
        </li>
      </ul>
      <h4>(3) 几何特征与连续性</h4>
      <p>均匀三次 B 样条<strong>一般不通过</strong>首尾控制顶点 <span class="math" data-tex="P_0, P_3">P₀, P₃</span>（起点位于三角形 <span class="math" data-tex="\\triangle P_0P_1P_2">△P₀P₁P₂</span> 内靠近 <span class="math" data-tex="P_1">P₁</span> 处，起点切矢平行于弦 <span class="math" data-tex="P_0P_2">P₀P₂</span>）。相邻两段共用 3 个控制顶点，段间在位置、一阶导、二阶导上严格相等，天然达到 <strong><span class="math" data-tex="C^2">C²</span> 连续</strong>。</p>`,
    rubric: [
      '准确写出均匀三次 B 样条基矩阵 <span class="math" data-tex="M_{\\mathrm{BS}}">M_BS</span>（3 分）',
      '算对 <span class="math" data-tex="P(0)=(1,5)">P(0)=(1,5)</span>、<span class="math" data-tex="P(0.5)=(3,5.75)">P(0.5)=(3,5.75)</span>、<span class="math" data-tex="P(1)=(5,5)">P(1)=(5,5)</span>、<span class="math" data-tex="P\'(0)=(3,3)">P\'(0)=(3,3)</span>（5 分）',
      '指出不过首尾控制点及段间 <span class="math" data-tex="C^2">C²</span> 连续特征（2 分）'
    ],
    tip: '速记均匀三次 B 样条端点三公式：P(0)=(P₀+4P₁+P₂)/6，P\'(0)=(P₂−P₀)/2，P\'\'(0)=P₀−2P₁+P₂——把矩阵最后三行背下来就全会！'
  },
  {
    id: 'G6-4',
    chapter: 'ch6',
    type: 'short',
    syllabus: 'curve',
    star: 5,
    points: 10,
    minutes: 6,
    title: '节点重数、连续性、三类 B 样条与 Bézier 退化条件',
    badge: '必考辨析',
    source: 'Angel / 孙家广高频真题',
    stem: '(1) 给出 <span class="math" data-tex="k">k</span> 阶 B 样条曲线在重数为 <span class="math" data-tex="r">r</span>（<span class="math" data-tex="1 \\le r \\le k">1 ≤ r ≤ k</span>）的节点处的连续性阶数，说明提高节点重数对曲线形状的影响；(2) 对比均匀 B 样条、准均匀（Clamped）B 样条与非均匀 B 样条在节点设置与端点插值上的区别；(3) 写出 <span class="math" data-tex="k">k</span> 阶 B 样条退化为 <span class="math" data-tex="k - 1">k−1</span> 次 Bézier 曲线的充要条件，并以 <span class="math" data-tex="k = 3,\\ U = [0,0,0,1,1,1]">k=3, U=[0,0,0,1,1,1]</span> 验证其基函数恰为二次 Bernstein 多项式。',
    answerDiagram: {
      kind: 'concept',
      id: 'bspline-knots',
      caption: '均匀 B 样条（悬空不经端点）vs 准均匀 B 样条（两端 k 重节点，插值首尾端点且与首尾边相切）'
    },
    answer: `
      <h4>(1) 节点重数 <span class="math" data-tex="r">r</span> 与连续性关系</h4>
      <p>在重数为 <span class="math" data-tex="r">r</span> 的内部节点处，<span class="math" data-tex="k">k</span> 阶（<span class="math" data-tex="p = k - 1">p = k−1</span> 次）B 样条具有 <strong><span class="math" data-tex="C^{k-1-r} = C^{p-r}">C^(k−1−r)</span> 连续性</strong>：</p>
      <ul>
        <li>单节点（<span class="math" data-tex="r = 1">r = 1</span>）：连续性最高，达 <span class="math" data-tex="C^{k-2}">C^(k−2)</span>（三次曲线为 <span class="math" data-tex="C^2">C²</span>）；</li>
        <li>每增加 1 重节点，连续性降低 1 阶，曲线向对应控制顶点拉近；当内部重数 <span class="math" data-tex="r = k - 1">r = k − 1</span> 时降为 <span class="math" data-tex="C^0">C⁰</span>，曲线<strong>精确插值</strong>该控制顶点并可形成尖角；若 <span class="math" data-tex="r = k">r = k</span> 则曲线断开（<span class="math" data-tex="C^{-1}">C⁻¹</span>）。</li>
      </ul>
      <h4>(2) 三类 B 样条对比</h4>
      <table class="compare-table">
        <thead>
          <tr><th>类别</th><th>节点向量特征</th><th>端点几何性质</th></tr>
        </thead>
        <tbody>
          <tr><td>均匀 B 样条</td><td>全部节点等距递增（如 <span class="math" data-tex="[0,1,2,3,\\dots]">[0,1,2,3,…]</span>）</td><td><strong>不通过</strong>首尾控制顶点 <span class="math" data-tex="P_0, P_n">P₀, Pₙ</span>；基函数平移同形，适合闭合周期曲线</td></tr>
          <tr><td>准均匀（Clamped）B 样条</td><td>两端节点重复 <span class="math" data-tex="k">k</span> 次，内部节点均匀分布</td><td>保留 Bézier 优点：<strong>精确插值</strong> <span class="math" data-tex="P_0, P_n">P₀, Pₙ</span> 且两端分别与 <span class="math" data-tex="P_0P_1,\\ P_{n-1}P_n">P₀P₁, Pₙ₋₁Pₙ</span> 相切</td></tr>
          <tr><td>非均匀 B 样条</td><td>节点间距任意非递减，可含任意内部重节点</td><td>最灵活，可精确表达尖点、折线及分段不同光滑度（结合有理权重即 NURBS）</td></tr>
        </tbody>
      </table>
      <h4>(3) 退化为 Bézier 曲线的条件与 <span class="math" data-tex="k=3">k=3</span> 验证</h4>
      <p><strong>充要条件：</strong>控制顶点数恰好等于阶数 <span class="math" data-tex="n + 1 = k">n + 1 = k</span>（无内部节点），且节点向量两端各重复 <span class="math" data-tex="k">k</span> 次：<span class="math" data-tex="U = [\\underbrace{0,\\dots,0}_{k},\\ \\underbrace{1,\\dots,1}_{k}]">U = [0,…,0, 1,…,1]</span>。</p>
      <p><strong>验证 <span class="math" data-tex="k = 3,\\ U = [0,0,0,1,1,1]">k=3, U=[0,0,0,1,1,1]</span>（<span class="math" data-tex="u \\in [0, 1)">u ∈ [0,1)</span>）：</strong></p>
      <ul>
        <li>1 阶：仅 <span class="math" data-tex="N_{2,1}(u) = 1">N_{2,1}(u) = 1</span>；</li>
        <li>2 阶：<span class="math" data-tex="N_{1,2}(u) = \\dfrac{1-u}{1-0}\\cdot 1 = 1-u">N_{1,2} = 1−u</span>，<span class="math" data-tex="N_{2,2}(u) = \\dfrac{u-0}{1-0}\\cdot 1 = u">N_{2,2} = u</span>；</li>
        <li>3 阶（按 <span class="math" data-tex="0/0 = 0">0/0 = 0</span>）：
          <div class="math-block" data-tex="N_{0,3}(u) = (1-u)^2,\\quad N_{1,3}(u) = u(1-u) + (1-u)u = 2u(1-u),\\quad N_{2,3}(u) = u^2">N_{0,3}=(1−u)², N_{1,3}=2u(1−u), N_{2,3}=u²</div>
        </li>
      </ul>
      <p>与二次 Bernstein 基函数 <span class="math" data-tex="B_{i,2}(u) = \\binom{2}{i}u^i(1-u)^{2-i}">B_{i,2}(u)</span> 完全一致，证毕。</p>`,
    rubric: [
      '连续性公式 <span class="math" data-tex="C^{k-1-r}">C^(k−1−r)</span> 及重数增大拉近/插值尖角的影响（3 分）',
      '均匀 / 准均匀 / 非均匀三类节点特征与端点插值差异（3 分）',
      '退化充要条件（<span class="math" data-tex="n+1=k">n+1=k</span> 且两端 <span class="math" data-tex="k">k</span> 重）及 <span class="math" data-tex="k=3">k=3</span> 递推验证得二次 Bernstein（4 分）'
    ],
    tip: '准均匀 B 样条是工程默认首选：两端 k 重节点让它拥有 Bézier 完美的端点插值与切线控制，内部单节点又保留局部修改与高阶光滑性！'
  },
  {
    id: 'G6-5',
    chapter: 'ch6',
    type: 'algo',
    syllabus: 'curve',
    star: 4,
    points: 10,
    minutes: 7,
    title: 'B 样条张量积曲面构造、局部影响域与降维求值算法',
    badge: '曲面算法',
    source: '教材经典曲面大题',
    stem: '(1) 写出控制网格规模为 <span class="math" data-tex="(m+1)\\times(n+1)">(m+1)×(n+1)</span>、<span class="math" data-tex="u">u</span> 向 <span class="math" data-tex="k">k</span> 阶、<span class="math" data-tex="v">v</span> 向 <span class="math" data-tex="l">l</span> 阶的 B 样条张量积曲面方程 <span class="math" data-tex="S(u, v)">S(u, v)</span>；(2) 若构造一张双三次（<span class="math" data-tex="k = l = 4">k = l = 4</span>）B 样条曲面，控制网格为 <span class="math" data-tex="5 \\times 6">5 × 6</span>（<span class="math" data-tex="m = 4,\\ n = 5">m = 4, n = 5</span>），求 <span class="math" data-tex="U, V">U, V</span> 节点向量长度、有效参数域内的曲面片总数，以及移动单个控制顶点 <span class="math" data-tex="P_{2,2}">P_{2,2}</span> 所影响的参数矩形域；(3) 给出求解曲面点 <span class="math" data-tex="S(u_0, v_0)">S(u₀, v₀)</span> 的两阶段降维求值算法流程。',
    answerDiagram: {
      kind: 'concept',
      id: 'bspline-surface',
      caption: 'B 样条张量积曲面控制网格、局部影响矩形域与两阶段降维求值示意'
    },
    answer: `
      <h4>(1) B 样条张量积曲面方程</h4>
      <div class="math-block" data-tex="S(u, v) = \\sum_{i=0}^{m}\\sum_{j=0}^{n} N_{i,k}(u)\\,N_{j,l}(v)\\,P_{i,j},\\qquad u \\in [u_{k-1}, u_{m+1}],\\ v \\in [v_{l-1}, v_{n+1}]">S(u,v) = Σᵢ Σⱼ N_{i,k}(u) N_{j,l}(v) P_{i,j}</div>
      <h4>(2) <span class="math" data-tex="5 \\times 6">5×6</span> 双三次 B 样条曲面参数分析</h4>
      <ul>
        <li><strong>节点向量长度：</strong><span class="math" data-tex="U">U</span> 含 <span class="math" data-tex="m + k + 1 = 4 + 4 + 1 = 9">9</span> 个节点（<span class="math" data-tex="u_0 \\dots u_8">u₀…u₈</span>）；<span class="math" data-tex="V">V</span> 含 <span class="math" data-tex="n + l + 1 = 5 + 4 + 1 = 10">10</span> 个节点（<span class="math" data-tex="v_0 \\dots v_9">v₀…v₉</span>）。</li>
        <li><strong>有效域与曲面片数：</strong>有效域为 <span class="math" data-tex="[u_3, u_5] \\times [v_3, v_6]">[u₃, u₅] × [v₃, v₆]</span>，对应 <span class="math" data-tex="u">u</span> 向 <span class="math" data-tex="5 - 3 = 2">2</span> 段、<span class="math" data-tex="v">v</span> 向 <span class="math" data-tex="6 - 3 = 3">3</span> 段，共 <strong><span class="math" data-tex="2 \\times 3 = 6">6</span> 块</strong>双三次曲面片。</li>
        <li><strong>单点局部影响域：</strong>因 <span class="math" data-tex="N_{2,4}(u)">N_{2,4}(u)</span> 支撑于 <span class="math" data-tex="[u_2, u_6)">[u₂, u₆)</span>、<span class="math" data-tex="N_{2,4}(v)">N_{2,4}(v)</span> 支撑于 <span class="math" data-tex="[v_2, v_6)">[v₂, v₆)</span>，移动单个控制点 <span class="math" data-tex="P_{2,2}">P_{2,2}</span> 仅影响矩形参数域 <strong><span class="math" data-tex="[u_2, u_6) \\times [v_2, v_6)">[u₂, u₆) × [v₂, v₆)</span></strong>（任意大网格上至多影响 <span class="math" data-tex="k \\times l = 4 \\times 4 = 16">4×4 = 16</span> 块邻近片，其余区域严格不变）。</li>
      </ul>
      <h4>(3) 两阶段降维求值算法（张量积分离）</h4>
      <p>将双重求和改写为 <span class="math" data-tex="S(u_0, v_0) = \\sum_{j} N_{j,l}(v_0)\\!\\left(\\sum_{i} N_{i,k}(u_0)\\,P_{i,j}\\right)">S(u₀,v₀) = Σⱼ N_{j,l}(v₀)·Qⱼ(u₀)</span>，分两步降为一维曲线求值：</p>
      <ol>
        <li><strong>定位非零区间：</strong>确定 <span class="math" data-tex="u_0 \\in [u_a, u_{a+1})">u₀ ∈ [uₐ, uₐ₊₁)</span> 与 <span class="math" data-tex="v_0 \\in [v_b, v_{b+1})">v₀ ∈ [v_b, v_{b+1})</span>，仅需取出 <span class="math" data-tex="k \\times l">k×l</span> 个激活控制顶点（<span class="math" data-tex="i \\in [a-k+1, a],\\ j \\in [b-l+1, b]">i∈[a−k+1,a], j∈[b−l+1,b]</span>）。</li>
        <li><strong>阶段一（固定 <span class="math" data-tex="u_0">u₀</span> 沿 <span class="math" data-tex="u">u</span> 向求 <span class="math" data-tex="l">l</span> 个临时点）：</strong>对每个激活列 <span class="math" data-tex="j">j</span>，用 1D de Boor 算法计算临时控制点 <span class="math" data-tex="Q_j = \\sum_i N_{i,k}(u_0)P_{i,j}">Qⱼ</span>。</li>
        <li><strong>阶段二（沿 <span class="math" data-tex="v">v</span> 向求最终点）：</strong>将 <span class="math" data-tex="l">l</span> 个临时点 <span class="math" data-tex="\\{Q_j\\}">{Qⱼ}</span> 视为 <span class="math" data-tex="l">l</span> 阶 B 样条曲线的控制点，在 <span class="math" data-tex="v_0">v₀</span> 处做 1 次 1D de Boor 递推即得 <span class="math" data-tex="S(u_0, v_0)">S(u₀, v₀)</span>。</li>
      </ol>`,
    rubric: [
      '张量积曲面方程及有效参数定义域（3 分）',
      '<span class="math" data-tex="U">U</span> 长度 9、<span class="math" data-tex="V">V</span> 长度 10、有效曲面片 6 块及 <span class="math" data-tex="P_{2,2}">P₂,₂</span> 影响域 <span class="math" data-tex="[u_2,u_6)\\times[v_2,v_6)">[u₂,u₆)×[v₂,v₆)</span>（4 分）',
      '定位 <span class="math" data-tex="k\\times l">k×l</span> 激活顶点 + 先 <span class="math" data-tex="u">u</span> 向得临时控制点再 <span class="math" data-tex="v">v</span> 向求值的两阶段降维步骤（3 分）'
    ],
    tip: '张量积曲面的本质是“曲线扫掠成面”：局部性、凸包性与求值算法全部自然继承自一维 B 样条！'
  }
];
