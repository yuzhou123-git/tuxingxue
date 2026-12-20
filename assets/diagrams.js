/* 计算机图形学 · 题目与解析高清晰度 SVG 可视化图谱模块
 * 纯前端离线生成，采用暖纸底色 + 深墨青 / 靛蓝 / 琥珀 / 珊瑚配色体系。
 * 排版规范：所有 SVG 内正文字号均 >= 13px，留白充裕，绝不堆砌重叠小字。
 */
(function (root, factory) {
  let engine = root && root.CGEngine;
  if (!engine && typeof require === 'function') {
    try { engine = require('./engine.js'); } catch (e) { /* ignore */ }
  }
  const api = factory(engine);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CGDiagrams = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (E) {
  'use strict';

  const C = {
    ink: '#0f2933',
    ink2: '#23424e',
    muted: '#526873',
    line: '#d6ccb8',
    lineSoft: '#e8e0d0',
    paper: '#fffdf8',
    paper2: '#faf6ec',
    paper3: '#f2ebdc',
    teal: '#0f766e',
    tealDeep: '#0a534d',
    tealSoft: '#daf2ee',
    indigo: '#1e4b7a',
    indigoSoft: '#e3edf8',
    amber: '#d97706',
    amberDeep: '#9e5404',
    amberSoft: '#fef0d6',
    coral: '#d95d39',
    coralDeep: '#b04122',
    coralSoft: '#fce7e0',
    purple: '#6b4cb8',
    purpleSoft: '#efe9fa',
    green: '#1e7a52',
    greenSoft: '#dff2e8',
    red: '#c23f35',
    redSoft: '#fbe6e4'
  };

  const PALETTE = [C.teal, C.indigo, C.amber, C.coral, C.purple, C.green];
  const FONT_SANS = '"Microsoft YaHei UI","PingFang SC","Noto Sans SC",sans-serif';
  const FONT_MONO = '"Cascadia Code","Consolas","JetBrains Mono",monospace';

  let uidSeq = 0;
  function nextUid(prefix) {
    uidSeq += 1;
    return (prefix || 'cg') + uidSeq;
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function fnum(v, digits) {
    if (!Number.isFinite(v)) return '0';
    const d = digits == null ? 2 : digits;
    const n = Number(v.toFixed(d));
    return String(Object.is(n, -0) ? 0 : n);
  }

  function rgbToCss(col, fallback) {
    if (typeof col === 'string') return col;
    if (Array.isArray(col) && col.length >= 3) {
      const maxC = Math.max(col[0], col[1], col[2]);
      const scale = maxC <= 1.0001 ? 255 : 1;
      const r = Math.round(Math.max(0, Math.min(255, col[0] * scale)));
      const g = Math.round(Math.max(0, Math.min(255, col[1] * scale)));
      const b = Math.round(Math.max(0, Math.min(255, col[2] * scale)));
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    }
    return fallback || C.coral;
  }

  function fmtRgb(col) {
    if (Array.isArray(col)) return '(' + col.map((v) => fnum(v, 3)).join(', ') + ')';
    return fnum(Number(col), 3);
  }

  function svgWrap(W, H, label, body) {
    return '<svg class="diag-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + '" font-family="' + esc(FONT_SANS) + '">' +
      '<rect x="0.5" y="0.5" width="' + (W - 1) + '" height="' + (H - 1) + '" rx="16" fill="' + C.paper + '" stroke="' + C.line + '" stroke-width="1.2"/>' +
      body + '</svg>';
  }

  function headerTitle(W, title, sub) {
    let s = '<text x="24" y="34" font-size="16" font-weight="800" fill="' + C.ink + '">' + esc(title) + '</text>';
    if (sub) {
      s += '<text x="' + (W - 24) + '" y="34" text-anchor="end" font-size="13.5" font-weight="600" fill="' + C.muted + '">' + esc(sub) + '</text>';
    }
    s += '<line x1="20" y1="46" x2="' + (W - 20) + '" y2="46" stroke="' + C.lineSoft + '" stroke-width="1.2"/>';
    return s;
  }

  function footerBar(W, H, text, bg) {
    const y = H - 44;
    return '<rect x="18" y="' + y + '" width="' + (W - 36) + '" height="30" rx="9" fill="' + (bg || C.ink) + '"/>' +
      '<text x="' + (W / 2) + '" y="' + (y + 20) + '" text-anchor="middle" font-size="13.5" font-weight="600" fill="#fff">' + esc(text) + '</text>';
  }

  function markerDef(id, color, size) {
    const sz = size || 8;
    return '<marker id="' + id + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="' + sz + '" markerHeight="' + sz + '" orient="auto-start-reverse">' +
      '<path d="M 0 1 L 10 5 L 0 9 z" fill="' + color + '"/></marker>';
  }

  function polylinePath(pts) {
    return pts.map((p, i) => (i === 0 ? 'M ' : 'L ') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  }

  /* =====================================================================
     一、参数化算法图解（6 大类，与 CGEngine 实时精确联动）
     ===================================================================== */

  /* ---------- 1. Bresenham 直线光栅化像素网格图 ---------- */
  function bresenhamSVG(spec) {
    spec = spec || {};
    const x0 = spec.x0 != null ? Number(spec.x0) : (spec.start ? Number(spec.start[0]) : 1);
    const y0 = spec.y0 != null ? Number(spec.y0) : (spec.start ? Number(spec.start[1]) : 2);
    const x1 = spec.x1 != null ? Number(spec.x1) : (spec.end ? Number(spec.end[0]) : 9);
    const y1 = spec.y1 != null ? Number(spec.y1) : (spec.end ? Number(spec.end[1]) : 5);
    const blank = !!(spec.blank || spec.mode === 'stem' || spec.showPixels === false);
    const res = E.bresenham(x0, y0, x1, y1);

    const minX = Math.min(x0, x1) - 1;
    const maxX = Math.max(x0, x1) + 1;
    const minY = Math.min(y0, y1) - 1;
    const maxY = Math.max(y0, y1) + 1;
    const cols = Math.max(5, maxX - minX + 1);
    const rows = Math.max(5, maxY - minY + 1);

    const W = 780;
    const panelX = 516, panelW = 244;
    const maxTableRows = Math.min(res.steps.length, 10);
    const tableNeedH = blank ? 220 : (116 + maxTableRows * 26 + 24);
    const gridAreaW = 444;
    const cell = Math.max(24, Math.min(44, Math.floor(gridAreaW / cols), Math.floor(300 / rows)));
    const gridW = cols * cell;
    const gridH = rows * cell;
    const H = Math.max(396, Math.max(gridH + 136, tableNeedH + 116));

    const gx0 = 56 + Math.floor((gridAreaW - gridW) / 2);
    const gyBottom = 64 + Math.max(gridH, H - 156);
    const gyTop = gyBottom - gridH;

    const toSvgX = (gx) => gx0 + (gx - minX + 0.5) * cell;
    const toSvgY = (gy) => gyBottom - (gy - minY + 0.5) * cell;

    const chosenMap = new Map();
    res.steps.forEach((st) => chosenMap.set(st.x + ',' + st.y, st));

    let body = headerTitle(
      W,
      spec.title || (blank ? 'Bresenham 直线绘制 · 题干网格' : 'Bresenham 直线光栅化 · 像素与决策变量'),
      'P₀(' + x0 + ',' + y0 + ') → P₁(' + x1 + ',' + y1 + ')  |  Δx=' + res.dx + ', Δy=' + res.dy
    );

    // 网格底框与格子
    body += '<rect x="' + gx0 + '" y="' + gyTop + '" width="' + gridW + '" height="' + gridH + '" fill="' + C.paper2 + '" stroke="' + C.line + '" stroke-width="1.2"/>';
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const cx = gx0 + (gx - minX) * cell;
        const cy = gyBottom - (gy - minY + 1) * cell;
        const hit = !blank ? chosenMap.get(gx + ',' + gy) : null;
        let fill = C.paper;
        let stroke = C.lineSoft;
        let sw = 1;
        if (hit) {
          const isStart = hit.step === 0;
          const isEnd = hit.step === res.steps.length - 1;
          fill = isStart ? C.amberSoft : (isEnd ? C.coralSoft : C.tealSoft);
          stroke = isStart ? C.amber : (isEnd ? C.coral : C.teal);
          sw = 1.8;
        }
        body += '<rect x="' + (cx + 1.5).toFixed(1) + '" y="' + (cy + 1.5).toFixed(1) + '" width="' + (cell - 3).toFixed(1) + '" height="' + (cell - 3).toFixed(1) + '" rx="5" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
        if (hit && cell >= 30) {
          const tCol = hit.step === 0 ? C.amberDeep : (hit.step === res.steps.length - 1 ? C.coralDeep : C.tealDeep);
          body += '<text x="' + (cx + cell / 2).toFixed(1) + '" y="' + (cy + cell / 2 + 5).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="800" font-family="' + esc(FONT_MONO) + '" fill="' + tCol + '">' + hit.step + '</text>';
        }
      }
    }

    // 坐标轴刻度
    const xStep = cols > 12 ? 2 : 1;
    for (let gx = minX; gx <= maxX; gx += xStep) {
      body += '<text x="' + toSvgX(gx).toFixed(1) + '" y="' + (gyBottom + 20) + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.ink2 + '">' + gx + '</text>';
    }
    const yStep = rows > 10 ? 2 : 1;
    for (let gy = minY; gy <= maxY; gy += yStep) {
      body += '<text x="' + (gx0 - 10) + '" y="' + (toSvgY(gy) + 5).toFixed(1) + '" text-anchor="end" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.ink2 + '">' + gy + '</text>';
    }
    body += '<text x="' + (gx0 + gridW + 8) + '" y="' + (gyBottom + 20) + '" font-size="13.5" font-weight="700" fill="' + C.muted + '">x</text>';
    body += '<text x="' + (gx0 - 10) + '" y="' + (gyTop - 8) + '" text-anchor="end" font-size="13.5" font-weight="700" fill="' + C.muted + '">y</text>';

    // 理想直线段与起终点标注
    const sx0 = toSvgX(x0), sy0 = toSvgY(y0), sx1 = toSvgX(x1), sy1 = toSvgY(y1);
    body += '<line x1="' + sx0.toFixed(1) + '" y1="' + sy0.toFixed(1) + '" x2="' + sx1.toFixed(1) + '" y2="' + sy1.toFixed(1) + '" stroke="' + C.coral + '" stroke-width="2.4" stroke-dasharray="6 4"/>';
    body += '<circle cx="' + sx0.toFixed(1) + '" cy="' + sy0.toFixed(1) + '" r="5" fill="' + C.amber + '" stroke="' + C.ink + '" stroke-width="1.5"/>';
    body += '<circle cx="' + sx1.toFixed(1) + '" cy="' + sy1.toFixed(1) + '" r="5" fill="' + C.coral + '" stroke="' + C.ink + '" stroke-width="1.5"/>';

    // 右侧信息栏
    const panelH = H - 114;
    body += '<rect x="' + panelX + '" y="60" width="' + panelW + '" height="' + panelH + '" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
    if (blank) {
      body += '<text x="' + (panelX + 16) + '" y="88" font-size="15" font-weight="800" fill="' + C.ink + '">已知条件</text>';
      const lines = [
        '起点 P₀ = (' + x0 + ', ' + y0 + ')',
        '终点 P₁ = (' + x1 + ', ' + y1 + ')',
        'Δx = ' + res.dx + '，Δy = ' + res.dy,
        '主步进轴：' + (res.major === 'x' ? 'x 轴（|k| ≤ 1）' : 'y 轴（|k| > 1）'),
        '请推导初值 d₀ 与递推增量，',
        '写出逐步点亮的整数像素！'
      ];
      lines.forEach((ln, idx) => {
        const isPrompt = idx >= 4;
        body += '<text x="' + (panelX + 16) + '" y="' + (120 + idx * 30) + '" font-size="13.5" font-weight="' + (isPrompt ? '700' : '600') + '" fill="' + (isPrompt ? C.tealDeep : C.ink2) + '">' + esc(ln) + '</text>';
      });
    } else {
      body += '<text x="' + (panelX + 14) + '" y="86" font-size="14.5" font-weight="800" fill="' + C.ink + '">迭代参数与逐点表</text>';
      body += '<text x="' + (panelX + 14) + '" y="108" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.tealDeep + '">d₀=' + res.d0 + '  Δ₁=' + res.incLow + '  Δ₂=' + res.incHigh + '</text>';
      body += '<rect x="' + (panelX + 10) + '" y="118" width="' + (panelW - 20) + '" height="24" rx="6" fill="' + C.paper3 + '"/>';
      body += '<text x="' + (panelX + 24) + '" y="135" font-size="13" font-weight="700" fill="' + C.ink2 + '">步</text>';
      body += '<text x="' + (panelX + 76) + '" y="135" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.ink2 + '">像素</text>';
      body += '<text x="' + (panelX + 136) + '" y="135" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.ink2 + '">dₖ</text>';
      body += '<text x="' + (panelX + 196) + '" y="135" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.ink2 + '">决策</text>';

      const shown = res.steps.slice(0, maxTableRows);
      shown.forEach((st, i) => {
        const ry = 162 + i * 25;
        const shortDec = st.decision === '终点' ? '终点' : st.decision.split(' ')[0];
        const colDec = st.decision === '终点' ? C.coralDeep : (st.d >= 0 ? C.tealDeep : C.indigo);
        body += '<text x="' + (panelX + 24) + '" y="' + ry + '" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.muted + '">' + st.step + '</text>';
        body += '<text x="' + (panelX + 76) + '" y="' + ry + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink + '">(' + st.x + ',' + st.y + ')</text>';
        body += '<text x="' + (panelX + 136) + '" y="' + ry + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.ink2 + '">' + st.d + '</text>';
        body += '<text x="' + (panelX + 196) + '" y="' + ry + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + colDec + '">' + esc(shortDec) + '</text>';
      });
      if (res.steps.length > maxTableRows) {
        body += '<text x="' + (panelX + panelW / 2) + '" y="' + (162 + maxTableRows * 25) + '" text-anchor="middle" font-size="13" fill="' + C.muted + '">共 ' + res.steps.length + ' 步（完整见解析）</text>';
      }
    }

    const footText = blank
      ? '橙点为起点 P₀，珊瑚点为终点 P₁，虚线为理想数学直线 · 纯整数加减即可光栅化'
      : '共点亮 ' + res.points.length + ' 个像素 · d < 0 选正方向 (+' + res.incLow + ')，d ≥ 0 选斜对角 (' + res.incHigh + ')';
    body += footerBar(W, H, footText, C.ink);
    return svgWrap(W, H, 'Bresenham 直线绘制像素网格图', body);
  }

  /* ---------- 2. Cohen-Sutherland 9区编码与线段裁剪图 ---------- */
  function cohenSutherlandSVG(spec) {
    spec = spec || {};
    const rect = spec.rect || spec.window || spec.win || { xmin: 0, xmax: 10, ymin: 0, ymax: 10 };
    const blank = !!(spec.blank || spec.mode === 'stem');
    const showCodes = spec.showCodes !== false;

    const linesInput = Array.isArray(spec.lines) && spec.lines.length
      ? spec.lines
      : [{ x0: spec.x0 != null ? spec.x0 : -2, y0: spec.y0 != null ? spec.y0 : 3, x1: spec.x1 != null ? spec.x1 : 12, y1: spec.y1 != null ? spec.y1 : 8, label: spec.label || 'P₀P₁' }];
    const results = linesInput.map((ln) => Object.assign({ label: ln.label || 'P₀P₁' }, E.cohenSutherland(ln.x0, ln.y0, ln.x1, ln.y1, rect)));

    const r = results[0].rect;
    const rw = r.xmax - r.xmin, rh = r.ymax - r.ymin;
    let minX = r.xmin - rw * 0.65, maxX = r.xmax + rw * 0.65;
    let minY = r.ymin - rh * 0.65, maxY = r.ymax + rh * 0.65;
    results.forEach((res) => {
      minX = Math.min(minX, res.original.x0 - rw * 0.25, res.original.x1 - rw * 0.25);
      maxX = Math.max(maxX, res.original.x0 + rw * 0.25, res.original.x1 + rw * 0.25);
      minY = Math.min(minY, res.original.y0 - rh * 0.25, res.original.y1 - rh * 0.25);
      maxY = Math.max(maxY, res.original.y0 + rh * 0.25, res.original.y1 + rh * 0.25);
    });

    const main = results[0];
    const clipSteps = (!blank && results.length === 1) ? main.steps.filter((s) => s.action === 'clip').slice(0, 4) : [];
    const stepH = 38;
    const verdictY = (!blank && results.length === 1) ? Math.max(320, 192 + clipSteps.length * stepH + 8) : 320;
    const panelH = (!blank && results.length === 1) ? Math.max(318, verdictY + 54 - 60) : 318;

    const W = 780, H = panelH + 120;
    const cx0 = 32, cy0 = 60, cw = 458, ch = panelH;
    const sx = (x) => cx0 + ((x - minX) / (maxX - minX)) * cw;
    const sy = (y) => cy0 + ch - ((y - minY) / (maxY - minY)) * ch;

    const wx1 = sx(r.xmin), wx2 = sx(r.xmax);
    const wyTop = sy(r.ymax), wyBot = sy(r.ymin);

    let body = headerTitle(
      W,
      spec.title || (blank ? 'Cohen-Sutherland 9 区编码 · 题干示意' : 'Cohen-Sutherland 4 位编码与裁剪求交'),
      '编码位序：TBRL（上8 下4 右2 左1）'
    );

    // 9 区背景与边界延长线
    body += '<rect x="' + cx0 + '" y="' + cy0 + '" width="' + cw + '" height="' + ch + '" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
    body += '<rect x="' + wx1.toFixed(1) + '" y="' + wyTop.toFixed(1) + '" width="' + (wx2 - wx1).toFixed(1) + '" height="' + (wyBot - wyTop).toFixed(1) + '" fill="' + C.tealSoft + '" opacity="0.62" stroke="' + C.teal + '" stroke-width="2.4"/>';

    body += '<line x1="' + wx1.toFixed(1) + '" y1="' + cy0 + '" x2="' + wx1.toFixed(1) + '" y2="' + (cy0 + ch) + '" stroke="' + C.teal + '" stroke-width="1.3" stroke-dasharray="5 4"/>';
    body += '<line x1="' + wx2.toFixed(1) + '" y1="' + cy0 + '" x2="' + wx2.toFixed(1) + '" y2="' + (cy0 + ch) + '" stroke="' + C.teal + '" stroke-width="1.3" stroke-dasharray="5 4"/>';
    body += '<line x1="' + cx0 + '" y1="' + wyTop.toFixed(1) + '" x2="' + (cx0 + cw) + '" y2="' + wyTop.toFixed(1) + '" stroke="' + C.teal + '" stroke-width="1.3" stroke-dasharray="5 4"/>';
    body += '<line x1="' + cx0 + '" y1="' + wyBot.toFixed(1) + '" x2="' + (cx0 + cw) + '" y2="' + wyBot.toFixed(1) + '" stroke="' + C.teal + '" stroke-width="1.3" stroke-dasharray="5 4"/>';

    // 9 区编码置于各区角落并淡化，彻底避开线段端点标注
    if (showCodes) {
      const codes = [
        ['1001', '1000', '1010'],
        ['0001', '0000', '0010'],
        ['0101', '0100', '0110']
      ];
      for (let ri = 0; ri < 3; ri++) {
        for (let ci = 0; ci < 3; ci++) {
          const isCenter = ri === 1 && ci === 1;
          let tx, ty, anchor;
          if (isCenter) {
            tx = wx2 - 8;
            ty = wyBot - 8;
            anchor = 'end';
          } else {
            tx = ci === 0 ? (cx0 + 10) : (ci === 2 ? (cx0 + cw - 10) : ((wx1 + wx2) / 2));
            anchor = ci === 0 ? 'start' : (ci === 2 ? 'end' : 'middle');
            ty = ri === 0 ? (cy0 + 21) : (ri === 2 ? (cy0 + ch - 10) : (wyTop + 21));
          }
          body += '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="' + anchor + '" font-size="13.5" font-weight="800" font-family="' + esc(FONT_MONO) + '" fill="' + (isCenter ? C.tealDeep : C.muted) + '" opacity="' + (isCenter ? '0.58' : '0.45') + '">' + codes[ri][ci] + '</text>';
        }
      }
    }

    // 窗口坐标值标注
    body += '<text x="' + wx1.toFixed(1) + '" y="' + (cy0 + ch + 18) + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.tealDeep + '">x=' + fnum(r.xmin, 1) + '</text>';
    body += '<text x="' + wx2.toFixed(1) + '" y="' + (cy0 + ch + 18) + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.tealDeep + '">x=' + fnum(r.xmax, 1) + '</text>';
    body += '<text x="' + (cx0 + 8) + '" y="' + (wyTop - 6).toFixed(1) + '" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.tealDeep + '">y=' + fnum(r.ymax, 1) + '</text>';
    body += '<text x="' + (cx0 + 8) + '" y="' + (wyBot - 6).toFixed(1) + '" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.tealDeep + '">y=' + fnum(r.ymin, 1) + '</text>';

    // 线段绘制（端点标签自动避让 + 暖纸描边光晕）
    const placedLabels = [];
    const pickEndpointPos = (px, py, ox, oy) => {
      const dx = px - ox, dy = py - oy;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist, uy = dy / dist;
      const cands = [
        [px + ux * 18, py + uy * 16 + 4],
        [px + 14, py - 10],
        [px - 14, py - 10],
        [px + 14, py + 20],
        [px - 14, py + 20]
      ];
      let best = cands[0], bestScore = -1e9;
      for (const [cx, cy] of cands) {
        const clampedX = Math.max(cx0 + 26, Math.min(cx0 + cw - 26, cx));
        const clampedY = Math.max(cy0 + 36, Math.min(cy0 + ch - 26, cy));
        let minD = 999;
        for (const pl of placedLabels) {
          const d = Math.hypot(clampedX - pl[0], clampedY - pl[1]);
          if (d < minD) minD = d;
        }
        const penalty = Math.abs(clampedX - cx) + Math.abs(clampedY - cy);
        const score = minD - penalty * 2;
        if (score > bestScore) { bestScore = score; best = [clampedX, clampedY]; }
      }
      placedLabels.push(best);
      return best;
    };

    results.forEach((res, idx) => {
      const p0x = sx(res.original.x0), p0y = sy(res.original.y0);
      const p1x = sx(res.original.x1), p1y = sy(res.original.y1);
      if (blank) {
        const col = PALETTE[idx % PALETTE.length];
        body += '<line x1="' + p0x.toFixed(1) + '" y1="' + p0y.toFixed(1) + '" x2="' + p1x.toFixed(1) + '" y2="' + p1y.toFixed(1) + '" stroke="' + col + '" stroke-width="2.8"/>';
      } else {
        body += '<line x1="' + p0x.toFixed(1) + '" y1="' + p0y.toFixed(1) + '" x2="' + p1x.toFixed(1) + '" y2="' + p1y.toFixed(1) + '" stroke="' + C.coral + '" stroke-width="2.2" stroke-dasharray="6 4"/>';
        if (res.accepted && res.clipped) {
          const c0x = sx(res.clipped.x0), c0y = sy(res.clipped.y0);
          const c1x = sx(res.clipped.x1), c1y = sy(res.clipped.y1);
          body += '<line x1="' + c0x.toFixed(1) + '" y1="' + c0y.toFixed(1) + '" x2="' + c1x.toFixed(1) + '" y2="' + c1y.toFixed(1) + '" stroke="' + C.teal + '" stroke-width="4.2" stroke-linecap="round"/>';
          body += '<circle cx="' + c0x.toFixed(1) + '" cy="' + c0y.toFixed(1) + '" r="5.5" fill="' + C.amber + '" stroke="' + C.ink + '" stroke-width="1.6"/>';
          body += '<circle cx="' + c1x.toFixed(1) + '" cy="' + c1y.toFixed(1) + '" r="5.5" fill="' + C.amber + '" stroke="' + C.ink + '" stroke-width="1.6"/>';
        }
      }
      body += '<circle cx="' + p0x.toFixed(1) + '" cy="' + p0y.toFixed(1) + '" r="4.5" fill="' + C.indigo + '" stroke="#fff" stroke-width="1.5"/>';
      body += '<circle cx="' + p1x.toFixed(1) + '" cy="' + p1y.toFixed(1) + '" r="4.5" fill="' + C.indigo + '" stroke="#fff" stroke-width="1.5"/>';

      let l0, l1;
      if (results.length === 1) {
        l0 = 'P₀'; l1 = 'P₁';
      } else if (/^[A-Za-z][0-9₀-₉]?[A-Za-z][0-9₀-₉]?$/.test(res.label) && res.label.length === 2) {
        l0 = res.label[0]; l1 = res.label[1];
      } else {
        l0 = res.label + '₀'; l1 = res.label + '₁';
      }
      const pos0 = pickEndpointPos(p0x, p0y, p1x, p1y);
      const pos1 = pickEndpointPos(p1x, p1y, p0x, p0y);
      body += '<text x="' + pos0[0].toFixed(1) + '" y="' + pos0[1].toFixed(1) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.indigo + '" paint-order="stroke" stroke="' + C.paper2 + '" stroke-width="4.5" stroke-linejoin="round">' + esc(l0) + '</text>';
      body += '<text x="' + pos1[0].toFixed(1) + '" y="' + pos1[1].toFixed(1) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.indigo + '" paint-order="stroke" stroke="' + C.paper2 + '" stroke-width="4.5" stroke-linejoin="round">' + esc(l1) + '</text>';
    });

    // 右侧判定与求交详情面板（随步数动态延展，绝不遮盖结论框）
    const px = 508, pw = 252;
    body += '<rect x="' + px + '" y="60" width="' + pw + '" height="' + panelH + '" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
    body += '<text x="' + (px + 14) + '" y="86" font-size="15" font-weight="800" fill="' + C.ink + '">' + (blank ? '裁剪任务' : '编码判定与求交步骤') + '</text>';
    body += '<text x="' + (px + 14) + '" y="110" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.muted + '">窗:[' + fnum(r.xmin, 1) + ',' + fnum(r.xmax, 1) + ']×[' + fnum(r.ymin, 1) + ',' + fnum(r.ymax, 1) + ']</text>';

    if (blank) {
      let y = 144;
      results.forEach((res) => {
        body += '<text x="' + (px + 14) + '" y="' + y + '" font-size="13.5" font-weight="700" fill="' + C.indigo + '">' + esc(res.label) + '：(' + fnum(res.original.x0, 1) + ',' + fnum(res.original.y0, 1) + ') → (' + fnum(res.original.x1, 1) + ',' + fnum(res.original.y1, 1) + ')</text>';
        y += 30;
      });
      body += '<text x="' + (px + 14) + '" y="' + (y + 12) + '" font-size="13.5" font-weight="600" fill="' + C.ink2 + '">1. 写端点 4 位编码 (TBRL)</text>';
      body += '<text x="' + (px + 14) + '" y="' + (y + 40) + '" font-size="13.5" font-weight="600" fill="' + C.ink2 + '">2. 做按位或 | 与按位与 &amp;</text>';
      body += '<text x="' + (px + 14) + '" y="' + (y + 68) + '" font-size="13.5" font-weight="600" fill="' + C.ink2 + '">3. 逐边求交更新外端点</text>';
    } else if (results.length === 1) {
      body += '<rect x="' + (px + 12) + '" y="122" width="' + (pw - 24) + '" height="48" rx="8" fill="' + C.indigoSoft + '"/>';
      body += '<text x="' + (px + 22) + '" y="143" font-size="13.5" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.indigo + '">P₀(' + fnum(main.original.x0, 1) + ',' + fnum(main.original.y0, 1) + ') → ' + main.original.bits0 + '</text>';
      body += '<text x="' + (px + 22) + '" y="163" font-size="13.5" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.indigo + '">P₁(' + fnum(main.original.x1, 1) + ',' + fnum(main.original.y1, 1) + ') → ' + main.original.bits1 + '</text>';

      let y = 192;
      clipSteps.forEach((s, idx) => {
        body += '<text x="' + (px + 14) + '" y="' + y + '" font-size="13" font-weight="700" fill="' + C.ink + '">步' + (idx + 1) + '：' + esc(s.endpoint) + ' 切' + esc(s.edge.split(' ')[0]) + '</text>';
        body += '<text x="' + (px + 22) + '" y="' + (y + 18) + '" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.tealDeep + '">→ (' + fnum(s.newPt[0], 2) + ', ' + fnum(s.newPt[1], 2) + ') [' + s.newBits + ']</text>';
        y += stepH;
      });
      const verdictBg = main.accepted ? C.tealSoft : C.redSoft;
      const verdictCol = main.accepted ? C.tealDeep : C.red;
      body += '<rect x="' + (px + 12) + '" y="' + verdictY + '" width="' + (pw - 24) + '" height="46" rx="8" fill="' + verdictBg + '" stroke="' + verdictCol + '"/>';
      if (main.accepted && main.clipped) {
        body += '<text x="' + (px + pw / 2) + '" y="' + (verdictY + 20) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + verdictCol + '">保留可见段</text>';
        body += '<text x="' + (px + pw / 2) + '" y="' + (verdictY + 39) + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + verdictCol + '">(' + fnum(main.clipped.x0, 2) + ',' + fnum(main.clipped.y0, 2) + ')→(' + fnum(main.clipped.x1, 2) + ',' + fnum(main.clipped.y1, 2) + ')</text>';
      } else {
        body += '<text x="' + (px + pw / 2) + '" y="' + (verdictY + 28) + '" text-anchor="middle" font-size="14" font-weight="800" fill="' + verdictCol + '">完全在窗外 · 简弃</text>';
      }
    } else {
      let y = 138;
      results.slice(0, 4).forEach((res) => {
        const tag = res.trivialAccept ? '简取' : (res.trivialReject ? '简弃' : (res.accepted ? '裁剪保留' : '裁剪后舍弃'));
        const col = res.accepted ? C.tealDeep : C.red;
        body += '<text x="' + (px + 14) + '" y="' + y + '" font-size="13.5" font-weight="800" fill="' + C.ink + '">' + esc(res.label) + ' [' + res.original.bits0 + ',' + res.original.bits1 + ']</text>';
        body += '<text x="' + (px + 14) + '" y="' + (y + 20) + '" font-size="13" font-weight="700" fill="' + col + '">结论：' + tag + '</text>';
        y += 54;
      });
    }

    body += footerBar(W, H, '判定口诀：c0 | c1 = 0000 简取（全在窗内） · c0 & c1 ≠ 0000 简弃（同在窗外一侧） · 其余求交裁剪', C.ink);
    return svgWrap(W, H, 'Cohen-Sutherland 编码裁剪图', body);
  }

  /* ---------- 3. 2D 齐次坐标复合变换图 ---------- */
  function transform2dSVG(spec) {
    spec = spec || {};
    const blank = !!(spec.blank || spec.mode === 'stem');
    const ops = Array.isArray(spec.ops) && spec.ops.length
      ? spec.ops
      : [{ type: 'rotateAround', cx: 1, cy: 1, deg: 90 }];
    const origPts = Array.isArray(spec.points) && spec.points.length
      ? spec.points.map((p) => (Array.isArray(p) ? [Number(p[0]), Number(p[1])] : [Number(p.x), Number(p.y)]))
      : (spec.point ? [[Number(spec.point[0] != null ? spec.point[0] : spec.point.x), Number(spec.point[1] != null ? spec.point[1] : spec.point.y)]] : [[2, 1], [4, 1], [3, 3]]);

    const composedList = origPts.map((pt) => E.compose2D(ops, pt));
    const newPts = composedList.map((r) => [r.output[0], r.output[1]]);
    const comp = composedList[0];

    let pivot = spec.pivot || null;
    if (!pivot) {
      for (const op of ops) {
        if (op.type === 'rotateAround' || op.type === 'scaleAround' || op.cx != null || op.px != null) {
          pivot = [Number(op.cx != null ? op.cx : (op.px || 0)), Number(op.cy != null ? op.cy : (op.py || 0))];
          break;
        }
      }
    }

    const allPts = [[0, 0]].concat(origPts).concat(blank ? [] : newPts).concat(pivot ? [pivot] : []);
    let minX = Math.min(...allPts.map((p) => p[0])) - 1.5;
    let maxX = Math.max(...allPts.map((p) => p[0])) + 1.5;
    let minY = Math.min(...allPts.map((p) => p[1])) - 1.5;
    let maxY = Math.max(...allPts.map((p) => p[1])) + 1.5;

    const W = 780, H = 406;
    const gx0 = 32, gy0 = 60, gw = 426, gh = 286;
    // 保持等比例缩放（旋转、正方形不失真）
    const spanX = Math.max(4, maxX - minX);
    const spanY = Math.max(4, maxY - minY);
    const scale = Math.min(gw / spanX, gh / spanY);
    const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
    const sx = (x) => gx0 + gw / 2 + (x - midX) * scale;
    const sy = (y) => gy0 + gh / 2 - (y - midY) * scale;

    const uid = nextUid('tf');
    let body = '<defs>' + markerDef(uid + 'Axis', C.muted, 7) + markerDef(uid + 'Move', C.amber, 8) + '</defs>';
    body += headerTitle(W, spec.title || '2D 齐次坐标复合变换示意', '列向量左乘：p′ = Mₖ ··· M₁ p');

    body += '<rect x="' + gx0 + '" y="' + gy0 + '" width="' + gw + '" height="' + gh + '" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';

    // 单位网格与坐标轴
    const step = Math.max(1, Math.ceil(Math.max(spanX, spanY) / 8));
    const ixMin = Math.ceil((midX - gw / (2 * scale)) / step) * step;
    const ixMax = Math.floor((midX + gw / (2 * scale)) / step) * step;
    const iyMin = Math.ceil((midY - gh / (2 * scale)) / step) * step;
    const iyMax = Math.floor((midY + gh / (2 * scale)) / step) * step;

    for (let ix = ixMin; ix <= ixMax; ix += step) {
      const px = sx(ix);
      if (px > gx0 + 14 && px < gx0 + gw - 14) {
        body += '<line x1="' + px.toFixed(1) + '" y1="' + gy0 + '" x2="' + px.toFixed(1) + '" y2="' + (gy0 + gh) + '" stroke="' + C.lineSoft + '" stroke-width="1"/>';
      }
    }
    for (let iy = iyMin; iy <= iyMax; iy += step) {
      const py = sy(iy);
      if (py > gy0 + 14 && py < gy0 + gh - 14) {
        body += '<line x1="' + gx0 + '" y1="' + py.toFixed(1) + '" x2="' + (gx0 + gw) + '" y2="' + py.toFixed(1) + '" stroke="' + C.lineSoft + '" stroke-width="1"/>';
      }
    }

    const ox = sx(0), oy = sy(0);
    if (oy >= gy0 + 10 && oy <= gy0 + gh - 10) {
      body += '<line x1="' + (gx0 + 8) + '" y1="' + oy.toFixed(1) + '" x2="' + (gx0 + gw - 10) + '" y2="' + oy.toFixed(1) + '" stroke="' + C.muted + '" stroke-width="1.6" marker-end="url(#' + uid + 'Axis)"/>';
      body += '<text x="' + (gx0 + gw - 16) + '" y="' + (oy - 8).toFixed(1) + '" text-anchor="end" font-size="13.5" font-weight="700" fill="' + C.muted + '">x</text>';
    }
    if (ox >= gx0 + 10 && ox <= gx0 + gw - 10) {
      body += '<line x1="' + ox.toFixed(1) + '" y1="' + (gy0 + gh - 8) + '" x2="' + ox.toFixed(1) + '" y2="' + (gy0 + 12) + '" stroke="' + C.muted + '" stroke-width="1.6" marker-end="url(#' + uid + 'Axis)"/>';
      body += '<text x="' + (ox + 10).toFixed(1) + '" y="' + (gy0 + 22) + '" font-size="13.5" font-weight="700" fill="' + C.muted + '">y</text>';
    }

    // 原图形/点
    const labels = origPts.length === 1 ? ['P'] : ['A', 'B', 'C', 'D', 'E'];
    if (origPts.length >= 3) {
      const poly = origPts.map((p) => sx(p[0]).toFixed(1) + ',' + sy(p[1]).toFixed(1)).join(' ');
      body += '<polygon points="' + poly + '" fill="' + C.indigoSoft + '" fill-opacity="0.7" stroke="' + C.indigo + '" stroke-width="2.2" stroke-dasharray="6 4"/>';
    } else if (origPts.length === 2) {
      body += '<line x1="' + sx(origPts[0][0]).toFixed(1) + '" y1="' + sy(origPts[0][1]).toFixed(1) + '" x2="' + sx(origPts[1][0]).toFixed(1) + '" y2="' + sy(origPts[1][1]).toFixed(1) + '" stroke="' + C.indigo + '" stroke-width="2.4" stroke-dasharray="6 4"/>';
    }
    origPts.forEach((p, i) => {
      const px = sx(p[0]), py = sy(p[1]);
      body += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="4.8" fill="' + C.indigo + '"/>';
      const anchor = px > gx0 + gw - 74 ? 'end' : 'start';
      const lx = anchor === 'end' ? px - 8 : px + 8;
      const ly = Math.min(gy0 + gh - 10, Math.max(gy0 + 20, py + 16));
      body += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '" font-size="13.5" font-weight="700" fill="' + C.indigo + '">' + labels[i] + '(' + fnum(p[0], 1) + ',' + fnum(p[1], 1) + ')</text>';
    });

    // 定点标注
    if (pivot) {
      const vx = sx(pivot[0]), vy = sy(pivot[1]);
      body += '<circle cx="' + vx.toFixed(1) + '" cy="' + vy.toFixed(1) + '" r="6" fill="' + C.amberSoft + '" stroke="' + C.amber + '" stroke-width="2"/>';
      body += '<circle cx="' + vx.toFixed(1) + '" cy="' + vy.toFixed(1) + '" r="2.2" fill="' + C.amberDeep + '"/>';
      const vAnchor = vx < gx0 + 96 ? 'start' : 'end';
      const vlx = vAnchor === 'start' ? vx + 10 : vx - 8;
      const vly = Math.max(gy0 + 20, vy - 10);
      body += '<text x="' + vlx.toFixed(1) + '" y="' + vly.toFixed(1) + '" text-anchor="' + vAnchor + '" font-size="13" font-weight="800" fill="' + C.amberDeep + '">定点(' + fnum(pivot[0], 1) + ',' + fnum(pivot[1], 1) + ')</text>';
    }

    // 变换后图形/点
    if (!blank) {
      if (newPts.length >= 3) {
        const poly = newPts.map((p) => sx(p[0]).toFixed(1) + ',' + sy(p[1]).toFixed(1)).join(' ');
        body += '<polygon points="' + poly + '" fill="' + C.tealSoft + '" fill-opacity="0.72" stroke="' + C.teal + '" stroke-width="2.6"/>';
      } else if (newPts.length === 2) {
        body += '<line x1="' + sx(newPts[0][0]).toFixed(1) + '" y1="' + sy(newPts[0][1]).toFixed(1) + '" x2="' + sx(newPts[1][0]).toFixed(1) + '" y2="' + sy(newPts[1][1]).toFixed(1) + '" stroke="' + C.teal + '" stroke-width="3"/>';
      }
      newPts.forEach((p, i) => {
        const px = sx(p[0]), py = sy(p[1]);
        body += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="5" fill="' + C.teal + '"/>';
        const anchor = px > gx0 + gw - 78 ? 'end' : 'start';
        const lx = anchor === 'end' ? px - 8 : px + 8;
        const ly = Math.max(gy0 + 20, Math.min(gy0 + gh - 10, py - 8));
        body += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">' + labels[i] + '′(' + fnum(p[0], 1) + ',' + fnum(p[1], 1) + ')</text>';
      });
      // 主点移动虚线箭头
      const ax1 = sx(origPts[0][0]), ay1 = sy(origPts[0][1]), ax2 = sx(newPts[0][0]), ay2 = sy(newPts[0][1]);
      if (Math.hypot(ax2 - ax1, ay2 - ay1) > 16) {
        const mx = (ax1 + ax2) / 2, my = (ay1 + ay2) / 2 - 18;
        body += '<path d="M ' + ax1.toFixed(1) + ' ' + ay1.toFixed(1) + ' Q ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + ax2.toFixed(1) + ' ' + ay2.toFixed(1) + '" fill="none" stroke="' + C.amber + '" stroke-width="2" stroke-dasharray="5 3" marker-end="url(#' + uid + 'Move)"/>';
      }
    }

    // 右侧变换矩阵与坐标映射
    const rx = 476, rw = 284;
    body += '<rect x="' + rx + '" y="60" width="' + rw + '" height="286" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
    body += '<text x="' + (rx + 16) + '" y="86" font-size="15" font-weight="800" fill="' + C.ink + '">变换序列（先施加 → 右侧）</text>';
    comp.steps.slice(0, 3).forEach((s, i) => {
      body += '<text x="' + (rx + 16) + '" y="' + (112 + i * 24) + '" font-size="13.5" font-weight="600" fill="' + C.ink2 + '">' + (i + 1) + '. ' + esc(s.label) + '</text>';
    });

    if (!blank) {
      const my0 = 192;
      body += '<text x="' + (rx + 16) + '" y="' + my0 + '" font-size="14" font-weight="800" fill="' + C.tealDeep + '">复合齐次矩阵 M =</text>';
      body += '<rect x="' + (rx + 14) + '" y="' + (my0 + 10) + '" width="' + (rw - 28) + '" height="78" rx="8" fill="' + C.paper + '" stroke="' + C.teal + '"/>';
      comp.matrix.forEach((row, rIdx) => {
        const rowTxt = row.map((v) => fnum(v, 2).padStart(6, ' ')).join(' ');
        body += '<text x="' + (rx + rw / 2) + '" y="' + (my0 + 34 + rIdx * 22) + '" text-anchor="middle" font-size="13.5" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink + '">[ ' + esc(rowTxt) + ' ]</text>';
      });
      body += '<text x="' + (rx + 16) + '" y="' + (my0 + 114) + '" font-size="13.5" font-weight="700" fill="' + C.indigo + '">示例：' + labels[0] + '(' + fnum(origPts[0][0], 1) + ',' + fnum(origPts[0][1], 1) + ') → ' + labels[0] + '′(' + fnum(newPts[0][0], 2) + ',' + fnum(newPts[0][1], 2) + ')</text>';
    } else {
      body += '<text x="' + (rx + 16) + '" y="216" font-size="13.5" font-weight="700" fill="' + C.tealDeep + '">请写出 3×3 复合齐次矩阵 M，</text>';
      body += '<text x="' + (rx + 16) + '" y="244" font-size="13.5" font-weight="700" fill="' + C.tealDeep + '">并求出变换后的顶点坐标！</text>';
    }

    body += footerBar(W, H, '虚线靛蓝 = 变换前原图形 · 实线墨青 = 变换后结果 · 注意矩阵乘法不可交换', C.ink);
    return svgWrap(W, H, '二维齐次复合变换图解', body);
  }

  /* ---------- 4. Lambert 漫反射几何与定量图 ---------- */
  function lambertSVG(spec) {
    spec = spec || {};
    const blank = !!(spec.blank || spec.mode === 'stem');
    const res = E.lambert(spec);

    const hasAmbient = Array.isArray(res.ambient)
      ? res.ambient.some((v) => Math.abs(v) > 1e-6)
      : Math.abs(Number(res.ambient) || 0) > 1e-6;
    const W = 780, H = (!blank && hasAmbient) ? 402 : 378;
    const panelH = H - 114;
    const uid = nextUid('lm');
    let body = '<defs>' +
      markerDef(uid + 'N', C.teal, 9) +
      markerDef(uid + 'L', C.amber, 9) +
      markerDef(uid + 'Back', C.coral, 9) +
      '</defs>';
    body += headerTitle(W, spec.title || 'Lambert 漫反射几何与余弦定律计算', 'I_d = k_d · I_l · max(0, n · l)');

    // 左侧几何平面
    body += '<rect x="20" y="58" width="444" height="' + panelH + '" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
    const px = 210, py = 256;

    // 表面基线与斜线阴影
    body += '<rect x="52" y="' + py + '" width="380" height="18" rx="4" fill="' + C.paper3 + '" stroke="' + C.ink2 + '" stroke-width="1.5"/>';
    for (let hx = 64; hx < 424; hx += 18) {
      body += '<line x1="' + hx + '" y1="' + (py + 18) + '" x2="' + (hx - 10) + '" y2="' + (py + 28) + '" stroke="' + C.line + '" stroke-width="1.4"/>';
    }
    body += '<text x="64" y="' + (py + 46) + '" font-size="13.5" font-weight="700" fill="' + C.muted + '">理想漫反射表面（表面点 P）</text>';

    // 单位法线 n（垂直向上）
    const lenN = 148;
    body += '<line x1="' + px + '" y1="' + py + '" x2="' + px + '" y2="' + (py - lenN) + '" stroke="' + C.teal + '" stroke-width="3.2" marker-end="url(#' + uid + 'N)"/>';
    body += '<text x="' + (px - 12) + '" y="' + (py - lenN + 12) + '" text-anchor="end" font-size="15" font-weight="800" fill="' + C.tealDeep + '">法线 n</text>';

    // 单位入射光线向量 l（与法线成夹角 angleDeg）
    const thetaRad = E.degToRad(Math.min(135, Math.max(0, res.angleDeg)));
    const lenL = 148;
    const lx = px + Math.sin(thetaRad) * lenL;
    const ly = py - Math.cos(thetaRad) * lenL;
    const isBack = res.dot <= 0;
    const lCol = isBack ? C.coral : C.amber;

    // 平行光束带示意（仅正面受光时画）
    if (!isBack && res.angleDeg < 82) {
      const dx = Math.sin(thetaRad), dy = -Math.cos(thetaRad);
      const halfW = 24;
      const spreadX = halfW / Math.max(0.25, Math.cos(thetaRad));
      const p1x = px - spreadX, p2x = px + spreadX;
      const t1x = p1x + dx * 120, t1y = py + dy * 120;
      const t2x = p2x + dx * 120, t2y = py + dy * 120;
      body += '<polygon points="' + p1x.toFixed(1) + ',' + py + ' ' + p2x.toFixed(1) + ',' + py + ' ' + t2x.toFixed(1) + ',' + t2y.toFixed(1) + ' ' + t1x.toFixed(1) + ',' + t1y.toFixed(1) + '" fill="' + C.amberSoft + '" opacity="0.52"/>';
      body += '<line x1="' + p1x.toFixed(1) + '" y1="' + py + '" x2="' + p2x.toFixed(1) + '" y2="' + py + '" stroke="' + C.amber + '" stroke-width="4.5"/>';
    }

    body += '<line x1="' + px + '" y1="' + py + '" x2="' + lx.toFixed(1) + '" y2="' + ly.toFixed(1) + '" stroke="' + lCol + '" stroke-width="3.2" marker-end="url(#' + uid + (isBack ? 'Back' : 'L') + ')"/>';
    body += '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="8" fill="' + (isBack ? C.coralSoft : C.amberSoft) + '" stroke="' + lCol + '" stroke-width="2"/>';
    body += '<text x="' + (lx + 12).toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" font-size="14.5" font-weight="800" fill="' + (isBack ? C.coralDeep : C.amberDeep) + '">光源方向 l</text>';

    // 夹角弧线 θ
    const arcR = 46;
    const axEnd = px + Math.sin(thetaRad) * arcR;
    const ayEnd = py - Math.cos(thetaRad) * arcR;
    if (res.angleDeg > 3) {
      body += '<path d="M ' + px + ' ' + (py - arcR) + ' A ' + arcR + ' ' + arcR + ' 0 0 1 ' + axEnd.toFixed(1) + ' ' + ayEnd.toFixed(1) + '" fill="none" stroke="' + C.indigo + '" stroke-width="2.2"/>';
      const midA = thetaRad / 2;
      const tx = px + Math.sin(midA) * (arcR + 22);
      const ty = py - Math.cos(midA) * (arcR + 22) + 5;
      body += '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.indigo + '">' + (blank ? 'θ' : ('θ=' + fnum(res.angleDeg, 1) + '°')) + '</text>';
    }
    body += '<circle cx="' + px + '" cy="' + py + '" r="4.5" fill="' + C.ink + '"/>';

    // 右侧数据计算卡
    const rx = 482, rw = 278;
    body += '<rect x="' + rx + '" y="58" width="' + rw + '" height="' + panelH + '" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
    body += '<text x="' + (rx + 16) + '" y="86" font-size="15" font-weight="800" fill="' + C.ink + '">' + (blank ? '已知向量与材质参数' : '逐项计算结果') + '</text>';

    const nIn = spec.normal || spec.n || [0, 1, 0];
    const lIn = spec.light || spec.l || [1, 1, 0];
    const kdIn = spec.kd != null ? spec.kd : 0.8;
    const ilIn = spec.lightIntensity != null ? spec.lightIntensity : (spec.il != null ? spec.il : 1.0);

    if (blank) {
      const rows = [
        '法线 n = ' + fmtRgb(nIn),
        '光源 l = ' + fmtRgb(lIn),
        '漫反射系数 k_d = ' + fmtRgb(kdIn),
        '入射光强 I_l = ' + fmtRgb(ilIn),
        '提示：先归一化为单位向量，',
        '再算点积并做 max(0, ·) 截断'
      ];
      rows.forEach((t, i) => {
        body += '<text x="' + (rx + 16) + '" y="' + (118 + i * 32) + '" font-size="13.5" font-weight="' + (i >= 4 ? '700' : '600') + '" fill="' + (i >= 4 ? C.tealDeep : C.ink2) + '">' + esc(t) + '</text>';
      });
    } else {
      const items = [
        { k: '单位法线 n', v: fmtRgb(res.nUnit), col: C.tealDeep },
        { k: '单位光线 l', v: fmtRgb(res.lUnit), col: C.amberDeep },
        { k: '点积 n · l', v: fnum(res.dot, 4) + (res.clamped ? ' (<0 截断)' : ''), col: res.clamped ? C.red : C.indigo },
        { k: '有效 cosθ', v: fnum(res.cosTheta, 4) + '  (' + fnum(res.angleDeg, 1) + '°)', col: C.ink }
      ];
      items.forEach((it, i) => {
        const y = 114 + i * 35;
        body += '<text x="' + (rx + 16) + '" y="' + y + '" font-size="13" font-weight="700" fill="' + C.muted + '">' + esc(it.k) + '</text>';
        body += '<text x="' + (rx + 16) + '" y="' + (y + 18) + '" font-size="13.5" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + it.col + '">' + esc(it.v) + '</text>';
      });
      if (hasAmbient) {
        body += '<rect x="' + (rx + 14) + '" y="254" width="' + (rw - 28) + '" height="80" rx="9" fill="' + (res.clamped ? C.redSoft : C.tealSoft) + '" stroke="' + (res.clamped ? C.red : C.teal) + '"/>';
        body += '<text x="' + (rx + rw / 2) + '" y="276" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + (res.clamped ? C.red : C.tealDeep) + '">漫反射 I_d = ' + esc(fmtRgb(res.diffuse)) + '</text>';
        body += '<text x="' + (rx + rw / 2) + '" y="300" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.ink + '">总光强 I = ' + esc(fmtRgb(res.total)) + '</text>';
        body += '<text x="' + (rx + rw / 2) + '" y="322" text-anchor="middle" font-size="13" font-weight="600" fill="' + C.ink2 + '">含环境光 I_a = ' + esc(fmtRgb(res.ambient)) + '</text>';
      } else {
        body += '<rect x="' + (rx + 14) + '" y="254" width="' + (rw - 28) + '" height="56" rx="9" fill="' + (res.clamped ? C.redSoft : C.tealSoft) + '" stroke="' + (res.clamped ? C.red : C.teal) + '"/>';
        body += '<text x="' + (rx + rw / 2) + '" y="277" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + (res.clamped ? C.red : C.tealDeep) + '">漫反射 I_d = ' + esc(fmtRgb(res.diffuse)) + '</text>';
        body += '<text x="' + (rx + rw / 2) + '" y="299" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.ink2 + '">' + (res.clamped ? '光线来自背面，直接截断为 0' : '各向同性散射 · 与视线 v 无关') + '</text>';
      }
    }

    body += footerBar(W, H, '核心原理：斜射时相同光束铺在更大面积 (A / cosθ) 上，单位面积照度按 cosθ 衰减', C.ink);
    return svgWrap(W, H, 'Lambert 漫反射几何示意图', body);
  }

  /* ---------- 5. 真实感雾气衰减曲线与颜色混合图 ---------- */
  function fogSVG(spec) {
    spec = spec || {};
    const mode = String(spec.mode || 'all').toLowerCase();
    const start = spec.start != null ? Number(spec.start) : 10;
    const end = spec.end != null ? Number(spec.end) : 50;
    const density = spec.density != null ? Number(spec.density) : 0.045;
    const maxD = spec.maxD != null ? Number(spec.maxD) : Math.max(end * 1.4, 70);
    const sampleD = spec.d != null ? Number(spec.d) : null;
    const cs = spec.surfaceColor != null ? spec.surfaceColor : [0.85, 0.36, 0.22];
    const cf = spec.fogColor != null ? spec.fogColor : [0.83, 0.89, 0.91];

    const W = 780, H = 408;
    const cx0 = 72, cy0 = 64, cw = 434, ch = 248;
    const sx = (d) => cx0 + (d / maxD) * cw;
    const sy = (f) => cy0 + ch - f * ch;

    let body = headerTitle(
      W,
      spec.title || '真实感雾化衰减模型（Linear / Exp / Exp2）与颜色混合',
      '线性 [' + fnum(start, 0) + ',' + fnum(end, 0) + '] · 密度 ρ=' + fnum(density, 3)
    );

    // 坐标图区
    body += '<rect x="' + cx0 + '" y="' + cy0 + '" width="' + cw + '" height="' + ch + '" rx="10" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
    for (let i = 0; i <= 4; i++) {
      const fVal = i * 0.25;
      const y = sy(fVal);
      body += '<line x1="' + cx0 + '" y1="' + y.toFixed(1) + '" x2="' + (cx0 + cw) + '" y2="' + y.toFixed(1) + '" stroke="' + C.lineSoft + '" stroke-dasharray="3 3"/>';
      body += '<text x="' + (cx0 - 10) + '" y="' + (y + 5).toFixed(1) + '" text-anchor="end" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.ink2 + '">' + fVal.toFixed(2) + '</text>';
    }
    const dStep = maxD <= 40 ? 10 : (maxD <= 80 ? 20 : Math.round(maxD / 4));
    for (let d = 0; d <= maxD + 0.01; d += dStep) {
      const x = sx(d);
      body += '<line x1="' + x.toFixed(1) + '" y1="' + cy0 + '" x2="' + x.toFixed(1) + '" y2="' + (cy0 + ch) + '" stroke="' + C.lineSoft + '" stroke-dasharray="3 3"/>';
      body += '<text x="' + x.toFixed(1) + '" y="' + (cy0 + ch + 22) + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.ink2 + '">' + fnum(d, 0) + '</text>';
    }
    body += '<text x="' + (cx0 + cw / 2) + '" y="' + (cy0 + ch + 44) + '" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.ink2 + '">片元深度 / 视距 d</text>';
    body += '<text x="24" y="' + (cy0 + ch / 2) + '" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.ink2 + '" transform="rotate(-90 24 ' + (cy0 + ch / 2) + ')">雾化因子 f</text>';

    const curves = [
      { id: 'linear', name: 'Linear 线性雾', color: C.indigo },
      { id: 'exp', name: 'Exp 指数雾', color: C.teal },
      { id: 'exp2', name: 'Exp2 平方指数', color: C.amber }
    ];
    const samplesN = 90;
    curves.forEach((cv) => {
      const pts = [];
      for (let i = 0; i <= samplesN; i++) {
        const d = (maxD * i) / samplesN;
        const fv = E.fogFactor(cv.id, d, { start: start, end: end, density: density });
        pts.push([sx(d), sy(fv)]);
      }
      const active = mode === 'all' || mode === cv.id;
      body += '<path d="' + polylinePath(pts) + '" fill="none" stroke="' + cv.color + '" stroke-width="' + (active ? 3.2 : 1.6) + '" opacity="' + (active ? '1' : '0.32') + '"/>';
    });

    // 若指定深度 d，画竖线与标记点
    const evalD = sampleD != null ? sampleD : Math.round((start + end) / 2);
    const activeMode = mode === 'all' ? 'linear' : mode;
    const blendRes = E.fog({ mode: activeMode, d: evalD, start: start, end: end, density: density, surfaceColor: cs, fogColor: cf });
    if (sampleD != null || mode !== 'all') {
      const dx = sx(Math.min(maxD, evalD));
      body += '<line x1="' + dx.toFixed(1) + '" y1="' + cy0 + '" x2="' + dx.toFixed(1) + '" y2="' + (cy0 + ch) + '" stroke="' + C.coral + '" stroke-width="1.8" stroke-dasharray="5 3"/>';
      body += '<text x="' + Math.min(cx0 + cw - 36, dx + 6).toFixed(1) + '" y="' + (cy0 + 18) + '" font-size="13" font-weight="800" fill="' + C.coralDeep + '">d=' + fnum(evalD, 1) + '</text>';
      const showModes = mode === 'all' ? curves : curves.filter((c) => c.id === mode);
      showModes.forEach((cv) => {
        const fv = E.fogFactor(cv.id, evalD, { start: start, end: end, density: density });
        body += '<circle cx="' + dx.toFixed(1) + '" cy="' + sy(fv).toFixed(1) + '" r="5" fill="' + cv.color + '" stroke="#fff" stroke-width="1.8"/>';
      });
    }

    // 右侧图例 + 颜色混合色块演示
    const rx = 524, rw = 236;
    body += '<rect x="' + rx + '" y="64" width="' + rw + '" height="128" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
    body += '<text x="' + (rx + 14) + '" y="90" font-size="14.5" font-weight="800" fill="' + C.ink + '">三种衰减函数</text>';
    const legItems = [
      { col: C.indigo, txt: 'Linear: (dmax−d)/(dmax−dmin)' },
      { col: C.teal, txt: 'Exp: exp(−ρ·d)' },
      { col: C.amber, txt: 'Exp2: exp(−(ρ·d)²)' }
    ];
    legItems.forEach((it, i) => {
      const ly = 118 + i * 28;
      body += '<line x1="' + (rx + 14) + '" y1="' + (ly - 5) + '" x2="' + (rx + 36) + '" y2="' + (ly - 5) + '" stroke="' + it.col + '" stroke-width="3.4"/>';
      body += '<text x="' + (rx + 44) + '" y="' + ly + '" font-size="13" font-weight="700" fill="' + C.ink2 + '">' + esc(it.txt) + '</text>';
    });

    // 颜色混合色块卡
    body += '<rect x="' + rx + '" y="204" width="' + rw + '" height="148" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
    body += '<text x="' + (rx + 14) + '" y="230" font-size="14.5" font-weight="800" fill="' + C.ink + '">深度 d=' + fnum(evalD, 1) + ' 颜色混合</text>';
    body += '<text x="' + (rx + 14) + '" y="252" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.tealDeep + '">f = ' + fnum(blendRes.factor, 3) + '（' + activeMode.toUpperCase() + '）</text>';

    const swY = 266;
    body += '<rect x="' + (rx + 14) + '" y="' + swY + '" width="58" height="36" rx="7" fill="' + rgbToCss(cs) + '" stroke="' + C.ink2 + '"/>';
    body += '<text x="' + (rx + 43) + '" y="' + (swY + 54) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.ink2 + '">物体 Cs</text>';
    body += '<text x="' + (rx + 84) + '" y="' + (swY + 23) + '" text-anchor="middle" font-size="15" font-weight="800" fill="' + C.muted + '">+</text>';
    body += '<rect x="' + (rx + 96) + '" y="' + swY + '" width="58" height="36" rx="7" fill="' + rgbToCss(cf) + '" stroke="' + C.ink2 + '"/>';
    body += '<text x="' + (rx + 125) + '" y="' + (swY + 54) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.ink2 + '">雾色 Cf</text>';
    body += '<text x="' + (rx + 165) + '" y="' + (swY + 23) + '" text-anchor="middle" font-size="15" font-weight="800" fill="' + C.muted + '">=</text>';
    body += '<rect x="' + (rx + 176) + '" y="' + swY + '" width="46" height="36" rx="7" fill="' + rgbToCss(blendRes.blended) + '" stroke="' + C.ink + '" stroke-width="1.6"/>';
    body += '<text x="' + (rx + 199) + '" y="' + (swY + 54) + '" text-anchor="middle" font-size="13" font-weight="800" fill="' + C.ink + '">结果 C</text>';

    body += footerBar(W, H, '最终像素颜色 C = f · Cs + (1 − f) · Cf · f = 1 无雾，f → 0 完全融入背景雾色 Cf', C.ink);
    return svgWrap(W, H, '真实感雾化衰减曲线与颜色混合图', body);
  }

  /* ---------- 6. B 样条曲线 / 基函数 / 局部控制参数化图 ---------- */
  function bsplineSVG(spec) {
    spec = spec || {};
    const mode = spec.mode || 'curve';
    const k = Math.max(2, Math.round(Number(spec.k) || 3));
    const deg = k - 1;
    const defaultPts = [[1, 1.2], [2.4, 4.4], [4.8, 4.6], [6.8, 1.4], [8.8, 3.8]];
    const ctrlPts = Array.isArray(spec.controlPoints) && spec.controlPoints.length >= k
      ? spec.controlPoints.map((p) => (Array.isArray(p) ? [Number(p[0]), Number(p[1])] : [Number(p.x), Number(p.y)]))
      : defaultPts;
    const knotType = spec.knotType || (mode === 'basis' ? 'uniform' : 'clamped');
    const knots = Array.isArray(spec.knots) && spec.knots.length >= ctrlPts.length + k
      ? spec.knots.map(Number)
      : E.bsplineKnots(ctrlPts.length, k, knotType, false);

    if (mode === 'basis') {
      const W = 780, H = 392;
      const cx0 = 66, cy0 = 64, cw = 674, ch = 228;
      const nFuncs = knots.length - k;
      const uMinAll = knots[0], uMaxAll = knots[knots.length - 1];
      const domMin = knots[k - 1], domMax = knots[nFuncs];
      const sx = (u) => cx0 + ((u - uMinAll) / (uMaxAll - uMinAll || 1)) * cw;
      const sy = (v) => cy0 + ch - v * ch;

      let body = headerTitle(
        W,
        spec.title || ('de Boor-Cox ' + k + ' 阶（' + deg + ' 次）B 样条基函数 N_{i,' + k + '}(u)'),
        '节点 U = [' + knots.map((v) => fnum(v, 1)).join(', ') + ']'
      );

      body += '<rect x="' + cx0 + '" y="' + cy0 + '" width="' + cw + '" height="' + ch + '" rx="10" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      // 高亮有效曲线定义域 [u_{k-1}, u_n]
      body += '<rect x="' + sx(domMin).toFixed(1) + '" y="' + cy0 + '" width="' + (sx(domMax) - sx(domMin)).toFixed(1) + '" height="' + ch + '" fill="' + C.tealSoft + '" opacity="0.42"/>';
      body += '<text x="' + ((sx(domMin) + sx(domMax)) / 2).toFixed(1) + '" y="' + (cy0 + 22) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">有效定义域 [' + fnum(domMin, 1) + ', ' + fnum(domMax, 1) + ']（Σ N = 1）</text>';

      // 水平刻度
      [0, 0.5, 1.0].forEach((v) => {
        const y = sy(v);
        body += '<line x1="' + cx0 + '" y1="' + y.toFixed(1) + '" x2="' + (cx0 + cw) + '" y2="' + y.toFixed(1) + '" stroke="' + C.lineSoft + '" stroke-dasharray="3 3"/>';
        body += '<text x="' + (cx0 - 10) + '" y="' + (y + 5).toFixed(1) + '" text-anchor="end" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.ink2 + '">' + v.toFixed(1) + '</text>';
      });

      // 去重节点竖线与横轴数字
      const uniqKnots = [...new Set(knots)];
      uniqKnots.forEach((kv) => {
        const x = sx(kv);
        body += '<line x1="' + x.toFixed(1) + '" y1="' + cy0 + '" x2="' + x.toFixed(1) + '" y2="' + (cy0 + ch) + '" stroke="' + C.line + '" stroke-dasharray="3 3"/>';
        body += '<text x="' + x.toFixed(1) + '" y="' + (cy0 + ch + 22) + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink2 + '">' + fnum(kv, 1) + '</text>';
      });

      // 绘制每一条基函数曲线
      const steps = 140;
      for (let i = 0; i < nFuncs; i++) {
        const col = PALETTE[i % PALETTE.length];
        const pts = [];
        let peakU = knots[i], peakV = -1;
        for (let s = 0; s <= steps; s++) {
          const u = uMinAll + ((uMaxAll - uMinAll) * s) / steps;
          const v = E.bsplineBasis(i, k, u, knots);
          pts.push([sx(u), sy(v)]);
          if (v > peakV) { peakV = v; peakU = u; }
        }
        body += '<path d="' + polylinePath(pts) + '" fill="none" stroke="' + col + '" stroke-width="2.8"/>';
        if (peakV > 0.08) {
          body += '<text x="' + sx(peakU).toFixed(1) + '" y="' + Math.max(cy0 + 38, sy(peakV) - 8).toFixed(1) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + col + '">N' + i + ',' + k + '</text>';
        }
      }

      if (spec.highlightU != null) {
        const hu = Number(spec.highlightU);
        const hx = sx(hu);
        body += '<line x1="' + hx.toFixed(1) + '" y1="' + cy0 + '" x2="' + hx.toFixed(1) + '" y2="' + (cy0 + ch) + '" stroke="' + C.coral + '" stroke-width="2" stroke-dasharray="5 3"/>';
        body += '<text x="' + (hx + 6).toFixed(1) + '" y="' + (cy0 + ch - 10) + '" font-size="13" font-weight="800" fill="' + C.coralDeep + '">u=' + fnum(hu, 2) + '</text>';
      }

      body += footerBar(W, H, '局部支撑性：每个 N_{i,' + k + '}(u) 仅在 [uᵢ, u_{i+' + k + '}) 内非零（跨 ' + k + ' 个区间） · 有效域内恒满足非负性与单位分解', C.ink);
      return svgWrap(W, H, 'B 样条基函数支撑区间图', body);
    }

    // mode === 'curve' 或 'compare'（亦支持 curve 模式传入非零 moveDelta 实时对比局部修改）
    const W = 780, H = 396;
    const curveRes = E.bsplineCurve(ctrlPts, k, knots, 90);
    let movedPts = null, movedRes = null;
    const moveIdx = Math.min(ctrlPts.length - 1, Math.max(0, spec.moveIndex != null ? Number(spec.moveIndex) : Math.floor(ctrlPts.length / 2)));
    const hasDelta = Array.isArray(spec.moveDelta) && (Math.abs(Number(spec.moveDelta[0]) || 0) > 1e-6 || Math.abs(Number(spec.moveDelta[1]) || 0) > 1e-6);
    const showCompare = mode === 'compare' || hasDelta;
    if (showCompare) {
      const delta = spec.moveDelta || [0, -1.8];
      movedPts = ctrlPts.map((p, i) => (i === moveIdx ? [p[0] + Number(delta[0] || 0), p[1] + Number(delta[1] || 0)] : p.slice()));
      movedRes = E.bsplineCurve(movedPts, k, knots, 90);
    }

    const allP = ctrlPts.concat(movedPts || []);
    const minX = Math.min(...allP.map((p) => p[0])) - 0.8;
    const maxX = Math.max(...allP.map((p) => p[0])) + 0.8;
    const minY = Math.min(...allP.map((p) => p[1])) - 0.9;
    const maxY = Math.max(...allP.map((p) => p[1])) + 0.9;

    const gx0 = 26, gy0 = 60, gw = 466, gh = 278;
    const sx = (x) => gx0 + ((x - minX) / (maxX - minX || 1)) * gw;
    const sy = (y) => gy0 + gh - ((y - minY) / (maxY - minY || 1)) * gh;

    const uid = nextUid('bs');
    let body = '<defs>' + markerDef(uid + 'Mv', C.coral, 8) + '</defs>';
    body += headerTitle(
      W,
      spec.title || (showCompare ? 'B 样条局部修改性（移动单个控制点 P' + moveIdx + '）' : (k + ' 阶（' + deg + ' 次）B 样条曲线与控制多边形')),
      '控制点数 ' + ctrlPts.length + ' · 节点数 ' + knots.length
    );

    body += '<rect x="' + gx0 + '" y="' + gy0 + '" width="' + gw + '" height="' + gh + '" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';

    // 控制多边形
    body += '<path d="' + polylinePath(ctrlPts.map((p) => [sx(p[0]), sy(p[1])])) + '" fill="none" stroke="' + C.muted + '" stroke-width="1.6" stroke-dasharray="6 4"/>';
    // 原曲线
    body += '<path d="' + polylinePath(curveRes.points.map((p) => [sx(p[0]), sy(p[1])])) + '" fill="none" stroke="' + C.teal + '" stroke-width="3.4"/>';

    const labelBoxes = [];
    if (movedRes && movedPts) {
      body += '<path d="' + polylinePath(movedPts.map((p) => [sx(p[0]), sy(p[1])])) + '" fill="none" stroke="' + C.coral + '" stroke-width="1.4" stroke-dasharray="4 4" opacity="0.65"/>';
      body += '<path d="' + polylinePath(movedRes.points.map((p) => [sx(p[0]), sy(p[1])])) + '" fill="none" stroke="' + C.coral + '" stroke-width="3.2" stroke-dasharray="8 4"/>';
      const pOld = ctrlPts[moveIdx], pNew = movedPts[moveIdx];
      const mDy = pNew[1] - pOld[1]; // 数据坐标向上为正 -> SVG 向上为负
      body += '<line x1="' + sx(pOld[0]).toFixed(1) + '" y1="' + sy(pOld[1]).toFixed(1) + '" x2="' + sx(pNew[0]).toFixed(1) + '" y2="' + sy(pNew[1]).toFixed(1) + '" stroke="' + C.coral + '" stroke-width="2" marker-end="url(#' + uid + 'Mv)"/>';
      body += '<circle cx="' + sx(pNew[0]).toFixed(1) + '" cy="' + sy(pNew[1]).toFixed(1) + '" r="5.5" fill="' + C.coral + '" stroke="#fff" stroke-width="1.6"/>';
      const mLx = Math.max(gx0 + 24, Math.min(gx0 + gw - 28, sx(pNew[0]) + 16));
      const mLy = Math.max(gy0 + 22, Math.min(gy0 + gh - 12, sy(pNew[1]) + (mDy >= 0 ? -10 : 20)));
      labelBoxes.push([mLx, mLy]);
      body += '<text x="' + mLx.toFixed(1) + '" y="' + mLy.toFixed(1) + '" font-size="13.5" font-weight="800" fill="' + C.coralDeep + '" paint-order="stroke" stroke="' + C.paper2 + '" stroke-width="4" stroke-linejoin="round">P' + moveIdx + '′</text>';
    }

    // 控制点标注（若该点发生移动，将原标注放到移动箭头的相反侧避免挤压）
    ctrlPts.forEach((p, i) => {
      const px = sx(p[0]), py = sy(p[1]);
      body += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="5" fill="' + (i === moveIdx && showCompare ? C.amber : C.indigo) + '" stroke="#fff" stroke-width="1.5"/>';
      let dyOff = py < gy0 + 36 ? 20 : -11;
      if (i === moveIdx && movedPts) {
        const mDy = movedPts[moveIdx][1] - p[1];
        dyOff = mDy >= 0 ? 22 : -13;
      }
      const ty = Math.max(gy0 + 20, Math.min(gy0 + gh - 10, py + dyOff));
      labelBoxes.push([px, ty]);
      body += '<text x="' + px.toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.indigo + '" paint-order="stroke" stroke="' + C.paper2 + '" stroke-width="4" stroke-linejoin="round">P' + i + '</text>';
    });

    // 高亮参数点 highlightU（自动挑选距离 P_i / P_i' 最远的空白象限放置 C(u) 标签）
    let hlSample = null;
    if (spec.highlightU != null) {
      const hu = Number(spec.highlightU);
      let hx = 0, hy = 0;
      const ws = [];
      for (let i = 0; i < ctrlPts.length; i++) {
        const w = E.bsplineBasis(i, k, hu, knots);
        ws.push(w);
        hx += w * ctrlPts[i][0];
        hy += w * ctrlPts[i][1];
      }
      hlSample = { u: hu, x: hx, y: hy, weights: ws };
      const hsx = sx(hx), hsy = sy(hy);
      body += '<circle cx="' + hsx.toFixed(1) + '" cy="' + hsy.toFixed(1) + '" r="6" fill="' + C.amber + '" stroke="' + C.ink + '" stroke-width="1.8"/>';
      const cands = [
        [hsx - 42, hsy - 16],
        [hsx + 42, hsy - 16],
        [hsx - 42, hsy + 24],
        [hsx + 42, hsy + 24],
        [hsx, hsy - 20],
        [hsx, hsy + 26]
      ];
      let best = cands[0], bestScore = -1e9;
      for (const [cx, cy] of cands) {
        const clx = Math.max(gx0 + 44, Math.min(gx0 + gw - 44, cx));
        const cly = Math.max(gy0 + 22, Math.min(gy0 + gh - 12, cy));
        let minD = 999;
        for (const lb of labelBoxes) {
          const d = Math.hypot(clx - lb[0], cly - lb[1]);
          if (d < minD) minD = d;
        }
        const score = minD - (Math.abs(clx - cx) + Math.abs(cly - cy));
        if (score > bestScore) { bestScore = score; best = [clx, cly]; }
      }
      body += '<text x="' + best[0].toFixed(1) + '" y="' + best[1].toFixed(1) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.amberDeep + '" paint-order="stroke" stroke="' + C.paper2 + '" stroke-width="4.5" stroke-linejoin="round">C(' + fnum(hu, 2) + ')</text>';
    }

    // 右侧说明栏
    const rx = 508, rw = 252;
    body += '<rect x="' + rx + '" y="60" width="' + rw + '" height="278" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
    body += '<text x="' + (rx + 14) + '" y="88" font-size="15" font-weight="800" fill="' + C.ink + '">曲线参数与性质</text>';
    const isClamped = knots[0] === knots[k - 1] && knots[knots.length - 1] === knots[knots.length - k];
    const infoLines = [
      '阶数 k = ' + k + '（次数 p = ' + deg + '）',
      '类型：' + (isClamped ? '准均匀（插值首尾端点）' : '均匀（两端不插值端点）'),
      '定义域：u ∈ [' + fnum(curveRes.domain[0], 1) + ', ' + fnum(curveRes.domain[1], 1) + ']',
      '节点：[' + knots.map((v) => fnum(v, 0)).join(',') + ']'
    ];
    infoLines.forEach((ln, idx) => {
      body += '<text x="' + (rx + 14) + '" y="' + (118 + idx * 28) + '" font-size="13.5" font-weight="600" fill="' + C.ink2 + '">' + esc(ln) + '</text>';
    });
    if (hlSample) {
      body += '<rect x="' + (rx + 12) + '" y="232" width="' + (rw - 24) + '" height="92" rx="9" fill="' + C.amberSoft + '" stroke="' + C.amber + '"/>';
      body += '<text x="' + (rx + 22) + '" y="256" font-size="13.5" font-weight="800" fill="' + C.amberDeep + '">取样点 u = ' + fnum(hlSample.u, 2) + '</text>';
      body += '<text x="' + (rx + 22) + '" y="280" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink + '">C(u)=(' + fnum(hlSample.x, 2) + ', ' + fnum(hlSample.y, 2) + ')</text>';
      body += '<text x="' + (rx + 22) + '" y="304" font-size="13" fill="' + C.ink2 + '">权重和 = ' + fnum(hlSample.weights.reduce((a, b) => a + b, 0), 2) + '</text>';
    } else {
      body += '<rect x="' + (rx + 12) + '" y="238" width="' + (rw - 24) + '" height="84" rx="9" fill="' + C.tealSoft + '"/>';
      body += '<text x="' + (rx + 22) + '" y="264" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">核心几何性质</text>';
      body += '<text x="' + (rx + 22) + '" y="288" font-size="13" fill="' + C.ink2 + '">• 强凸包性（落在相邻 k 点内）</text>';
      body += '<text x="' + (rx + 22) + '" y="310" font-size="13" fill="' + C.ink2 + '">• 局部支撑（最多改 k 段）</text>';
    }

    body += footerBar(W, H, '墨青实线 = B 样条曲线 · 虚线折线 = 控制多边形 · 阶数 k 与控制点数 n+1 解耦', C.ink);
    return svgWrap(W, H, 'B 样条曲线示意图', body);
  }

  /* =====================================================================
     二、21 张高频考点概念与原理解析图解
     ===================================================================== */
  const CONCEPT_IDS = [
    'pipeline-overview', 'vertex-primitives',
    'transform-spaces', 'projection-compare',
    'fill-parity', 'fill-winding', 'polygon-winding', 'scanline-aet',
    'clip-liang-barsky', 'clip-sutherland-hodgman',
    'triangle-meshes', 'mesh-topology', 'csg-tree',
    'lambert-cosine', 'shading-compare', 'fog-curves', 'realism-shadow-alpha',
    'bspline-basis', 'bspline-local-control', 'bspline-knots', 'bspline-surface'
  ];

  function conceptSVG(spec) {
    const id = typeof spec === 'string' ? spec : (spec && spec.id) || 'pipeline-overview';
    const W = 780;

    /* 1. 渲染管线总流程图 */
    if (id === 'pipeline-overview') {
      const H = 360;
      const uid = nextUid('pl');
      let b = '<defs>' + markerDef(uid + 'A', C.ink2, 8) + markerDef(uid + 'T', C.teal, 8) + '</defs>';
      b += headerTitle(W, '现代可编程图形渲染管线总流程（必考核心）', '从 3D 顶点到 2D 屏幕像素');

      const stages = [
        { x: 20, col: C.indigo, soft: C.indigoSoft, num: '①', name: '顶点处理', sub: 'Vertex Shader', l1: 'MVP 坐标变换', l2: '顶点法线/光照' },
        { x: 170, col: C.teal, soft: C.tealSoft, num: '②', name: '图元装配与裁剪', sub: 'Clip & Cull', l1: '组三角形 + 裁剪', l2: '透视除法/视口' },
        { x: 320, col: C.amber, soft: C.amberSoft, num: '③', name: '光栅化', sub: 'Rasterization', l1: '离散采样成片元', l2: '属性重心插值' },
        { x: 470, col: C.coral, soft: C.coralSoft, num: '④', name: '片元处理', sub: 'Fragment Shader', l1: '纹理采样 + 光照', l2: '雾化与着色计算' },
        { x: 620, col: C.purple, soft: C.purpleSoft, num: '⑤', name: '逐片元测试', sub: 'Framebuffer', l1: '深度(Z)/模板测试', l2: 'Alpha混合写帧缓冲' }
      ];
      stages.forEach((st, idx) => {
        b += '<rect x="' + st.x + '" y="62" width="136" height="128" rx="12" fill="' + st.soft + '" stroke="' + st.col + '" stroke-width="1.8"/>';
        b += '<rect x="' + (st.x + 8) + '" y="70" width="120" height="28" rx="7" fill="' + st.col + '"/>';
        b += '<text x="' + (st.x + 68) + '" y="89" text-anchor="middle" font-size="13.5" font-weight="800" fill="#fff">' + st.num + ' ' + st.name + '</text>';
        b += '<text x="' + (st.x + 68) + '" y="116" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + st.col + '">' + st.sub + '</text>';
        b += '<text x="' + (st.x + 68) + '" y="144" text-anchor="middle" font-size="13" font-weight="600" fill="' + C.ink + '">' + st.l1 + '</text>';
        b += '<text x="' + (st.x + 68) + '" y="168" text-anchor="middle" font-size="13" font-weight="600" fill="' + C.ink2 + '">' + st.l2 + '</text>';
        if (idx < stages.length - 1) {
          const ax = st.x + 136;
          b += '<line x1="' + (ax + 1) + '" y1="126" x2="' + (ax + 13) + '" y2="126" stroke="' + C.ink2 + '" stroke-width="2.2" marker-end="url(#' + uid + 'A)"/>';
        }
      });

      // 下方坐标空间流转链（独立标题行，与箭头上方变换符留足 22px 间距）
      b += '<rect x="20" y="206" width="740" height="96" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="34" y="229" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">坐标空间流转链（从模型局部坐标到屏幕像素坐标）</text>';
      const spaces = ['局部空间', '世界空间', '观察空间', '裁剪空间', 'NDC', '屏幕空间'];
      const ops = ['M', 'V', 'P', '÷w', '视口'];
      const sxArr = [32, 154, 276, 398, 520, 628];
      const swArr = [92, 92, 92, 92, 78, 118];
      spaces.forEach((sp, idx) => {
        b += '<rect x="' + sxArr[idx] + '" y="260" width="' + swArr[idx] + '" height="32" rx="8" fill="' + (idx === 3 ? C.amberSoft : C.paper) + '" stroke="' + (idx === 3 ? C.amber : C.teal) + '" stroke-width="1.4"/>';
        b += '<text x="' + (sxArr[idx] + swArr[idx] / 2) + '" y="281" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.ink + '">' + sp + '</text>';
        if (idx < ops.length) {
          const x1 = sxArr[idx] + swArr[idx] + 2;
          const x2 = sxArr[idx + 1] - 3;
          b += '<line x1="' + x1 + '" y1="276" x2="' + x2 + '" y2="276" stroke="' + C.teal + '" stroke-width="1.8" marker-end="url(#' + uid + 'T)"/>';
          b += '<text x="' + ((x1 + x2) / 2).toFixed(1) + '" y="253" text-anchor="middle" font-size="13" font-weight="800" fill="' + C.amberDeep + '">' + ops[idx] + '</text>';
        }
      });

      b += footerBar(W, H, '核心区分：顶点着色器与片元着色器可编程 · 图元装配 / 裁剪 / 光栅化 / 深度测试为硬件固定功能', C.ink);
      return svgWrap(W, H, '图形渲染管线总流程图', b);
    }

    /* 2. 顶点图元装配模式图 */
    if (id === 'vertex-primitives') {
      const H = 374;
      let b = headerTitle(W, '顶点图元装配（Primitive Assembly）六大模式', '相同顶点序列 V₀~V₅ 对应不同几何图元');
      const cards = [
        { x: 20, y: 60, name: 'POINTS 点集', note: '6 个独立像素点', mode: 'points' },
        { x: 272, y: 60, name: 'LINES 独立线段', note: '(0,1) (2,3) (4,5)', mode: 'lines' },
        { x: 524, y: 60, name: 'LINE_STRIP 折线', note: '首尾相连 5 条边', mode: 'lstrip' },
        { x: 20, y: 200, name: 'TRIANGLES 独立三角形', note: '(0,1,2) 与 (3,4,5)', mode: 'tris' },
        { x: 272, y: 200, name: 'TRIANGLE_STRIP 带', note: '共享边：4 个三角形', mode: 'tstrip' },
        { x: 524, y: 200, name: 'TRIANGLE_FAN 扇', note: '共享中心 V₀：4 面', mode: 'tfan' }
      ];
      cards.forEach((cd) => {
        b += '<rect x="' + cd.x + '" y="' + cd.y + '" width="236" height="126" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
        b += '<text x="' + (cd.x + 14) + '" y="' + (cd.y + 24) + '" font-size="14" font-weight="800" fill="' + C.ink + '">' + cd.name + '</text>';
        b += '<text x="' + (cd.x + 14) + '" y="' + (cd.y + 114) + '" font-size="13" font-weight="600" fill="' + C.muted + '">' + cd.note + '</text>';

        const pts = cd.mode === 'tfan'
          ? [[36, 86], [54, 46], [108, 42], [164, 52], [202, 76], [176, 94]]
          : [[30, 88], [62, 46], [102, 88], [134, 46], [174, 88], [206, 46]];
        const P = pts.map(([px, py]) => [cd.x + px, cd.y + py]);

        if (cd.mode === 'lines') {
          [[0, 1], [2, 3], [4, 5]].forEach(([i, j]) => {
            b += '<line x1="' + P[i][0] + '" y1="' + P[i][1] + '" x2="' + P[j][0] + '" y2="' + P[j][1] + '" stroke="' + C.indigo + '" stroke-width="2.6"/>';
          });
        } else if (cd.mode === 'lstrip') {
          b += '<path d="' + polylinePath(P) + '" fill="none" stroke="' + C.teal + '" stroke-width="2.6"/>';
        } else if (cd.mode === 'tris') {
          [[0, 1, 2], [3, 4, 5]].forEach(([i, j, k], ti) => {
            b += '<polygon points="' + P[i] + ' ' + P[j] + ' ' + P[k] + '" fill="' + (ti ? C.amberSoft : C.tealSoft) + '" stroke="' + (ti ? C.amber : C.teal) + '" stroke-width="2"/>';
          });
        } else if (cd.mode === 'tstrip') {
          [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]].forEach(([i, j, k], ti) => {
            b += '<polygon points="' + P[i] + ' ' + P[j] + ' ' + P[k] + '" fill="' + (ti % 2 ? C.indigoSoft : C.tealSoft) + '" fill-opacity="0.75" stroke="' + C.teal + '" stroke-width="1.8"/>';
          });
        } else if (cd.mode === 'tfan') {
          [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]].forEach(([i, j, k], ti) => {
            b += '<polygon points="' + P[i] + ' ' + P[j] + ' ' + P[k] + '" fill="' + (ti % 2 ? C.coralSoft : C.amberSoft) + '" fill-opacity="0.75" stroke="' + C.coral + '" stroke-width="1.8"/>';
          });
        }

        P.forEach(([px, py], i) => {
          b += '<circle cx="' + px + '" cy="' + py + '" r="4.5" fill="' + (i === 0 && cd.mode === 'tfan' ? C.coral : C.ink) + '"/>';
          const ly = py > cd.y + 70 ? py + 15 : py - 8;
          b += '<text x="' + px + '" y="' + ly + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink2 + '">' + i + '</text>';
        });
      });
      b += footerBar(W, H, 'N 个三角形所需顶点数：独立三角形 3N · 三角形带 Strip 与三角形扇 Fan 均只需 N + 2', C.ink);
      return svgWrap(W, H, '顶点图元装配模式示意图', b);
    }

    /* 3. 坐标变换与相机 UVN 观察系 */
    if (id === 'transform-spaces') {
      const H = 374;
      const uid = nextUid('ts');
      let b = '<defs>' + markerDef(uid + 'A', C.teal, 8) + markerDef(uid + 'U', C.coral, 8) + markerDef(uid + 'V', C.green, 8) + markerDef(uid + 'N', C.indigo, 8) + '</defs>';
      b += headerTitle(W, '绕任意定点复合变换与相机 UVN 观察坐标系', '模型变换 M 与观察变换 V 核心构造');

      // 左栏：绕任意定点旋转三步法
      b += '<rect x="20" y="60" width="362" height="256" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="36" y="88" font-size="15" font-weight="800" fill="' + C.ink + '">① 绕定点 P(x₀,y₀) 旋转三步法</text>';
      b += '<text x="36" y="112" font-size="13.5" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.tealDeep + '">M = T(x₀,y₀) · R(θ) · T(-x₀,-y₀)</text>';

      const boxes = [
        { x: 36, title: 'Step 1 平移', desc: 'T(-x₀,-y₀)', sub: '定点移至原点', col: C.indigo, soft: C.indigoSoft },
        { x: 148, title: 'Step 2 旋转', desc: 'R(θ)', sub: '绕原点转 θ 角', col: C.amber, soft: C.amberSoft },
        { x: 260, title: 'Step 3 移回', desc: 'T(x₀,y₀)', sub: '定点送回原处', col: C.teal, soft: C.tealSoft }
      ];
      boxes.forEach((bx, i) => {
        b += '<rect x="' + bx.x + '" y="132" width="102" height="106" rx="10" fill="' + bx.soft + '" stroke="' + bx.col + '" stroke-width="1.6"/>';
        b += '<text x="' + (bx.x + 51) + '" y="158" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + bx.col + '">' + bx.title + '</text>';
        b += '<text x="' + (bx.x + 51) + '" y="186" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink + '">' + bx.desc + '</text>';
        b += '<text x="' + (bx.x + 51) + '" y="216" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">' + bx.sub + '</text>';
        if (i < 2) {
          b += '<line x1="' + (bx.x + 102) + '" y1="185" x2="' + (bx.x + 111) + '" y2="185" stroke="' + C.teal + '" stroke-width="2" marker-end="url(#' + uid + 'A)"/>';
        }
      });
      b += '<rect x="36" y="254" width="330" height="46" rx="8" fill="' + C.paper + '" stroke="' + C.line + '"/>';
      b += '<text x="201" y="274" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.coralDeep + '">右乘顺序口诀：先发生的矩阵写在最右边！</text>';
      b += '<text x="201" y="294" text-anchor="middle" font-size="13" fill="' + C.muted + '">3D 绕任意轴同理（5 步：平移→对准轴→旋转→逆对准→移回）</text>';

      // 右栏：相机 UVN 观察坐标系
      b += '<rect x="398" y="60" width="362" height="256" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="414" y="88" font-size="15" font-weight="800" fill="' + C.ink + '">② 相机 UVN 观察坐标系（LookAt）</text>';

      const ex = 550, ey = 216;
      // 视点 Eye 与目标 Center
      b += '<circle cx="' + ex + '" cy="' + ey + '" r="6" fill="' + C.ink + '"/>';
      b += '<text x="' + (ex - 10) + '" y="' + (ey + 22) + '" text-anchor="end" font-size="13.5" font-weight="800" fill="' + C.ink + '">Eye (e)</text>';
      b += '<line x1="' + ex + '" y1="' + ey + '" x2="444" y2="174" stroke="' + C.muted + '" stroke-width="1.8" stroke-dasharray="5 3"/>';
      b += '<circle cx="444" cy="174" r="5" fill="' + C.amber + '" stroke="' + C.ink + '"/>';
      b += '<text x="444" y="158" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.amberDeep + '">Center (c)</text>';
      b += '<text x="480" y="206" font-size="13" font-weight="700" fill="' + C.muted + '">视线 -n</text>';

      // 三正交基向量 u, v, n
      b += '<line x1="' + ex + '" y1="' + ey + '" x2="648" y2="256" stroke="' + C.indigo + '" stroke-width="3" marker-end="url(#' + uid + 'N)"/>';
      b += '<text x="654" y="264" font-size="14" font-weight="800" fill="' + C.indigo + '">+n (视反方向)</text>';

      b += '<line x1="' + ex + '" y1="' + ey + '" x2="' + ex + '" y2="122" stroke="' + C.green + '" stroke-width="3" marker-end="url(#' + uid + 'V)"/>';
      b += '<text x="' + (ex + 10) + '" y="132" font-size="14" font-weight="800" fill="' + C.green + '">+v = n × u (上)</text>';

      b += '<line x1="' + ex + '" y1="' + ey + '" x2="644" y2="180" stroke="' + C.coral + '" stroke-width="3" marker-end="url(#' + uid + 'U)"/>';
      b += '<text x="650" y="182" font-size="14" font-weight="800" fill="' + C.coralDeep + '">+u = up × n (右)</text>';

      b += '<rect x="414" y="276" width="330" height="28" rx="7" fill="' + C.indigoSoft + '"/>';
      b += '<text x="579" y="295" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.indigo + '">观察矩阵 V = R_uvn · T(-e)（正交旋转逆 = 转置）</text>';

      b += footerBar(W, H, 'OpenGL 右手观察系：相机位于原点且沿 -z 方向观察，u/v/n 构成标准正交基', C.ink);
      return svgWrap(W, H, '坐标变换与相机 UVN 观察系示意图', b);
    }

    /* 4. 正交投影 vs 透视投影对比图 */
    if (id === 'projection-compare') {
      const H = 382;
      const uid = nextUid('pr');
      let b = '<defs>' + markerDef(uid + 'B', C.indigo, 8) + markerDef(uid + 'T', C.teal, 8) + '</defs>';
      b += headerTitle(W, '正交投影（长方体）vs 透视投影（平截头体）对比', '投影空间变换与透视除法');

      // 左：正交投影
      b += '<rect x="20" y="58" width="362" height="266" rx="12" fill="' + C.indigoSoft + '" fill-opacity="0.45" stroke="' + C.indigo + '" stroke-width="1.6"/>';
      b += '<text x="201" y="86" text-anchor="middle" font-size="15.5" font-weight="800" fill="' + C.indigo + '">正交投影 (Orthographic)</text>';
      // 平行投射线 + 视景长方体
      [126, 166, 206].forEach((ry) => {
        b += '<line x1="48" y1="' + ry + '" x2="96" y2="' + ry + '" stroke="' + C.indigo + '" stroke-width="1.8" marker-end="url(#' + uid + 'B)"/>';
      });
      b += '<polygon points="106,118 240,118 274,98 140,98" fill="' + C.paper + '" fill-opacity="0.7" stroke="' + C.indigo + '" stroke-width="1.6"/>';
      b += '<rect x="106" y="118" width="134" height="106" fill="' + C.indigoSoft + '" fill-opacity="0.65" stroke="' + C.indigo + '" stroke-width="2"/>';
      b += '<polygon points="240,118 274,98 274,204 240,224" fill="' + C.paper2 + '" fill-opacity="0.75" stroke="' + C.indigo + '" stroke-width="1.6"/>';
      // 两个等高物体（近、远一样大）
      b += '<rect x="140" y="152" width="16" height="48" rx="3" fill="' + C.teal + '"/>';
      b += '<rect x="206" y="152" width="16" height="48" rx="3" fill="' + C.coral + '"/>';
      b += '<text x="122" y="244" font-size="13" font-weight="700" fill="' + C.indigo + '">z = -n</text>';
      b += '<text x="234" y="244" font-size="13" font-weight="700" fill="' + C.indigo + '">z = -f</text>';
      b += '<text x="201" y="274" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.ink + '">平行投射 · w_c = 1 · 无近大远小</text>';
      b += '<text x="201" y="298" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">仅平移 + 缩放至 NDC [-1,1]³ · 保持平行与尺寸</text>';

      // 右：透视投影
      b += '<rect x="398" y="58" width="362" height="266" rx="12" fill="' + C.amberSoft + '" fill-opacity="0.5" stroke="' + C.amber + '" stroke-width="1.6"/>';
      b += '<text x="579" y="86" text-anchor="middle" font-size="15.5" font-weight="800" fill="' + C.amberDeep + '">透视投影 (Perspective)</text>';
      // 视点 Eye + 汇聚射线 + 平截头体 Frustum
      const eyeX = 432, eyeY = 172;
      b += '<circle cx="' + eyeX + '" cy="' + eyeY + '" r="6" fill="' + C.coral + '"/>';
      b += '<text x="' + eyeX + '" y="' + (eyeY + 24) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.coralDeep + '">Eye</text>';
      b += '<line x1="' + eyeX + '" y1="' + eyeY + '" x2="722" y2="104" stroke="' + C.amber + '" stroke-width="1.6" stroke-dasharray="5 3"/>';
      b += '<line x1="' + eyeX + '" y1="' + eyeY + '" x2="722" y2="240" stroke="' + C.amber + '" stroke-width="1.6" stroke-dasharray="5 3"/>';
      // 平截头体轮廓
      b += '<polygon points="512,153 702,108 702,236 512,191" fill="' + C.paper + '" fill-opacity="0.72" stroke="' + C.amberDeep + '" stroke-width="2.2"/>';
      b += '<line x1="512" y1="153" x2="512" y2="191" stroke="' + C.teal + '" stroke-width="3.2"/>';
      b += '<line x1="702" y1="108" x2="702" y2="236" stroke="' + C.coral + '" stroke-width="2.6"/>';
      // 物体近大远小示意
      b += '<rect x="540" y="158" width="14" height="28" rx="3" fill="' + C.teal + '"/>';
      b += '<rect x="646" y="158" width="14" height="28" rx="3" fill="' + C.coral + '"/>';
      b += '<text x="512" y="216" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.tealDeep + '">近面 -n</text>';
      b += '<text x="702" y="254" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.coralDeep + '">远面 -f</text>';
      b += '<text x="579" y="276" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.ink + '">透视除法 ÷w_c (w_c = -z) → 近大远小</text>';
      b += '<text x="579" y="300" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">深度 z_ndc 呈 1/z 非线性（近处精度高、远处低）</text>';

      b += footerBar(W, H, '关键步骤：透视矩阵先保留 w_c = -z_view，先在齐次裁剪空间裁剪，再除以 w_c 进入 NDC', C.ink);
      return svgWrap(W, H, '正交投影与透视投影对比图', b);
    }

    /* 5. 多边形填充：奇偶规则（取反）与顶点特例 */
    if (id === 'fill-parity') {
      const H = 374;
      let b = headerTitle(W, '多边形填充：奇偶规则（状态取反）与顶点奇偶特例', '扫描线每遇边交点，内外标志 0 ↔ 1 取反');

      // 左：扫描线奇偶取反
      b += '<rect x="20" y="58" width="388" height="258" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="36" y="86" font-size="15" font-weight="800" fill="' + C.ink + '">① 扫描线交点配对与取反 (Toggle)</text>';
      // 凹多边形（M 形）
      const polyPts = '64,274 64,126 176,126 214,202 252,126 364,126 364,274';
      b += '<polygon points="' + polyPts + '" fill="' + C.tealSoft + '" fill-opacity="0.6" stroke="' + C.teal + '" stroke-width="2.4"/>';
      const sy = 166;
      b += '<line x1="36" y1="' + sy + '" x2="394" y2="' + sy + '" stroke="' + C.coral + '" stroke-width="2" stroke-dasharray="6 4"/>';
      // 高亮扫描线内部填充段
      b += '<line x1="64" y1="' + sy + '" x2="196" y2="' + sy + '" stroke="' + C.teal + '" stroke-width="6" stroke-linecap="round"/>';
      b += '<line x1="232" y1="' + sy + '" x2="364" y2="' + sy + '" stroke="' + C.teal + '" stroke-width="6" stroke-linecap="round"/>';
      const xs = [64, 196, 232, 364];
      xs.forEach((x, idx) => {
        b += '<circle cx="' + x + '" cy="' + sy + '" r="5.5" fill="' + C.amber + '" stroke="' + C.ink + '" stroke-width="1.5"/>';
        b += '<text x="' + x + '" y="' + (sy - 14) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.coralDeep + '">' + (idx + 1) + '</text>';
      });
      b += '<text x="130" y="' + (sy + 24) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">奇→内(填)</text>';
      b += '<text x="214" y="' + (sy + 24) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.muted + '">偶→外</text>';
      b += '<text x="298" y="' + (sy + 24) + '" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">奇→内(填)</text>';
      b += '<text x="214" y="298" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.ink2 + '">区间 [1,2] 与 [3,4] 着色，区间 [2,3] 跳过</text>';

      // 右上：顶点异侧
      b += '<rect x="424" y="58" width="336" height="122" rx="12" fill="' + C.tealSoft + '" fill-opacity="0.45" stroke="' + C.teal + '"/>';
      b += '<text x="440" y="84" font-size="14.5" font-weight="800" fill="' + C.tealDeep + '">② 特例 A：两邻边在扫描线异侧</text>';
      b += '<polyline points="462,158 506,126 474,94" fill="none" stroke="' + C.ink + '" stroke-width="2.6"/>';
      b += '<line x1="444" y1="126" x2="544" y2="126" stroke="' + C.coral + '" stroke-width="2" stroke-dasharray="5 3"/>';
      b += '<circle cx="506" cy="126" r="5" fill="' + C.amber + '" stroke="' + C.ink + '"/>';
      b += '<text x="562" y="118" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">计 1 个交点（取反 1 次）</text>';
      b += '<text x="562" y="144" font-size="13" fill="' + C.ink2 + '">做法：上边缩短 y_max - 1</text>';
      b += '<text x="562" y="166" font-size="13" fill="' + C.ink2 + '">保证穿过边界正确翻面</text>';

      // 右下：顶点同侧
      b += '<rect x="424" y="194" width="336" height="122" rx="12" fill="' + C.amberSoft + '" fill-opacity="0.55" stroke="' + C.amber + '"/>';
      b += '<text x="440" y="220" font-size="14.5" font-weight="800" fill="' + C.amberDeep + '">③ 特例 B：两邻边在扫描线同侧</text>';
      b += '<polyline points="454,240 494,274 534,240" fill="none" stroke="' + C.ink + '" stroke-width="2.6"/>';
      b += '<line x1="444" y1="274" x2="544" y2="274" stroke="' + C.coral + '" stroke-width="2" stroke-dasharray="5 3"/>';
      b += '<circle cx="494" cy="274" r="5" fill="' + C.coral + '" stroke="' + C.ink + '"/>';
      b += '<text x="562" y="254" font-size="13.5" font-weight="800" fill="' + C.amberDeep + '">计 2 个或 0 个（取反两次=不变）</text>';
      b += '<text x="562" y="280" font-size="13" fill="' + C.ink2 + '">局部极值顶点：扫描线只“擦过”</text>';
      b += '<text x="562" y="302" font-size="13" fill="' + C.ink2 + '">不改变扫描线内外状态</text>';

      b += footerBar(W, H, '口诀：异侧算 1 个（状态取反），同侧算 0 或 2 个（状态不变）；水平边直接忽略不计交点', C.ink);
      return svgWrap(W, H, '多边形填充奇偶规则与顶点特例图', b);
    }

    /* 6. 多边形填充：非零环绕数 (+1/-1) 与五角星对比 */
    if (id === 'fill-winding') {
      const H = 376;
      const uid = nextUid('fw');
      let b = '<defs>' + markerDef(uid + 'Up', C.teal, 8) + markerDef(uid + 'Dn', C.coral, 8) + markerDef(uid + 'Ray', C.indigo, 8) + '</defs>';
      b += headerTitle(W, '非零环绕数规则（+1 / -1 取正取负）与五角星对比', '解决自交多边形中心区域的填充差异');

      // 左栏：有向边 +1 / -1 规则
      b += '<rect x="20" y="58" width="276" height="260" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="36" y="86" font-size="14.5" font-weight="800" fill="' + C.ink + '">① 有向边跨过射线取正/取负</text>';
      b += '<line x1="38" y1="186" x2="274" y2="186" stroke="' + C.indigo + '" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#' + uid + 'Ray)"/>';
      b += '<text x="272" y="176" text-anchor="end" font-size="13" font-weight="700" fill="' + C.indigo + '">向右射线</text>';
      // 向上边 (+1)
      b += '<line x1="104" y1="242" x2="104" y2="124" stroke="' + C.teal + '" stroke-width="3.2" marker-end="url(#' + uid + 'Up)"/>';
      b += '<rect x="64" y="198" width="80" height="26" rx="6" fill="' + C.tealSoft + '"/>';
      b += '<text x="104" y="216" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.tealDeep + '">向上 +1</text>';
      // 向下边 (-1)
      b += '<line x1="204" y1="124" x2="204" y2="242" stroke="' + C.coral + '" stroke-width="3.2" marker-end="url(#' + uid + 'Dn)"/>';
      b += '<rect x="164" y="198" width="80" height="26" rx="6" fill="' + C.coralSoft + '"/>';
      b += '<text x="204" y="216" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.coralDeep + '">向下 -1</text>';
      b += '<text x="158" y="274" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.ink + '">W = Σ(+1 / -1)</text>';
      b += '<text x="158" y="298" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.tealDeep + '">W ≠ 0 填色 · W = 0 外部</text>';

      // 生成标准正五角星顶点
      function starPath(cx, cy, R) {
        const order = [0, 2, 4, 1, 3];
        const pts = order.map((idx) => {
          const ang = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
          return [cx + Math.cos(ang) * R, cy + Math.sin(ang) * R];
        });
        return pts.map((p, i) => (i === 0 ? 'M ' : 'L ') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + ' Z';
      }

      // 中栏：奇偶规则五角星（中空）
      b += '<rect x="312" y="58" width="216" height="260" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="420" y="86" text-anchor="middle" font-size="14.5" font-weight="800" fill="' + C.indigo + '">② 奇偶规则 (Even-Odd)</text>';
      b += '<path d="' + starPath(420, 182, 74) + '" fill="' + C.indigoSoft + '" fill-rule="evenodd" stroke="' + C.indigo + '" stroke-width="2.4"/>';
      b += '<circle cx="420" cy="182" r="4" fill="' + C.coral + '"/>';
      b += '<text x="420" y="280" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.coralDeep + '">中心交点数 = 2（偶数）</text>';
      b += '<text x="420" y="302" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">中心五边形中空不填</text>';

      // 右栏：非零环绕数五角星（实心）
      b += '<rect x="544" y="58" width="216" height="260" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="652" y="86" text-anchor="middle" font-size="14.5" font-weight="800" fill="' + C.tealDeep + '">③ 非零环绕数 (Non-Zero)</text>';
      b += '<path d="' + starPath(652, 182, 74) + '" fill="' + C.tealSoft + '" fill-rule="nonzero" stroke="' + C.teal + '" stroke-width="2.4"/>';
      b += '<circle cx="652" cy="182" r="4" fill="' + C.tealDeep + '"/>';
      b += '<text x="652" y="280" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">中心环绕数 W = +2 ≠ 0</text>';
      b += '<text x="652" y="302" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">中心五边形实心填充</text>';

      b += footerBar(W, H, '两者对简单无自交多边形完全一致；面对自交或带孔洞多边形时，非零环绕数依靠边方向 +1/-1 精确区分', C.ink);
      return svgWrap(W, H, '非零环绕数规则与奇偶规则五角星对比图', b);
    }

    /* 7. 多边形正反面判定 CCW / CW */
    if (id === 'polygon-winding') {
      const H = 356;
      const uid = nextUid('pw');
      let b = '<defs>' + markerDef(uid + 'T', C.teal, 8) + markerDef(uid + 'C', C.coral, 8) + '</defs>';
      b += headerTitle(W, '多边形正反面判定（CCW / CW 右手定则与背面剔除）', 'n = (V₁ - V₀) × (V₂ - V₀)');

      // 左：CCW 正面
      b += '<rect x="20" y="58" width="362" height="240" rx="12" fill="' + C.tealSoft + '" fill-opacity="0.48" stroke="' + C.teal + '" stroke-width="1.8"/>';
      b += '<text x="201" y="86" text-anchor="middle" font-size="15.5" font-weight="800" fill="' + C.tealDeep + '">逆时针 CCW → 正面 (Front-Facing)</text>';
      b += '<polygon points="201,108 112,220 290,220" fill="' + C.paper + '" stroke="' + C.teal + '" stroke-width="2.6"/>';
      // 逆时针方向箭头
      b += '<path d="M 180 176 A 24 24 0 1 0 222 176" fill="none" stroke="' + C.teal + '" stroke-width="2.4" marker-end="url(#' + uid + 'T)"/>';
      b += '<circle cx="201" cy="180" r="10" fill="' + C.teal + '"/><circle cx="201" cy="180" r="3.5" fill="#fff"/>';
      b += '<text x="201" y="102" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.ink + '">V₀</text>';
      b += '<text x="96" y="226" text-anchor="end" font-size="13.5" font-weight="800" fill="' + C.ink + '">V₁</text>';
      b += '<text x="306" y="226" font-size="13.5" font-weight="800" fill="' + C.ink + '">V₂</text>';
      b += '<text x="201" y="254" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.tealDeep + '">法线 n 指向屏幕外（朝向观察者）</text>';
      b += '<text x="201" y="280" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">2D 有向面积 > 0 · n · v > 0 → 保留渲染</text>';

      // 右：CW 反面
      b += '<rect x="398" y="58" width="362" height="240" rx="12" fill="' + C.coralSoft + '" fill-opacity="0.48" stroke="' + C.coral + '" stroke-width="1.8"/>';
      b += '<text x="579" y="86" text-anchor="middle" font-size="15.5" font-weight="800" fill="' + C.coralDeep + '">顺时针 CW → 反面 (Back-Facing)</text>';
      b += '<polygon points="579,108 668,220 490,220" fill="' + C.paper + '" stroke="' + C.coral + '" stroke-width="2.6" stroke-dasharray="7 4"/>';
      b += '<path d="M 600 176 A 24 24 0 1 1 558 176" fill="none" stroke="' + C.coral + '" stroke-width="2.4" marker-end="url(#' + uid + 'C)"/>';
      b += '<circle cx="579" cy="180" r="10" fill="' + C.paper + '" stroke="' + C.coral + '" stroke-width="2"/>';
      b += '<text x="579" y="185" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.coralDeep + '">×</text>';
      b += '<text x="579" y="102" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.ink + '">V₀</text>';
      b += '<text x="684" y="226" font-size="13.5" font-weight="800" fill="' + C.ink + '">V₁</text>';
      b += '<text x="474" y="226" text-anchor="end" font-size="13.5" font-weight="800" fill="' + C.ink + '">V₂</text>';
      b += '<text x="579" y="254" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.coralDeep + '">法线 n 指向屏幕内（背离观察者）</text>';
      b += '<text x="579" y="280" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">2D 有向面积 < 0 · n · v < 0 → 背面剔除</text>';

      b += footerBar(W, H, '背面剔除在光栅化前直接丢弃闭合实体背面三角形，可省去约 50% 的光栅化与片元着色开销', C.ink);
      return svgWrap(W, H, '多边形正反面判定与背面剔除图', b);
    }

    /* 8. 扫描线填充 ET / AET 数据结构图 */
    if (id === 'scanline-aet') {
      const H = 378;
      const uid = nextUid('et');
      let b = '<defs>' + markerDef(uid + 'A', C.teal, 7) + '</defs>';
      b += headerTitle(W, '扫描线填充算法：边表 (ET) 与活性边表 (AET)', '增量更新 x ← x + 1/m，避免重复求交');

      // 左：带凹顶点的多边形与扫描线
      b += '<rect x="20" y="58" width="290" height="262" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="36" y="84" font-size="14.5" font-weight="800" fill="' + C.ink + '">① 多边形与扫描线推进</text>';
      const gx = (x) => 56 + x * 32, gy = (y) => 292 - y * 24;
      b += '<polygon points="' + gx(1) + ',' + gy(1) + ' ' + gx(6) + ',' + gy(1) + ' ' + gx(7) + ',' + gy(6) + ' ' + gx(4) + ',' + gy(4) + ' ' + gx(2) + ',' + gy(7) + '" fill="' + C.tealSoft + '" stroke="' + C.teal + '" stroke-width="2.4"/>';
      [1, 4, 6].forEach((yv) => {
        b += '<line x1="36" y1="' + gy(yv) + '" x2="296" y2="' + gy(yv) + '" stroke="' + C.coral + '" stroke-width="1.6" stroke-dasharray="5 3"/>';
        b += '<text x="40" y="' + (gy(yv) - 5) + '" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.coralDeep + '">y=' + yv + '</text>';
      });
      [[1, 1, 'V₀'], [6, 1, 'V₁'], [7, 6, 'V₂'], [4, 4, 'V₃'], [2, 7, 'V₄']].forEach(([vx, vy, lb]) => {
        b += '<circle cx="' + gx(vx) + '" cy="' + gy(vy) + '" r="4.5" fill="' + C.indigo + '"/>';
        b += '<text x="' + (gx(vx) + 7) + '" y="' + (gy(vy) - 6) + '" font-size="13" font-weight="800" fill="' + C.indigo + '">' + lb + '</text>';
      });

      // 右上：ET 边表结构
      b += '<rect x="326" y="58" width="434" height="126" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="342" y="84" font-size="14.5" font-weight="800" fill="' + C.indigo + '">② 分类边表 ET（按边下端点 y_min 分桶）</text>';
      const etRows = [
        { y: 'y=4', nodes: ['y_max=7 | x=4 | -1/3', 'y_max=6 | x=4 | +3/2'] },
        { y: 'y=1', nodes: ['y_max=7 | x=1 | +1/6', 'y_max=6 | x=6 | +1/5'] }
      ];
      etRows.forEach((row, ri) => {
        const ry = 102 + ri * 40;
        b += '<rect x="342" y="' + ry + '" width="48" height="28" rx="6" fill="' + C.indigo + '"/>';
        b += '<text x="366" y="' + (ry + 19) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">' + row.y + '</text>';
        row.nodes.forEach((nd, ni) => {
          const nx = 408 + ni * 176;
          b += '<line x1="' + (nx - 18) + '" y1="' + (ry + 14) + '" x2="' + (nx - 2) + '" y2="' + (ry + 14) + '" stroke="' + C.teal + '" stroke-width="1.8" marker-end="url(#' + uid + 'A)"/>';
          b += '<rect x="' + nx + '" y="' + ry + '" width="156" height="28" rx="6" fill="' + C.paper + '" stroke="' + C.teal + '"/>';
          b += '<text x="' + (nx + 78) + '" y="' + (ry + 19) + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.ink + '">' + nd + '</text>';
        });
      });

      // 右下：AET 活性边表工作循环
      b += '<rect x="326" y="196" width="434" height="124" rx="12" fill="' + C.amberSoft + '" fill-opacity="0.5" stroke="' + C.amber + '"/>';
      b += '<text x="342" y="222" font-size="14.5" font-weight="800" fill="' + C.amberDeep + '">③ 活性边表 AET 每条扫描线 4 步循环</text>';
      const loopSteps = [
        '1. 将 ET[y] 新边插入 AET，并按当前 x 升序排序',
        '2. 将 AET 中交点两两配对填充像素区间 [x₁, x₂]',
        '3. 删除已达顶点的边（y = y_max；非极值边已减 1）',
        '4. 令 y ← y + 1，对保留边增量更新 x ← x + 1/m'
      ];
      loopSteps.forEach((t, i) => {
        b += '<text x="342" y="' + (248 + i * 21) + '" font-size="13" font-weight="600" fill="' + C.ink + '">' + t + '</text>';
      });

      b += footerBar(W, H, '核心技巧：水平边直接丢弃不入 ET；共享非极值顶点时，将较高边的 y_max 减 1 防止重复计数', C.ink);
      return svgWrap(W, H, '扫描线填充 ET 与 AET 数据结构图', b);
    }

    /* 9. Liang-Barsky 参数化裁剪区间图 */
    if (id === 'clip-liang-barsky') {
      const H = 374;
      const uid = nextUid('lb');
      let b = '<defs>' + markerDef(uid + 'A', C.ink2, 8) + '</defs>';
      b += headerTitle(W, 'Liang-Barsky 参数化线段裁剪区间原理', 'P(u) = P₀ + u(P₁ - P₀)，求入边最大 u₁ 与出边最小 u₂');

      // 左：窗口与四个边界交点参数
      b += '<rect x="20" y="58" width="356" height="258" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<rect x="116" y="114" width="164" height="128" fill="' + C.tealSoft + '" fill-opacity="0.65" stroke="' + C.teal + '" stroke-width="2.4"/>';
      b += '<line x1="116" y1="74" x2="116" y2="294" stroke="' + C.teal + '" stroke-dasharray="4 4"/>';
      b += '<line x1="280" y1="74" x2="280" y2="294" stroke="' + C.teal + '" stroke-dasharray="4 4"/>';
      b += '<line x1="40" y1="114" x2="354" y2="114" stroke="' + C.teal + '" stroke-dasharray="4 4"/>';
      b += '<line x1="40" y1="242" x2="354" y2="242" stroke="' + C.teal + '" stroke-dasharray="4 4"/>';
      // 线段与交点
      b += '<line x1="58" y1="274" x2="338" y2="88" stroke="' + C.coral + '" stroke-width="2.2" stroke-dasharray="6 4"/>';
      b += '<line x1="116" y1="235" x2="280" y2="126" stroke="' + C.teal + '" stroke-width="4.2"/>';
      const pts = [
        { x: 58, y: 274, lbl: 'P₀(u=0)', col: C.indigo, dy: 20 },
        { x: 106, y: 242, lbl: 'u下', col: C.amberDeep, dy: 20 },
        { x: 116, y: 235, lbl: 'u左=u₁', col: C.tealDeep, dy: -12 },
        { x: 280, y: 126, lbl: 'u右=u₂', col: C.tealDeep, dy: 22 },
        { x: 298, y: 114, lbl: 'u上', col: C.amberDeep, dy: -12 },
        { x: 338, y: 88, lbl: 'P₁(u=1)', col: C.indigo, dy: -10 }
      ];
      pts.forEach((p) => {
        b += '<circle cx="' + p.x + '" cy="' + p.y + '" r="4.8" fill="' + p.col + '"/>';
        b += '<text x="' + p.x + '" y="' + (p.y + p.dy) + '" text-anchor="middle" font-size="13" font-weight="800" fill="' + p.col + '">' + p.lbl + '</text>';
      });

      // 右：一维参数 u 数轴
      b += '<rect x="392" y="58" width="368" height="258" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="410" y="88" font-size="15" font-weight="800" fill="' + C.ink + '">参数区间压缩（一维数轴视角）</text>';
      b += '<line x1="418" y1="164" x2="736" y2="164" stroke="' + C.ink2 + '" stroke-width="2.2" marker-end="url(#' + uid + 'A)"/>';
      // 保留区 [u1, u2]
      b += '<rect x="514" y="152" width="128" height="24" rx="6" fill="' + C.tealSoft + '" stroke="' + C.teal + '" stroke-width="2.2"/>';
      b += '<text x="578" y="144" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">可见区间 [u₁, u₂]</text>';

      const ticks = [
        { x: 432, lbl: '0', sub: '起点' },
        { x: 482, lbl: 'u下', sub: '入边' },
        { x: 514, lbl: 'u₁', sub: 'max入' },
        { x: 642, lbl: 'u₂', sub: 'min出' },
        { x: 676, lbl: 'u上', sub: '出边' },
        { x: 716, lbl: '1', sub: '终点' }
      ];
      ticks.forEach((tk) => {
        b += '<line x1="' + tk.x + '" y1="156" x2="' + tk.x + '" y2="172" stroke="' + C.ink + '" stroke-width="2"/>';
        b += '<text x="' + tk.x + '" y="192" text-anchor="middle" font-size="13" font-weight="800" fill="' + C.ink + '">' + tk.lbl + '</text>';
        b += '<text x="' + tk.x + '" y="212" text-anchor="middle" font-size="13" fill="' + C.muted + '">' + tk.sub + '</text>';
      });

      b += '<rect x="410" y="232" width="332" height="70" rx="9" fill="' + C.indigoSoft + '"/>';
      b += '<text x="424" y="256" font-size="13.5" font-weight="800" fill="' + C.indigo + '">u₁ = max(0, {qₖ/pₖ | pₖ < 0})  （最晚入窗）</text>';
      b += '<text x="424" y="282" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">u₂ = min(1, {qₖ/pₖ | pₖ > 0})  （最早出窗）</text>';

      b += footerBar(W, H, '若 u₁ ≤ u₂ 则保留 P(u₁)→P(u₂)；若 u₁ > u₂ 或某边界 pₖ = 0 且 qₖ < 0 则整条线段舍弃', C.ink);
      return svgWrap(W, H, 'Liang-Barsky 参数裁剪区间图', b);
    }

    /* 10. Sutherland-Hodgman 逐边裁剪 4 种情形图 */
    if (id === 'clip-sutherland-hodgman') {
      const H = 398;
      const uid = nextUid('sh');
      let b = '<defs>' + markerDef(uid + 'In', C.teal, 8) + markerDef(uid + 'Out', C.coral, 8) + '</defs>';
      b += headerTitle(W, 'Sutherland-Hodgman 多边形逐边裁剪 4 种情形', '每条有向边 S → P 相对单条裁剪边界的输出规则');

      const cases = [
        { x: 20, y: 58, title: '① 内 → 内 (In → In)', out: '输出：P', s: [76, 134], p: [148, 96], inter: null, col: C.teal },
        { x: 400, y: 58, title: '② 内 → 外 (In → Out)', out: '输出：交点 I', s: [110, 126], p: [246, 102], inter: [180, 114], col: C.amber },
        { x: 20, y: 204, title: '③ 外 → 外 (Out → Out)', out: '输出：空 (∅)', s: [216, 134], p: [298, 98], inter: null, col: C.coral },
        { x: 400, y: 204, title: '④ 外 → 内 (Out → In)', out: '输出：交点 I, P', s: [254, 132], p: [110, 96], inter: [180, 114], col: C.indigo }
      ];
      cases.forEach((cs) => {
        b += '<rect x="' + cs.x + '" y="' + cs.y + '" width="360" height="134" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
        // 左侧内侧区域着色
        b += '<rect x="' + (cs.x + 12) + '" y="' + (cs.y + 38) + '" width="168" height="84" rx="8" fill="' + C.tealSoft + '" opacity="0.5"/>';
        b += '<line x1="' + (cs.x + 180) + '" y1="' + (cs.y + 38) + '" x2="' + (cs.x + 180) + '" y2="' + (cs.y + 122) + '" stroke="' + C.teal + '" stroke-width="2.4"/>';
        b += '<text x="' + (cs.x + 22) + '" y="' + (cs.y + 58) + '" font-size="13" font-weight="700" fill="' + C.tealDeep + '">内侧</text>';
        b += '<text x="' + (cs.x + 344) + '" y="' + (cs.y + 58) + '" text-anchor="end" font-size="13" font-weight="700" fill="' + C.muted + '">外侧</text>';
        // 标题与输出徽章
        b += '<text x="' + (cs.x + 16) + '" y="' + (cs.y + 26) + '" font-size="14.5" font-weight="800" fill="' + C.ink + '">' + cs.title + '</text>';
        b += '<rect x="' + (cs.x + 224) + '" y="' + (cs.y + 8) + '" width="124" height="24" rx="7" fill="' + cs.col + '"/>';
        b += '<text x="' + (cs.x + 286) + '" y="' + (cs.y + 25) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">' + cs.out + '</text>';

        // 边 S -> P
        const sx = cs.x + cs.s[0], sy = cs.y + cs.s[1] - 24;
        const px = cs.x + cs.p[0], py = cs.y + cs.p[1] - 12;
        b += '<line x1="' + sx + '" y1="' + sy + '" x2="' + px + '" y2="' + py + '" stroke="' + cs.col + '" stroke-width="2.8" marker-end="url(#' + uid + (cs.col === C.coral ? 'Out' : 'In') + ')"/>';
        b += '<circle cx="' + sx + '" cy="' + sy + '" r="4.8" fill="' + C.ink + '"/>';
        b += '<text x="' + (sx - 14) + '" y="' + (sy + 5) + '" font-size="13.5" font-weight="800" fill="' + C.ink + '">S</text>';
        b += '<circle cx="' + px + '" cy="' + py + '" r="4.8" fill="' + cs.col + '"/>';
        b += '<text x="' + (px + 12) + '" y="' + (py + 5) + '" font-size="13.5" font-weight="800" fill="' + cs.col + '">P</text>';

        if (cs.inter) {
          const ix = cs.x + 180;
          const t = (ix - sx) / (px - sx);
          const iy = sy + t * (py - sy);
          b += '<circle cx="' + ix + '" cy="' + iy.toFixed(1) + '" r="5.5" fill="' + C.amber + '" stroke="' + C.ink + '" stroke-width="1.6"/>';
          b += '<text x="' + (ix + 10) + '" y="' + (iy - 10).toFixed(1) + '" font-size="13.5" font-weight="800" fill="' + C.amberDeep + '">I</text>';
        }
      });

      b += footerBar(W, H, '串联流水线：原多边形 → 左边界裁剪 → 右边界裁剪 → 下边界裁剪 → 上边界裁剪 → 最终结果', C.ink);
      return svgWrap(W, H, 'Sutherland-Hodgman 逐边裁剪四种情形图', b);
    }

    /* 11. 三角形表示方式对比（独立 vs Strip vs Fan） */
    if (id === 'triangle-meshes') {
      const H = 394;
      let b = headerTitle(W, '三角形网格表示方式对比（以 N = 4 个三角形为例）', '顶点复用效率与绕序规则');

      // 列1：独立三角形
      b += '<rect x="20" y="58" width="236" height="278" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="138" y="86" text-anchor="middle" font-size="15" font-weight="800" fill="' + C.indigo + '">① 独立三角形</text>';
      b += '<text x="138" y="108" text-anchor="middle" font-size="13" fill="' + C.muted + '">GL_TRIANGLES</text>';
      [[42, 208, 78, 148, 114, 208], [140, 208, 176, 148, 212, 208]].forEach(([x1, y1, x2, y2, x3, y3], idx) => {
        b += '<polygon points="' + x1 + ',' + y1 + ' ' + x2 + ',' + y2 + ' ' + x3 + ',' + y3 + '" fill="' + C.indigoSoft + '" stroke="' + C.indigo + '" stroke-width="2.2"/>';
        b += '<text x="' + x2 + '" y="196" text-anchor="middle" font-size="13" font-weight="800" fill="' + C.indigo + '">T' + idx + '</text>';
      });
      b += '<text x="138" y="258" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.ink + '">顶点数 = 3N = 12</text>';
      b += '<text x="138" y="284" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">每面传 3 个独立顶点</text>';
      b += '<text x="138" y="308" text-anchor="middle" font-size="13" fill="' + C.coralDeep + '">共享顶点大量重复存储</text>';

      // 列2：三角形带 Strip
      b += '<rect x="272" y="58" width="236" height="278" rx="12" fill="' + C.tealSoft + '" fill-opacity="0.4" stroke="' + C.teal + '" stroke-width="1.6"/>';
      b += '<text x="390" y="86" text-anchor="middle" font-size="15" font-weight="800" fill="' + C.tealDeep + '">② 三角形带 (Strip)</text>';
      b += '<text x="390" y="108" text-anchor="middle" font-size="13" fill="' + C.muted + '">GL_TRIANGLE_STRIP</text>';
      const sp = [[296, 208], [326, 148], [362, 208], [392, 148], [428, 208], [458, 148]];
      [[0, 1, 2], [1, 3, 2], [2, 3, 4], [3, 5, 4]].forEach(([i, j, k], ti) => {
        b += '<polygon points="' + sp[i] + ' ' + sp[j] + ' ' + sp[k] + '" fill="' + (ti % 2 ? C.paper : C.tealSoft) + '" stroke="' + C.teal + '" stroke-width="2"/>';
      });
      sp.forEach(([px, py], i) => {
        b += '<circle cx="' + px + '" cy="' + py + '" r="4.5" fill="' + C.ink + '"/>';
        b += '<text x="' + px + '" y="' + (i % 2 ? py - 10 : py + 19) + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.tealDeep + '">V' + i + '</text>';
      });
      b += '<text x="390" y="258" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.tealDeep + '">顶点数 = N + 2 = 6</text>';
      b += '<text x="390" y="284" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">偶数面 (i,i+1,i+2)</text>';
      b += '<text x="390" y="308" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.coralDeep + '">奇数面翻转 (i+1,i,i+2)</text>';

      // 列3：三角形扇 Fan
      b += '<rect x="524" y="58" width="236" height="278" rx="12" fill="' + C.amberSoft + '" fill-opacity="0.45" stroke="' + C.amber + '" stroke-width="1.6"/>';
      b += '<text x="642" y="86" text-anchor="middle" font-size="15" font-weight="800" fill="' + C.amberDeep + '">③ 三角形扇 (Fan)</text>';
      b += '<text x="642" y="108" text-anchor="middle" font-size="13" fill="' + C.muted + '">GL_TRIANGLE_FAN</text>';
      const fp = [[558, 212], [568, 158], [620, 146], [676, 156], [720, 184], [704, 218]];
      [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]].forEach(([i, j, k], ti) => {
        b += '<polygon points="' + fp[i] + ' ' + fp[j] + ' ' + fp[k] + '" fill="' + (ti % 2 ? C.paper : C.amberSoft) + '" stroke="' + C.amber + '" stroke-width="2"/>';
      });
      fp.forEach(([px, py], i) => {
        b += '<circle cx="' + px + '" cy="' + py + '" r="4.5" fill="' + (i === 0 ? C.coral : C.ink) + '"/>';
        const dx = i === 0 ? -15 : (i >= 4 ? 14 : 0);
        const dy = i === 0 ? 5 : (i <= 3 ? -10 : 18);
        b += '<text x="' + (px + dx) + '" y="' + (py + dy) + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + (i === 0 ? C.coralDeep : C.amberDeep) + '">V' + i + '</text>';
      });
      b += '<text x="642" y="258" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.amberDeep + '">顶点数 = N + 2 = 6</text>';
      b += '<text x="642" y="284" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">全部共享中心点 V₀</text>';
      b += '<text x="642" y="308" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">适合凸多边形与圆盘剖分</text>';

      b += footerBar(W, H, '核心考点：Strip 奇数号三角形自动调换前两个顶点顺序，以保证整条带正面法向一致', C.ink);
      return svgWrap(W, H, '三角形独立、带、扇表示方式对比图', b);
    }

    /* 12. 网格拓扑结构（顶点索引表 + 半边结构） */
    if (id === 'mesh-topology') {
      const H = 374;
      const uid = nextUid('mt');
      let b = '<defs>' + markerDef(uid + 'T', C.teal, 7) + markerDef(uid + 'C', C.coral, 7) + '</defs>';
      b += headerTitle(W, '网格拓扑存储：顶点索引表 (IFS) 与半边结构 (Half-Edge)', '消除顶点重复 · O(1) 邻域查询');

      // 左：顶点索引表（共享边双三角）
      b += '<rect x="20" y="58" width="384" height="258" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="36" y="86" font-size="14.5" font-weight="800" fill="' + C.indigo + '">① 顶点表 + 索引表 (Indexed Face Set)</text>';
      // 左侧小网格
      b += '<polygon points="48,136 138,120 116,226" fill="' + C.indigoSoft + '" stroke="' + C.indigo + '" stroke-width="2"/>';
      b += '<polygon points="138,120 198,214 116,226" fill="' + C.tealSoft + '" stroke="' + C.teal + '" stroke-width="2"/>';
      b += '<text x="96" y="168" font-size="13" font-weight="800" fill="' + C.indigo + '">f₀</text>';
      b += '<text x="150" y="194" font-size="13" font-weight="800" fill="' + C.tealDeep + '">f₁</text>';
      [[48, 136, 'v0'], [138, 120, 'v1'], [116, 226, 'v2'], [198, 214, 'v3']].forEach(([x, y, lb]) => {
        b += '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="' + C.ink + '"/>';
        b += '<text x="' + x + '" y="' + (y > 180 ? y + 18 : y - 9) + '" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink + '">' + lb + '</text>';
      });

      // 右侧两张表
      b += '<rect x="218" y="102" width="172" height="106" rx="8" fill="' + C.paper + '" stroke="' + C.indigo + '"/>';
      b += '<text x="304" y="122" text-anchor="middle" font-size="13" font-weight="800" fill="' + C.indigo + '">顶点表 Vertices</text>';
      ['0: (0, 2, 0)', '1: (2, 3, 0)', '2: (1, 0, 0)', '3: (3, 0, 0)'].forEach((t, i) => {
        b += '<text x="230" y="' + (142 + i * 19) + '" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.ink2 + '">' + t + '</text>';
      });

      b += '<rect x="218" y="218" width="172" height="84" rx="8" fill="' + C.paper + '" stroke="' + C.teal + '"/>';
      b += '<text x="304" y="238" text-anchor="middle" font-size="13" font-weight="800" fill="' + C.tealDeep + '">面索引表 Indices</text>';
      b += '<text x="230" y="262" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink + '">f₀: [0, 2, 1]</text>';
      b += '<text x="230" y="286" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink + '">f₁: [1, 2, 3]</text>';
      b += '<text x="116" y="286" text-anchor="middle" font-size="13" fill="' + C.muted + '">共享顶点仅存 1 份坐标</text>';

      // 右：半边结构 Half-Edge
      b += '<rect x="420" y="58" width="340" height="258" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="436" y="86" font-size="14.5" font-weight="800" fill="' + C.tealDeep + '">② 半边结构 (Half-Edge)</text>';
      // 两个共享边三角形
      b += '<polygon points="454,166 576,112 560,236" fill="' + C.tealSoft + '" fill-opacity="0.45" stroke="' + C.line + '" stroke-width="1.5"/>';
      b += '<polygon points="576,112 694,174 560,236" fill="' + C.coralSoft + '" fill-opacity="0.42" stroke="' + C.line + '" stroke-width="1.5"/>';
      // 共享边上两条反向半边
      b += '<line x1="569" y1="128" x2="557" y2="218" stroke="' + C.teal + '" stroke-width="2.8" marker-end="url(#' + uid + 'T)"/>';
      b += '<line x1="567" y1="220" x2="579" y2="130" stroke="' + C.coral + '" stroke-width="2.8" marker-end="url(#' + uid + 'C)"/>';
      // f0 内环 next
      b += '<line x1="546" y1="226" x2="468" y2="174" stroke="' + C.teal + '" stroke-width="2" marker-end="url(#' + uid + 'T)"/>';
      b += '<line x1="468" y1="160" x2="562" y2="118" stroke="' + C.teal + '" stroke-width="2" marker-end="url(#' + uid + 'T)"/>';

      b += '<text x="534" y="176" text-anchor="end" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">e</text>';
      b += '<text x="588" y="176" font-size="13.5" font-weight="800" fill="' + C.coralDeep + '">twin</text>';
      b += '<text x="492" y="218" font-size="13" font-weight="700" fill="' + C.tealDeep + '">next</text>';
      b += '<text x="646" y="178" font-size="13.5" font-weight="700" fill="' + C.coralDeep + '">邻面 f₁</text>';

      b += '<rect x="436" y="252" width="308" height="50" rx="8" fill="' + C.paper + '" stroke="' + C.teal + '"/>';
      b += '<text x="590" y="273" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.ink + '">每条半边记录：vertex · face · next · twin</text>';
      b += '<text x="590" y="294" text-anchor="middle" font-size="13" fill="' + C.tealDeep + '">流形网格中可 O(1) 步跳到邻面与一环邻点</text>';

      b += footerBar(W, H, '对比：显式面表最冗余 · 索引表最省显存（GPU 主流渲染） · 半边结构最适合曲面细分与拓扑编辑', C.ink);
      return svgWrap(W, H, '顶点索引表与半边拓扑结构示意图', b);
    }

    /* 13. CSG 构造实体几何二叉树与正则布尔运算图 */
    if (id === 'csg-tree') {
      const H = 382;
      let b = headerTitle(W, 'CSG 构造实体几何二叉树与正则布尔运算', '叶节点 = 基本体素 · 内部节点 = 正则并/交/差');

      // 左：CSG 二叉树
      b += '<rect x="20" y="58" width="466" height="266" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="36" y="84" font-size="14.5" font-weight="800" fill="' + C.ink + '">① CSG 构造树（自底向上求值）</text>';

      // 树连线
      b += '<line x1="252" y1="118" x2="156" y2="178" stroke="' + C.ink2 + '" stroke-width="2"/>';
      b += '<line x1="252" y1="118" x2="378" y2="178" stroke="' + C.ink2 + '" stroke-width="2"/>';
      b += '<line x1="156" y1="196" x2="94" y2="254" stroke="' + C.ink2 + '" stroke-width="2"/>';
      b += '<line x1="156" y1="196" x2="220" y2="254" stroke="' + C.ink2 + '" stroke-width="2"/>';

      // 根节点：差运算 -*
      b += '<rect x="190" y="96" width="124" height="38" rx="10" fill="' + C.coral + '"/>';
      b += '<text x="252" y="121" text-anchor="middle" font-size="14.5" font-weight="800" fill="#fff">差集  −*</text>';

      // 左子节点：交运算 ∩*
      b += '<rect x="98" y="170" width="116" height="36" rx="10" fill="' + C.teal + '"/>';
      b += '<text x="156" y="193" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">交集  ∩*</text>';

      // 右叶节点：圆柱体（挖孔）
      b += '<rect x="314" y="170" width="136" height="44" rx="10" fill="' + C.amberSoft + '" stroke="' + C.amber + '" stroke-width="1.8"/>';
      b += '<text x="382" y="197" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.amberDeep + '">体素：圆柱</text>';

      // 底层叶节点：立方体 + 球体
      b += '<rect x="36" y="248" width="116" height="44" rx="10" fill="' + C.indigoSoft + '" stroke="' + C.indigo + '" stroke-width="1.8"/>';
      b += '<text x="94" y="275" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.indigo + '">体素：立方体</text>';

      b += '<rect x="166" y="248" width="116" height="44" rx="10" fill="' + C.tealSoft + '" stroke="' + C.teal + '" stroke-width="1.8"/>';
      b += '<text x="224" y="275" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.tealDeep + '">体素：球体</text>';

      b += '<text x="382" y="268" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.coralDeep + '">结果 = (方∩*球) −* 柱</text>';
      b += '<text x="382" y="290" text-anchor="middle" font-size="13" fill="' + C.muted + '">倒圆角方块中央贯通圆孔</text>';

      // 右：三种正则布尔运算图例
      b += '<rect x="502" y="58" width="258" height="266" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="518" y="84" font-size="14.5" font-weight="800" fill="' + C.ink + '">② 三种正则布尔运算</text>';

      // 并集 A ∪* B
      b += '<circle cx="556" cy="128" r="24" fill="' + C.tealSoft + '" stroke="' + C.teal + '" stroke-width="1.8"/>';
      b += '<circle cx="584" cy="128" r="24" fill="' + C.tealSoft + '" stroke="' + C.teal + '" stroke-width="1.8"/>';
      b += '<text x="624" y="124" font-size="14" font-weight="800" fill="' + C.tealDeep + '">并  A ∪* B</text>';
      b += '<text x="624" y="144" font-size="13" fill="' + C.ink2 + '">合并两个实体</text>';

      // 交集 A ∩* B
      b += '<circle cx="556" cy="200" r="24" fill="' + C.paper + '" stroke="' + C.indigo + '" stroke-width="1.5" stroke-dasharray="4 3"/>';
      b += '<circle cx="584" cy="200" r="24" fill="' + C.paper + '" stroke="' + C.indigo + '" stroke-width="1.5" stroke-dasharray="4 3"/>';
      b += '<path d="M 570 180 A 24 24 0 0 1 570 220 A 24 24 0 0 1 570 180 Z" fill="' + C.indigo + '" opacity="0.72"/>';
      b += '<text x="624" y="196" font-size="14" font-weight="800" fill="' + C.indigo + '">交  A ∩* B</text>';
      b += '<text x="624" y="216" font-size="13" fill="' + C.ink2 + '">仅取公共重叠</text>';

      // 差集 A -* B
      b += '<circle cx="556" cy="272" r="24" fill="' + C.coralSoft + '" stroke="' + C.coral + '" stroke-width="1.8"/>';
      b += '<circle cx="584" cy="272" r="24" fill="' + C.paper2 + '" stroke="' + C.muted + '" stroke-width="1.5" stroke-dasharray="4 3"/>';
      b += '<text x="624" y="268" font-size="14" font-weight="800" fill="' + C.coralDeep + '">差  A −* B</text>';
      b += '<text x="624" y="288" font-size="13" fill="' + C.ink2 + '">从 A 中挖去 B</text>';

      b += footerBar(W, H, '正则化（closure(interior(·))）消除孤立点、悬边与悬面，确保输出恒为合法三维封闭实体', C.ink);
      return svgWrap(W, H, 'CSG 构造实体几何二叉树与布尔运算图', b);
    }

    /* 14. Lambert 朗伯余弦定律物理机制对比图 */
    if (id === 'lambert-cosine') {
      const H = 374;
      const uid = nextUid('lc');
      let b = '<defs>' + markerDef(uid + 'L', C.amber, 8) + markerDef(uid + 'N', C.teal, 8) + '</defs>';
      b += headerTitle(W, 'Lambert 朗伯余弦定律：为何斜射变暗且与视线无关', '光束截面积相同，斜射照射面积扩大为 A / cosθ');

      // 左：垂直入射 θ = 0°
      b += '<rect x="20" y="58" width="362" height="258" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="201" y="86" text-anchor="middle" font-size="15" font-weight="800" fill="' + C.tealDeep + '">① 垂直入射（θ = 0°，cosθ = 1）</text>';
      b += '<rect x="166" y="106" width="70" height="134" fill="' + C.amberSoft + '" opacity="0.72"/>';
      [176, 201, 226].forEach((rx) => {
        b += '<line x1="' + rx + '" y1="106" x2="' + rx + '" y2="232" stroke="' + C.amber + '" stroke-width="2.2" marker-end="url(#' + uid + 'L)"/>';
      });
      b += '<line x1="68" y1="240" x2="334" y2="240" stroke="' + C.ink + '" stroke-width="2.4"/>';
      b += '<line x1="166" y1="240" x2="236" y2="240" stroke="' + C.coral + '" stroke-width="6"/>';
      b += '<text x="201" y="264" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.coralDeep + '">受光宽度 = W（能量最集中）</text>';
      b += '<text x="201" y="292" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.ink2 + '">单位面积照度 E = E₀ · 1 = E₀</text>';

      // 右：斜射 θ = 60°
      b += '<rect x="398" y="58" width="362" height="258" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="579" y="86" text-anchor="middle" font-size="15" font-weight="800" fill="' + C.amberDeep + '">② 斜射入射（夹角 θ = 60°，cosθ = 0.5）</text>';
      // 倾斜光束（与垂直成 55° 左右，拉长照射带）
      b += '<polygon points="494,240 624,240 718,118 588,118" fill="' + C.amberSoft + '" opacity="0.65"/>';
      [[610, 120, 520, 232], [652, 120, 562, 232], [694, 120, 604, 232]].forEach(([x1, y1, x2, y2]) => {
        b += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + C.amber + '" stroke-width="2.2" marker-end="url(#' + uid + 'L)"/>';
      });
      // 法线 n
      b += '<line x1="560" y1="240" x2="560" y2="128" stroke="' + C.teal + '" stroke-width="2.6" marker-end="url(#' + uid + 'N)"/>';
      b += '<text x="548" y="138" text-anchor="end" font-size="14" font-weight="800" fill="' + C.tealDeep + '">法线 n</text>';
      b += '<path d="M 560 190 A 50 50 0 0 1 593 202" fill="none" stroke="' + C.indigo + '" stroke-width="2"/>';
      b += '<text x="588" y="184" font-size="14" font-weight="800" fill="' + C.indigo + '">θ</text>';

      b += '<line x1="444" y1="240" x2="720" y2="240" stroke="' + C.ink + '" stroke-width="2.4"/>';
      b += '<line x1="494" y1="240" x2="624" y2="240" stroke="' + C.coral + '" stroke-width="6"/>';
      b += '<text x="579" y="264" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.coralDeep + '">受光宽度扩大为 W / cosθ = 2W</text>';
      b += '<text x="579" y="292" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.ink2 + '">单位面积照度衰减为 E = E₀ · cosθ</text>';

      b += footerBar(W, H, '漫反射向半球各方向均匀散射（各向同性），故观察者从任意方向看亮度相同，公式中不含视线 v', C.ink);
      return svgWrap(W, H, 'Lambert 朗伯余弦定律物理机制图', b);
    }

    /* 15. Phong 三分量与 Gouraud / Phong 着色对比图 */
    if (id === 'shading-compare') {
      const H = 398;
      const uid = nextUid('shd');
      let b = '<defs>' +
        '<radialGradient id="' + uid + 'Amb" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="#2e6f6a"/><stop offset="100%" stop-color="#1c4744"/></radialGradient>' +
        '<radialGradient id="' + uid + 'Diff" cx="35%" cy="32%" r="65%"><stop offset="0%" stop-color="#60c2b8"/><stop offset="65%" stop-color="#187870"/><stop offset="100%" stop-color="#0b282b"/></radialGradient>' +
        '<radialGradient id="' + uid + 'Spec" cx="32%" cy="28%" r="36%"><stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#9ad6d1" stop-opacity="0.5"/><stop offset="100%" stop-color="#11222c"/></radialGradient>' +
        '<radialGradient id="' + uid + 'Full" cx="34%" cy="30%" r="68%"><stop offset="0%" stop-color="#ffffff"/><stop offset="22%" stop-color="#6ad0c5"/><stop offset="68%" stop-color="#157069"/><stop offset="100%" stop-color="#0c252a"/></radialGradient>' +
        '</defs>';
      b += headerTitle(W, 'Phong 光照三分量叠加 & 三大着色法对比', 'Flat vs Gouraud（插值颜色）vs Phong（插值法线）');

      // 上半区：Phong 光照三分量球体叠加
      b += '<rect x="20" y="56" width="740" height="126" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      const spheres = [
        { cx: 108, grad: uid + 'Amb', name: '环境光 I_a', sub: 'k_a · I_a' },
        { cx: 288, grad: uid + 'Diff', name: '漫反射 I_d', sub: 'k_d I_l max(0,n·l)' },
        { cx: 472, grad: uid + 'Spec', name: '镜面高光 I_s', sub: 'k_s I_l (r·v)^s' },
        { cx: 662, grad: uid + 'Full', name: 'Phong 合成', sub: 'I_a + I_d + I_s' }
      ];
      spheres.forEach((sp, i) => {
        b += '<circle cx="' + sp.cx + '" cy="106" r="34" fill="url(#' + sp.grad + ')" stroke="' + C.ink2 + '" stroke-width="1"/>';
        b += '<text x="' + sp.cx + '" y="156" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + C.ink + '">' + sp.name + '</text>';
        b += '<text x="' + sp.cx + '" y="174" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.muted + '">' + sp.sub + '</text>';
        if (i < 3) {
          const sym = i === 2 ? '=' : '+';
          const sx = (sp.cx + spheres[i + 1].cx) / 2;
          b += '<text x="' + sx + '" y="114" text-anchor="middle" font-size="22" font-weight="800" fill="' + C.amberDeep + '">' + sym + '</text>';
        }
      });

      // 下半区：Flat vs Gouraud vs Phong 着色对比三卡片
      const shCards = [
        { x: 20, col: C.muted, soft: C.paper3, title: 'Flat 平面着色', l1: '逐面算 1 次光照', l2: '整面同色 · 棱角分明', l3: '速度最快但有明显接缝' },
        { x: 272, col: C.indigo, soft: C.indigoSoft, title: 'Gouraud 顶点着色', l1: '逐顶点算光照 → 插值颜色', l2: '过渡较平滑 · 性能居中', l3: '缺陷：容易遗漏面内高光！' },
        { x: 524, col: C.teal, soft: C.tealSoft, title: 'Phong 法线插值着色', l1: '逐片元插值法线 → 算光照', l2: '高光圆润细腻 · 效果最佳', l3: '计算量最大（像素级归一化）' }
      ];
      shCards.forEach((sc) => {
        b += '<rect x="' + sc.x + '" y="196" width="236" height="142" rx="12" fill="' + sc.soft + '" fill-opacity="0.55" stroke="' + sc.col + '" stroke-width="1.6"/>';
        b += '<text x="' + (sc.x + 118) + '" y="224" text-anchor="middle" font-size="15" font-weight="800" fill="' + (sc.col === C.muted ? C.ink : sc.col) + '">' + sc.title + '</text>';
        b += '<text x="' + (sc.x + 16) + '" y="256" font-size="13.5" font-weight="700" fill="' + C.ink + '">• ' + sc.l1 + '</text>';
        b += '<text x="' + (sc.x + 16) + '" y="286" font-size="13.5" fill="' + C.ink2 + '">• ' + sc.l2 + '</text>';
        b += '<text x="' + (sc.x + 16) + '" y="316" font-size="13" font-weight="700" fill="' + (sc.col === C.indigo ? C.coralDeep : C.ink2) + '">• ' + sc.l3 + '</text>';
      });

      b += footerBar(W, H, '高频辨析：Phong 光照模型是计算公式（三分量），Phong 着色是逐片元插值法线的着色频率，二者概念不同', C.ink);
      return svgWrap(W, H, 'Phong 光照三分量与着色法对比图', b);
    }

    /* 16. 真实感雾气衰减曲线概念图（直接由精确雾化引擎生成） */
    if (id === 'fog-curves') {
      return fogSVG({
        mode: 'all',
        start: 10,
        end: 50,
        density: 0.045,
        d: 30,
        maxD: 75,
        surfaceColor: [0.85, 0.36, 0.22],
        fogColor: [0.83, 0.89, 0.91],
        title: '真实感雾气原理：三条衰减曲线与深度颜色混合'
      });
    }

    /* 17. Shadow Mapping 两通渲染 + Alpha Over 混合示意（应 @qbank-render 需求） */
    if (id === 'realism-shadow-alpha') {
      const H = 398;
      const uid = nextUid('rs');
      let b = '<defs>' + markerDef(uid + 'A', C.indigo, 8) + markerDef(uid + 'T', C.teal, 8) + '</defs>';
      b += headerTitle(W, '真实感关键技术：Shadow Mapping 两通阴影与 Alpha 混合', '深度阴影判定与半透明 Painter 排序');

      // 上半区：Shadow Mapping 两通流程
      b += '<rect x="20" y="58" width="740" height="140" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="36" y="84" font-size="14.5" font-weight="800" fill="' + C.indigo + '">① Shadow Mapping（阴影贴图）两通渲染</text>';

      b += '<rect x="36" y="98" width="210" height="84" rx="10" fill="' + C.amberSoft + '" stroke="' + C.amber + '" stroke-width="1.6"/>';
      b += '<text x="141" y="122" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.amberDeep + '">Pass 1：光源视角渲染</text>';
      b += '<text x="141" y="146" text-anchor="middle" font-size="13" fill="' + C.ink + '">仅记录最近表面深度</text>';
      b += '<text x="141" y="168" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink2 + '">生成 Shadow Map (z_map)</text>';

      b += '<line x1="248" y1="140" x2="278" y2="140" stroke="' + C.indigo + '" stroke-width="2.4" marker-end="url(#' + uid + 'A)"/>';

      b += '<rect x="282" y="98" width="218" height="84" rx="10" fill="' + C.indigoSoft + '" stroke="' + C.indigo + '" stroke-width="1.6"/>';
      b += '<text x="391" y="122" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.indigo + '">Pass 2：相机视角渲染</text>';
      b += '<text x="391" y="146" text-anchor="middle" font-size="13" fill="' + C.ink + '">将片元变换回光源空间</text>';
      b += '<text x="391" y="168" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" font-weight="700" fill="' + C.ink2 + '">得到当前深度 z_cur</text>';

      b += '<line x1="502" y1="140" x2="532" y2="140" stroke="' + C.teal + '" stroke-width="2.4" marker-end="url(#' + uid + 'T)"/>';

      b += '<rect x="536" y="98" width="208" height="84" rx="10" fill="' + C.tealSoft + '" stroke="' + C.teal + '" stroke-width="1.6"/>';
      b += '<text x="640" y="122" text-anchor="middle" font-size="14" font-weight="800" fill="' + C.tealDeep + '">深度比较判定</text>';
      b += '<text x="640" y="146" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.coralDeep + '">z_cur > z_map+bias → 阴影</text>';
      b += '<text x="640" y="168" text-anchor="middle" font-size="13" font-weight="700" fill="' + C.tealDeep + '">否则受光（加 bias 防自阴影）</text>';

      // 下半区：Alpha Over 半透明混合
      b += '<rect x="20" y="210" width="740" height="130" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="36" y="236" font-size="14.5" font-weight="800" fill="' + C.tealDeep + '">② Alpha Over 半透明混合：C_out = α·C_src + (1 − α)·C_dst</text>';

      // 叠层视觉示意
      b += '<rect x="46" y="254" width="110" height="66" rx="10" fill="' + C.indigo + '"/>';
      b += '<text x="101" y="292" text-anchor="middle" font-size="13.5" font-weight="800" fill="#fff">背景 C_dst</text>';
      b += '<rect x="112" y="264" width="110" height="66" rx="10" fill="' + C.coral + '" fill-opacity="0.62" stroke="' + C.coralDeep + '" stroke-width="1.8"/>';
      b += '<text x="176" y="302" text-anchor="middle" font-size="13.5" font-weight="800" fill="#fff">前景 α=0.6</text>';

      b += '<rect x="254" y="252" width="490" height="74" rx="10" fill="' + C.paper + '" stroke="' + C.line + '"/>';
      b += '<text x="270" y="278" font-size="13.5" font-weight="700" fill="' + C.ink + '">• 混合不满足交换律：必须先画不透明物体（开 Z-Buffer 写入）</text>';
      b += '<text x="270" y="304" font-size="13.5" font-weight="700" fill="' + C.coralDeep + '">• 再将半透明物体按深度“由远到近”排序绘制，并关闭深度写入！</text>';

      b += footerBar(W, H, 'Shadow Mapping 需加深度偏移 bias 消除阴影痤疮 · Alpha 混合依赖由远及近排序（画家算法）', C.ink);
      return svgWrap(W, H, 'Shadow Mapping 与 Alpha 混合示意图', b);
    }

    /* 18. B 样条基函数支撑区间概念图（直接由 de Boor-Cox 引擎精确生成） */
    if (id === 'bspline-basis') {
      return bsplineSVG({
        mode: 'basis',
        k: 3,
        knots: [0, 1, 2, 3, 4, 5, 6],
        highlightU: 2.5,
        title: '均匀二次（k = 3 阶）B 样条基函数与局部支撑区间'
      });
    }

    /* 19. B 样条局部修改性 vs Bézier 全局牵动对比图 */
    if (id === 'bspline-local-control') {
      const H = 376;
      const uid = nextUid('bl');
      let b = '<defs>' + markerDef(uid + 'M', C.coral, 8) + '</defs>';
      b += headerTitle(W, '移动单个控制点 P₂：Bézier 全局牵动 vs B 样条局部修改', '两图均由精确曲线算法实时采样生成');

      const basePts = [[0.5, 1.2], [1.8, 4.0], [3.5, 4.4], [5.2, 1.4], [6.8, 3.8], [8.2, 1.5]];
      const movedPts = basePts.map((p, i) => (i === 2 ? [p[0], p[1] - 2.3] : p.slice()));

      const drawPanel = (ox, title, accent, origCurve, newCurve, note) => {
        const pw = 362, ph = 258;
        const sx = (x) => ox + 22 + ((x - 0.1) / 8.5) * (pw - 44);
        const sy = (y) => 60 + ph - 52 - ((y - 0.6) / 4.4) * (ph - 102);

        let s = '<rect x="' + ox + '" y="58" width="' + pw + '" height="' + ph + '" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
        s += '<text x="' + (ox + pw / 2) + '" y="86" text-anchor="middle" font-size="15" font-weight="800" fill="' + accent + '">' + title + '</text>';
        // 控制多边形
        s += '<path d="' + polylinePath(basePts.map((p) => [sx(p[0]), sy(p[1])])) + '" fill="none" stroke="' + C.line + '" stroke-width="1.5" stroke-dasharray="5 4"/>';
        // 原曲线与新曲线
        s += '<path d="' + polylinePath(origCurve.map((p) => [sx(p[0]), sy(p[1])])) + '" fill="none" stroke="' + C.teal + '" stroke-width="3.2"/>';
        s += '<path d="' + polylinePath(newCurve.map((p) => [sx(p[0]), sy(p[1])])) + '" fill="none" stroke="' + C.coral + '" stroke-width="2.8" stroke-dasharray="7 4"/>';

        // 移动箭头 P2 -> P2'
        s += '<line x1="' + sx(basePts[2][0]).toFixed(1) + '" y1="' + sy(basePts[2][1]).toFixed(1) + '" x2="' + sx(movedPts[2][0]).toFixed(1) + '" y2="' + sy(movedPts[2][1]).toFixed(1) + '" stroke="' + C.coral + '" stroke-width="2" marker-end="url(#' + uid + 'M)"/>';
        basePts.forEach((p, i) => {
          s += '<circle cx="' + sx(p[0]).toFixed(1) + '" cy="' + sy(p[1]).toFixed(1) + '" r="4.2" fill="' + (i === 2 ? C.amber : C.indigo) + '"/>';
          if (i === 0 || i === 2 || i === 5) {
            s += '<text x="' + sx(p[0]).toFixed(1) + '" y="' + (sy(p[1]) - 10).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="800" fill="' + C.ink + '">P' + i + '</text>';
          }
        });
        s += '<circle cx="' + sx(movedPts[2][0]).toFixed(1) + '" cy="' + sy(movedPts[2][1]).toFixed(1) + '" r="4.8" fill="' + C.coral + '"/>';
        s += '<text x="' + (sx(movedPts[2][0]) + 16).toFixed(1) + '" y="' + (sy(movedPts[2][1]) + 5).toFixed(1) + '" font-size="13" font-weight="800" fill="' + C.coralDeep + '">P₂′</text>';
        s += '<text x="' + (ox + pw / 2) + '" y="302" text-anchor="middle" font-size="13.5" font-weight="700" fill="' + C.ink2 + '">' + note + '</text>';
        return s;
      };

      const bez1 = E.bezierCurve(basePts, 80);
      const bez2 = E.bezierCurve(movedPts, 80);
      const bsp1 = E.bsplineCurve(basePts, 3, E.bsplineKnots(basePts.length, 3, 'clamped'), 80).points;
      const bsp2 = E.bsplineCurve(movedPts, 3, E.bsplineKnots(movedPts.length, 3, 'clamped'), 80).points;

      b += drawPanel(20, '① Bézier 曲线（5 次）', C.coralDeep, bez1, bez2, '整条曲线全部被牵动（全局影响）');
      b += drawPanel(398, '② 二次准均匀 B 样条（k = 3）', C.tealDeep, bsp1, bsp2, '仅 P₂ 邻近局部变化，右侧完全重合！');

      b += footerBar(W, H, '墨青实线 = 原曲线 · 珊瑚虚线 = 移动 P₂ 后的新曲线 · B 样条克服了 Bézier 阶数耦合与全局牵动两大缺陷', C.ink);
      return svgWrap(W, H, 'B 样条局部修改性与 Bézier 全局影响对比图', b);
    }

    /* 20. 均匀 vs 准均匀 B 样条端点插值对比图 */
    if (id === 'bspline-knots') {
      const H = 376;
      let b = headerTitle(W, '均匀 B 样条 vs 准均匀（Clamped）B 样条端点性质对比', '同样 5 个控制点、k = 3 阶（二次）');

      const pts = [[0.8, 1.2], [2.2, 4.3], [4.5, 4.4], [6.6, 1.5], [8.2, 3.8]];
      const uUnif = E.bsplineKnots(pts.length, 3, 'uniform');
      const uClamp = E.bsplineKnots(pts.length, 3, 'clamped');
      const cUnif = E.bsplineCurve(pts, 3, uUnif, 80);
      const cClamp = E.bsplineCurve(pts, 3, uClamp, 80);

      const drawBox = (ox, title, col, knots, curvePts, note1, note2) => {
        const pw = 362, ph = 258;
        const sx = (x) => ox + 22 + ((x - 0.2) / 8.6) * (pw - 44);
        const sy = (y) => 60 + ph - 66 - ((y - 0.8) / 4.2) * (ph - 118);

        let s = '<rect x="' + ox + '" y="58" width="' + pw + '" height="' + ph + '" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
        s += '<text x="' + (ox + pw / 2) + '" y="86" text-anchor="middle" font-size="15" font-weight="800" fill="' + col + '">' + title + '</text>';
        s += '<text x="' + (ox + pw / 2) + '" y="108" text-anchor="middle" font-size="13" font-family="' + esc(FONT_MONO) + '" fill="' + C.muted + '">U = [' + knots.join(', ') + ']</text>';

        s += '<path d="' + polylinePath(pts.map((p) => [sx(p[0]), sy(p[1])])) + '" fill="none" stroke="' + C.line + '" stroke-width="1.6" stroke-dasharray="5 4"/>';
        s += '<path d="' + polylinePath(curvePts.map((p) => [sx(p[0]), sy(p[1])])) + '" fill="none" stroke="' + col + '" stroke-width="3.4"/>';

        // 曲线首尾端点标记
        const sPt = curvePts[0], ePt = curvePts[curvePts.length - 1];
        s += '<circle cx="' + sx(sPt[0]).toFixed(1) + '" cy="' + sy(sPt[1]).toFixed(1) + '" r="5.5" fill="' + C.amber + '" stroke="' + C.ink + '" stroke-width="1.5"/>';
        s += '<circle cx="' + sx(ePt[0]).toFixed(1) + '" cy="' + sy(ePt[1]).toFixed(1) + '" r="5.5" fill="' + C.amber + '" stroke="' + C.ink + '" stroke-width="1.5"/>';

        pts.forEach((p, i) => {
          s += '<circle cx="' + sx(p[0]).toFixed(1) + '" cy="' + sy(p[1]).toFixed(1) + '" r="4.2" fill="' + C.indigo + '"/>';
          const dy = (i === 1 || i === 2 || i === 4) ? -10 : 18;
          s += '<text x="' + sx(p[0]).toFixed(1) + '" y="' + (sy(p[1]) + dy).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="800" fill="' + C.indigo + '">P' + i + '</text>';
        });
        s += '<text x="' + (ox + pw / 2) + '" y="284" text-anchor="middle" font-size="13.5" font-weight="800" fill="' + col + '">' + note1 + '</text>';
        s += '<text x="' + (ox + pw / 2) + '" y="306" text-anchor="middle" font-size="13" fill="' + C.ink2 + '">' + note2 + '</text>';
        return s;
      };

      b += drawBox(20, '① 均匀 B 样条 (Uniform)', C.indigo, uUnif, cUnif.points, '曲线首尾悬空，不经过 P₀ 与 P₄', '起止于首尾控制边中点');
      b += drawBox(398, '② 准均匀 B 样条 (Clamped)', C.tealDeep, uClamp, cClamp.points, '两端取 k 重节点 → 精确经过 P₀, P₄', '且在首尾与控制边相切（同 Bézier）');

      b += footerBar(W, H, '退化关系：当控制点数 n+1 = k 且两端均为 k 重节点（无内节点）时，准均匀 B 样条精确退化为 Bézier 曲线', C.ink);
      return svgWrap(W, H, '均匀与准均匀 B 样条端点性质对比图', b);
    }

    /* 21. B 样条张量积曲面控制网格示意图 */
    if (id === 'bspline-surface') {
      const H = 386;
      const uid = nextUid('sf');
      let b = '<defs>' + markerDef(uid + 'U', C.teal, 8) + markerDef(uid + 'V', C.coral, 8) + '</defs>';
      b += headerTitle(W, 'B 样条张量积曲面 S(u, v) = Σᵢ Σⱼ Nᵢ,ₖ(u) Nⱼ,ₗ(v) Pᵢ,ⱼ', '4×4 双二次控制网格与等参曲面线');

      const gridZ = [
        [0.2, 0.9, 1.0, 0.3],
        [0.8, 2.0, 2.2, 1.1],
        [1.0, 2.1, 1.7, 0.8],
        [0.2, 0.7, 0.6, 0.1]
      ];
      const ctrlNet = [];
      for (let i = 0; i < 4; i++) {
        const row = [];
        for (let j = 0; j < 4; j++) row.push([i, j, gridZ[i][j]]);
        ctrlNet.push(row);
      }
      const proj = (x, y, z) => [268 + (x - y) * 62, 204 + (x + y - 3) * 26 - (z - 1.0) * 34];
      const kSurf = 3;
      const knotsS = E.bsplineKnots(4, kSurf, 'clamped', true);

      const evalSurf = (u, v) => {
        let sx = 0, sy = 0, sz = 0;
        for (let i = 0; i < 4; i++) {
          const bu = E.bsplineBasis(i, kSurf, u, knotsS);
          if (bu === 0) continue;
          for (let j = 0; j < 4; j++) {
            const bv = E.bsplineBasis(j, kSurf, v, knotsS);
            const w = bu * bv;
            sx += w * ctrlNet[i][j][0];
            sy += w * ctrlNet[i][j][1];
            sz += w * ctrlNet[i][j][2];
          }
        }
        return proj(sx, sy, sz);
      };

      b += '<rect x="20" y="58" width="496" height="270" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';

      for (let i = 0; i < 4; i++) {
        const rowPts = [];
        const colPts = [];
        for (let j = 0; j < 4; j++) {
          rowPts.push(proj(...ctrlNet[i][j]));
          colPts.push(proj(...ctrlNet[j][i]));
        }
        b += '<path d="' + polylinePath(rowPts) + '" fill="none" stroke="' + C.line + '" stroke-width="1.3" stroke-dasharray="4 4"/>';
        b += '<path d="' + polylinePath(colPts) + '" fill="none" stroke="' + C.line + '" stroke-width="1.3" stroke-dasharray="4 4"/>';
      }

      const isoCount = 7;
      const segs = 24;
      for (let m = 0; m <= isoCount; m++) {
        const t = m / isoCount;
        const uLine = [], vLine = [];
        for (let s = 0; s <= segs; s++) {
          const q = s / segs;
          uLine.push(evalSurf(q, t));
          vLine.push(evalSurf(t, q));
        }
        b += '<path d="' + polylinePath(uLine) + '" fill="none" stroke="' + C.teal + '" stroke-width="' + (m === 0 || m === isoCount ? 2.4 : 1.5) + '" opacity="0.9"/>';
        b += '<path d="' + polylinePath(vLine) + '" fill="none" stroke="' + C.indigo + '" stroke-width="' + (m === 0 || m === isoCount ? 2.4 : 1.5) + '" opacity="0.78"/>';
      }

      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          const p = proj(...ctrlNet[i][j]);
          b += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.6" fill="' + C.amber + '" stroke="' + C.ink + '" stroke-width="1"/>';
        }
      }

      b += '<line x1="46" y1="268" x2="112" y2="296" stroke="' + C.teal + '" stroke-width="2.6" marker-end="url(#' + uid + 'U)"/>';
      b += '<text x="120" y="302" font-size="14" font-weight="800" fill="' + C.tealDeep + '">u 方向</text>';
      b += '<line x1="490" y1="268" x2="424" y2="296" stroke="' + C.coral + '" stroke-width="2.6" marker-end="url(#' + uid + 'V)"/>';
      b += '<text x="414" y="302" text-anchor="end" font-size="14" font-weight="800" fill="' + C.coralDeep + '">v 方向</text>';

      b += '<rect x="532" y="58" width="228" height="270" rx="12" fill="' + C.paper2 + '" stroke="' + C.line + '"/>';
      b += '<text x="548" y="88" font-size="15" font-weight="800" fill="' + C.ink + '">张量积曲面性质</text>';
      const sNotes = [
        { t: '1. 控制网格', d: '(m+1)×(n+1) 拓扑阵列' },
        { t: '2. 局部修改', d: '移 Pᵢ,ⱼ 仅影响 k×l 曲面片' },
        { t: '3. 强凸包性', d: '曲面必落于控制点凸包内' },
        { t: '4. 连续性', d: 'u向 C^(k-1-r)、v向 C^(l-1-s)' }
      ];
      sNotes.forEach((sn, idx) => {
        const sy = 120 + idx * 50;
        b += '<text x="548" y="' + sy + '" font-size="13.5" font-weight="800" fill="' + C.tealDeep + '">' + sn.t + '</text>';
        b += '<text x="548" y="' + (sy + 21) + '" font-size="13" fill="' + C.ink2 + '">' + sn.d + '</text>';
      });

      b += footerBar(W, H, '双参数张量积将两条独立 B 样条基函数相乘，完整继承局部支撑、凸包性与任意阶数控制', C.ink);
      return svgWrap(W, H, 'B 样条张量积曲面示意图', b);
    }

    return '';
  }

  /* =====================================================================
     三、统一渲染入口与清单接口
     ===================================================================== */
  const KINDS = ['bresenham', 'cohenSutherland', 'transform2d', 'lambert', 'fog', 'bspline', 'concept'];

  function renderSVG(spec) {
    if (!spec) return '';
    if (typeof spec === 'string') return conceptSVG(spec);
    switch (spec.kind) {
      case 'bresenham': return bresenhamSVG(spec);
      case 'cohenSutherland': return cohenSutherlandSVG(spec);
      case 'transform2d': return transform2dSVG(spec);
      case 'lambert': return lambertSVG(spec);
      case 'fog': return fogSVG(spec);
      case 'bspline': return bsplineSVG(spec);
      case 'concept': return conceptSVG(spec);
      default:
        if (spec.id && CONCEPT_IDS.includes(spec.id)) return conceptSVG(spec);
        return '';
    }
  }

  function renderFigure(spec, role) {
    if (!spec) return '';
    if (Array.isArray(spec)) return spec.map((item) => renderFigure(item, role)).join('');
    const svg = renderSVG(spec);
    if (!svg) return '';
    const caption = (typeof spec === 'object' && spec.caption) ? spec.caption : '';
    const tag = role === 'stem' ? '题图示意' : (role === 'answer' ? '解析图解' : '原理图谱');
    const cls = 'q-figure' + (role ? ' q-figure-' + role : '');
    return '<figure class="' + cls + '">' +
      '<div class="q-figure-svg">' + svg + '</div>' +
      (caption ? '<figcaption><span class="q-fig-tag">' + tag + '</span>' + esc(caption) + '</figcaption>' : '') +
      '</figure>';
  }

  function listIds() {
    return {
      kinds: KINDS.slice(),
      concepts: CONCEPT_IDS.slice()
    };
  }

  return {
    renderSVG: renderSVG,
    renderFigure: renderFigure,
    listIds: listIds,
    bresenhamSVG: bresenhamSVG,
    cohenSutherlandSVG: cohenSutherlandSVG,
    transform2dSVG: transform2dSVG,
    lambertSVG: lambertSVG,
    fogSVG: fogSVG,
    bsplineSVG: bsplineSVG,
    conceptSVG: conceptSVG
  };
});
