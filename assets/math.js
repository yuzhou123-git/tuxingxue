/* 数学公式排版辅助层（本地 KaTeX，无 CDN，专为计算机图形学公式优化）
 * 约定：
 * - 行内公式：<span class="math" data-tex="TeX">可选可读降级</span>
 * - 块级公式：<div class="math-block" data-tex="TeX">可选可读降级</div>
 *   （同时兼容 <span class="math math-display" data-display="1" data-tex="TeX">）
 * - 支持矩阵、向量、分数、分段函数等完整 KaTeX 语法；
 * - 若正文中出现遗漏的 $$...$$ 或 $...$，自动安全升级渲染，确保页面不出现裸 LaTeX 源码。
 */
(function (root) {
  'use strict';

  const K = root.katex || null;

  const KATEX_MACROS = {
    '\\bm': '\\boldsymbol',
    '\\R': '\\mathbb{R}',
    '\\deg': '^\\circ'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, '&#96;');
  }

  const SYMBOLS = [
    [/\\dfrac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)'],
    [/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)'],
    [/\\tfrac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)'],
    [/\\sqrt\s*\{([^{}]*)\}/g, '√($1)'],
    [/\\(?:text|mathrm|mathbf|mathit|operatorname|boldsymbol|bm|textbf|textit|mathbb|vec|hat|bar|overline)\s*\{([^{}]*)\}/g, '$1'],
    [/\\(?:left|right|big|Big|bigg|Bigg)\b/g, ''],
    [/\\begin\{(?:p|b|v|V)?matrix\}/g, '['],
    [/\\end\{(?:p|b|v|V)?matrix\}/g, ']'],
    [/\\begin\{cases\}/g, '{ '],
    [/\\end\{cases\}/g, ' }'],
    [/\\begin\{aligned\}/g, ''],
    [/\\end\{aligned\}/g, ''],
    [/\\times\b/g, '×'], [/\\cdot\b/g, '·'], [/\\div\b/g, '÷'],
    [/\\pm\b/g, '±'], [/\\mp\b/g, '∓'],
    [/\\leq?\b/g, '≤'], [/\\geq?\b/g, '≥'], [/\\neq?\b/g, '≠'],
    [/\\approx\b/g, '≈'], [/\\equiv\b/g, '≡'], [/\\sim\b/g, '~'],
    [/\\sum\b/g, 'Σ'], [/\\prod\b/g, '∏'], [/\\int\b/g, '∫'],
    [/\\Delta\b/g, 'Δ'], [/\\delta\b/g, 'δ'], [/\\alpha\b/g, 'α'],
    [/\\beta\b/g, 'β'], [/\\gamma\b/g, 'γ'], [/\\theta\b/g, 'θ'],
    [/\\phi\b/g, 'φ'], [/\\varphi\b/g, 'φ'], [/\\pi\b/g, 'π'],
    [/\\sigma\b/g, 'σ'], [/\\rho\b/g, 'ρ'], [/\\lambda\b/g, 'λ'],
    [/\\mu\b/g, 'μ'], [/\\omega\b/g, 'ω'], [/\\epsilon\b/g, 'ε'],
    [/\\varepsilon\b/g, 'ε'], [/\\partial\b/g, '∂'], [/\\nabla\b/g, '∇'],
    [/\\cup\b/g, '∪'], [/\\cap\b/g, '∩'], [/\\setminus\b/g, '\\'],
    [/\\oplus\b/g, '⊕'], [/\\otimes\b/g, '⊗'], [/\\circ\b/g, '°'],
    [/\\perp\b/g, '⊥'], [/\\parallel\b/g, '∥'], [/\\angle\b/g, '∠'],
    [/\\ll\b/g, '≪'], [/\\gg\b/g, '≫'],
    [/\\lor\b/g, '∨'], [/\\land\b/g, '∧'],
    [/\\Rightarrow\b/g, '⇒'], [/\\Leftrightarrow\b/g, '⇔'],
    [/\\rightarrow\b/g, '→'], [/\\to\b/g, '→'], [/\\leftarrow\b/g, '←'],
    [/\\in\b/g, '∈'], [/\\notin\b/g, '∉'], [/\\infty\b/g, '∞'],
    [/\\cdots\b|\\ldots\b|\\dots\b/g, '…'],
    [/\\(max|min|cos|sin|tan|cot|exp|ln|log|det|clamp)\b/g, '$1'],
    [/\\bmod\b/g, 'mod'], [/\\pmod\s*\{([^{}]*)\}/g, ' (mod $1)'],
    [/\\%/g, '%'], [/\\\{/g, '{'], [/\\\}/g, '}'], [/\\_/g, '_'], [/\\&/g, '&'],
    [/\\[,;:!]|\\quad|\\qquad/g, ' '],
    [/\\\\/g, '; ']
  ];

  const SUB_MAP = {
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
    '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
    'a': 'ₐ', 'e': 'ₑ', 'h': 'ₕ', 'i': 'ᵢ', 'j': 'ⱼ', 'k': 'ₖ', 'l': 'ₗ', 'm': 'ₘ', 'n': 'ₙ',
    'o': 'ₒ', 'p': 'ₚ', 'r': 'ᵣ', 's': 'ₛ', 't': 'ₜ', 'u': 'ᵤ', 'v': 'ᵥ', 'x': 'ₓ'
  };
  const SUP_MAP = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
    '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', 'n': 'ⁿ', 'i': 'ⁱ', 'x': 'ˣ'
  };

  function scriptText(content, map, fallbackPrefix) {
    const chars = Array.from(String(content));
    if (chars.length && chars.every((ch) => Object.prototype.hasOwnProperty.call(map, ch))) {
      return chars.map((ch) => map[ch]).join('');
    }
    return fallbackPrefix + '(' + content + ')';
  }

  /** 将 TeX 片段转为可读纯文本（仅作降级兜底，不露出反斜杠源码） */
  function plainFromTex(tex) {
    let s = String(tex == null ? '' : tex);
    const texLike = /\\[A-Za-z]+|[_^]\{|\\\(|\\\[/.test(s);
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      for (const [re, rep] of SYMBOLS) {
        const next = s.replace(re, rep);
        if (next !== s) { s = next; changed = true; }
      }
      if (!changed) break;
    }
    s = s.replace(/\\[()[\]]/g, '');
    if (texLike) {
      s = s
        .replace(/_\{([^{}]*)\}/g, (m, c) => scriptText(c, SUB_MAP, ''))
        .replace(/\^\{([^{}]*)\}/g, (m, c) => scriptText(c, SUP_MAP, '^'))
        .replace(/_([A-Za-z0-9+\-=])/g, (m, c) => scriptText(c, SUB_MAP, ''))
        .replace(/\^([A-Za-z0-9+\-=])/g, (m, c) => scriptText(c, SUP_MAP, '^'));
    }
    s = s.replace(/[{}]/g, '');
    s = s.replace(/\\([A-Za-z]+)/g, '$1');
    return s.replace(/[ \t]{2,}/g, ' ').trim();
  }

  function normalizeTex(raw) {
    return String(raw == null ? '' : raw)
      .replace(/\u2212/g, '-')
      .replace(/^\s+|\s+$/g, '');
  }

  function katexOptions(display) {
    return {
      displayMode: !!display,
      throwOnError: true,
      strict: 'ignore',
      trust: false,
      output: 'html',
      macros: Object.assign({}, KATEX_MACROS)
    };
  }

  /** 生成公式占位 HTML（行内用 span.math，块级用 div.math-block） */
  function tex(source, fallback, opts) {
    opts = opts || {};
    const display = !!opts.display;
    const fb = (fallback != null && fallback !== '') ? fallback : escapeHtml(plainFromTex(source));
    if (display) {
      const cls = 'math-block' + (opts.className ? ' ' + opts.className : '');
      return '<div class="' + cls + '" data-tex="' + escapeAttr(source) + '" data-display="1">' + fb + '</div>';
    }
    const cls = 'math' + (opts.className ? ' ' + opts.className : '');
    return '<span class="' + cls + '" data-tex="' + escapeAttr(source) + '">' + fb + '</span>';
  }

  /** 判断 [data-tex] 元素是否为块级公式 */
  function isDisplayEl(el) {
    if (!el) return false;
    if (el.hasAttribute && el.hasAttribute('data-display')) {
      const val = el.getAttribute('data-display');
      return val !== '0' && val !== 'false';
    }
    if (el.classList && (el.classList.contains('math-block') || el.classList.contains('math-display'))) return true;
    return el.tagName === 'DIV';
  }

  /** 给宽表格套一层横向滚动容器，防止窄屏撑破或裁剪 */
  function wrapTables(container) {
    if (!container || !container.querySelectorAll || typeof document === 'undefined') return;
    const tables = container.querySelectorAll('table.compare-table, table.state-table, table.step-table');
    for (const table of tables) {
      const parent = table.parentElement;
      if (!parent || parent.classList.contains('table-scroll')) continue;
      const wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      parent.insertBefore(wrap, table);
      wrap.appendChild(table);
    }
  }

  // 匹配 $$...$$、\[...\]、\(...\)、$...$
  const MATH_TOKEN = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$((?:\\.|[^$\\\n])+?)\$/g;
  const BARE_TEX = /\\[A-Za-z]+|\\[,;:!]/;

  function looksLikeCurrency(raw, matchIndex, matchLen, inner) {
    const nextChar = raw[matchIndex + matchLen] || '';
    if (/\d/.test(nextChar) && /^\d[\d,.\s]*[\u4e00-\u9fa5]/.test(inner)) return true;
    if (/^\d[\d,.]*\s+[\u4e00-\u9fa5]/.test(inner)) return true;
    return false;
  }

  /** 安全扫描普通文本节点中可能遗漏的 $$...$$ / $...$ 并转为 [data-tex] 节点，防止裸源码泄露 */
  function upgradeStrayDelimiters(container) {
    if (!container || typeof document === 'undefined' || !document.createTreeWalker || typeof NodeFilter === 'undefined') return;
    const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA', 'INPUT', 'SVG', 'NOSCRIPT']);
    const textNodes = [];
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        const val = node.nodeValue || '';
        if (val.indexOf('$') === -1 && val.indexOf('\\(') === -1 && val.indexOf('\\[') === -1) {
          return NodeFilter.FILTER_REJECT;
        }
        let p = node.parentElement;
        while (p) {
          if (
            SKIP_TAGS.has(p.tagName) ||
            p.isContentEditable ||
            (p.getAttribute && p.getAttribute('contenteditable') === 'true') ||
            p.hasAttribute('data-tex') ||
            p.classList.contains('katex')
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          if (p === container) break;
          p = p.parentElement;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let cur;
    while ((cur = walker.nextNode())) textNodes.push(cur);

    for (const node of textNodes) {
      const text = node.nodeValue || '';
      MATH_TOKEN.lastIndex = 0;
      let match;
      let last = 0;
      let matched = false;
      const frag = document.createDocumentFragment();
      while ((match = MATH_TOKEN.exec(text))) {
        const display = !!(match[1] || match[2]);
        const src = (match[1] != null ? match[1] : (match[2] != null ? match[2] : (match[3] != null ? match[3] : match[4] || ''))).trim();
        if (match[4] != null && looksLikeCurrency(text, match.index, match[0].length, src)) {
          continue;
        }
        if (!src) continue;
        matched = true;
        if (match.index > last) frag.appendChild(document.createTextNode(text.slice(last, match.index)));
        const el = document.createElement(display ? 'div' : 'span');
        el.className = display ? 'math-block' : 'math';
        el.setAttribute('data-tex', src);
        if (display) el.setAttribute('data-display', '1');
        frag.appendChild(el);
        last = match.index + match[0].length;
      }
      if (matched) {
        if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        if (node.parentNode) node.parentNode.replaceChild(frag, node);
      }
    }
  }

  /** 渲染容器内全部 [data-tex] 公式，支持重复调用（已渲染节点跳过） */
  function render(container) {
    if (!container) return { rendered: 0, failed: 0, pending: 0 };
    upgradeStrayDelimiters(container);

    const list = [];
    if (container.nodeType === 1 && container.matches && container.matches('[data-tex]')) list.push(container);
    if (container.querySelectorAll) {
      const found = container.querySelectorAll('[data-tex]');
      for (let i = 0; i < found.length; i++) list.push(found[i]);
    }
    let rendered = 0, failed = 0, pending = 0;
    for (const el of list) {
      if (el.isContentEditable || (el.closest && el.closest('[contenteditable="true"]'))) continue;
      if (el.getAttribute('data-math-state') === 'done') continue;
      const source = normalizeTex(el.getAttribute('data-tex') || '');
      const display = isDisplayEl(el);
      if (display) el.classList.add('math-block');
      if (!source) {
        el.setAttribute('data-math-state', 'done');
        continue;
      }
      if (!K || typeof K.render !== 'function') {
        if (!el.textContent.trim()) el.textContent = plainFromTex(source);
        el.classList.add('math-pending');
        pending++;
        continue;
      }
      try {
        K.render(source, el, katexOptions(display));
        el.classList.add('is-rendered');
        el.classList.remove('math-pending', 'math-fallback', 'math-error');
        el.setAttribute('data-math-state', 'done');
        rendered++;
      } catch (err) {
        if (!el.textContent.trim()) el.textContent = plainFromTex(source);
        el.classList.add('math-fallback');
        el.setAttribute('data-math-state', 'fallback');
        failed++;
      }
    }
    wrapTables(container);
    return { rendered: rendered, failed: failed, pending: pending };
  }

  function renderOne(source, display) {
    const text = normalizeTex(source);
    if (!text) return '';
    const tag = display ? 'div' : 'span';
    const wrapClass = display ? 'math-block' : 'math';
    if (K && typeof K.renderToString === 'function') {
      try {
        const html = K.renderToString(text, katexOptions(display));
        return '<' + tag + ' class="' + wrapClass + ' is-rendered">' + html + '</' + tag + '>';
      } catch (err) {
        return '<' + tag + ' class="' + wrapClass + ' math-fallback">' + escapeHtml(plainFromTex(text)) + '</' + tag + '>';
      }
    }
    return '<' + tag + ' class="' + wrapClass + ' math-fallback">' + escapeHtml(plainFromTex(text)) + '</' + tag + '>';
  }

  function upgradeBareScripts(html) {
    return html
      .replace(/\b(NDC|CSG|ET|AET|RGB|RGBA|[A-Z])_([A-Za-z0-9]{1,4})\b/g, '$1<sub>$2</sub>')
      .replace(/\b([a-z])_([0-9]{1,3}|[a-z])\b/g, '$1<sub>$2</sub>')
      .replace(/\b([A-Za-z0-9])\^([0-9A-Za-z]{1,3})\b/g, '$1<sup>$2</sup>');
  }

  function textWithBareTex(segment) {
    if (!BARE_TEX.test(segment)) return upgradeBareScripts(escapeHtml(segment));
    return upgradeBareScripts(escapeHtml(plainFromTex(segment)));
  }

  /** 将 AI 评卷返回的纯文本安全转为排版后 HTML */
  function richText(raw) {
    const s = String(raw == null ? '' : raw).replace(/\r\n?/g, '\n');
    if (!s) return '';
    let out = '';
    let last = 0;
    let m;
    MATH_TOKEN.lastIndex = 0;
    while ((m = MATH_TOKEN.exec(s))) {
      if (m.index > last) out += textWithBareTex(s.slice(last, m.index)).replace(/\n/g, '<br>');
      const display = !!(m[1] || m[2]);
      const displayTex = m[1] != null ? m[1] : (m[2] != null ? m[2] : null);
      const inlineTex = m[3] != null ? m[3] : (m[4] != null ? m[4] : null);
      const source = (displayTex != null ? displayTex : inlineTex || '').trim();
      const isSingleDollar = m[4] != null;
      if (isSingleDollar && looksLikeCurrency(s, m.index, m[0].length, source)) {
        out += escapeHtml('$');
        last = m.index + 1;
        MATH_TOKEN.lastIndex = last;
        continue;
      }
      if (source) out += renderOne(source, display);
      else if (m[0]) out += escapeHtml(m[0]);
      last = m.index + m[0].length;
    }
    if (last < s.length) out += textWithBareTex(s.slice(last)).replace(/\n/g, '<br>');
    return out;
  }

  const api = {
    katex: K,
    tex: tex,
    render: render,
    renderOne: renderOne,
    wrapTables: wrapTables,
    richText: richText,
    plainFromTex: plainFromTex,
    escapeHtml: escapeHtml,
    isReady: function () { return !!(K && typeof K.render === 'function'); }
  };

  root.CGMath = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
