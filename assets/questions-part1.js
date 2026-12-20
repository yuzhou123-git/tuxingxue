/* 计算机图形学题库 · 上半部分（ch1 渲染管线与图元绘制 / ch2 坐标变换与投影 / ch3 多边形填充与裁剪）
 * 共 18 道本科期末精品题（8 原理辨析 + 5 计算推导 + 5 算法演算），全部数值均经 Python 独立验算。
 */

const QUESTIONS_PART1 = [
  /* =====================================================================
     第 1 章：渲染管线与图元绘制（G1-1 ~ G1-6）
     ===================================================================== */
  {
    id: 'G1-1', chapter: 'ch1', type: 'short', syllabus: 'pipeline', star: 5, points: 10, minutes: 7,
    title: '图形渲染管线的完整流程与六级坐标空间变换链', badge: '必考主线', source: '经典期末必考大题',
    stem: '详细阐述现代实时图形渲染管线（Graphics Rendering Pipeline）的五大核心阶段及其主要任务，并按先后顺序写出顶点从<strong>局部空间</strong>到<strong>屏幕空间</strong>所经历的六级坐标空间与对应变换。',
    answerDiagram: { kind: 'concept', id: 'pipeline-overview', caption: '现代图形渲染管线五大核心阶段与坐标空间流转全景图' },
    answer: `
      <h4>1. 渲染管线五大核心阶段</h4>
      <ol>
        <li><strong>应用阶段（CPU 执行）：</strong>负责场景图组织、动画与物理更新、视锥体粗剔除，并将顶点属性（坐标、法向、UV、颜色）及图元连接模式提交至 GPU。</li>
        <li><strong>顶点处理阶段（几何阶段起点）：</strong>顶点着色器对每个顶点独立执行模型—观察—投影（MVP）坐标变换与逐顶点光照/属性准备。</li>
        <li><strong>图元装配、裁剪与屏幕映射：</strong>按指定模式将顶点装配为点、线、三角形；在<strong>齐次裁剪空间</strong>裁去视锥体外部分并可执行背面剔除；随后执行<strong>透视除法</strong>进入 NDC，再经视口变换映射到屏幕像素坐标。</li>
        <li><strong>光栅化阶段（Rasterization）：</strong>判断几何图元覆盖哪些离散像素中心，生成片元（Fragment），并对深度、颜色、法向、纹理坐标进行透视校正插值。</li>
        <li><strong>片元处理与逐片元测试：</strong>片元着色器完成纹理采样与逐像素光照计算；随后依次通过模板测试、<strong>深度测试（Z-Buffer）</strong>与颜色混合（Alpha Blending），最终写入帧缓冲显示。</li>
      </ol>
      <h4>2. 六级坐标空间变换链</h4>
      <div class="math-block" data-tex="\\text{局部空间} \\xrightarrow{M_{\\text{model}}} \\text{世界空间} \\xrightarrow{M_{\\text{view}}} \\text{观察空间} \\xrightarrow{M_{\\text{proj}}} \\text{齐次裁剪空间} \\xrightarrow{\\div w_c} \\text{NDC } [-1,1]^3 \\xrightarrow{\\text{Viewport}} \\text{屏幕空间}">局部空间 → 世界空间 → 观察空间 → 齐次裁剪空间 → NDC → 屏幕空间</div>`,
    rubric: [
      '五大阶段名称与顺序完整（3 分）',
      '各阶段核心任务表述准确（4 分）',
      '六级坐标空间及 MVP / 透视除法 / 视口映射标注无误（3 分）'
    ],
    tip: '渲染管线是全书总纲，答题时“阶段流程 + 坐标空间链”双线并写，采分点最全。'
  },
  {
    id: 'G1-2', chapter: 'ch1', type: 'short', syllabus: 'pipeline', star: 5, points: 8, minutes: 6,
    title: '渲染管线关键环节辨析：齐次裁剪、着色器、片元与深度测试', badge: '必考辨析', source: '高校期末高频简答',
    stem: '结合现代图形渲染管线机制，简洁回答以下四个关键问题：(1) 视锥体裁剪为何在<strong>齐次裁剪空间</strong>（透视除法前）进行而非透视除法之后？(2) 顶点着色器与片元着色器在执行粒度和核心职责上有何区别？(3) 光栅化生成的“片元（Fragment）”与帧缓冲中的“像素（Pixel）”有何不同？(4) 深度测试（Z-Buffer）位于什么阶段，Early-Z 优化解决什么问题？',
    answerDiagram: { kind: 'concept', id: 'transform-spaces', caption: 'MVP 变换、齐次裁剪、透视除法与屏幕映射的关键位置示意' },
    answer: `
      <ol>
        <li><strong>裁剪必须在透视除法之前：</strong>透视投影后 <span class="math" data-tex="w_c = -z_{\\text{view}}">w_c = −z_view</span>。位于视点后方或视点平面上的顶点满足 <span class="math" data-tex="w_c \\le 0">w_c ≤ 0</span>，若先做透视除法会导致除以 0 溢出或坐标符号反转（背面物体翻转投影到视野内）；在齐次空间中直接用线性不等式 <span class="math" data-tex="-w_c \\le x_c, y_c, z_c \\le w_c">−w_c ≤ x_c,y_c,z_c ≤ w_c</span> 裁剪既安全又统一适用于正交和透视投影。</li>
        <li><strong>顶点着色器 vs 片元着色器：</strong>顶点着色器<strong>逐顶点</strong>执行，核心职责是坐标空间变换（MVP）与输出待插值顶点属性；片元着色器<strong>逐片元</strong>执行，核心职责是依据插值后的法向/UV 进行纹理采样、逐像素光照与雾化着色，输出片元最终颜色。</li>
        <li><strong>片元（Fragment）vs 像素（Pixel）：</strong>片元是光栅化产生的“候选像素数据包”，携带屏幕坐标、插值深度 <span class="math" data-tex="z">z</span>、法向、颜色等信息，尚未经过遮挡测试；同一屏幕像素位置可能对应多个重叠图元的片元，只有通过深度测试与混合的片元才最终更新帧缓冲中的像素颜色。</li>
        <li><strong>深度测试与 Early-Z：</strong>标准 Z-Buffer 深度测试位于片元处理后的逐片元操作阶段；<strong>Early-Z</strong> 在片元着色器执行之前提前用插值深度比较 Z-Buffer，直接丢弃被遮挡片元，避免无谓的昂贵着色与纹理采样开销（但片元着色器修改深度或使用 <code>discard</code> 时会失效）。</li>
      </ol>`,
    rubric: [
      '说明 <span class="math" data-tex="w_c \\le 0">w_c ≤ 0</span> 除零/翻转风险及齐次裁剪不等式（2 分）',
      '顶点与片元着色器粒度及职责对比（2 分）',
      '片元与像素的一对多候选关系说明（2 分）',
      'Z-Buffer 位置与 Early-Z 提前剔除遮挡片元思想（2 分）'
    ],
    tip: '四问均为渲染管线高频追问点，记住“先齐次裁剪再透视除法，片元是候选像素”。'
  },
  {
    id: 'G1-3', chapter: 'ch1', type: 'short', syllabus: 'pipeline', star: 4, points: 8, minutes: 6,
    title: '顶点图元绘制模式辨析与图元装配计数', badge: '高频考点', source: 'Angel / OpenGL 经典题',
    stem: '按顺序向渲染管线提交 6 个二维顶点：<span class="math" data-tex="V_0(0,0),\\ V_1(2,0),\\ V_2(2,2),\\ V_3(0,2),\\ V_4(0,4),\\ V_5(2,4)">V₀(0,0), V₁(2,0), V₂(2,2), V₃(0,2), V₄(0,4), V₅(2,4)</span>。(1) 分别写出在 <code>GL_POINTS</code>、<code>GL_LINES</code>、<code>GL_LINE_STRIP</code>、<code>GL_LINE_LOOP</code> 四种图元模式下装配出的图元列表与数量；(2) 若输入顶点数改为 <span class="math" data-tex="n = 7">n = 7</span>，各模式分别绘制多少图元，多出的顶点如何处理？(3) 简述“图元装配”在管线中的位置与作用。',
    answerDiagram: { kind: 'concept', id: 'vertex-primitives', caption: 'GL_POINTS / GL_LINES / GL_LINE_STRIP / GL_LINE_LOOP 四种图元模式对比' },
    answer: `
      <h4>(1) 输入 6 个顶点时的装配结果</h4>
      <table class="compare-table">
        <thead><tr><th>图元模式</th><th>装配出的几何图元</th><th>数量</th></tr></thead>
        <tbody>
          <tr><td><code>GL_POINTS</code></td><td>6 个独立点：<span class="math" data-tex="V_0, V_1, V_2, V_3, V_4, V_5">V₀…V₅</span></td><td>6 个点</td></tr>
          <tr><td><code>GL_LINES</code></td><td>3 条独立线段：<span class="math" data-tex="(V_0,V_1),\\ (V_2,V_3),\\ (V_4,V_5)">(V₀,V₁), (V₂,V₃), (V₄,V₅)</span></td><td>3 条线段</td></tr>
          <tr><td><code>GL_LINE_STRIP</code></td><td>5 条首尾相连折线：<span class="math" data-tex="(V_0,V_1),(V_1,V_2),(V_2,V_3),(V_3,V_4),(V_4,V_5)">V₀→V₁→…→V₅</span></td><td>5 条线段</td></tr>
          <tr><td><code>GL_LINE_LOOP</code></td><td>6 条闭合折线：在折线带基础上自动补闭合边 <span class="math" data-tex="(V_5,V_0)">(V₅,V₀)</span></td><td>6 条线段</td></tr>
        </tbody>
      </table>
      <h4>(2) 输入 <span class="math" data-tex="n = 7">n = 7</span> 个顶点时的计数规则</h4>
      <ul>
        <li><code>GL_POINTS</code>：<strong>7 个点</strong>（一般为 <span class="math" data-tex="n">n</span>）；</li>
        <li><code>GL_LINES</code>：<strong>3 条线段</strong>（一般为 <span class="math" data-tex="\\lfloor n/2 \\rfloor">⌊n/2⌋</span>），第 7 个孤立顶点 <span class="math" data-tex="V_6">V₆</span> 无法成对而被<strong>直接丢弃</strong>；</li>
        <li><code>GL_LINE_STRIP</code>：<strong>6 条线段</strong>（一般为 <span class="math" data-tex="n - 1">n − 1</span>）；</li>
        <li><code>GL_LINE_LOOP</code>：<strong>7 条线段</strong>（一般为 <span class="math" data-tex="n">n</span>，含闭合边 <span class="math" data-tex="(V_6, V_0)">(V₆, V₀)</span>）。</li>
      </ul>
      <h4>(3) 图元装配的位置与作用</h4>
      <p>位于<strong>顶点着色器之后、裁剪与光栅化之前</strong>。顶点着色器仅孤立处理单个顶点，图元装配依据图元模式与索引关系将变换后的离散顶点组织成完整几何图元（点、线、三角形），为后续视锥裁剪、背面剔除和扫描转换提供拓扑边界。</p>`,
    rubric: [
      '4 种模式在 6 顶点下的图元列表与数量全对（4 分）',
      'n=7 时计数准确且指明 GL_LINES 丢弃末尾孤立点（2 分）',
      '图元装配在管线中的位置与承上启下作用清晰（2 分）'
    ],
    tip: '公式速记：独立线 ⌊n/2⌋（奇数丢尾），折线带 n−1，折线环 n。'
  },
  {
    id: 'G1-4', chapter: 'ch1', type: 'short', syllabus: 'raster', star: 4, points: 8, minutes: 6,
    title: 'DDA、中点画线法与 Bresenham 直线算法全面对比', badge: '高频辨析', source: '孙家广 / Hearn & Baker 经典题',
    stem: '比较 <strong>DDA 数值微分法</strong>、<strong>中点画线法（Midpoint）</strong>与 <strong>Bresenham 直线算法</strong>的核心原理、运算开销与硬件适配性，并说明：(1) 为何当斜率 <span class="math" data-tex="|k| \\gt 1">|k| &gt; 1</span> 时不能继续以 <span class="math" data-tex="x">x</span> 为主步进轴？(2) 中点画线法与 Bresenham 算法在数学上为何等价？',
    answerDiagram: { kind: 'bresenham', x0: 0, y0: 0, x1: 6, y1: 3, blank: false, showError: true, caption: 'Bresenham 直线光栅化像素逼近示例：(0,0) → (6,3)' },
    answer: `
      <h4>1. 三种直线光栅化算法对比</h4>
      <table class="compare-table">
        <thead><tr><th>维度</th><th>DDA 数值微分法</th><th>中点画线法</th><th>Bresenham 算法</th></tr></thead>
        <tbody>
          <tr><td>核心思想</td><td>沿主轴步进 1，次轴累加斜率 <span class="math" data-tex="y_{k+1}=y_k+k">y_{k+1}=y_k+k</span> 并四舍五入</td><td>用直线隐函数 <span class="math" data-tex="F(x,y)=0">F(x,y)=0</span> 判断候选像素中点在直线上方或下方</td><td>追踪理想直线与当前像素的误差项 <span class="math" data-tex="e">e</span> 并放大 <span class="math" data-tex="2\\Delta x">2Δx</span> 消去小数</td></tr>
          <tr><td>运算类型</td><td>浮点加法 + 浮点取整</td><td><strong>纯整数加减与移位</strong></td><td><strong>纯整数加减与移位</strong></td></tr>
          <tr><td>精度与硬件</td><td>长线段存在浮点累积误差，硬件成本高</td><td>无浮点累积误差，极适合硬件实现</td><td>无浮点累积误差，最经典高效硬件算法</td></tr>
        </tbody>
      </table>
      <h4>2. 两个关键原理说明</h4>
      <ul>
        <li><strong><span class="math" data-tex="|k| \\gt 1">|k| &gt; 1</span> 必须切换主轴：</strong>若仍以 <span class="math" data-tex="x">x</span> 每次加 1，则 <span class="math" data-tex="y">y</span> 每步跳变大于 1 个像素，导致光栅化出的直线像素稀疏断裂、不再连通；改以 <span class="math" data-tex="y">y</span> 为主步进轴（每次 <span class="math" data-tex="\\Delta y = \\pm 1">Δy = ±1</span>）可保证 8 连通且像素密度均匀。</li>
        <li><strong>中点法与 Bresenham 的数学等价性：</strong>对 <span class="math" data-tex="0 \\le k \\le 1">0 ≤ k ≤ 1</span>，令隐函数 <span class="math" data-tex="F(x,y)=\\Delta y\\cdot x - \\Delta x\\cdot y + c">F(x,y)=Δy·x − Δx·y + c</span>，将其在中点 <span class="math" data-tex="(x_k+1, y_k+0.5)">(x_k+1, y_k+0.5)</span> 处的值乘以 2，所得整数判别式 <span class="math" data-tex="d_0 = 2\\Delta y - \\Delta x">d₀ = 2Δy − Δx</span> 及递推增量 <span class="math" data-tex="2\\Delta y">2Δy</span>、<span class="math" data-tex="2\\Delta y - 2\\Delta x">2Δy − 2Δx</span> 与 Bresenham 误差放大版完全一致，产生的像素序列严格相同。</li>
      </ul>`,
    rubric: [
      '三算法核心思想与运算开销对比准确（4 分）',
      '|k|>1 以 x 步进导致像素断裂空洞说明（2 分）',
      '通过隐函数放大 2 倍说明中点法与 Bresenham 等价（2 分）'
    ],
    tip: '记住关键词：DDA 浮点累积误差；Bresenham/中点法纯整数加减移位、数学完全等价。'
  },
  {
    id: 'G1-5', chapter: 'ch1', type: 'algo', syllabus: 'raster', star: 5, points: 10, minutes: 8,
    title: 'Bresenham 直线扫描转换完整手算（0 < k < 1）', badge: '必考手算', source: '国内高校期末高频计算题',
    stem: '试用 <strong>Bresenham 直线算法</strong>光栅化起点 <span class="math" data-tex="P_0(1, 2)">P₀(1, 2)</span> 到终点 <span class="math" data-tex="P_1(9, 5)">P₁(9, 5)</span> 的直线段。(1) 计算 <span class="math" data-tex="\\Delta x, \\Delta y">Δx, Δy</span> 与斜率 <span class="math" data-tex="k">k</span>，写出整数初始决策参数 <span class="math" data-tex="d_0">d₀</span> 及两种分支的递推公式；(2) 列出每一步的完整迭代计算表；(3) 写出最终点亮的全部整数像素坐标序列。',
    questionDiagram: { kind: 'bresenham', x0: 1, y0: 2, x1: 9, y1: 5, blank: true, caption: '待光栅化直线段 P₀(1,2) → P₁(9,5) 像素网格' },
    answerDiagram: { kind: 'bresenham', x0: 1, y0: 2, x1: 9, y1: 5, blank: false, showError: true, caption: 'Bresenham 逐点像素选取与决策参数轨迹（P₀(1,2) → P₁(9,5)）' },
    answer: `
      <h4>(1) 参数与整数递推公式</h4>
      <p><span class="math" data-tex="\\Delta x = 9 - 1 = 8,\\quad \\Delta y = 5 - 2 = 3,\\quad k = \\dfrac{3}{8} \\in (0, 1)">Δx = 8, Δy = 3, k = 3/8 ∈ (0,1)</span>，故以 <span class="math" data-tex="x">x</span> 为主步进轴，共步进 8 次。</p>
      <div class="math-block" data-tex="d_0 = 2\\Delta y - \\Delta x = 2(3) - 8 = -2,\\qquad 2\\Delta y = 6,\\qquad 2\\Delta y - 2\\Delta x = 6 - 16 = -10">d₀ = −2，2Δy = 6，2Δy − 2Δx = −10</div>
      <ul>
        <li>若 <span class="math" data-tex="d_k \\lt 0">d_k &lt; 0</span>：选右侧像素 <span class="math" data-tex="(x_k + 1,\\ y_k)">(x_k+1, y_k)</span>，<span class="math" data-tex="d_{k+1} = d_k + 6">d_{k+1} = d_k + 6</span>；</li>
        <li>若 <span class="math" data-tex="d_k \\ge 0">d_k ≥ 0</span>：选右上像素 <span class="math" data-tex="(x_k + 1,\\ y_k + 1)">(x_k+1, y_k+1)</span>，<span class="math" data-tex="d_{k+1} = d_k - 10">d_{k+1} = d_k − 10</span>。</li>
      </ul>
      <h4>(2) 逐步迭代计算表（起点先点亮 <span class="math" data-tex="(1, 2)">(1,2)</span>）</h4>
      <table class="step-table">
        <thead><tr><th>步数 <span class="math" data-tex="k">k</span></th><th>当前 <span class="math" data-tex="d_k">d_k</span></th><th>判定与分支</th><th>下一像素 <span class="math" data-tex="(x_{k+1}, y_{k+1})">(x_{k+1},y_{k+1})</span></th><th>更新后 <span class="math" data-tex="d_{k+1}">d_{k+1}</span></th></tr></thead>
        <tbody>
          <tr><td>0</td><td><span class="math" data-tex="-2">−2</span></td><td><span class="math" data-tex="d_0 \\lt 0">d₀ &lt; 0</span>（右 E）</td><td><strong>(2, 2)</strong></td><td><span class="math" data-tex="-2 + 6 = 4">4</span></td></tr>
          <tr><td>1</td><td><span class="math" data-tex="4">4</span></td><td><span class="math" data-tex="d_1 \\ge 0">d₁ ≥ 0</span>（右上 NE）</td><td><strong>(3, 3)</strong></td><td><span class="math" data-tex="4 - 10 = -6">−6</span></td></tr>
          <tr><td>2</td><td><span class="math" data-tex="-6">−6</span></td><td><span class="math" data-tex="d_2 \\lt 0">d₂ &lt; 0</span>（右 E）</td><td><strong>(4, 3)</strong></td><td><span class="math" data-tex="-6 + 6 = 0">0</span></td></tr>
          <tr><td>3</td><td><span class="math" data-tex="0">0</span></td><td><span class="math" data-tex="d_3 \\ge 0">d₃ ≥ 0</span>（右上 NE）</td><td><strong>(5, 4)</strong></td><td><span class="math" data-tex="0 - 10 = -10">−10</span></td></tr>
          <tr><td>4</td><td><span class="math" data-tex="-10">−10</span></td><td><span class="math" data-tex="d_4 \\lt 0">d₄ &lt; 0</span>（右 E）</td><td><strong>(6, 4)</strong></td><td><span class="math" data-tex="-10 + 6 = -4">−4</span></td></tr>
          <tr><td>5</td><td><span class="math" data-tex="-4">−4</span></td><td><span class="math" data-tex="d_5 \\lt 0">d₅ &lt; 0</span>（右 E）</td><td><strong>(7, 4)</strong></td><td><span class="math" data-tex="-4 + 6 = 2">2</span></td></tr>
          <tr><td>6</td><td><span class="math" data-tex="2">2</span></td><td><span class="math" data-tex="d_6 \\ge 0">d₆ ≥ 0</span>（右上 NE）</td><td><strong>(8, 5)</strong></td><td><span class="math" data-tex="2 - 10 = -8">−8</span></td></tr>
          <tr><td>7</td><td><span class="math" data-tex="-8">−8</span></td><td><span class="math" data-tex="d_7 \\lt 0">d₇ &lt; 0</span>（右 E）</td><td><strong>(9, 5)</strong></td><td><span class="math" data-tex="-8 + 6 = -2">−2</span>（终点）</td></tr>
        </tbody>
      </table>
      <h4>(3) 最终像素序列（共 9 个像素）</h4>
      <p><strong><span class="math" data-tex="(1,2)\\to(2,2)\\to(3,3)\\to(4,3)\\to(5,4)\\to(6,4)\\to(7,4)\\to(8,5)\\to(9,5)">(1,2)→(2,2)→(3,3)→(4,3)→(5,4)→(6,4)→(7,4)→(8,5)→(9,5)</span></strong></p>`,
    rubric: [
      'Δx、Δy、d₀ = −2 及两个增量 +6 / −10 正确（3 分）',
      '8 步递推表决策参数与坐标全对（5 分）',
      '最终 9 个像素序列（含起点 (1,2)）无遗漏（2 分）'
    ],
    tip: '快速验算技巧：走完 Δx 步后，d₈ 必定回到初值 d₀（本题恰好回到 −2），且终点精准落在 (9,5)！'
  },
  {
    id: 'G1-6', chapter: 'ch1', type: 'algo', syllabus: 'raster', star: 4, points: 10, minutes: 8,
    title: '中点画线法推导与陡斜率（k > 1）手算演练', badge: '高频变式', source: '教材经典推导 + 陡斜率变式',
    stem: '(1) 对 <span class="math" data-tex="0 \\le k \\le 1">0 ≤ k ≤ 1</span> 的直线隐式方程 <span class="math" data-tex="F(x,y) = ax + by + c = 0">F(x,y)=ax+by+c=0</span>（其中 <span class="math" data-tex="a = y_0 - y_1 = -\\Delta y,\\ b = x_1 - x_0 = \\Delta x">a=−Δy, b=Δx</span>），推导中点画线法的整数初值 <span class="math" data-tex="d_0">d₀</span> 及两种增量；(2) 现有陡斜率线段 <span class="math" data-tex="A(2, 1) \\to B(5, 8)">A(2,1)→B(5,8)</span>（<span class="math" data-tex="k = 7/3 \\gt 1">k = 7/3 &gt; 1</span>），请改以 <span class="math" data-tex="y">y</span> 为主步进轴用 Bresenham/中点法列表算出全部像素坐标。',
    questionDiagram: { kind: 'bresenham', x0: 2, y0: 1, x1: 5, y1: 8, blank: true, caption: '陡斜率线段 A(2,1) → B(5,8) 像素网格（k = 7/3 > 1）' },
    answerDiagram: { kind: 'bresenham', x0: 2, y0: 1, x1: 5, y1: 8, blank: false, showError: false, caption: '以 y 为主步进轴的光栅化像素序列 A(2,1) → B(5,8)' },
    answer: `
      <h4>(1) 中点画线法整数判别式推导（<span class="math" data-tex="0 \\le k \\le 1">0 ≤ k ≤ 1</span>）</h4>
      <p>当前像素为 <span class="math" data-tex="(x_k, y_k)">(x_k, y_k)</span>，候选像素为正右 <span class="math" data-tex="E(x_k+1, y_k)">E</span> 与右上 <span class="math" data-tex="NE(x_k+1, y_k+1)">NE</span>，中点为 <span class="math" data-tex="M(x_k+1, y_k + 0.5)">M(x_k+1, y_k+0.5)</span>。因 <span class="math" data-tex="b = \\Delta x \\gt 0">b &gt; 0</span>，直线上方 <span class="math" data-tex="F \\gt 0">F &gt; 0</span>，下方 <span class="math" data-tex="F \\lt 0">F &lt; 0</span>：</p>
      <div class="math-block" data-tex="d_0 = 2F(x_0+1,\\, y_0+0.5) = 2\\bigl[F(x_0, y_0) + a + 0.5b\\bigr] = 2a + b = \\Delta x - 2\\Delta y">d₀ = 2a + b = Δx − 2Δy</div>
      <ul>
        <li>若 <span class="math" data-tex="d_k \\gt 0">d_k &gt; 0</span>：中点在直线上方，取 <span class="math" data-tex="E(x_k+1, y_k)">E</span>，新中点横移 1，增量 <span class="math" data-tex="\\Delta d_E = 2a = -2\\Delta y">Δd_E = 2a</span>；</li>
        <li>若 <span class="math" data-tex="d_k \\le 0">d_k ≤ 0</span>：中点在直线下方或线上，取 <span class="math" data-tex="NE(x_k+1, y_k+1)">NE</span>，新中点横纵各移 1，增量 <span class="math" data-tex="\\Delta d_{NE} = 2(a + b) = 2(\\Delta x - \\Delta y)">Δd_NE = 2(a+b)</span>。</li>
      </ul>
      <p>（注：若取相反符号 <span class="math" data-tex="p_k = -d_k">p_k = −d_k</span>，即化为标准 Bresenham 形式 <span class="math" data-tex="p_0 = 2\\Delta y - \\Delta x">p₀ = 2Δy − Δx</span>。）</p>
      <h4>(2) 陡斜率 <span class="math" data-tex="A(2,1) \\to B(5,8)">A(2,1)→B(5,8)</span> 手算（以 <span class="math" data-tex="y">y</span> 为主轴）</h4>
      <p><span class="math" data-tex="\\Delta x = 3,\\ \\Delta y = 7 \\gt \\Delta x">Δx = 3, Δy = 7 &gt; Δx</span>。交换 <span class="math" data-tex="x, y">x, y</span> 角色，每次 <span class="math" data-tex="y">y</span> 加 1：</p>
      <div class="math-block" data-tex="d_0 = 2\\Delta x - \\Delta y = 6 - 7 = -1,\\quad d_k \\lt 0 \\Rightarrow x\\text{ 不变},\\ d\\mathrel{+}=2\\Delta x=6;\\quad d_k \\ge 0 \\Rightarrow x+1,\\ d\\mathrel{+}=2\\Delta x - 2\\Delta y = -8">d₀ = −1，增量为 +6（取 N）与 −8（取 NE）</div>
      <table class="step-table">
        <thead><tr><th>步数 <span class="math" data-tex="k">k</span></th><th>当前 <span class="math" data-tex="d_k">d_k</span></th><th>判定</th><th>下一像素 <span class="math" data-tex="(x, y)">(x,y)</span></th><th>更新 <span class="math" data-tex="d_{k+1}">d_{k+1}</span></th></tr></thead>
        <tbody>
          <tr><td>0</td><td><span class="math" data-tex="-1">−1</span></td><td><span class="math" data-tex="d \\lt 0">d &lt; 0</span>（上 N）</td><td><strong>(2, 2)</strong></td><td><span class="math" data-tex="5">5</span></td></tr>
          <tr><td>1</td><td><span class="math" data-tex="5">5</span></td><td><span class="math" data-tex="d \\ge 0">d ≥ 0</span>（右上 NE）</td><td><strong>(3, 3)</strong></td><td><span class="math" data-tex="-3">−3</span></td></tr>
          <tr><td>2</td><td><span class="math" data-tex="-3">−3</span></td><td><span class="math" data-tex="d \\lt 0">d &lt; 0</span>（上 N）</td><td><strong>(3, 4)</strong></td><td><span class="math" data-tex="3">3</span></td></tr>
          <tr><td>3</td><td><span class="math" data-tex="3">3</span></td><td><span class="math" data-tex="d \\ge 0">d ≥ 0</span>（右上 NE）</td><td><strong>(4, 5)</strong></td><td><span class="math" data-tex="-5">−5</span></td></tr>
          <tr><td>4</td><td><span class="math" data-tex="-5">−5</span></td><td><span class="math" data-tex="d \\lt 0">d &lt; 0</span>（上 N）</td><td><strong>(4, 6)</strong></td><td><span class="math" data-tex="1">1</span></td></tr>
          <tr><td>5</td><td><span class="math" data-tex="1">1</span></td><td><span class="math" data-tex="d \\ge 0">d ≥ 0</span>（右上 NE）</td><td><strong>(5, 7)</strong></td><td><span class="math" data-tex="-7">−7</span></td></tr>
          <tr><td>6</td><td><span class="math" data-tex="-7">−7</span></td><td><span class="math" data-tex="d \\lt 0">d &lt; 0</span>（上 N）</td><td><strong>(5, 8)</strong></td><td><span class="math" data-tex="-1">−1</span>（终点）</td></tr>
        </tbody>
      </table>
      <p><strong>最终像素序列（共 8 点）：</strong><span class="math" data-tex="(2,1)\\to(2,2)\\to(3,3)\\to(3,4)\\to(4,5)\\to(4,6)\\to(5,7)\\to(5,8)">(2,1)→(2,2)→(3,3)→(3,4)→(4,5)→(4,6)→(5,7)→(5,8)</span></p>`,
    rubric: [
      '中点判别式放大 2 倍推导 d₀ = 2a+b 及增量 2a、2(a+b)（4 分）',
      '陡斜率互换主轴写出 d₀ = −1 与增量 +6 / −8（2 分）',
      '7 步迭代计算与最终 8 个像素坐标全对（4 分）'
    ],
    tip: '中点法用 2a+b 时小于等于 0 取 NE，Bresenham 用 2Δy−Δx 时大于等于 0 取 NE，两者仅差一个负号！'
  },

  /* =====================================================================
     第 2 章：坐标变换与投影（G2-1 ~ G2-6）
     ===================================================================== */
  {
    id: 'G2-1', chapter: 'ch2', type: 'short', syllabus: 'transform', star: 5, points: 8, minutes: 6,
    title: '齐次坐标的引入动机、点与向量区分及复合变换顺序', badge: '必考概念', source: '经典教材核心简答',
    stem: '(1) 计算机图形学为什么要引入<strong>齐次坐标</strong>（将三维坐标表示为四维 <span class="math" data-tex="(x, y, z, w)^T">(x,y,z,w)ᵀ</span>）？(2) 在三维齐次坐标下，点 <span class="math" data-tex="(x, y, z, 1)^T">(x,y,z,1)ᵀ</span> 与方向向量 <span class="math" data-tex="(x, y, z, 0)^T">(x,y,z,0)ᵀ</span> 经过平移变换矩阵后表现有何不同？“点 − 点”、“点 + 向量”、“向量 + 向量”在齐次坐标下分别代表什么？(3) 说明在列向量右乘约定下，“先旋转再平移”与“先平移再旋转”对应的复合矩阵写法与几何差异。',
    answerDiagram: { kind: 'concept', id: 'transform-spaces', caption: '齐次坐标统一仿射与投影变换及列向量右乘执行顺序' },
    answer: `
      <h4>(1) 引入齐次坐标的三大动机</h4>
      <ol>
        <li><strong>统一仿射变换为矩阵乘法：</strong>笛卡尔坐标下旋转与缩放是矩阵乘法，而平移是向量加法 <span class="math" data-tex="\\mathbf{p}'=A\\mathbf{p}+\\mathbf{t}">p′=Ap+t</span>；升维后所有平移、旋转、缩放、错切均可统一表示为 <span class="math" data-tex="4\\times 4">4×4</span> 矩阵连乘，便于复合预乘与 GPU 硬件流水加速。</li>
        <li><strong>统一表达透视投影：</strong>可将视点深度写入第四分量 <span class="math" data-tex="w">w</span>，配合透视除法 <span class="math" data-tex="(x/w, y/w, z/w)">(x/w,y/w,z/w)</span> 完成近大远小投影。</li>
        <li><strong>区分空间点、方向向量与无穷远点：</strong><span class="math" data-tex="w=1">w=1</span> 为普通点，<span class="math" data-tex="w=0">w=0</span> 为方向向量或无穷远点（平行线灭点）。</li>
      </ol>
      <h4>(2) 点与向量的齐次代数性质</h4>
      <ul>
        <li>施加平移矩阵 <span class="math" data-tex="T(t_x,t_y,t_z)">T</span>：点变为 <span class="math" data-tex="(x+t_x,\\ y+t_y,\\ z+t_z,\\ 1)^T">(x+t_x,y+t_y,z+t_z,1)ᵀ</span>（位置移动）；向量因 <span class="math" data-tex="w=0">w=0</span> 乘以平移列仍为 <span class="math" data-tex="(x,y,z,0)^T">(x,y,z,0)ᵀ</span>，保持<strong>平移不变性</strong>。</li>
        <li>代数含义：<strong>点 − 点</strong>得 <span class="math" data-tex="w=0">w=0</span>（位移向量）；<strong>点 + 向量</strong>得 <span class="math" data-tex="w=1">w=1</span>（平移后的新点）；<strong>向量 + 向量</strong>得 <span class="math" data-tex="w=0">w=0</span>（合向量）。</li>
      </ul>
      <h4>(3) 复合变换矩阵顺序（列向量右乘 <span class="math" data-tex="\\mathbf{p}' = M\\mathbf{p}">p′=Mp</span>）</h4>
      <p>矩阵乘法不满足交换律，变换从<strong>右向左</strong>依次作用于列向量：</p>
      <ul>
        <li><strong>先旋转 <span class="math" data-tex="R">R</span> 再平移 <span class="math" data-tex="T">T</span>：</strong>写作 <span class="math" data-tex="\\mathbf{p}' = T\\cdot R\\cdot \\mathbf{p}">p′ = T·R·p</span>（物体先绕原点自转，再平移到目标位置）。</li>
        <li><strong>先平移 <span class="math" data-tex="T">T</span> 再旋转 <span class="math" data-tex="R">R</span>：</strong>写作 <span class="math" data-tex="\\mathbf{p}' = R\\cdot T\\cdot \\mathbf{p}">p′ = R·T·p</span>（平移向量本身也被 <span class="math" data-tex="R">R</span> 旋转，物体绕原点公转）。</li>
      </ul>`,
    rubric: [
      '统一仿射乘法、支持透视投影与区分点/向量（3 分）',
      '点 w=1 受平移、向量 w=0 平移不变及三类加减含义（3 分）',
      '列向量右乘顺序 T·R vs R·T 与几何差异（2 分）'
    ],
    tip: '列向量永远记口诀：“先做的放右边，靠近向量 p”。'
  },
  {
    id: 'G2-2', chapter: 'ch2', type: 'calc', syllabus: 'transform', star: 5, points: 12, minutes: 9,
    title: '二维世界坐标复合变换：绕任意定点旋转与定点缩放', badge: '必考计算', source: '经典期末必考计算题',
    stem: '在二维局部坐标系中有一三角形 <span class="math" data-tex="A(2,1),\\ B(4,1),\\ C(2,3)">A(2,1), B(4,1), C(2,3)</span>（采用列向量右乘矩阵约定）。现将其先<strong>绕定点 <span class="math" data-tex="P(2,1)">P(2,1)</span> 逆时针旋转 <span class="math" data-tex="90^\\circ">90°</span></strong>，再整体<strong>平移 <span class="math" data-tex="(3, -2)">(3, −2)</span></strong> 到世界坐标系中。(1) 写出各基本变换矩阵及最终 <span class="math" data-tex="3\\times 3">3×3</span> 复合变换矩阵 <span class="math" data-tex="M">M</span>；(2) 计算 <span class="math" data-tex="A^\\prime, B^\\prime, C^\\prime">A′, B′, C′</span> 的世界坐标；(3) 若改为仅对原三角形绕定点 <span class="math" data-tex="P(2,1)">P(2,1)</span> 按 <span class="math" data-tex="(s_x, s_y) = (2, 3)">(2, 3)</span> 缩放，写出定点缩放矩阵 <span class="math" data-tex="M_s">M_s</span> 并求 <span class="math" data-tex="C">C</span> 的新坐标。',
    questionDiagram: {
      kind: 'transform2d',
      points: [[2, 1], [4, 1], [2, 3]],
      ops: [{ type: 'rotateAround', px: 2, py: 1, deg: 90 }, { type: 'translate', tx: 3, ty: -2 }],
      pivot: [2, 1],
      blank: true,
      caption: '原始三角形 A(2,1)、B(4,1)、C(2,3) 与旋转定点 P(2,1)'
    },
    answerDiagram: {
      kind: 'transform2d',
      points: [[2, 1], [4, 1], [2, 3]],
      ops: [{ type: 'rotateAround', px: 2, py: 1, deg: 90 }, { type: 'translate', tx: 3, ty: -2 }],
      pivot: [2, 1],
      blank: false,
      caption: '绕 P(2,1) 逆时针转 90° 再平移 (3,−2) 后的世界坐标位置'
    },
    answer: `
      <h4>(1) 分步矩阵与复合矩阵 <span class="math" data-tex="M">M</span></h4>
      <p>绕定点 <span class="math" data-tex="P(2,1)">P(2,1)</span> 旋转分三步：<span class="math" data-tex="T_1(-2,-1) \\to R(90^\\circ) \\to T_2(2,1)">T₁ → R(90°) → T₂</span>，最后再左乘平移 <span class="math" data-tex="T_3(3,-2)">T₃(3,−2)</span>（注意 <span class="math" data-tex="T_3\\cdot T_2 = T(5,-1)">T₃T₂ = T(5,−1)</span>）：</p>
      <div class="math-block" data-tex="M_{\\text{rot}} = T(2,1)R(90^\\circ)T(-2,-1) = \\begin{pmatrix}1 & 0 & 2 \\\\ 0 & 1 & 1 \\\\ 0 & 0 & 1\\end{pmatrix}\\begin{pmatrix}0 & -1 & 0 \\\\ 1 & 0 & 0 \\\\ 0 & 0 & 1\\end{pmatrix}\\begin{pmatrix}1 & 0 & -2 \\\\ 0 & 1 & -1 \\\\ 0 & 0 & 1\\end{pmatrix} = \\begin{pmatrix}0 & -1 & 3 \\\\ 1 & 0 & -1 \\\\ 0 & 0 & 1\\end{pmatrix}">M_rot = [[0,−1,3],[1,0,−1],[0,0,1]]</div>
      <div class="math-block" data-tex="M = T(3,-2)\\,M_{\\text{rot}} = \\begin{pmatrix}1 & 0 & 3 \\\\ 0 & 1 & -2 \\\\ 0 & 0 & 1\\end{pmatrix}\\begin{pmatrix}0 & -1 & 3 \\\\ 1 & 0 & -1 \\\\ 0 & 0 & 1\\end{pmatrix} = \\begin{pmatrix}0 & -1 & 6 \\\\ 1 & 0 & -3 \\\\ 0 & 0 & 1\\end{pmatrix}">M = [[0,−1,6],[1,0,−3],[0,0,1]]</div>
      <h4>(2) 变换后的世界坐标</h4>
      <div class="math-block" data-tex="\\begin{pmatrix}0 & -1 & 6 \\\\ 1 & 0 & -3 \\\\ 0 & 0 & 1\\end{pmatrix}\\begin{pmatrix}2 & 4 & 2 \\\\ 1 & 1 & 3 \\\\ 1 & 1 & 1\\end{pmatrix} = \\begin{pmatrix}5 & 5 & 3 \\\\ -1 & 1 & -1 \\\\ 1 & 1 & 1\\end{pmatrix}">A′=(5,−1), B′=(5,1), C′=(3,−1)</div>
      <p>故世界坐标为：<strong><span class="math" data-tex="A'(5,-1),\\ B'(5,1),\\ C'(3,-1)">A′(5,−1), B′(5,1), C′(3,−1)</span></strong>。</p>
      <h4>(3) 绕定点 <span class="math" data-tex="P(2,1)">P(2,1)</span> 按 <span class="math" data-tex="(2,3)">(2,3)</span> 缩放</h4>
      <div class="math-block" data-tex="M_s = T(2,1)S(2,3)T(-2,-1) = \\begin{pmatrix}2 & 0 & 2(1-2) \\\\ 0 & 3 & 1(1-3) \\\\ 0 & 0 & 1\\end{pmatrix} = \\begin{pmatrix}2 & 0 & -2 \\\\ 0 & 3 & -2 \\\\ 0 & 0 & 1\\end{pmatrix}">M_s = [[2,0,−2],[0,3,−2],[0,0,1]]</div>
      <p>代入 <span class="math" data-tex="C(2,3,1)^T">C(2,3,1)ᵀ</span> 得 <span class="math" data-tex="C'' = (2\\times 2 - 2,\\ 3\\times 3 - 2)^T = \\mathbf{(2, 7)}">C″ = (2, 7)</span>（向量 <span class="math" data-tex="\\overrightarrow{PC}=(0,2)">PC=(0,2)</span> 纵向拉长 3 倍至 <span class="math" data-tex="(0,6)">(0,6)</span>，加上 <span class="math" data-tex="P(2,1)">P(2,1)</span> 即 <span class="math" data-tex="(2,7)">(2,7)</span>，几何校验无误）。</p>`,
    rubric: [
      '复合顺序 M = T₃·T₂·R·T₁ 及基本矩阵无误（4 分）',
      '总矩阵 M 与三顶点世界坐标 A′(5,−1)、B′(5,1)、C′(3,−1) 全对（5 分）',
      '定点缩放矩阵 <span class="math" data-tex="M_s">M_s</span> 与 <span class="math" data-tex="C^{\\prime\\prime}(2,7)">C″(2,7)</span> 正确（3 分）'
    ],
    tip: '算出顶点后立刻做几何心算复核：原边 AB 水平长 2，绕 A 逆时针转 90° 应竖直向上至 (2,3)，再平移 (3,−2) 得 (5,1)，一秒验真伪！'
  },
  {
    id: 'G2-3', chapter: 'ch2', type: 'calc', syllabus: 'transform', star: 5, points: 12, minutes: 10,
    title: '三维世界坐标复合变换与绕任意轴旋转五步法', badge: '高频计算', source: '国内高校期末高频计算题',
    stem: '在右手三维空间中（列向量右乘）：(1) 已知模型局部点 <span class="math" data-tex="Q(1, 0, 2)">Q(1,0,2)</span>，依次施加：① 绕 <span class="math" data-tex="Y">Y</span> 轴逆时针旋转 <span class="math" data-tex="90^\\circ">90°</span>（从 <span class="math" data-tex="+Y">+Y</span> 轴正向看向原点）；② 按 <span class="math" data-tex="(s_x, s_y, s_z) = (2, 1, 2)">(2,1,2)</span> 缩放；③ 平移 <span class="math" data-tex="(-1, 3, 4)">(−1,3,4)</span>。写出复合模型矩阵 <span class="math" data-tex="M_{\\text{model}} = T \\cdot S \\cdot R_y(90^\\circ)">M_model = T·S·R_y(90°)</span> 并求 <span class="math" data-tex="Q">Q</span> 的世界坐标 <span class="math" data-tex="Q^\\prime">Q′</span>；(2) 简述将空间物体绕过点 <span class="math" data-tex="P_0(x_0, y_0, z_0)">P₀</span> 的任意三维轴旋转 <span class="math" data-tex="\\theta">θ</span> 角的标准 5 步法，并写出完整矩阵连乘式。',
    answer: `
      <h4>(1) 三维复合模型矩阵与 <span class="math" data-tex="Q'">Q′</span> 计算</h4>
      <p>注意右手系绕 <span class="math" data-tex="Y">Y</span> 轴逆时针旋转矩阵（<span class="math" data-tex="\\cos 90^\\circ = 0,\\ \\sin 90^\\circ = 1">cos90°=0, sin90°=1</span>）中 <span class="math" data-tex="+\\sin\\theta">+sinθ</span> 在第 1 行第 3 列，<span class="math" data-tex="-\\sin\\theta">−sinθ</span> 在第 3 行第 1 列（<span class="math" data-tex="+Z">+Z</span> 转向 <span class="math" data-tex="+X">+X</span>）：</p>
      <div class="math-block" data-tex="M_{\\text{model}} = T(-1,3,4)\\,S(2,1,2)\\,R_y(90^\\circ) = \\begin{pmatrix}1 & 0 & 0 & -1 \\\\ 0 & 1 & 0 & 3 \\\\ 0 & 0 & 1 & 4 \\\\ 0 & 0 & 0 & 1\\end{pmatrix}\\begin{pmatrix}2 & 0 & 0 & 0 \\\\ 0 & 1 & 0 & 0 \\\\ 0 & 0 & 2 & 0 \\\\ 0 & 0 & 0 & 1\\end{pmatrix}\\begin{pmatrix}0 & 0 & 1 & 0 \\\\ 0 & 1 & 0 & 0 \\\\ -1 & 0 & 0 & 0 \\\\ 0 & 0 & 0 & 1\\end{pmatrix}">M_model = T·S·R_y(90°)</div>
      <p>先算 <span class="math" data-tex="S\\cdot R_y">S·R_y</span>，再左乘 <span class="math" data-tex="T">T</span>：</p>
      <div class="math-block" data-tex="M_{\\text{model}} = \\begin{pmatrix}0 & 0 & 2 & -1 \\\\ 0 & 1 & 0 & 3 \\\\ -2 & 0 & 0 & 4 \\\\ 0 & 0 & 0 & 1\\end{pmatrix},\\qquad Q' = M_{\\text{model}}\\begin{pmatrix}1 \\\\ 0 \\\\ 2 \\\\ 1\\end{pmatrix} = \\begin{pmatrix}0 + 0 + 4 - 1 \\\\ 0 + 0 + 0 + 3 \\\\ -2 + 0 + 0 + 4 \\\\ 1\\end{pmatrix} = \\begin{pmatrix}3 \\\\ 3 \\\\ 2 \\\\ 1\\end{pmatrix}">Q′ = (3, 3, 2)</div>
      <p>故世界坐标为 <strong><span class="math" data-tex="Q'(3, 3, 2)">Q′(3, 3, 2)</span></strong>。</p>
      <h4>(2) 绕任意三维轴旋转 <span class="math" data-tex="\\theta">θ</span> 角的标准五步法</h4>
      <ol>
        <li><strong>平移过原点：</strong>施加 <span class="math" data-tex="T(-x_0, -y_0, -z_0)">T</span>，使旋转轴经过原点；</li>
        <li><strong>对齐坐标轴：</strong>先绕 <span class="math" data-tex="X">X</span> 轴转 <span class="math" data-tex="\\alpha">α</span> 使轴落入 <span class="math" data-tex="XOZ">XOZ</span> 平面，再绕 <span class="math" data-tex="Y">Y</span> 轴转 <span class="math" data-tex="\\beta">β</span> 使轴与 <span class="math" data-tex="Z">Z</span> 轴重合；</li>
        <li><strong>绕目标轴旋转：</strong>绕 <span class="math" data-tex="Z">Z</span> 轴旋转指定角度 <span class="math" data-tex="R_z(\\theta)">R_z(θ)</span>；</li>
        <li><strong>逆对齐旋转：</strong>依次左乘 <span class="math" data-tex="R_y(-\\beta)">R_y(−β)</span> 与 <span class="math" data-tex="R_x(-\\alpha)">R_x(−α)</span>（旋转矩阵正交，逆矩阵即转置）；</li>
        <li><strong>逆平移复原：</strong>左乘 <span class="math" data-tex="T(x_0, y_0, z_0) = T^{-1}">T⁻¹</span>。</li>
      </ol>
      <div class="math-block" data-tex="M = T^{-1}\\, R_x(-\\alpha)\\, R_y(-\\beta)\\, R_z(\\theta)\\, R_y(\\beta)\\, R_x(\\alpha)\\, T">M = T⁻¹ R_x(−α) R_y(−β) R_z(θ) R_y(β) R_x(α) T</div>`,
    rubric: [
      '<span class="math" data-tex="R_y(90^\\circ)">R_y(90°)</span> 符号无误（右上 +1、左下 −1）及 <span class="math" data-tex="S, T">S, T</span> 矩阵正确（3 分）',
      '复合矩阵 <span class="math" data-tex="M_{\\text{model}}">M_model</span> 与最终点 <span class="math" data-tex="Q^\\prime(3,3,2)">Q′(3,3,2)</span> 计算全对（4 分）',
      '绕任意轴五步思路完整且 7 个矩阵连乘顺序严格正确（5 分）'
    ],
    tip: '三维旋转矩阵最容易写错绕 Y 轴的正负号：按循环顺序 X→Y→Z→X，绕 Y 轴是 Z 转到 X，故 x′ = z·sinθ + x·cosθ！'
  },
  {
    id: 'G2-4', chapter: 'ch2', type: 'calc', syllabus: 'transform', star: 5, points: 12, minutes: 10,
    title: '观察变换（LookAt / UVN 相机系）矩阵构建与坐标转换', badge: '高频计算', source: 'GAMES101 / Angel 经典题',
    stem: '在右手世界坐标系中采用 OpenGL 相机约定（相机位于局部原点且朝向局部 <span class="math" data-tex="-z">−z</span> 轴）。(1) 写出由视点 <span class="math" data-tex="\\mathbf{e}">e</span>、目标点 <span class="math" data-tex="\\mathbf{c}">c</span>、参考上向量 <span class="math" data-tex="\\mathbf{t}">t</span> 构建相机正交单位基 <span class="math" data-tex="(\\mathbf{u}, \\mathbf{v}, \\mathbf{n})">(u,v,n)</span> 与观察矩阵 <span class="math" data-tex="M_{\\text{view}}">M_view</span> 的通用公式；(2) 若相机位于 <span class="math" data-tex="\\mathbf{e} = (3, 0, 4)">e=(3,0,4)</span>，看向世界原点 <span class="math" data-tex="\\mathbf{c} = (0, 0, 0)">c=(0,0,0)</span>，上方向 <span class="math" data-tex="\\mathbf{t} = (0, 1, 0)">t=(0,1,0)</span>，求具体的 <span class="math" data-tex="\\mathbf{u}, \\mathbf{v}, \\mathbf{n}">u, v, n</span> 与 <span class="math" data-tex="4\\times 4">4×4</span> 观察矩阵 <span class="math" data-tex="M_{\\text{view}}">M_view</span>；(3) 将世界空间点 <span class="math" data-tex="P(3, 2, -1)">P(3,2,−1)</span> 变换到该相机观察空间坐标 <span class="math" data-tex="P_{\\text{view}}">P_view</span>，并说明该点位于相机前方还是后方。',
    answer: `
      <h4>(1) LookAt / UVN 通用构建公式</h4>
      <div class="math-block" data-tex="\\mathbf{n} = \\dfrac{\\mathbf{e} - \\mathbf{c}}{\\|\\mathbf{e} - \\mathbf{c}\\|},\\qquad \\mathbf{u} = \\dfrac{\\mathbf{t} \\times \\mathbf{n}}{\\|\\mathbf{t} \\times \\mathbf{n}\\|},\\qquad \\mathbf{v} = \\mathbf{n} \\times \\mathbf{u}">n = norm(e−c), u = norm(t×n), v = n×u</div>
      <div class="math-block" data-tex="M_{\\text{view}} = R_{\\text{view}} T(-\\mathbf{e}) = \\begin{pmatrix} u_x & u_y & u_z & -\\mathbf{u}\\cdot\\mathbf{e} \\\\ v_x & v_y & v_z & -\\mathbf{v}\\cdot\\mathbf{e} \\\\ n_x & n_y & n_z & -\\mathbf{n}\\cdot\\mathbf{e} \\\\ 0 & 0 & 0 & 1 \\end{pmatrix}">M_view = R_view · T(−e)</div>
      <h4>(2) 代入 <span class="math" data-tex="\\mathbf{e}=(3,0,4),\\ \\mathbf{c}=(0,0,0),\\ \\mathbf{t}=(0,1,0)">e=(3,0,4), c=(0,0,0), t=(0,1,0)</span></h4>
      <ul>
        <li><span class="math" data-tex="\\mathbf{e}-\\mathbf{c} = (3,0,4)">e−c = (3,0,4)</span>，模长 <span class="math" data-tex="\\sqrt{3^2+0^2+4^2} = 5">5</span>，故 <span class="math" data-tex="\\mathbf{n} = (0.6,\\ 0,\\ 0.8)">n = (0.6, 0, 0.8)</span>；</li>
        <li><span class="math" data-tex="\\mathbf{t}\\times\\mathbf{n} = (0,1,0)\\times(0.6,0,0.8) = (0.8,\\ 0,\\ -0.6)">t×n = (0.8, 0, −0.6)</span>，模长为 1，故 <span class="math" data-tex="\\mathbf{u} = (0.8,\\ 0,\\ -0.6)">u = (0.8, 0, −0.6)</span>；</li>
        <li><span class="math" data-tex="\\mathbf{v} = \\mathbf{n}\\times\\mathbf{u} = (0, 1, 0)">v = (0, 1, 0)</span>；</li>
        <li>平移项：<span class="math" data-tex="-\\mathbf{u}\\cdot\\mathbf{e} = -(0.8\\times 3 - 0.6\\times 4) = 0">−u·e = 0</span>，<span class="math" data-tex="-\\mathbf{v}\\cdot\\mathbf{e} = 0">−v·e = 0</span>，<span class="math" data-tex="-\\mathbf{n}\\cdot\\mathbf{e} = -(0.6\\times 3 + 0.8\\times 4) = -5">−n·e = −5</span>。</li>
      </ul>
      <div class="math-block" data-tex="M_{\\text{view}} = \\begin{pmatrix} 0.8 & 0 & -0.6 & 0 \\\\ 0 & 1 & 0 & 0 \\\\ 0.6 & 0 & 0.8 & -5 \\\\ 0 & 0 & 0 & 1 \\end{pmatrix}">M_view = [[0.8,0,−0.6,0],[0,1,0,0],[0.6,0,0.8,−5],[0,0,0,1]]</div>
      <h4>(3) 变换点 <span class="math" data-tex="P(3, 2, -1)">P(3,2,−1)</span> 到观察空间</h4>
      <div class="math-block" data-tex="P_{\\text{view}} = M_{\\text{view}}\\begin{pmatrix}3 \\\\ 2 \\\\ -1 \\\\ 1\\end{pmatrix} = \\begin{pmatrix}0.8(3) + (-0.6)(-1) \\\\ 2 \\\\ 0.6(3) + 0.8(-1) - 5 \\\\ 1\\end{pmatrix} = \\begin{pmatrix}3 \\\\ 2 \\\\ -4 \\\\ 1\\end{pmatrix}">P_view = (3, 2, −4)</div>
      <p>故 <strong><span class="math" data-tex="P_{\\text{view}} = (3, 2, -4)">P_view = (3, 2, −4)</span></strong>。因观察空间中相机朝向 <span class="math" data-tex="-z">−z</span> 轴且 <span class="math" data-tex="z_{\\text{view}} = -4 \\lt 0">z_view = −4 &lt; 0</span>，该点位于<strong>相机前方 4 个单位处</strong>。</p>`,
    rubric: [
      'UVN 正交单位基与 <span class="math" data-tex="M_{\\text{view}}">M_view</span> 通用矩阵正确（3 分）',
      '求得 <span class="math" data-tex="\\mathbf{u}=(0.8,0,-0.6),\\ \\mathbf{v}=(0,1,0),\\ \\mathbf{n}=(0.6,0,0.8)">u,v,n</span> 及完整 <span class="math" data-tex="M_{\\text{view}}">M_view</span>（5 分）',
      '算得 <span class="math" data-tex="P_{\\text{view}}=(3,2,-4)">P_view=(3,2,−4)</span> 并由 <span class="math" data-tex="z_{\\text{view}} \\lt 0">z_view &lt; 0</span> 判定在相机前方（4 分）'
    ],
    tip: '校验 LookAt 矩阵的最快方法：代入视点 e=(3,0,4) 应得 (0,0,0)，代入目标 c=(0,0,0) 应得 (0,0,−5)！'
  },
  {
    id: 'G2-5', chapter: 'ch2', type: 'short', syllabus: 'transform', star: 5, points: 8, minutes: 6,
    title: '正交投影与透视投影的原理、视景体与深度非线性对比', badge: '必考辨析', source: '经典期末高频简答',
    stem: '从几何原理、视景体形状、齐次矩阵特征（是否需透视除法）、几何保真性与深度分布五个维度，系统比较<strong>正交投影（Orthographic）</strong>与<strong>透视投影（Perspective）</strong>的差异，并说明为何透视投影的深度缓冲在近平面附近精度远高于远平面。',
    answerDiagram: { kind: 'concept', id: 'projection-compare', caption: '正交投影长方体视景体 vs 透视投影平截头体与灭点对比图' },
    answer: `
      <h4>1. 正交投影 vs 透视投影五维对比</h4>
      <table class="compare-table">
        <thead><tr><th>比较维度</th><th>正交投影（平行投影）</th><th>透视投影（中心投影）</th></tr></thead>
        <tbody>
          <tr><td>投影线与中心</td><td>投影线互相平行，投影中心在无穷远</td><td>投影线汇聚于有限距离的视点（投影中心）</td></tr>
          <tr><td>视景体形状</td><td>轴对齐长方体 <span class="math" data-tex="[l,r]\\times[b,t]\\times[-f,-n]">[l,r]×[b,t]×[−f,−n]</span></td><td>平截头体 / 四棱台（Frustum）</td></tr>
          <tr><td>矩阵末行与 <span class="math" data-tex="w_c">w_c</span></td><td>末行为 <span class="math" data-tex="[0,0,0,1]">[0,0,0,1]</span>，<span class="math" data-tex="w_c = 1">w_c=1</span>，无需透视除法</td><td>末行为 <span class="math" data-tex="[0,0,-1,0]">[0,0,−1,0]</span>，<span class="math" data-tex="w_c = -z">w_c=−z</span>，必须执行透视除法</td></tr>
          <tr><td>视觉与保真性</td><td>保持平行线与尺寸比例，无近大远小（用于 CAD、建筑制图、2D UI）</td><td>符合人眼“近大远小”，平行线汇聚于灭点（用于 3D 游戏与真实感渲染）</td></tr>
          <tr><td>深度 <span class="math" data-tex="z_{\\text{ndc}}">z_ndc</span> 分布</td><td>与观察深度 <span class="math" data-tex="z">z</span> 呈<strong>线性</strong>关系，全局精度均匀</td><td>与 <span class="math" data-tex="1/z">1/z</span> 呈线性（对 <span class="math" data-tex="z">z</span> <strong>非线性</strong>），近密远疏</td></tr>
        </tbody>
      </table>
      <h4>2. 透视深度非线性的原因与工程启示</h4>
      <p>透视矩阵变换后经透视除法得：</p>
      <div class="math-block" data-tex="z_{\\text{ndc}} = \\dfrac{A z + B}{-z} = -A - \\dfrac{B}{z}\\qquad \\left(A = -\\dfrac{f+n}{f-n},\\ B = -\\dfrac{2fn}{f-n}\\right)">z_ndc = −A − B/z</div>
      <p>导数 <span class="math" data-tex="\\left|\\dfrac{dz_{\\text{ndc}}}{dz}\\right| \\propto \\dfrac{1}{z^2}">|dz_ndc/dz| ∝ 1/z²</span>。在近平面附近 <span class="math" data-tex="|z|">|z|</span> 极小，相同的深度差对应更大的 <span class="math" data-tex="z_{\\text{ndc}}">z_ndc</span> 区间，占用绝大部分 Z-Buffer 比特位；远处则极度压缩，易引发 <strong>Z-fighting（深度闪烁）</strong>。因此实战中不可将近平面 <span class="math" data-tex="n">n</span> 设得过小。</p>`,
    rubric: [
      '五维对比表内容准确完整（5 分）',
      '写出 <span class="math" data-tex="z_{\\text{ndc}}">z_ndc</span> 与 <span class="math" data-tex="1/z">1/z</span> 的反比非线性关系（2 分）',
      '解释近密远疏及 Z-fighting / 近平面设置原则（1 分）'
    ],
    tip: '透视投影“近大远小”和“深度非线性”同出一源：透视除法除以了齐次分量 w = −z！'
  },
  {
    id: 'G2-6', chapter: 'ch2', type: 'calc', syllabus: 'transform', star: 5, points: 12, minutes: 10,
    title: '正交/透视投影矩阵、透视除法与 NDC 坐标计算', badge: '必考计算', source: 'OpenGL / GAMES101 核心计算题',
    stem: '在 OpenGL 右手观察坐标系中（相机在原点、朝向 <span class="math" data-tex="-z">−z</span> 轴，NDC 为 <span class="math" data-tex="[-1, 1]^3">[−1,1]³</span>）：<br>(1) 给定正交视景体 <span class="math" data-tex="l=-4,\\ r=4,\\ b=-2,\\ t=2,\\ n=2,\\ f=10">l=−4, r=4, b=−2, t=2, n=2, f=10</span>（对应 <span class="math" data-tex="z \\in [-10, -2]">z∈[−10,−2]</span>），写出 <span class="math" data-tex="M_{\\text{ortho}}">M_ortho</span> 并求观察空间点 <span class="math" data-tex="P(2, 1, -6)">P(2,1,−6)</span> 的 NDC 坐标；<br>(2) 给定对称透视视锥体 <span class="math" data-tex="l=-2,\\ r=2,\\ b=-2,\\ t=2,\\ n=2,\\ f=6">l=−2, r=2, b=−2, t=2, n=2, f=6</span>，写出透视投影矩阵 <span class="math" data-tex="M_{\\text{persp}}">M_persp</span>，将点 <span class="math" data-tex="Q(2, -1, -4)">Q(2,−1,−4)</span> 变换至<strong>齐次裁剪坐标</strong>，再经<strong>透视除法</strong>求其 NDC 坐标，判断该点是否可见，并解释为何 <span class="math" data-tex="z = -4">z=−4</span> 虽处于近远平面中点但 <span class="math" data-tex="z_{\\text{ndc}} \\neq 0">z_ndc ≠ 0</span>。',
    answerDiagram: { kind: 'concept', id: 'projection-compare', caption: '正交长方体与透视平截头体映射到规范化立方体 NDC [-1,1]³' },
    answer: `
      <h4>(1) 正交投影矩阵与点 <span class="math" data-tex="P(2,1,-6)">P(2,1,−6)</span> 的 NDC 坐标</h4>
      <p>代入 <span class="math" data-tex="r-l=8,\\ r+l=0,\\ t-b=4,\\ t+b=0,\\ f-n=8,\\ f+n=12">r−l=8, t−b=4, f−n=8, f+n=12</span>：</p>
      <div class="math-block" data-tex="M_{\\text{ortho}} = \\begin{pmatrix} \\frac{2}{8} & 0 & 0 & 0 \\\\ 0 & \\frac{2}{4} & 0 & 0 \\\\ 0 & 0 & -\\frac{2}{8} & -\\frac{12}{8} \\\\ 0 & 0 & 0 & 1 \\end{pmatrix} = \\begin{pmatrix} 0.25 & 0 & 0 & 0 \\\\ 0 & 0.5 & 0 & 0 \\\\ 0 & 0 & -0.25 & -1.5 \\\\ 0 & 0 & 0 & 1 \\end{pmatrix}">M_ortho</div>
      <div class="math-block" data-tex="P_{\\text{ndc}} = M_{\\text{ortho}}\\begin{pmatrix}2 \\\\ 1 \\\\ -6 \\\\ 1\\end{pmatrix} = \\begin{pmatrix}0.5 \\\\ 0.5 \\\\ 1.5 - 1.5 \\\\ 1\\end{pmatrix} \\implies \\mathbf{(0.5,\\ 0.5,\\ 0)}">P_ndc = (0.5, 0.5, 0)</div>
      <h4>(2) 透视投影矩阵、齐次裁剪坐标与透视除法</h4>
      <p>代入 <span class="math" data-tex="r-l = t-b = 4,\\ r+l = t+b = 0,\\ n=2,\\ f=6">r−l=t−b=4, n=2, f=6</span>：</p>
      <div class="math-block" data-tex="\\dfrac{2n}{r-l} = 1,\\quad \\dfrac{2n}{t-b} = 1,\\quad -\\dfrac{f+n}{f-n} = -\\dfrac{8}{4} = -2,\\quad -\\dfrac{2fn}{f-n} = -\\dfrac{24}{4} = -6">系数 1, 1, −2, −6</div>
      <div class="math-block" data-tex="M_{\\text{persp}} = \\begin{pmatrix} 1 & 0 & 0 & 0 \\\\ 0 & 1 & 0 & 0 \\\\ 0 & 0 & -2 & -6 \\\\ 0 & 0 & -1 & 0 \\end{pmatrix},\\qquad Q_{\\text{clip}} = M_{\\text{persp}}\\begin{pmatrix}2 \\\\ -1 \\\\ -4 \\\\ 1\\end{pmatrix} = \\begin{pmatrix}2 \\\\ -1 \\\\ (-2)(-4)-6 \\\\ -(-4)\\end{pmatrix} = \\begin{pmatrix}2 \\\\ -1 \\\\ 2 \\\\ 4\\end{pmatrix}">Q_clip = (2, −1, 2, 4)ᵀ</div>
      <p><strong>可见性检验（齐次裁剪）：</strong><span class="math" data-tex="w_c = 4 \\gt 0">w_c=4&gt;0</span> 且 <span class="math" data-tex="-4 \\le x_c, y_c, z_c \\le 4">−4 ≤ 2,−1,2 ≤ 4</span>，点 <span class="math" data-tex="Q">Q</span> <strong>完全位于视锥体内（可见）</strong>。</p>
      <p><strong>透视除法（除以 <span class="math" data-tex="w_c = 4">w_c = 4</span>）：</strong></p>
      <div class="math-block" data-tex="Q_{\\text{ndc}} = \\left(\\dfrac{2}{4},\\ \\dfrac{-1}{4},\\ \\dfrac{2}{4}\\right) = \\mathbf{(0.5,\\ -0.25,\\ 0.5)}">Q_ndc = (0.5, −0.25, 0.5)</div>
      <p><strong>中点偏移解释：</strong>验证两端点：<span class="math" data-tex="z=-2 \\mapsto z_{\\text{ndc}}=-1">z=−2 ↦ −1</span>，<span class="math" data-tex="z=-6 \\mapsto z_{\\text{ndc}}=+1">z=−6 ↦ +1</span>。因 <span class="math" data-tex="z_{\\text{ndc}} = 2 + 6/z">z_ndc = 2 + 6/z</span> 关于 <span class="math" data-tex="z">z</span> 呈反比非线性，前半段 <span class="math" data-tex="[-4,-2]">[−4,−2]</span> 占据了 <span class="math" data-tex="[-1, +0.5]">[−1, +0.5]</span>（75% 的深度范围），故几何中点 <span class="math" data-tex="z=-4">z=−4</span> 映射到了 <span class="math" data-tex="+0.5 \\neq 0">+0.5 ≠ 0</span>。</p>`,
    rubric: [
      '<span class="math" data-tex="M_{\\text{ortho}}">M_ortho</span> 及 <span class="math" data-tex="P_{\\text{ndc}} = (0.5, 0.5, 0)">P_ndc=(0.5,0.5,0)</span> 计算准确（4 分）',
      '<span class="math" data-tex="M_{\\text{persp}}">M_persp</span> 与齐次裁剪坐标 <span class="math" data-tex="Q_{\\text{clip}} = (2, -1, 2, 4)^T">Q_clip=(2,−1,2,4)ᵀ</span> 准确（4 分）',
      '透视除法得 <span class="math" data-tex="Q_{\\text{ndc}} = (0.5, -0.25, 0.5)">Q_ndc=(0.5,−0.25,0.5)</span> 及可见性判定正确（2 分）',
      '结合 1/z 非线性解释 z=−4 映射至 +0.5（2 分）'
    ],
    tip: '透视矩阵写完立即代入 (0,0,−n,1) 和 (0,0,−f,1) 验算，若恰好得出 NDC 深度 z = −1 和 +1 则公式 100% 没背错！'
  },

  /* =====================================================================
     第 3 章：多边形填充与裁剪（G3-1 ~ G3-6）
     ===================================================================== */
  {
    id: 'G3-1', chapter: 'ch3', type: 'short', syllabus: 'raster', star: 5, points: 10, minutes: 7,
    title: '多边形填充“取正取反”核心机制：奇偶规则、顶点特例与非零环绕数', badge: '必考重难点', source: '重点必考：填充取正取反',
    stem: '系统回答多边形区域填充中的内外判定与“取正 / 取反”问题：(1) 阐述<strong>奇偶规则（Odd-Even）</strong>与<strong>边标志算法（Edge-Flag）</strong>中“跨越边界即对状态标志<strong>取反</strong>”的工作机制；(2) 当水平扫描线穿过相邻两边的<strong>共享顶点</strong>时，如何按两条边位于扫描线的<strong>同侧</strong>还是<strong>异侧</strong>处理交点计数，防止取反错乱？(3) 阐述<strong>非零环绕数规则（Non-Zero Winding Number）</strong>如何依据有向边方向执行 <strong>+1（取正）</strong> 与 <strong>−1（取负）</strong> 计数，并对比两种规则填充<strong>自相交五角星</strong>的结果差异。',
    answerDiagram: [
      { kind: 'concept', id: 'fill-parity', caption: '奇偶规则标志取反与共享顶点同侧（计 0/2）vs 异侧（计 1）处理' },
      { kind: 'concept', id: 'fill-winding', caption: '非零环绕数 +1 / −1 取正取负与五角星中心区域对比' }
    ],
    answer: `
      <h4>(1) 奇偶规则与边标志“取反”机制</h4>
      <ul>
        <li><strong>奇偶规则：</strong>从待测点向无穷远引水平射线，统计与多边形边界交点总数：<strong>奇数在内、偶数在外</strong>（与边的方向无关）。</li>
        <li><strong>边标志取反（Toggle）：</strong>维护布尔标志 <code>inside = false</code>，扫描线自左向右推进，每跨越一条有效边即将标志<strong>取反</strong>（<code>inside = !inside</code>：外→内、内→外），标志为 <code>true</code> 时对像素着色；边标志法中绘制边界时也对重合像素位做异或取反以保持奇偶一致。</li>
      </ul>
      <h4>(2) 共享顶点的同侧 / 异侧特例</h4>
      <table class="compare-table">
        <thead><tr><th>共享顶点类型</th><th>两邻边相对扫描线位置</th><th>交点计数与取反效果</th><th>扫描线算法标准实现</th></tr></thead>
        <tbody>
          <tr><td><strong>局部极值点</strong>（峰顶 / 谷底）</td><td>两邻边位于扫描线<strong>同侧</strong></td><td>计 <strong>0 或 2 个交点</strong>（取反两次等于状态不变）</td><td>谷底两边同时入表（2 交点）；峰顶两边均已达 <span class="math" data-tex="y_{\\max}">y_max</span> 删除（0 交点）</td></tr>
          <tr><td><strong>非极值单调点</strong></td><td>两邻边位于扫描线<strong>异侧</strong>（一上一下）</td><td>只计 <strong>1 个交点</strong>（取反一次，正确切换内外）</td><td>采用<strong>左闭右开</strong> <span class="math" data-tex="[y_{\\min}, y_{\\max})">[y_min,y_max)</span>（缩短下边上端点），保证只算上边下端点 1 次</td></tr>
        </tbody>
      </table>
      <h4>(3) 非零环绕数“取正 / 取负”与五角星对比</h4>
      <ul>
        <li><strong>+1 / −1 计数规则：</strong>赋予多边形各边统一行进方向，初始化环绕数 <span class="math" data-tex="W = 0">W = 0</span>。从待测点向右引射线：有向边从<strong>下向上（从射线右侧向左穿）</strong>穿过记 <strong><span class="math" data-tex="W \\mathrel{+}= 1">+1（取正）</span></strong>；从<strong>上向下（从左向右穿）</strong>穿过记 <strong><span class="math" data-tex="W \\mathrel{-}= 1">−1（取负）</span></strong>。最终 <span class="math" data-tex="W \\neq 0">W ≠ 0</span> 为内部，<span class="math" data-tex="W = 0">W = 0</span> 为外部。</li>
        <li><strong>自相交五角星对比：</strong>从中心小五边形向右引射线，会与两条同向穿过射线的星臂边相交：
          <ul>
            <li><strong>奇偶规则：</strong>交点数为 2（偶数）→ 中心五边形判定为外部，呈<strong>空心</strong>；</li>
            <li><strong>非零环绕数：</strong>两条边同向穿过，<span class="math" data-tex="|W| = 2 \\neq 0">|W| = 2 ≠ 0</span> → 中心五边形判定为内部，呈<strong>实心填充</strong>。</li>
          </ul>
        </li>
      </ul>`,
    rubric: [
      '奇偶规则与边标志跨越取反（inside = !inside）清晰（3 分）',
      '共享顶点同侧计 0/2（不变）与异侧计 1（左闭右开缩短）准确（3 分）',
      '非零环绕数 +1/−1 方向判定及 W≠0 判据准确（2 分）',
      '五角星中心在两规则下的空心 vs 实心差异及原因（2 分）'
    ],
    tip: '一句话锁死“取正取反”：奇偶看次数逢边取反（同侧 2 次不变、异侧 1 次翻转）；环绕看方向穿线 +1/−1 非零即填！'
  },
  {
    id: 'G3-2', chapter: 'ch3', type: 'short', syllabus: 'raster', star: 4, points: 8, minutes: 6,
    title: '多边形正反面（CCW / CW）判定与背面剔除', badge: '高频考点', source: 'OpenGL / 管线高频简答计算',
    stem: '(1) 图形学中如何利用顶点绕序（<strong>CCW / CW</strong>）与右手定则定义多边形的正反面？如何通过二维叉积（有向面积）定量判定？(2) 已知屏幕空间三角形三个顶点依次为 <span class="math" data-tex="A(1,1),\\ B(5,2),\\ C(2,5)">A(1,1), B(5,2), C(2,5)</span>，计算 <span class="math" data-tex="(\\overrightarrow{AB} \\times \\overrightarrow{AC})_z">(AB×AC)_z</span> 判断其为正面还是反面，若绕序改为 <span class="math" data-tex="A \\to C \\to B">A→C→B</span> 结果如何？(3) 简述背面剔除（Back-Face Culling）在 3D 渲染管线中的向量判据与性能收益。',
    answerDiagram: { kind: 'concept', id: 'polygon-winding', caption: '多边形逆时针（CCW）正面与顺时针（CW）反面右手定则示意' },
    answer: `
      <h4>(1) 正反面定义与有向面积判据</h4>
      <ul>
        <li><strong>绕序定义（OpenGL 默认）：</strong>从视点观察，顶点按<strong>逆时针（CCW）</strong>排列为<strong>正面（Front Face）</strong>，按右手定则四指沿绕序弯曲时拇指（法向量）指向视点；<strong>顺时针（CW）</strong>排列为<strong>反面（Back Face）</strong>，法向背离视点。</li>
        <li><strong>二维叉积 / 有向面积公式：</strong>对多边形顶点 <span class="math" data-tex="(x_0,y_0),\\dots,(x_{m-1},y_{m-1})">(x₀,y₀)…(x_{m−1},y_{m−1})</span>，有向面积 <span class="math" data-tex="S = \\dfrac{1}{2}\\sum (x_i y_{i+1} - x_{i+1} y_i)">S = ½Σ(x_i y_{i+1} − x_{i+1} y_i)</span>。<span class="math" data-tex="S \\gt 0">S &gt; 0</span> 为逆时针（正面），<span class="math" data-tex="S \\lt 0">S &lt; 0</span> 为顺时针（反面）。</li>
      </ul>
      <h4>(2) 三角形 <span class="math" data-tex="A(1,1), B(5,2), C(2,5)">A,B,C</span> 叉积计算</h4>
      <p><span class="math" data-tex="\\overrightarrow{AB} = (5-1,\\ 2-1) = (4,\\ 1),\\qquad \\overrightarrow{AC} = (2-1,\\ 5-1) = (1,\\ 4)">AB=(4,1), AC=(1,4)</span></p>
      <div class="math-block" data-tex="(\\overrightarrow{AB} \\times \\overrightarrow{AC})_z = 4 \\times 4 - 1 \\times 1 = 16 - 1 = +15 \\gt 0">AB × AC 的 z 分量 = +15 &gt; 0</div>
      <ul>
        <li><span class="math" data-tex="A \\to B \\to C">A→B→C</span> 的叉积 <span class="math" data-tex="z">z</span> 分量为 <strong>+15 &gt; 0</strong>，绕序为<strong>逆时针（CCW），是正面</strong>（面积为 <span class="math" data-tex="15/2 = 7.5">7.5</span>）。</li>
        <li>改为 <span class="math" data-tex="A \\to C \\to B">A→C→B</span> 后，<span class="math" data-tex="(\\overrightarrow{AC}\\times\\overrightarrow{AB})_z = -15 \\lt 0">−15 &lt; 0</span>，变为<strong>顺时针（CW），是反面</strong>。</li>
      </ul>
      <h4>(3) 背面剔除（Back-Face Culling）</h4>
      <p>在观察空间中，设面法向为 <span class="math" data-tex="\\mathbf{n}">n</span>、由表面指向视点的视线向量为 <span class="math" data-tex="\\mathbf{v}">v</span>，若 <strong><span class="math" data-tex="\\mathbf{n} \\cdot \\mathbf{v} \\le 0">n·v ≤ 0</span></strong>（夹角 <span class="math" data-tex="\\ge 90^\\circ">≥ 90°</span>，或屏幕空间呈 CW 绕序），则该面背向相机。对于封闭不透明实体，在光栅化之前直接剔除背面可一次性减少约 <strong>50%</strong> 的光栅化与片元着色开销。</p>`,
    rubric: [
      'CCW 正面 / CW 反面定义与有向面积正负判据（3 分）',
      '叉积算出 +15（正面）及反序 −15（反面）（3 分）',
      '背面剔除判据 n·v ≤ 0 及约省 50% 光栅化开销（2 分）'
    ],
    tip: '注意区分视线向量方向：若 v 指向相机则 n·v ≤ 0 为背面；若视线从相机出发则相反，答题务必注明向量方向！'
  },
  {
    id: 'G3-3', chapter: 'ch3', type: 'algo', syllabus: 'raster', star: 5, points: 12, minutes: 10,
    title: '扫描线多边形填充：含凹顶点的 ET 与 AET 完整手算', badge: '必考算法', source: '孙家广 / 高校期末经典大题',
    stem: '已知五边形顶点按序连接为 <span class="math" data-tex="P_0(2,1),\\ P_1(8,1),\\ P_2(10,5),\\ P_3(5,3),\\ P_4(0,5)">P₀(2,1), P₁(8,1), P₂(10,5), P₃(5,3), P₄(0,5)</span>（<span class="math" data-tex="P_3(5,3)">P₃</span> 为局部谷底凹顶点）。采用标准扫描线填充算法（每条边有效扫描区间为左闭右开 <span class="math" data-tex="y \\in [y_{\\min}, y_{\\max})">y ∈ [y_min, y_max)</span>）：(1) 列出所有有效非水平边并建立按 <span class="math" data-tex="y_{\\min}">y_min</span> 分桶的<strong>边表（ET）</strong>；(2) 逐行模拟 <span class="math" data-tex="y = 1, 2, 3, 4, 5">y = 1..5</span> 的<strong>活动边表（AET）</strong>排序状态与奇偶配对填充区间，并说明 <span class="math" data-tex="y = 3">y = 3</span> 经过凹顶点 <span class="math" data-tex="P_3">P₃</span> 时为何能自动正确拆分出两个独立区间。',
    answerDiagram: { kind: 'concept', id: 'scanline-aet', caption: '扫描线填充算法边表（ET）与活动边表（AET）逐行推进示意' },
    answer: `
      <h4>(1) 有效边计算与边表（ET）</h4>
      <p>边 <span class="math" data-tex="P_0P_1">P₀P₁</span> 两端点 <span class="math" data-tex="y=1">y=1</span> 为<strong>水平边，直接舍弃</strong>。其余 4 条非水平边按 <span class="math" data-tex="\\Delta x = \\dfrac{x_{\\text{上}}-x_{\\text{下}}}{y_{\\text{上}}-y_{\\text{下}}}">Δx = (x_上−x_下)/(y_上−y_下)</span> 计算：</p>
      <table class="compare-table">
        <thead><tr><th>边</th><th>下端点 → 上端点</th><th><span class="math" data-tex="y_{\\min}">y_min</span></th><th><span class="math" data-tex="y_{\\max}">y_max</span></th><th>初始 <span class="math" data-tex="x">x</span></th><th><span class="math" data-tex="\\Delta x = 1/k">Δx</span></th></tr></thead>
        <tbody>
          <tr><td><span class="math" data-tex="e_1\\ (P_0P_4)">e₁ (P₀P₄)</span></td><td><span class="math" data-tex="(2,1) \\to (0,5)">(2,1)→(0,5)</span></td><td>1</td><td>5</td><td>2</td><td><span class="math" data-tex="-0.5">−0.5</span></td></tr>
          <tr><td><span class="math" data-tex="e_2\\ (P_1P_2)">e₂ (P₁P₂)</span></td><td><span class="math" data-tex="(8,1) \\to (10,5)">(8,1)→(10,5)</span></td><td>1</td><td>5</td><td>8</td><td><span class="math" data-tex="+0.5">+0.5</span></td></tr>
          <tr><td><span class="math" data-tex="e_3\\ (P_3P_4)">e₃ (P₃P₄)</span></td><td><span class="math" data-tex="(5,3) \\to (0,5)">(5,3)→(0,5)</span></td><td>3</td><td>5</td><td>5</td><td><span class="math" data-tex="-2.5">−2.5</span></td></tr>
          <tr><td><span class="math" data-tex="e_4\\ (P_3P_2)">e₄ (P₃P₂)</span></td><td><span class="math" data-tex="(5,3) \\to (10,5)">(5,3)→(10,5)</span></td><td>3</td><td>5</td><td>5</td><td><span class="math" data-tex="+2.5">+2.5</span></td></tr>
        </tbody>
      </table>
      <ul>
        <li><strong>ET 桶（同桶按 <span class="math" data-tex="x">x</span> 升序，相等按 <span class="math" data-tex="\\Delta x">Δx</span> 升序）：</strong><br>
          <code>ET[1]</code>：<span class="math" data-tex="e_1(y_{\\max}=5, x=2, \\Delta x=-0.5) \\to e_2(y_{\\max}=5, x=8, \\Delta x=0.5)">e₁ → e₂</span><br>
          <code>ET[3]</code>：<span class="math" data-tex="e_3(y_{\\max}=5, x=5, \\Delta x=-2.5) \\to e_4(y_{\\max}=5, x=5, \\Delta x=2.5)">e₃ → e₄</span>
        </li>
      </ul>
      <h4>(2) 活动边表（AET）逐行演变与配对填充</h4>
      <table class="step-table">
        <thead><tr><th>扫描线 <span class="math" data-tex="y">y</span></th><th>入表 / 删边操作</th><th>AET 排序状态 <span class="math" data-tex="(x, \\Delta x, y_{\\max})">(x, Δx, y_max)</span></th><th>配对填充区间</th></tr></thead>
        <tbody>
          <tr><td><strong>y = 1</strong></td><td>加入 <code>ET[1]</code>（<span class="math" data-tex="e_1, e_2">e₁,e₂</span>）</td><td><span class="math" data-tex="e_1(2.0,-0.5,5),\\ e_2(8.0,0.5,5)">e₁(2.0), e₂(8.0)</span></td><td><strong>[2.0, 8.0]</strong></td></tr>
          <tr><td><strong>y = 2</strong></td><td>更新 <span class="math" data-tex="x \\mathrel{+}= \\Delta x">x += Δx</span></td><td><span class="math" data-tex="e_1(1.5,-0.5,5),\\ e_2(8.5,0.5,5)">e₁(1.5), e₂(8.5)</span></td><td><strong>[1.5, 8.5]</strong></td></tr>
          <tr><td><strong>y = 3</strong></td><td>更新后并入 <code>ET[3]</code>（<span class="math" data-tex="e_3, e_4">e₃,e₄</span>）</td><td><span class="math" data-tex="e_1(1.0),\\ e_3(5.0,-2.5),\\ e_4(5.0,2.5),\\ e_2(9.0)">e₁(1.0), e₃(5.0), e₄(5.0), e₂(9.0)</span></td><td><strong>[1.0, 5.0]</strong> 与 <strong>[5.0, 9.0]</strong></td></tr>
          <tr><td><strong>y = 4</strong></td><td>更新 <span class="math" data-tex="x \\mathrel{+}= \\Delta x">x += Δx</span></td><td><span class="math" data-tex="e_1(0.5),\\ e_3(2.5),\\ e_4(7.5),\\ e_2(9.5)">e₁(0.5), e₃(2.5), e₄(7.5), e₂(9.5)</span></td><td><strong>[0.5, 2.5]</strong> 与 <strong>[7.5, 9.5]</strong></td></tr>
          <tr><td><strong>y = 5</strong></td><td>4 条边均满足 <span class="math" data-tex="y = y_{\\max} = 5">y = y_max</span> 全部删除</td><td>AET 为空，扫描结束</td><td>—</td></tr>
        </tbody>
      </table>
      <p><strong>凹顶点 <span class="math" data-tex="P_3(5,3)">P₃(5,3)</span> 正确性机制：</strong><span class="math" data-tex="e_3, e_4">e₃, e₄</span> 均位于扫描线 <span class="math" data-tex="y=3">y=3</span> 上侧（同侧局部谷底），故在 <span class="math" data-tex="y=3">y=3</span> 处两条边同时作为下端点进入 AET，天然贡献 <strong>2 个</strong> <span class="math" data-tex="x=5">x=5</span> 交点（取反两次保持 <span class="math" data-tex="y=3">y=3</span> 整段连续）；进入 <span class="math" data-tex="y=4">y=4</span> 后 <span class="math" data-tex="e_3">e₃</span> 向左走至 2.5、<span class="math" data-tex="e_4">e₄</span> 向右走至 7.5，自动在凹槽内部空出 <span class="math" data-tex="(2.5, 7.5)">(2.5, 7.5)</span> 并拆分为左右两个独立填充区间。</p>`,
    rubric: [
      '舍弃水平边并正确算出 4 条有效边的 <span class="math" data-tex="y_{\\min}, y_{\\max}, x, \\Delta x">y_min, y_max, x, Δx</span>（4 分）',
      'ET[1] 与 ET[3] 分桶及桶内排序正确（2 分）',
      'y = 1..5 逐行 AET 更新、配对区间与 y=5 删边结束全对（4 分）',
      '准确解释 P₃ 同侧谷底双入表产生 2 交点并拆分凹槽（2 分）'
    ],
    tip: 'ET 节点同 x 值时按 Δx 从小到大排（本题 −2.5 在 +2.5 之前），可确保下一行交点顺序不交叉！'
  },
  {
    id: 'G3-4', chapter: 'ch3', type: 'algo', syllabus: 'clip', star: 5, points: 12, minutes: 9,
    title: 'Cohen-Sutherland 编码裁剪手算（简取、简弃与两步求交）', badge: '必考手算', source: '经典期末高频算法题',
    stem: '设二维矩形裁剪窗口为 <span class="math" data-tex="[x_{\\min}, x_{\\max}] \\times [y_{\\min}, y_{\\max}] = [0, 8] \\times [0, 6]">[0,8]×[0,6]</span>，采用 4 位区域编码 <code>TBRL</code>（高位到低位依次为：上 <span class="math" data-tex="y \\gt 6">y&gt;6</span>、下 <span class="math" data-tex="y \\lt 0">y&lt;0</span>、右 <span class="math" data-tex="x \\gt 8">x&gt;8</span>、左 <span class="math" data-tex="x \\lt 0">x&lt;0</span>）。现有三条线段：<br>• 线段 1：<span class="math" data-tex="A(2,2) \\to B(6,5)">A(2,2)→B(6,5)</span>；<br>• 线段 2：<span class="math" data-tex="C(-3,7) \\to D(-1,9)">C(−3,7)→D(−1,9)</span>；<br>• 线段 3：<span class="math" data-tex="P_0(-2,2) \\to P_1(10,8)">P₀(−2,2)→P₁(10,8)</span>。<br>(1) 写出 6 个端点的 4 位编码，用按位或（OR）与按位与（AND）对三条线段执行简取 / 简弃判定；(2) 用 Cohen-Sutherland 算法逐步裁剪线段 <span class="math" data-tex="P_0P_1">P₀P₁</span>（写明每次求交边界与更新后的编码），求最终可见线段端点。',
    questionDiagram: {
      kind: 'cohenSutherland',
      rect: { xmin: 0, xmax: 8, ymin: 0, ymax: 6 },
      lines: [
        { x0: 2, y0: 2, x1: 6, y1: 5, label: 'AB' },
        { x0: -3, y0: 7, x1: -1, y1: 9, label: 'CD' },
        { x0: -2, y0: 2, x1: 10, y1: 8, label: 'P0P1' }
      ],
      blank: true,
      showCodes: true,
      caption: '裁剪窗口 [0,8]×[0,6]、9 区编码与三条待裁剪线段'
    },
    answerDiagram: {
      kind: 'cohenSutherland',
      rect: { xmin: 0, xmax: 8, ymin: 0, ymax: 6 },
      lines: [
        { x0: 2, y0: 2, x1: 6, y1: 5, label: 'AB' },
        { x0: -3, y0: 7, x1: -1, y1: 9, label: 'CD' },
        { x0: -2, y0: 2, x1: 10, y1: 8, label: 'P0P1' }
      ],
      blank: false,
      showCodes: true,
      caption: 'Cohen-Sutherland 简取（AB）、简弃（CD）与裁剪保留结果（P₀′(0,3)→P₁′(6,6)）'
    },
    answer: `
      <h4>(1) 端点 4 位编码与简取 / 简弃判定</h4>
      <table class="compare-table">
        <thead><tr><th>线段</th><th>端点编码（TBRL）</th><th>按位或 / 按位与</th><th>判定结论</th></tr></thead>
        <tbody>
          <tr><td><span class="math" data-tex="AB">AB</span></td><td><span class="math" data-tex="A(2,2):\\mathtt{0000},\\ B(6,5):\\mathtt{0000}">0000, 0000</span></td><td><code>0000 | 0000 = 0000</code></td><td><strong>简取（完全可见）</strong></td></tr>
          <tr><td><span class="math" data-tex="CD">CD</span></td><td><span class="math" data-tex="C(-3,7):\\mathtt{1001},\\ D(-1,9):\\mathtt{1001}">1001, 1001</span></td><td><code>1001 &amp; 1001 = 1001 ≠ 0000</code></td><td><strong>简弃（同在左上外侧，完全不可见）</strong></td></tr>
          <tr><td><span class="math" data-tex="P_0P_1">P₀P₁</span></td><td><span class="math" data-tex="P_0(-2,2):\\mathtt{0001},\\ P_1(10,8):\\mathtt{1010}">0001, 1010</span></td><td>OR 非 0 且 <code>0001 &amp; 1010 = 0000</code></td><td><strong>需进一步求交裁剪</strong></td></tr>
        </tbody>
      </table>
      <h4>(2) 线段 <span class="math" data-tex="P_0(-2,2) \\to P_1(10,8)">P₀P₁</span> 逐步求交裁剪</h4>
      <p>直线斜率 <span class="math" data-tex="k = \\dfrac{8 - 2}{10 - (-2)} = \\dfrac{6}{12} = 0.5">k = 0.5</span>，直线方程为 <span class="math" data-tex="y = 0.5x + 3">y = 0.5x + 3</span>：</p>
      <ol>
        <li><strong>裁剪 <span class="math" data-tex="P_0(-2,2)">P₀(−2,2)</span>（编码 <code>0001</code>，左边界外）：</strong>与左边界 <span class="math" data-tex="x = 0">x = 0</span> 求交得 <span class="math" data-tex="y = 0.5(0) + 3 = 3">y = 3</span>，更新 <span class="math" data-tex="P_0' = (0, 3)">P₀′(0,3)</span>，新编码为 <code>0000</code>。</li>
        <li><strong>裁剪 <span class="math" data-tex="P_1(10,8)">P₁(10,8)</span>（编码 <code>1010</code>，右上外侧）：</strong>
          <ul>
            <li>按上边界（<code>T</code> 位优先）与 <span class="math" data-tex="y = 6">y = 6</span> 求交：<span class="math" data-tex="6 = 0.5x + 3 \\implies x = 6">x = 6</span>，得 <span class="math" data-tex="P_1' = (6, 6)">P₁′(6,6)</span>，新编码为 <code>0000</code>；</li>
            <li>（若按右边界 <code>R</code> 先裁剪：与 <span class="math" data-tex="x = 8">x = 8</span> 求交得 <span class="math" data-tex="(8, 7)">(8,7)</span>，重算编码仍为 <code>1000</code> 在上边界外，需再与 <span class="math" data-tex="y = 6">y = 6</span> 求交得到同样结果 <span class="math" data-tex="P_1'(6, 6)">P₁′(6,6)</span>！）</li>
          </ul>
        </li>
        <li><strong>终止检验：</strong><code>code(P₀′) | code(P₁′) = 0000 | 0000 = 0000</code>，简取接受。</li>
      </ol>
      <p><strong>最终可见线段：</strong><strong><span class="math" data-tex="P_0'(0, 3) \\to P_1'(6, 6)">P₀′(0, 3) → P₁′(6, 6)</span></strong>。</p>`,
    rubric: [
      '6 个端点 4 位 TBRL 编码全对（3 分）',
      'AB 简取、CD 简弃与 P₀P₁ 需裁剪判定准确（3 分）',
      '直线方程、逐次求交与更新编码过程规范（4 分）',
      '最终可见端点 (0,3) 与 (6,6) 准确（2 分）'
    ],
    tip: '每裁掉一端必须立刻重算新交点编码！若先裁右边界得到 (8,7)，绝不能停手，因为它的编码仍是 1000。'
  },
  {
    id: 'G3-5', chapter: 'ch3', type: 'calc', syllabus: 'clip', star: 4, points: 10, minutes: 8,
    title: 'Liang-Barsky 参数化直线裁剪计算与效率对比', badge: '高频计算', source: '经典期末计算题',
    stem: '设二维裁剪窗口为 <span class="math" data-tex="[0, 10] \\times [0, 6]">[0,10]×[0,6]</span>，待裁剪线段为 <span class="math" data-tex="P_0(-2, 1) \\to P_1(14, 9)">P₀(−2,1)→P₁(14,9)</span>。(1) 写出参数方程及左、右、下、上四条边界的 <span class="math" data-tex="p_k, q_k">p_k, q_k</span> 与比值 <span class="math" data-tex="r_k = q_k/p_k">r_k</span>；(2) 区分入边界（<span class="math" data-tex="p_k \\lt 0">p_k &lt; 0</span>）与出边界（<span class="math" data-tex="p_k \\gt 0">p_k &gt; 0</span>），求有效参数区间 <span class="math" data-tex="[t_{\\min}, t_{\\max}]">[t_min, t_max]</span> 及裁剪后的端点坐标；(3) 说明 Liang-Barsky 相比 Cohen-Sutherland 的核心优势。',
    answerDiagram: { kind: 'concept', id: 'clip-liang-barsky', caption: 'Liang-Barsky 参数化裁剪入边界（pₖ<0）与出边界（pₖ>0）参数区间示意' },
    answer: `
      <h4>(1) 参数方程与四条边界的 <span class="math" data-tex="p_k, q_k, r_k">p_k, q_k, r_k</span></h4>
      <p><span class="math" data-tex="\\Delta x = 14 - (-2) = 16,\\quad \\Delta y = 9 - 1 = 8">Δx = 16, Δy = 8</span>，参数方程 <span class="math" data-tex="P(t) = (-2 + 16t,\\ 1 + 8t),\\ t \\in [0, 1]">P(t) = (−2+16t, 1+8t)</span>。</p>
      <table class="step-table">
        <thead><tr><th>边界 <span class="math" data-tex="k">k</span></th><th><span class="math" data-tex="p_k">p_k</span> 公式与值</th><th><span class="math" data-tex="q_k">q_k</span> 公式与值</th><th>方向判定</th><th><span class="math" data-tex="r_k = q_k / p_k">r_k = q_k / p_k</span></th></tr></thead>
        <tbody>
          <tr><td>1（左 <span class="math" data-tex="x=0">x=0</span>）</td><td><span class="math" data-tex="-\\Delta x = -16">−16</span></td><td><span class="math" data-tex="x_0 - x_{\\min} = -2">−2</span></td><td><span class="math" data-tex="p_1 \\lt 0">p₁&lt;0</span>（入边界）</td><td><span class="math" data-tex="\\dfrac{-2}{-16} = \\dfrac{1}{8} = 0.125">1/8 (0.125)</span></td></tr>
          <tr><td>2（右 <span class="math" data-tex="x=10">x=10</span>）</td><td><span class="math" data-tex="\\Delta x = 16">16</span></td><td><span class="math" data-tex="x_{\\max} - x_0 = 12">12</span></td><td><span class="math" data-tex="p_2 \\gt 0">p₂&gt;0</span>（出边界）</td><td><span class="math" data-tex="\\dfrac{12}{16} = \\dfrac{3}{4} = 0.75">3/4 (0.75)</span></td></tr>
          <tr><td>3（下 <span class="math" data-tex="y=0">y=0</span>）</td><td><span class="math" data-tex="-\\Delta y = -8">−8</span></td><td><span class="math" data-tex="y_0 - y_{\\min} = 1">1</span></td><td><span class="math" data-tex="p_3 \\lt 0">p₃&lt;0</span>（入边界）</td><td><span class="math" data-tex="\\dfrac{1}{-8} = -\\dfrac{1}{8} = -0.125">−1/8 (−0.125)</span></td></tr>
          <tr><td>4（上 <span class="math" data-tex="y=6">y=6</span>）</td><td><span class="math" data-tex="\\Delta y = 8">8</span></td><td><span class="math" data-tex="y_{\\max} - y_0 = 5">5</span></td><td><span class="math" data-tex="p_4 \\gt 0">p₄&gt;0</span>（出边界）</td><td><span class="math" data-tex="\\dfrac{5}{8} = 0.625">5/8 (0.625)</span></td></tr>
        </tbody>
      </table>
      <h4>(2) 有效参数区间与裁剪后坐标</h4>
      <div class="math-block" data-tex="t_{\\min} = \\max\\!\\left(0,\\ \\dfrac{1}{8},\\ -\\dfrac{1}{8}\\right) = \\dfrac{1}{8},\\qquad t_{\\max} = \\min\\!\\left(1,\\ \\dfrac{3}{4},\\ \\dfrac{5}{8}\\right) = \\dfrac{5}{8}">t_min = 1/8, t_max = 5/8</div>
      <p>满足 <span class="math" data-tex="t_{\\min} \\le t_{\\max}">t_min ≤ t_max</span>，线段部分可见。回代参数方程得最终端点：</p>
      <div class="math-block" data-tex="P\\!\\left(\\dfrac{1}{8}\\right) = \\bigl(-2 + 16\\cdot\\tfrac{1}{8},\\ 1 + 8\\cdot\\tfrac{1}{8}\\bigr) = \\mathbf{(0,\\ 2)},\\qquad P\\!\\left(\\dfrac{5}{8}\\right) = \\bigl(-2 + 16\\cdot\\tfrac{5}{8},\\ 1 + 8\\cdot\\tfrac{5}{8}\\bigr) = \\mathbf{(8,\\ 6)}">P(1/8) = (0, 2), P(5/8) = (8, 6)</div>
      <h4>(3) 相比 Cohen-Sutherland 的优势</h4>
      <p>Liang-Barsky 直接在参数空间通过不等式收紧 <span class="math" data-tex="[t_{\\min}, t_{\\max}]">[t_min, t_max]</span>，<strong>只在最后算出最多 2 个真实交点坐标</strong>，避免 Cohen-Sutherland 对角区域可能产生的多余中间交点与反复编码重算；且只需增加两个不等式即可直接推广到三维长方体裁剪。</p>`,
    rubric: [
      '4 组 <span class="math" data-tex="p_k, q_k, r_k">p_k, q_k, r_k</span> 及入/出边界分类全对（4 分）',
      '<span class="math" data-tex="t_{\\min} = 1/8,\\ t_{\\max} = 5/8">t_min=1/8, t_max=5/8</span> 及最终端点 <span class="math" data-tex="(0,2),\\ (8,6)">(0,2),(8,6)</span> 准确（4 分）',
      '指出减少多余交点计算与易推广至 3D（2 分）'
    ],
    tip: '口诀记死：p < 0 是进门取 max 抬下限；p > 0 是出门取 min 压上限；若 p = 0 且 q < 0 直接秒拒！'
  },
  {
    id: 'G3-6', chapter: 'ch3', type: 'algo', syllabus: 'clip', star: 5, points: 12, minutes: 9,
    title: 'Sutherland-Hodgman 逐边多边形裁剪与 3D 齐次裁剪空间', badge: '高频算法', source: '经典多边形 + 3D 裁剪综合题',
    stem: '(1) 写出 <strong>Sutherland-Hodgman 逐边多边形裁剪算法</strong>对每条有向边 <span class="math" data-tex="S \\to E">S→E</span> 的 4 种内外判定情形与输出规则；(2) 设裁剪窗口为 <span class="math" data-tex="[0, 4] \\times [0, 4]">[0,4]×[0,4]</span>，待裁剪三角形顶点序列为 <span class="math" data-tex="V_0(-2, 1),\\ V_1(2, 5),\\ V_2(2, 1)">V₀(−2,1), V₁(2,5), V₂(2,1)</span>，请依次按<strong>左边界（<span class="math" data-tex="x \\ge 0">x≥0</span>）→ 上边界（<span class="math" data-tex="y \\le 4">y≤4</span>）</strong>写出每条边的判定与输出顶点序列（其余两边已全部在内），给出最终裁剪后的多边形顶点；(3) 写出三维管线中 <strong>3D 齐次裁剪空间</strong>的 6 个视锥体边界不等式，并说明 Sutherland-Hodgman 对凹多边形的局限性。',
    answerDiagram: { kind: 'concept', id: 'clip-sutherland-hodgman', caption: 'Sutherland-Hodgman 逐边多边形裁剪 4 种内外情形与流水线示意' },
    answer: `
      <h4>(1) 逐边裁剪的 4 种情形（有向边 <span class="math" data-tex="S \\to E">S→E</span>）</h4>
      <table class="compare-table">
        <thead><tr><th>情形</th><th>起点 <span class="math" data-tex="S">S</span></th><th>终点 <span class="math" data-tex="E">E</span></th><th>输出顶点</th></tr></thead>
        <tbody>
          <tr><td>① 内 → 内</td><td>可见</td><td>可见</td><td>输出终点 <strong><span class="math" data-tex="E">E</span></strong></td></tr>
          <tr><td>② 内 → 外</td><td>可见</td><td>不可见</td><td>输出交点 <strong><span class="math" data-tex="I">I</span></strong></td></tr>
          <tr><td>③ 外 → 外</td><td>不可见</td><td>不可见</td><td><strong>无输出</strong></td></tr>
          <tr><td>④ 外 → 内</td><td>不可见</td><td>可见</td><td>依次输出 <strong><span class="math" data-tex="I,\\ E">I, E</span></strong></td></tr>
        </tbody>
      </table>
      <h4>(2) 逐步裁剪计算（窗口 <span class="math" data-tex="[0,4]\\times[0,4]">[0,4]×[0,4]</span>）</h4>
      <p><strong>第一步：按左边界（<span class="math" data-tex="x \\ge 0">x ≥ 0</span>）裁剪</strong>（输入 <span class="math" data-tex="[V_0(-2,1),\\ V_1(2,5),\\ V_2(2,1)]">[V₀, V₁, V₂]</span>，边 <span class="math" data-tex="V_0V_1">V₀V₁</span> 方程为 <span class="math" data-tex="y = x + 3">y = x + 3</span>）：</p>
      <ul>
        <li><span class="math" data-tex="V_0(-2,1) \\to V_1(2,5)">V₀→V₁</span>：外 → 内，与 <span class="math" data-tex="x=0">x=0</span> 交于 <span class="math" data-tex="I_1(0,3)">I₁(0,3)</span>，输出 <span class="math" data-tex="I_1(0,3),\\ V_1(2,5)">I₁(0,3), V₁(2,5)</span>；</li>
        <li><span class="math" data-tex="V_1(2,5) \\to V_2(2,1)">V₁→V₂</span>：内 → 内，输出 <span class="math" data-tex="V_2(2,1)">V₂(2,1)</span>；</li>
        <li><span class="math" data-tex="V_2(2,1) \\to V_0(-2,1)">V₂→V₀</span>：内 → 外，与 <span class="math" data-tex="x=0">x=0</span> 交于 <span class="math" data-tex="I_2(0,1)">I₂(0,1)</span>，输出 <span class="math" data-tex="I_2(0,1)">I₂(0,1)</span>。</li>
      </ul>
      <p>左边界裁剪后顶点列：<span class="math" data-tex="[(0,3),\\ (2,5),\\ (2,1),\\ (0,1)]">[(0,3), (2,5), (2,1), (0,1)]</span>。</p>
      <p><strong>第二步：按上边界（<span class="math" data-tex="y \\le 4">y ≤ 4</span>）裁剪</strong>（输入 4 顶点）：</p>
      <ul>
        <li><span class="math" data-tex="(0,3) \\to (2,5)">(0,3)→(2,5)</span>：内 → 外，与 <span class="math" data-tex="y=4">y=4</span> 交于 <span class="math" data-tex="I_3(1,4)">I₃(1,4)</span>，输出 <span class="math" data-tex="(1,4)">(1,4)</span>；</li>
        <li><span class="math" data-tex="(2,5) \\to (2,1)">(2,5)→(2,1)</span>：外 → 内，与 <span class="math" data-tex="y=4">y=4</span> 交于 <span class="math" data-tex="I_4(2,4)">I₄(2,4)</span>，输出 <span class="math" data-tex="(2,4),\\ (2,1)">(2,4), (2,1)</span>；</li>
        <li><span class="math" data-tex="(2,1) \\to (0,1)">(2,1)→(0,1)</span>：内 → 内，输出 <span class="math" data-tex="(0,1)">(0,1)</span>；</li>
        <li><span class="math" data-tex="(0,1) \\to (0,3)">(0,1)→(0,3)</span>：内 → 内，输出 <span class="math" data-tex="(0,3)">(0,3)</span>。</li>
      </ul>
      <p><strong>最终裁剪后多边形顶点（五边形）：</strong><strong><span class="math" data-tex="(1,4) \\to (2,4) \\to (2,1) \\to (0,1) \\to (0,3)">(1,4) → (2,4) → (2,1) → (0,1) → (0,3)</span></strong>。</p>
      <h4>(3) 3D 齐次裁剪空间与凹多边形局限</h4>
      <div class="math-block" data-tex="-w_c \\le x_c \\le w_c,\\qquad -w_c \\le y_c \\le w_c,\\qquad -w_c \\le z_c \\le w_c\\qquad (w_c \\gt 0)">−w_c ≤ x_c, y_c, z_c ≤ w_c</div>
      <p>六个不等式分别对应左、右、下、上、近、远六个视锥裁剪面，同样可用 3D 逐面 Sutherland-Hodgman 裁剪（在交点处按参数 <span class="math" data-tex="t">t</span> 线性插值 <span class="math" data-tex="x_c, y_c, z_c, w_c">x_c,y_c,z_c,w_c</span> 及顶点属性）。<strong>局限性：</strong>裁剪凹多边形时，若结果本应分裂为多个分离区域，Sutherland-Hodgman 只能输出单一顶点表，会在窗口边界上残留多余的重合退化边（须改用 Weiler-Atherton 算法处理）。</p>`,
    rubric: [
      '4 种情形输出规则（E / I / 空 / I,E）全对（3 分）',
      '左边界与上边界逐边求交过程及最终 5 顶点全对（6 分）',
      '6 个 3D 齐次裁剪不等式准确且说明凹多边形重合退化边局限（3 分）'
    ],
    tip: '逐边裁剪最容易漏掉“最后一条回到首顶点的闭合边”，每次循环务必数清边数等于当前顶点数！'
  }
];
