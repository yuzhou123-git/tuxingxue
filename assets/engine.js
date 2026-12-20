/* 计算机图形学 · 复习网站核心计算引擎
 * 纯函数集合，浏览器挂载在 window.CGEngine，Node 环境可直接 require 做数学校验。
 * 约定：
 *  - 2D/3D 齐次变换采用列向量左乘（p' = M p）
 *  - 3D 观察/投影采用 OpenGL 右手坐标系
 *  - Cohen-Sutherland 4位编码采用 TBRL（上=8, 下=4, 右=2, 左=1）
 *  - B 样条默认参数 k 为阶数（k 阶 = k-1 次，如二次 k=3，三次 k=4）
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CGEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const EPS = 1e-10;

  /* =====================================================================
     通用数值与向量工具
     ===================================================================== */
  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function round(v, digits) {
    if (!Number.isFinite(v)) return 0;
    const p = Math.pow(10, digits == null ? 4 : digits);
    const r = Math.round((v + Number.EPSILON) * p) / p;
    return Object.is(r, -0) || Math.abs(r) < 1e-12 ? 0 : r;
  }

  function fmt(v, digits) {
    return String(round(v, digits == null ? 3 : digits));
  }

  function degToRad(deg) {
    return (Number(deg) * Math.PI) / 180;
  }

  function radToDeg(rad) {
    return (Number(rad) * 180) / Math.PI;
  }

  function makePt2(x, y) {
    const arr = [x, y];
    Object.defineProperties(arr, {
      x: { value: x, enumerable: false },
      y: { value: y, enumerable: false }
    });
    return arr;
  }

  function makeVec3(x, y, z) {
    const arr = [x, y, z];
    Object.defineProperties(arr, {
      x: { value: x, enumerable: false },
      y: { value: y, enumerable: false },
      z: { value: z, enumerable: false }
    });
    return arr;
  }

  function toVec3(v) {
    if (Array.isArray(v)) {
      return [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0];
    }
    if (v && typeof v === 'object') {
      return [Number(v.x) || 0, Number(v.y) || 0, Number(v.z) || 0];
    }
    throw new Error('无效的三维向量');
  }

  function toPt2(p) {
    if (Array.isArray(p)) return [Number(p[0]) || 0, Number(p[1]) || 0];
    if (p && typeof p === 'object') return [Number(p.x) || 0, Number(p.y) || 0];
    return [0, 0];
  }

  function normRect(rect) {
    const r = rect || {};
    const xmin = r.xmin != null ? Number(r.xmin) : (r.xMin != null ? Number(r.xMin) : (r.left != null ? Number(r.left) : 0));
    const xmax = r.xmax != null ? Number(r.xmax) : (r.xMax != null ? Number(r.xMax) : (r.right != null ? Number(r.right) : 10));
    const ymin = r.ymin != null ? Number(r.ymin) : (r.yMin != null ? Number(r.yMin) : (r.bottom != null ? Number(r.bottom) : 0));
    const ymax = r.ymax != null ? Number(r.ymax) : (r.yMax != null ? Number(r.yMax) : (r.top != null ? Number(r.top) : 10));
    if (xmin >= xmax || ymin >= ymax) throw new Error('裁剪窗口须满足 xmin < xmax 且 ymin < ymax');
    return { xmin: xmin, xmax: xmax, ymin: ymin, ymax: ymax };
  }

  const vec3 = {
    add: (a, b) => {
      const u = toVec3(a), v = toVec3(b);
      return makeVec3(u[0] + v[0], u[1] + v[1], u[2] + v[2]);
    },
    sub: (a, b) => {
      const u = toVec3(a), v = toVec3(b);
      return makeVec3(u[0] - v[0], u[1] - v[1], u[2] - v[2]);
    },
    scale: (a, s) => {
      const u = toVec3(a);
      return makeVec3(u[0] * s, u[1] * s, u[2] * s);
    },
    dot: (a, b) => {
      const u = toVec3(a), v = toVec3(b);
      return u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    },
    cross: (a, b) => {
      const u = toVec3(a), v = toVec3(b);
      return makeVec3(
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0]
      );
    },
    len: (a) => {
      const u = toVec3(a);
      return Math.hypot(u[0], u[1], u[2]);
    },
    normalize: (a) => {
      const u = toVec3(a);
      const l = Math.hypot(u[0], u[1], u[2]);
      if (l < EPS) throw new Error('零向量无法归一化');
      return makeVec3(u[0] / l, u[1] / l, u[2] / l);
    },
    reflect: (lHat, nHat) => {
      const n = toVec3(nHat), l = toVec3(lHat);
      const ndl = vec3.dot(n, l);
      return makeVec3(2 * ndl * n[0] - l[0], 2 * ndl * n[1] - l[1], 2 * ndl * n[2] - l[2]);
    },
    round: (a, digits) => {
      const u = toVec3(a);
      return makeVec3(round(u[0], digits), round(u[1], digits), round(u[2], digits));
    }
  };

  /* =====================================================================
     1. 通用矩阵与 2D / 3D 齐次变换
     ===================================================================== */
  function matMul(A, B) {
    const rows = A.length;
    const mid = B.length;
    const cols = B[0].length;
    const R = Array.from({ length: rows }, () => new Array(cols).fill(0));
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        let sum = 0;
        for (let k = 0; k < mid; k++) sum += A[i][k] * B[k][j];
        R[i][j] = sum;
      }
    }
    return R;
  }

  function matVec(M, v) {
    const rows = M.length;
    const vec = Array.isArray(v)
      ? v.slice()
      : (rows === 3 ? [Number(v.x) || 0, Number(v.y) || 0, v.w != null ? Number(v.w) : 1]
        : [Number(v.x) || 0, Number(v.y) || 0, Number(v.z) || 0, v.w != null ? Number(v.w) : 1]);
    while (vec.length < M[0].length) vec.push(vec.length === M[0].length - 1 ? 1 : 0);
    const out = new Array(rows);
    for (let i = 0; i < rows; i++) {
      let sum = 0;
      for (let j = 0; j < M[i].length; j++) sum += M[i][j] * vec[j];
      out[i] = sum;
    }
    return out;
  }

  function matRound(M, digits) {
    return M.map((row) => row.map((v) => round(v, digits == null ? 4 : digits)));
  }

  function identity2D() {
    return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  }

  function translate2D(tx, ty) {
    return [
      [1, 0, Number(tx) || 0],
      [0, 1, Number(ty) || 0],
      [0, 0, 1]
    ];
  }

  function scale2D(sx, sy) {
    return [
      [Number(sx), 0, 0],
      [0, Number(sy), 0],
      [0, 0, 1]
    ];
  }

  function rotate2D(deg) {
    const r = degToRad(deg);
    const c = Math.cos(r), s = Math.sin(r);
    return [
      [c, -s, 0],
      [s, c, 0],
      [0, 0, 1]
    ];
  }

  function shear2D(shx, shy) {
    return [
      [1, Number(shx) || 0, 0],
      [Number(shy) || 0, 1, 0],
      [0, 0, 1]
    ];
  }

  function reflect2D(axis) {
    switch (axis) {
      case 'x': return [[1, 0, 0], [0, -1, 0], [0, 0, 1]];
      case 'y': return [[-1, 0, 0], [0, 1, 0], [0, 0, 1]];
      case 'origin': return [[-1, 0, 0], [0, -1, 0], [0, 0, 1]];
      case 'y=x': return [[0, 1, 0], [1, 0, 0], [0, 0, 1]];
      case 'y=-x': return [[0, -1, 0], [-1, 0, 0], [0, 0, 1]];
      default: throw new Error('未知对称轴：' + axis);
    }
  }

  function rotateAround2D(cx, cy, deg) {
    return matMul(translate2D(cx, cy), matMul(rotate2D(deg), translate2D(-cx, -cy)));
  }

  function scaleAround2D(cx, cy, sx, sy) {
    return matMul(translate2D(cx, cy), matMul(scale2D(sx, sy), translate2D(-cx, -cy)));
  }

  function transformPoint2D(M, pt) {
    const p = toPt2(pt);
    const v = matVec(M, [p[0], p[1], 1]);
    const div = Math.abs(v[2]) > EPS ? v[2] : 1;
    return makePt2(round(v[0] / div, 4), round(v[1] / div, 4));
  }

  // ops 按实际施加先后顺序传入：[op1, op2, ...] => M = M_k ... M_2 M_1
  function compose2D(ops, point) {
    const pIn = toPt2(point != null ? point : [0, 0]);
    let M = identity2D();
    let curPt = makePt2(round(pIn[0], 4), round(pIn[1], 4));
    const steps = [];

    (ops || []).forEach((op, idx) => {
      let mat, label;
      const type = op.type || 'translate';
      if (type === 'translate') {
        const tx = op.tx != null ? op.tx : (op.dx != null ? op.dx : (op.x || 0));
        const ty = op.ty != null ? op.ty : (op.dy != null ? op.dy : (op.y || 0));
        mat = translate2D(tx, ty);
        label = '平移 T(' + fmt(tx) + ', ' + fmt(ty) + ')';
      } else if (type === 'scale') {
        const sx = op.sx != null ? op.sx : 1;
        const sy = op.sy != null ? op.sy : 1;
        if (op.cx != null || op.cy != null || op.px != null || op.py != null) {
          const cx = op.cx != null ? op.cx : (op.px || 0);
          const cy = op.cy != null ? op.cy : (op.py || 0);
          mat = scaleAround2D(cx, cy, sx, sy);
          label = '绕(' + fmt(cx) + ',' + fmt(cy) + ')缩放 S(' + fmt(sx) + ', ' + fmt(sy) + ')';
        } else {
          mat = scale2D(sx, sy);
          label = '缩放 S(' + fmt(sx) + ', ' + fmt(sy) + ')';
        }
      } else if (type === 'rotate') {
        const deg = op.deg != null ? op.deg : (op.angle || 0);
        if (op.cx != null || op.cy != null || op.px != null || op.py != null) {
          const cx = op.cx != null ? op.cx : (op.px || 0);
          const cy = op.cy != null ? op.cy : (op.py || 0);
          mat = rotateAround2D(cx, cy, deg);
          label = '绕(' + fmt(cx) + ',' + fmt(cy) + ')旋转 R(' + fmt(deg) + '°)';
        } else {
          mat = rotate2D(deg);
          label = '旋转 R(' + fmt(deg) + '°)';
        }
      } else if (type === 'rotateAround') {
        const cx = op.cx != null ? op.cx : (op.px || 0);
        const cy = op.cy != null ? op.cy : (op.py || 0);
        const deg = op.deg != null ? op.deg : (op.angle || 0);
        mat = rotateAround2D(cx, cy, deg);
        label = '绕(' + fmt(cx) + ',' + fmt(cy) + ')旋转 R(' + fmt(deg) + '°)';
      } else if (type === 'scaleAround') {
        const cx = op.cx != null ? op.cx : (op.px || 0);
        const cy = op.cy != null ? op.cy : (op.py || 0);
        const sx = op.sx != null ? op.sx : 1;
        const sy = op.sy != null ? op.sy : 1;
        mat = scaleAround2D(cx, cy, sx, sy);
        label = '绕(' + fmt(cx) + ',' + fmt(cy) + ')缩放 S(' + fmt(sx) + ', ' + fmt(sy) + ')';
      } else if (type === 'shear') {
        mat = shear2D(op.shx || 0, op.shy || 0);
        label = '错切 Sh(' + fmt(op.shx || 0) + ', ' + fmt(op.shy || 0) + ')';
      } else if (type === 'reflect') {
        mat = reflect2D(op.axis || 'x');
        label = '对称 Reflect(' + (op.axis || 'x') + ')';
      } else {
        throw new Error('未知 2D 变换类型：' + type);
      }
      M = matMul(mat, M);
      curPt = transformPoint2D(M, pIn);
      steps.push({
        step: idx + 1,
        type: type,
        label: label,
        matrix: matRound(mat, 4),
        cumMatrix: matRound(M, 4),
        point: curPt
      });
    });

    return {
      matrix: matRound(M, 4),
      rawMatrix: M,
      input: makePt2(round(pIn[0], 4), round(pIn[1], 4)),
      output: curPt,
      steps: steps
    };
  }

  /* ---------- 3D 齐次变换、观察系与投影 ---------- */
  function identity3D() {
    return [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  }

  function translate3D(tx, ty, tz) {
    return [
      [1, 0, 0, Number(tx) || 0],
      [0, 1, 0, Number(ty) || 0],
      [0, 0, 1, Number(tz) || 0],
      [0, 0, 0, 1]
    ];
  }

  function scale3D(sx, sy, sz) {
    return [
      [Number(sx), 0, 0, 0],
      [0, Number(sy), 0, 0],
      [0, 0, Number(sz), 0],
      [0, 0, 0, 1]
    ];
  }

  function rotateX3D(deg) {
    const r = degToRad(deg), c = Math.cos(r), s = Math.sin(r);
    return [
      [1, 0, 0, 0],
      [0, c, -s, 0],
      [0, s, c, 0],
      [0, 0, 0, 1]
    ];
  }

  function rotateY3D(deg) {
    const r = degToRad(deg), c = Math.cos(r), s = Math.sin(r);
    return [
      [c, 0, s, 0],
      [0, 1, 0, 0],
      [-s, 0, c, 0],
      [0, 0, 0, 1]
    ];
  }

  function rotateZ3D(deg) {
    const r = degToRad(deg), c = Math.cos(r), s = Math.sin(r);
    return [
      [c, -s, 0, 0],
      [s, c, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1]
    ];
  }

  function transformPoint3D(M, pt) {
    const p = toVec3(pt);
    const wIn = Array.isArray(pt) ? (pt.length >= 4 ? Number(pt[3]) : 1) : (pt && pt.w != null ? Number(pt.w) : 1);
    const v = matVec(M, [p[0], p[1], p[2], wIn]);
    const validW = Math.abs(v[3]) > EPS;
    return {
      x: round(v[0], 4),
      y: round(v[1], 4),
      z: round(v[2], 4),
      w: round(v[3], 4),
      ndc: validW ? makeVec3(round(v[0] / v[3], 4), round(v[1] / v[3], 4), round(v[2] / v[3], 4)) : null
    };
  }

  function lookAt3D(eye, center, up) {
    const e = toVec3(eye);
    const c = toVec3(center);
    const upV = toVec3(up || [0, 1, 0]);
    const n = vec3.normalize(vec3.sub(e, c));
    const u = vec3.normalize(vec3.cross(upV, n));
    const v = vec3.cross(n, u);
    const matrix = [
      [u[0], u[1], u[2], -vec3.dot(u, e)],
      [v[0], v[1], v[2], -vec3.dot(v, e)],
      [n[0], n[1], n[2], -vec3.dot(n, e)],
      [0, 0, 0, 1]
    ];
    return { matrix: matRound(matrix, 4), rawMatrix: matrix, u: vec3.round(u, 4), v: vec3.round(v, 4), n: vec3.round(n, 4) };
  }

  function ortho3D(l, r, b, t, n, f) {
    if (Math.abs(r - l) < EPS || Math.abs(t - b) < EPS || Math.abs(f - n) < EPS) {
      throw new Error('正交投影视景体边界不能重合');
    }
    return [
      [2 / (r - l), 0, 0, -(r + l) / (r - l)],
      [0, 2 / (t - b), 0, -(t + b) / (t - b)],
      [0, 0, -2 / (f - n), -(f + n) / (f - n)],
      [0, 0, 0, 1]
    ];
  }

  function frustum3D(l, r, b, t, n, f) {
    if (n <= 0 || f <= n) throw new Error('透视投影需满足 0 < near < far');
    if (Math.abs(r - l) < EPS || Math.abs(t - b) < EPS) throw new Error('视景体左右或上下边界不能重合');
    return [
      [(2 * n) / (r - l), 0, (r + l) / (r - l), 0],
      [0, (2 * n) / (t - b), (t + b) / (t - b), 0],
      [0, 0, -(f + n) / (f - n), (-2 * f * n) / (f - n)],
      [0, 0, -1, 0]
    ];
  }

  function perspective3D(fovyDeg, aspect, n, f) {
    if (fovyDeg <= 0 || fovyDeg >= 180) throw new Error('视角 fovy 须在 (0°, 180°) 之间');
    if (aspect <= 0) throw new Error('宽高比 aspect 必须大于 0');
    const t = n * Math.tan(degToRad(fovyDeg) / 2);
    const r = t * aspect;
    return frustum3D(-r, r, -t, t, n, f);
  }

  /* =====================================================================
     2. Bresenham & DDA 直线逐点算法
     ===================================================================== */
  function bresenham(x0, y0, x1, y1) {
    x0 = Math.round(Number(x0));
    y0 = Math.round(Number(y0));
    x1 = Math.round(Number(x1));
    y1 = Math.round(Number(y1));
    if (![x0, y0, x1, y1].every(Number.isFinite)) throw new Error('端点坐标必须是有效整数');

    const dx = x1 - x0;
    const dy = y1 - y0;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    const sx = dx >= 0 ? 1 : -1;
    const sy = dy >= 0 ? 1 : -1;
    const xMajor = adx >= ady;

    const steps = [];
    const points = [];

    if (adx === 0 && ady === 0) {
      points.push([x0, y0]);
      steps.push({ step: 0, x: x0, y: y0, d: 0, dNext: null, decision: '单点', idealY: y0, err: 0 });
      return { x0: x0, y0: y0, x1: x1, y1: y1, dx: 0, dy: 0, adx: 0, ady: 0, major: 'x', d0: 0, incLow: 0, incHigh: 0, points: points, steps: steps };
    }

    if (xMajor) {
      const d0 = 2 * ady - adx;
      const incLow = 2 * ady;
      const incHigh = 2 * (ady - adx);
      let d = d0, x = x0, y = y0;
      const dirLow = sx > 0 ? 'E (右)' : 'W (左)';
      const dirHigh = sx > 0 ? (sy > 0 ? 'NE (右上)' : 'SE (右下)') : (sy > 0 ? 'NW (左上)' : 'SW (左下)');

      for (let k = 0; k <= adx; k++) {
        const idealY = y0 + (dy * (x - x0)) / dx;
        const isLast = k === adx;
        const dCur = d;
        let decision = '终点';
        let dNext = null;
        if (!isLast) {
          if (dCur < 0) {
            decision = dirLow;
            dNext = dCur + incLow;
          } else {
            decision = dirHigh;
            dNext = dCur + incHigh;
          }
        }
        points.push([x, y]);
        steps.push({
          step: k,
          x: x,
          y: y,
          d: dCur,
          dNext: dNext,
          decision: decision,
          idealY: round(idealY, 3),
          err: round(y - idealY, 3)
        });
        if (!isLast) {
          x += sx;
          if (dCur >= 0) y += sy;
          d = dNext;
        }
      }
      return { x0: x0, y0: y0, x1: x1, y1: y1, dx: dx, dy: dy, adx: adx, ady: ady, slope: round(dy / dx, 4), major: 'x', d0: d0, incLow: incLow, incHigh: incHigh, points: points, steps: steps };
    } else {
      const d0 = 2 * adx - ady;
      const incLow = 2 * adx;
      const incHigh = 2 * (adx - ady);
      let d = d0, x = x0, y = y0;
      const dirLow = sy > 0 ? 'N (上)' : 'S (下)';
      const dirHigh = sy > 0 ? (sx > 0 ? 'NE (右上)' : 'NW (左上)') : (sx > 0 ? 'SE (右下)' : 'SW (左下)');

      for (let k = 0; k <= ady; k++) {
        const idealX = x0 + (dx * (y - y0)) / dy;
        const isLast = k === ady;
        const dCur = d;
        let decision = '终点';
        let dNext = null;
        if (!isLast) {
          if (dCur < 0) {
            decision = dirLow;
            dNext = dCur + incLow;
          } else {
            decision = dirHigh;
            dNext = dCur + incHigh;
          }
        }
        points.push([x, y]);
        steps.push({
          step: k,
          x: x,
          y: y,
          d: dCur,
          dNext: dNext,
          decision: decision,
          idealX: round(idealX, 3),
          err: round(x - idealX, 3)
        });
        if (!isLast) {
          y += sy;
          if (dCur >= 0) x += sx;
          d = dNext;
        }
      }
      return { x0: x0, y0: y0, x1: x1, y1: y1, dx: dx, dy: dy, adx: adx, ady: ady, slope: dx === 0 ? Infinity : round(dy / dx, 4), major: 'y', d0: d0, incLow: incLow, incHigh: incHigh, points: points, steps: steps };
    }
  }

  function ddaLine(x0, y0, x1, y1) {
    x0 = Number(x0); y0 = Number(y0); x1 = Number(x1); y1 = Number(y1);
    const dx = x1 - x0, dy = y1 - y0;
    const count = Math.max(Math.abs(dx), Math.abs(dy));
    const xInc = count === 0 ? 0 : dx / count;
    const yInc = count === 0 ? 0 : dy / count;
    const steps = [], points = [];
    let x = x0, y = y0;
    for (let k = 0; k <= count; k++) {
      const px = Math.round(x), py = Math.round(y);
      points.push([px, py]);
      steps.push({ step: k, xf: round(x, 3), yf: round(y, 3), x: px, y: py });
      x += xInc;
      y += yInc;
    }
    return { x0: x0, y0: y0, x1: x1, y1: y1, dx: dx, dy: dy, count: count, xInc: round(xInc, 4), yInc: round(yInc, 4), points: points, steps: steps };
  }

  /* =====================================================================
     3. 线段裁剪：Cohen-Sutherland（TBRL=8/4/2/1）与 Liang-Barsky
     ===================================================================== */
  const CS_LEFT = 1;   // 0001
  const CS_RIGHT = 2;  // 0010
  const CS_BOTTOM = 4; // 0100
  const CS_TOP = 8;    // 1000

  function outcode(x, y, rect) {
    const w = normRect(rect);
    let code = 0;
    const labels = [];
    if (y > w.ymax) { code |= CS_TOP; labels.push('上(T)'); }
    else if (y < w.ymin) { code |= CS_BOTTOM; labels.push('下(B)'); }
    if (x > w.xmax) { code |= CS_RIGHT; labels.push('右(R)'); }
    else if (x < w.xmin) { code |= CS_LEFT; labels.push('左(L)'); }
    return {
      code: code,
      bits: code.toString(2).padStart(4, '0'),
      labels: labels.length ? labels : ['窗口内']
    };
  }

  function cohenSutherland(x0, y0, x1, y1, rect) {
    const w = normRect(rect);
    let ax = Number(x0), ay = Number(y0), bx = Number(x1), by = Number(y1);
    let c0 = outcode(ax, ay, w);
    let c1 = outcode(bx, by, w);

    const original = {
      x0: round(ax, 4), y0: round(ay, 4),
      x1: round(bx, 4), y1: round(by, 4),
      p0: makePt2(round(ax, 4), round(ay, 4)),
      p1: makePt2(round(bx, 4), round(by, 4)),
      code0: c0.code, bits0: c0.bits,
      code1: c1.code, bits1: c1.bits
    };

    const trivialAccept = (c0.code | c1.code) === 0;
    const trivialReject = (c0.code & c1.code) !== 0;
    const steps = [];
    let accepted = false;

    for (let iter = 1; iter <= 16; iter++) {
      if ((c0.code | c1.code) === 0) {
        accepted = true;
        steps.push({
          iter: iter,
          action: 'accept',
          endpoint: '-',
          edge: '全部入窗',
          bits0: c0.bits,
          bits1: c1.bits,
          p0: makePt2(round(ax, 4), round(ay, 4)),
          p1: makePt2(round(bx, 4), round(by, 4)),
          note: 'code0 | code1 = 0000，简取保留'
        });
        break;
      }
      if ((c0.code & c1.code) !== 0) {
        accepted = false;
        steps.push({
          iter: iter,
          action: 'reject',
          endpoint: '-',
          edge: '同侧在窗外',
          bits0: c0.bits,
          bits1: c1.bits,
          p0: makePt2(round(ax, 4), round(ay, 4)),
          p1: makePt2(round(bx, 4), round(by, 4)),
          note: 'code0 & code1 = ' + (c0.code & c1.code).toString(2).padStart(4, '0') + ' ≠ 0000，简弃'
        });
        break;
      }

      const pickP0 = c0.code !== 0;
      const outC = pickP0 ? c0.code : c1.code;
      const oldPt = pickP0 ? makePt2(round(ax, 4), round(ay, 4)) : makePt2(round(bx, 4), round(by, 4));
      const oldBits = pickP0 ? c0.bits : c1.bits;
      let nx, ny, edge;

      if (outC & CS_TOP) {
        ny = w.ymax;
        nx = Math.abs(by - ay) < EPS ? ax : ax + ((bx - ax) * (w.ymax - ay)) / (by - ay);
        edge = '上边界 y=' + fmt(w.ymax);
      } else if (outC & CS_BOTTOM) {
        ny = w.ymin;
        nx = Math.abs(by - ay) < EPS ? ax : ax + ((bx - ax) * (w.ymin - ay)) / (by - ay);
        edge = '下边界 y=' + fmt(w.ymin);
      } else if (outC & CS_RIGHT) {
        nx = w.xmax;
        ny = Math.abs(bx - ax) < EPS ? ay : ay + ((by - ay) * (w.xmax - ax)) / (bx - ax);
        edge = '右边界 x=' + fmt(w.xmax);
      } else {
        nx = w.xmin;
        ny = Math.abs(bx - ax) < EPS ? ay : ay + ((by - ay) * (w.xmin - ax)) / (bx - ax);
        edge = '左边界 x=' + fmt(w.xmin);
      }

      if (pickP0) {
        ax = nx; ay = ny;
        c0 = outcode(ax, ay, w);
      } else {
        bx = nx; by = ny;
        c1 = outcode(bx, by, w);
      }
      const newPt = makePt2(round(nx, 4), round(ny, 4));
      const newBits = pickP0 ? c0.bits : c1.bits;
      steps.push({
        iter: iter,
        action: 'clip',
        endpoint: pickP0 ? 'P0' : 'P1',
        edge: edge,
        oldPt: oldPt,
        oldBits: oldBits,
        newPt: newPt,
        newBits: newBits,
        bits0: c0.bits,
        bits1: c1.bits,
        note: (pickP0 ? 'P0' : 'P1') + '(' + oldBits + ') 与' + edge + '求交 → (' + fmt(newPt[0], 2) + ', ' + fmt(newPt[1], 2) + ') [' + newBits + ']'
      });
    }

    return {
      accepted: accepted,
      trivialAccept: trivialAccept,
      trivialReject: trivialReject,
      rect: w,
      original: original,
      clipped: accepted ? {
        x0: round(ax, 4), y0: round(ay, 4),
        x1: round(bx, 4), y1: round(by, 4),
        p0: makePt2(round(ax, 4), round(ay, 4)),
        p1: makePt2(round(bx, 4), round(by, 4))
      } : null,
      steps: steps
    };
  }

  function liangBarsky(x0, y0, x1, y1, rect) {
    const w = normRect(rect);
    const dx = x1 - x0, dy = y1 - y0;
    const p = [-dx, dx, -dy, dy];
    const q = [x0 - w.xmin, w.xmax - x0, y0 - w.ymin, w.ymax - y0];
    const names = ['左边界', '右边界', '下边界', '上边界'];
    let u1 = 0, u2 = 1;
    let accepted = true;
    const detail = [];

    for (let i = 0; i < 4; i++) {
      if (Math.abs(p[i]) < EPS) {
        if (q[i] < 0) {
          accepted = false;
          detail.push({ edge: names[i], p: 0, q: round(q[i], 4), role: '平行于边界且在外侧（舍弃）', u: null });
          break;
        }
        detail.push({ edge: names[i], p: 0, q: round(q[i], 4), role: '平行于边界且在内侧', u: null });
      } else {
        const r = q[i] / p[i];
        if (p[i] < 0) {
          u1 = Math.max(u1, r);
          detail.push({ edge: names[i], p: round(p[i], 4), q: round(q[i], 4), role: '入边 (p<0 → max u₁)', u: round(r, 4) });
        } else {
          u2 = Math.min(u2, r);
          detail.push({ edge: names[i], p: round(p[i], 4), q: round(q[i], 4), role: '出边 (p>0 → min u₂)', u: round(r, 4) });
        }
      }
    }
    if (u1 > u2) accepted = false;
    return {
      accepted: accepted,
      u1: round(u1, 4),
      u2: round(u2, 4),
      clipped: accepted ? {
        p0: makePt2(round(x0 + u1 * dx, 4), round(y0 + u1 * dy, 4)),
        p1: makePt2(round(x0 + u2 * dx, 4), round(y0 + u2 * dy, 4))
      } : null,
      detail: detail,
      rect: w
    };
  }

  /* =====================================================================
     4. Lambert 漫反射与 Phong 光照
     ===================================================================== */
  function mulCoeff(k, light, factor) {
    if (Array.isArray(k) || Array.isArray(light)) {
      const ka = Array.isArray(k) ? k : [k, k, k];
      const la = Array.isArray(light) ? light : [light, light, light];
      return [
        round(Number(ka[0]) * Number(la[0]) * factor, 4),
        round(Number(ka[1]) * Number(la[1]) * factor, 4),
        round(Number(ka[2]) * Number(la[2]) * factor, 4)
      ];
    }
    return round(Number(k) * Number(light) * factor, 4);
  }

  function addCoeff(a, b) {
    if (Array.isArray(a) || Array.isArray(b)) {
      const aa = Array.isArray(a) ? a : [a, a, a];
      const bb = Array.isArray(b) ? b : [b, b, b];
      return [round(aa[0] + bb[0], 4), round(aa[1] + bb[1], 4), round(aa[2] + bb[2], 4)];
    }
    return round(Number(a) + Number(b), 4);
  }

  function lambert(input) {
    const cfg = input || {};
    const nRaw = toVec3(cfg.normal != null ? cfg.normal : (cfg.n != null ? cfg.n : [0, 1, 0]));
    const lRaw = toVec3(cfg.light != null ? cfg.light : (cfg.l != null ? cfg.l : [1, 1, 0]));
    const nLen = vec3.len(nRaw);
    const lLen = vec3.len(lRaw);
    const nUnitRaw = vec3.normalize(nRaw);
    const lUnitRaw = vec3.normalize(lRaw);
    const dot = vec3.dot(nUnitRaw, lUnitRaw);
    const cosTheta = Math.max(0, dot);
    const angleDeg = radToDeg(Math.acos(clamp(dot, -1, 1)));

    const kd = cfg.kd != null ? cfg.kd : 0.8;
    const il = cfg.lightIntensity != null ? cfg.lightIntensity : (cfg.il != null ? cfg.il : 1.0);
    const atten = cfg.atten != null ? Number(cfg.atten) : 1.0;
    const diffuse = mulCoeff(kd, il, cosTheta * atten);

    let ambientTerm = 0;
    if (cfg.ambient != null) {
      ambientTerm = Array.isArray(cfg.ambient)
        ? cfg.ambient.map((v) => round(Number(v), 4))
        : round(Number(cfg.ambient), 4);
    } else if (cfg.ka != null && cfg.ia != null) {
      ambientTerm = mulCoeff(cfg.ka, cfg.ia, 1);
    }
    const total = addCoeff(diffuse, ambientTerm);

    return {
      nUnit: vec3.round(nUnitRaw, 4),
      lUnit: vec3.round(lUnitRaw, 4),
      nLen: round(nLen, 4),
      lLen: round(lLen, 4),
      dot: round(dot, 4),
      cosTheta: round(cosTheta, 4),
      angleDeg: round(angleDeg, 2),
      clamped: dot < 0,
      ambient: ambientTerm,
      diffuse: diffuse,
      total: total
    };
  }

  function phongLighting(input) {
    const cfg = input || {};
    const diff = lambert(cfg);
    const nHat = vec3.normalize(cfg.normal != null ? cfg.normal : (cfg.n != null ? cfg.n : [0, 1, 0]));
    const lHat = vec3.normalize(cfg.light != null ? cfg.light : (cfg.l != null ? cfg.l : [1, 1, 0]));
    const vHat = vec3.normalize(cfg.view != null ? cfg.view : (cfg.v != null ? cfg.v : [0, 0, 1]));
    const ks = cfg.ks != null ? cfg.ks : 0.5;
    const il = cfg.lightIntensity != null ? cfg.lightIntensity : (cfg.il != null ? cfg.il : 1.0);
    const shininess = cfg.shininess != null ? Number(cfg.shininess) : 32;
    const atten = cfg.atten != null ? Number(cfg.atten) : 1.0;

    let specDot = 0, rHat = null, hHat = null;
    if (diff.dot > 0) {
      if (cfg.blinn) {
        hHat = vec3.normalize(vec3.add(lHat, vHat));
        specDot = Math.max(0, vec3.dot(nHat, hHat));
      } else {
        rHat = vec3.normalize(vec3.reflect(lHat, nHat));
        specDot = Math.max(0, vec3.dot(rHat, vHat));
      }
    }
    const specular = mulCoeff(ks, il, (diff.dot > 0 ? Math.pow(specDot, shininess) : 0) * atten);
    const total = addCoeff(diff.total, specular);

    return {
      ambient: diff.ambient,
      diffuse: diff.diffuse,
      specular: specular,
      total: total,
      lambert: diff,
      rHat: rHat ? vec3.round(rHat, 4) : null,
      hHat: hHat ? vec3.round(hHat, 4) : null,
      specDot: round(specDot, 4),
      shininess: shininess
    };
  }

  /* =====================================================================
     5. 真实感雾化：Linear / Exp / Exp2 因子与颜色混合
     ===================================================================== */
  function fogFactor(mode, d, params) {
    const p = params || {};
    const dist = Math.max(0, Number(d) || 0);
    const m = String(mode || 'linear').toLowerCase();
    let f;
    if (m === 'linear') {
      const start = p.start != null ? Number(p.start) : 10;
      const end = p.end != null ? Number(p.end) : 50;
      if (Math.abs(end - start) < EPS) f = dist >= end ? 0 : 1;
      else f = (end - dist) / (end - start);
    } else if (m === 'exp') {
      const density = p.density != null ? Number(p.density) : 0.05;
      f = Math.exp(-density * dist);
    } else if (m === 'exp2') {
      const density = p.density != null ? Number(p.density) : 0.05;
      const x = density * dist;
      f = Math.exp(-(x * x));
    } else {
      throw new Error('未知雾化模式：' + mode);
    }
    return clamp(f, 0, 1);
  }

  function fog(input) {
    const cfg = input || {};
    const mode = String(cfg.mode || 'linear').toLowerCase();
    const d = Math.max(0, Number(cfg.d != null ? cfg.d : 25));
    const f = fogFactor(mode, d, cfg);
    const cs = cfg.surfaceColor != null ? cfg.surfaceColor : (cfg.cs != null ? cfg.cs : [0.8, 0.3, 0.2]);
    const cf = cfg.fogColor != null ? cfg.fogColor : (cfg.cf != null ? cfg.cf : [0.85, 0.88, 0.9]);
    let blended;
    if (Array.isArray(cs) && Array.isArray(cf)) {
      blended = cs.map((c, idx) => round(f * Number(c) + (1 - f) * Number(cf[idx] != null ? cf[idx] : 0), 4));
    } else {
      blended = round(f * Number(cs) + (1 - f) * Number(cf), 4);
    }
    return {
      mode: mode,
      d: round(d, 4),
      factor: round(f, 4),
      f: round(f, 4),
      oneMinusF: round(1 - f, 4),
      surfaceColor: cs,
      fogColor: cf,
      blended: blended
    };
  }

  /* =====================================================================
     6. de Boor-Cox B 样条基函数与曲线采样（k 为阶数，次数 degree = k - 1）
     ===================================================================== */
  // 按阶数 k（k >= 1，次数 p = k - 1）递推求值：教材 N_{i,k}(u)，约定 0/0 = 0
  function bsplineBasis(i, k, u, knots) {
    if (!Array.isArray(knots) || knots.length < 2) throw new Error('节点向量至少包含 2 个元素');
    if (k < 1) throw new Error('B 样条阶数 k 必须 >= 1');
    if (i < 0 || i + k >= knots.length) return 0;

    // 定位节点向量中最后一个非空区间，使闭合右端点满足单位分解
    let lastSpan = knots.length - 2;
    while (lastSpan > 0 && knots[lastSpan] >= knots[lastSpan + 1]) lastSpan--;
    const uMax = knots[lastSpan + 1];

    if (k === 1) {
      if (knots[i] <= u && u < knots[i + 1]) return 1;
      if (Math.abs(u - uMax) < EPS && i === lastSpan && knots[i] < knots[i + 1]) return 1;
      return 0;
    }

    const d1 = knots[i + k - 1] - knots[i];
    const d2 = knots[i + k] - knots[i + 1];
    const t1 = Math.abs(d1) > EPS ? ((u - knots[i]) / d1) * bsplineBasis(i, k - 1, u, knots) : 0;
    const t2 = Math.abs(d2) > EPS ? ((knots[i + k] - u) / d2) * bsplineBasis(i + 1, k - 1, u, knots) : 0;
    return t1 + t2;
  }

  // 生成节点向量：nCtrl 个控制点 + k 阶 => 共 nCtrl + k 个节点
  function bsplineKnots(nCtrl, k, type, normalize) {
    const deg = k - 1;
    if (nCtrl < k) throw new Error('控制点数必须 >= 阶数 k');
    const total = nCtrl + k;
    const knots = [];
    if (type === 'clamped' || type === 'quasi-uniform') {
      const inner = nCtrl - deg;
      for (let j = 0; j < total; j++) {
        if (j <= deg) knots.push(0);
        else if (j >= nCtrl) knots.push(normalize ? 1 : inner);
        else knots.push(normalize ? (j - deg) / inner : (j - deg));
      }
    } else {
      for (let j = 0; j < total; j++) {
        knots.push(normalize ? j / (total - 1) : j);
      }
    }
    return knots;
  }

  function bsplineCurve(controlPoints, k, knots, samples) {
    const pts = (controlPoints || []).map(toPt2);
    const n = pts.length;
    const order = Math.max(2, Math.round(Number(k) || 3));
    const deg = order - 1;
    if (n < order) throw new Error('控制点数 (' + n + ') 不能少于阶数 k=' + order);
    const U = (Array.isArray(knots) && knots.length === n + order)
      ? knots.map(Number)
      : bsplineKnots(n, order, 'clamped', false);

    const uMin = U[order - 1];
    const uMax = U[n];
    const count = Math.max(8, Math.round(Number(samples) || 80));
    const sampleList = [];
    const points = [];

    for (let s = 0; s <= count; s++) {
      const u = uMin + ((uMax - uMin) * s) / count;
      let x = 0, y = 0;
      const weights = [];
      for (let i = 0; i < n; i++) {
        const w = bsplineBasis(i, order, u, U);
        weights.push(round(w, 5));
        x += w * pts[i][0];
        y += w * pts[i][1];
      }
      const rx = round(x, 4), ry = round(y, 4);
      sampleList.push({ u: round(u, 4), x: rx, y: ry, weights: weights });
      points.push([rx, ry]);
    }

    return {
      k: order,
      degree: deg,
      knots: U,
      domain: [round(uMin, 4), round(uMax, 4)],
      samples: sampleList,
      points: points
    };
  }

  function bezierPoint(controlPoints, t) {
    let pts = (controlPoints || []).map(toPt2);
    while (pts.length > 1) {
      const next = [];
      for (let i = 0; i < pts.length - 1; i++) {
        next.push([
          (1 - t) * pts[i][0] + t * pts[i + 1][0],
          (1 - t) * pts[i][1] + t * pts[i + 1][1]
        ]);
      }
      pts = next;
    }
    return makePt2(round(pts[0][0], 4), round(pts[0][1], 4));
  }

  function bezierCurve(controlPoints, samples) {
    const count = Math.max(8, Math.round(Number(samples) || 80));
    const out = [];
    for (let s = 0; s <= count; s++) {
      const p = bezierPoint(controlPoints, s / count);
      out.push([p[0], p[1]]);
    }
    return out;
  }

  return {
    clamp: clamp,
    round: round,
    fmt: fmt,
    degToRad: degToRad,
    radToDeg: radToDeg,
    vec3: vec3,

    // 矩阵与 2D/3D 变换（契约主名 + 兼容别名）
    matMul: matMul,
    matVec: matVec,
    matRound: matRound,
    identity2D: identity2D,
    translate2D: translate2D,
    scale2D: scale2D,
    rotate2D: rotate2D,
    shear2D: shear2D,
    reflect2D: reflect2D,
    rotateAround2D: rotateAround2D,
    scaleAround2D: scaleAround2D,
    transformPoint2D: transformPoint2D,
    compose2D: compose2D,

    identity3D: identity3D,
    translate3D: translate3D,
    scale3D: scale3D,
    rotateX3D: rotateX3D,
    rotateY3D: rotateY3D,
    rotateZ3D: rotateZ3D,
    transformPoint3D: transformPoint3D,
    lookAt3D: lookAt3D,
    ortho3D: ortho3D,
    frustum3D: frustum3D,
    perspective3D: perspective3D,

    // 直线绘制
    bresenham: bresenham,
    bresenhamLine: bresenham,
    ddaLine: ddaLine,

    // 裁剪
    outcode: outcode,
    csCode: outcode,
    cohenSutherland: cohenSutherland,
    liangBarsky: liangBarsky,

    // 光照与雾化
    lambert: lambert,
    lambertDiffuse: lambert,
    phongLighting: phongLighting,
    fogFactor: fogFactor,
    fog: fog,
    fogBlend: fog,

    // B 样条与 Bézier
    bsplineBasis: bsplineBasis,
    bsplineKnots: bsplineKnots,
    bsplineCurve: bsplineCurve,
    bezierPoint: bezierPoint,
    bezierCurve: bezierCurve
  };
});
