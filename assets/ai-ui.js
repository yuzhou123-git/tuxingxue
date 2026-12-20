/* 计算机图形学 AI 评卷弹窗 UI（清爽现代、无冗余小字） */
(function (root) {
  'use strict';

  const CFG = root.CGAIConfig;
  const AI = root.CGAI;
  const M = root.CGMath;
  const doc = root.document;

  const S = {
    open: false,
    options: null,
    answerText: '',
    images: [],
    uploadMsg: null,
    result: null,
    resultFromCache: false,
    error: null,
    busy: false,
    testing: false,
    uploading: false,
    startedAt: 0,
    timer: null,
    abort: null,
    lastFocused: null,
    settingsOpen: false,
    advancedOpen: false,
    contextOpen: false,
    settingsMsg: null,
    focusAfterRender: '',
    dragDepth: 0,
    runId: 0
  };

  function overlay() { return doc.getElementById('aiOverlay'); }
  function panel() { return doc.getElementById('aiModalPanel'); }
  function esc(value) {
    return M ? M.escapeHtml(value) : String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }
  function attr(value) { return esc(value).replace(/`/g, '&#96;'); }
  const reduceMotion = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function toast(message) {
    const el = doc.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function configInfo() {
    return CFG ? CFG.getConfigInfo() : {
      hasDefaultKey: false, hasOverride: false, model: 'deepseek-flash',
      apiUrl: '', defaultModel: 'deepseek-flash', defaultApiUrl: '',
      maxImages: 4, maxImageSide: 1280, timeoutMs: 90000
    };
  }

  function formatNumber(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '';
    return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
  }
  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n >= 1024 * 1024) return (n / 1048576).toFixed(1) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }
  function formatPercent(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '';
    return (Math.round(n * 10) / 10) + '%';
  }

  const ICONS = {
    sparkles: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/></svg>',
    camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.4"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    upload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>',
    alert: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 20h19L12 3z"/><path d="M12 9v5M12 17v.5"/></svg>',
    retry: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.2 4.2L19 6"/></svg>'
  };

  /* ================= 结构 HTML ================= */
  function settingsHTML() {
    const info = configInfo();
    const keyState = info.hasOverride ? '已使用自定义 Key' : (info.hasDefaultKey ? '已启用默认 Key' : '未配置 Key');
    const keyStateTone = info.hasOverride ? 'custom' : (info.hasDefaultKey ? 'default' : 'missing');
    const msg = S.settingsMsg ? '<p class="ai-settings-msg ' + (S.settingsMsg.type === 'error' ? 'error' : 'ok') + '" role="status">' + esc(S.settingsMsg.text) + '</p>' : '';
    const timeoutSec = Math.round((info.timeoutMs || 90000) / 1000);
    return '<details class="ai-settings"' + (S.settingsOpen ? ' open' : '') + '>' +
      '<summary>API 设置 <span class="ai-key-state ' + keyStateTone + '"><span class="ai-key-dot"></span>' + esc(keyState) + '</span></summary>' +
      '<div class="ai-settings-body">' +
        '<div class="ai-field">' +
          '<label for="aiKeyInput">覆盖 API Key（仅存本机浏览器）</label>' +
          '<input id="aiKeyInput" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="留空保持当前 Key；输入新 Key 可覆盖">' +
        '</div>' +
        '<div class="ai-settings-actions">' +
          '<button class="btn btn-secondary btn-sm" type="button" data-ai-action="save-key">保存 Key</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-ai-action="clear-key"' + (info.hasOverride ? '' : ' disabled') + '>恢复默认 Key</button>' +
          '<button class="btn btn-soft btn-sm" type="button" data-ai-action="test-api"' + (S.testing || S.busy ? ' disabled' : '') + '>' + (S.testing ? '测试中…' : '测试连接') + '</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-ai-action="reset-settings">恢复默认</button>' +
        '</div>' +
        msg +
        '<details class="ai-advanced"' + (S.advancedOpen ? ' open' : '') + '>' +
          '<summary>高级设置（模型、地址与超时）</summary>' +
          '<div class="ai-advanced-grid ai-advanced-grid-3">' +
            '<div class="ai-field"><label for="aiModelInput">模型</label><input id="aiModelInput" type="text" autocomplete="off" spellcheck="false" value="' + attr(info.model) + '"></div>' +
            '<div class="ai-field"><label for="aiUrlInput">API 地址</label><input id="aiUrlInput" type="text" autocomplete="off" spellcheck="false" value="' + attr(info.apiUrl) + '"></div>' +
            '<div class="ai-field"><label for="aiTimeoutInput">超时（秒）</label><input id="aiTimeoutInput" type="number" min="10" max="180" step="5" value="' + attr(timeoutSec) + '"></div>' +
          '</div>' +
          '<div class="ai-settings-actions"><button class="btn btn-secondary btn-sm" type="button" data-ai-action="save-advanced">保存高级设置</button></div>' +
        '</details>' +
      '</div>' +
    '</details>';
  }

  function contextHTML() {
    const o = S.options;
    const rubric = Array.isArray(o.rubric) && o.rubric.length
      ? '<div class="ai-rubric">' + o.rubric.map((r) => '<span class="ai-rubric-chip">' + r + '</span>').join('') + '</div>'
      : '';
    return '<details class="ai-context-details"' + (S.contextOpen ? ' open' : '') + '>' +
      '<summary><span class="ai-context-title">查看本题题干与评分标准</span></summary>' +
      '<div class="ai-context-scroll">' +
        '<div class="ai-context-stem">' + o.stemHtml + '</div>' +
        rubric +
        '<details class="ai-ref-details"><summary>展开参考答案</summary><div class="reference-body">' + o.answerHtml + '</div></details>' +
      '</div>' +
    '</details>';
  }

  function thumbsHTML() {
    if (!S.images.length) return '';
    return '<div class="ai-thumbs">' + S.images.map((img, i) =>
      '<div class="ai-thumb">' +
        '<img src="' + attr(img.dataUrl) + '" alt="手写照片 ' + (i + 1) + '">' +
        '<div class="ai-thumb-meta"><span>#' + (i + 1) + ' · ' + esc(formatBytes(img.bytes)) + '</span>' +
        '<button class="ai-thumb-remove" type="button" data-ai-action="remove-image" data-index="' + i + '" aria-label="移除照片 ' + (i + 1) + '"' + (S.busy ? ' disabled' : '') + '>' + ICONS.close + '</button></div>' +
      '</div>').join('') + '</div>';
  }

  function uploadSummaryHTML() {
    let msg = '';
    if (S.uploading) msg = '<div class="ai-upload-msg info">正在压缩图片，请稍候…</div>';
    else if (S.uploadMsg) msg = '<div class="ai-upload-msg ' + esc(S.uploadMsg.type === 'error' ? 'error' : (S.uploadMsg.type === 'ok' ? 'ok' : 'info')) + '">' + esc(S.uploadMsg.text) + '</div>';
    return msg;
  }

  function resultSectionHTML(title, items, tone, emptyText) {
    const list = Array.isArray(items) ? items : [];
    return '<section class="ai-result-section tone-' + tone + '">' +
      '<h4><span class="ai-section-dot"></span>' + esc(title) + '</h4>' +
      (list.length
        ? '<ul>' + list.map((item) => '<li>' + (M ? M.richText(item) : esc(item)) + '</li>').join('') + '</ul>'
        : '<p class="ai-empty">' + esc(emptyText) + '</p>') +
    '</section>';
  }

  function levelTone(percent) {
    if (percent >= 90) return 'excellent';
    if (percent >= 75) return 'good';
    if (percent >= 60) return 'pass';
    return 'weak';
  }

  function resultHTML() {
    const data = S.result.data;
    const meta = S.result.meta || {};
    const pct = Math.max(0, Math.min(100, Number(data.percent) || 0));
    const levelToneMap = { '优秀': 'excellent', '良好': 'good', '及格': 'pass', '待提高': 'weak' };
    const badgeTone = levelToneMap[data.level] || levelTone(pct);
    const levelColorMap = { excellent: '#15803d', good: '#1d4ed8', pass: '#b45309', weak: '#b91c1c' };
    const color = levelColorMap[badgeTone] || '#0f766e';
    const radius = 47;
    const circumference = 2 * Math.PI * radius;
    const dash = circumference * pct / 100;
    const o = S.options || {};
    const adoptBtn = o.onAdoptScore
      ? '<button class="btn btn-accent" type="button" data-ai-action="adopt-score">' + ICONS.check + '采纳 ' + esc(formatNumber(data.score)) + ' 分</button>'
      : '';
    const masteryBtns = o.onUpdateMastery
      ? '<span class="ai-mastery-sync"><span>同步掌握度：</span>' +
        '<button class="btn btn-soft btn-sm" type="button" data-ai-action="sync-mastery" data-rate="mastered">掌握</button>' +
        '<button class="btn btn-soft btn-sm" type="button" data-ai-action="sync-mastery" data-rate="fuzzy">模糊</button>' +
        '<button class="btn btn-soft btn-sm" type="button" data-ai-action="sync-mastery" data-rate="weak">不会</button></span>'
      : '';
    const recognizedSection = data.recognized
      ? '<section class="ai-recognized"><h4><span class="ai-section-dot"></span>识别出的手写内容</h4><div class="ai-recognized-text">' + (M ? M.richText(data.recognized) : esc(data.recognized)) + '</div></section>'
      : '';
    return '<div class="ai-result" tabindex="-1">' +
      '<div class="ai-result-top">' +
        '<div class="ai-score-ring" style="--ai-ring-color:' + color + '">' +
          '<svg viewBox="0 0 120 120" role="img" aria-label="AI 评分 ' + attr(formatNumber(data.score)) + ' 分">' +
            '<circle class="ai-ring-track" cx="60" cy="60" r="' + radius + '"></circle>' +
            '<circle class="ai-ring-value" cx="60" cy="60" r="' + radius + '" stroke-dasharray="' + dash.toFixed(2) + ' ' + circumference.toFixed(2) + '"></circle>' +
          '</svg>' +
          '<div class="ai-ring-label"><strong>' + esc(formatNumber(data.score)) + '</strong><span>/ ' + esc(formatNumber(data.full)) + ' 分</span></div>' +
        '</div>' +
        '<div class="ai-result-summary">' +
          '<div class="ai-result-badges"><span class="ai-level-badge ' + badgeTone + '">' + esc(data.level) + ' · ' + esc(formatPercent(data.percent)) + '</span></div>' +
          '<p class="ai-summary-text">' + (data.summary ? (M ? M.richText(data.summary) : esc(data.summary)) : '已完成评分。') + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="ai-result-grid">' +
        resultSectionHTML('得分亮点', data.correct, 'positive', '请对照参考答案自查。') +
        resultSectionHTML('遗漏要点', data.missing, 'warn', '未发现明显遗漏。') +
        resultSectionHTML('概念或计算错误', data.errors, 'danger', '未发现明显错误。') +
        resultSectionHTML('改进建议', data.suggestions, 'info', '暂无额外建议。') +
      '</div>' +
      recognizedSection +
      '<div class="ai-result-actions">' +
        adoptBtn +
        '<button class="btn btn-primary" type="button" data-ai-action="run">' + ICONS.retry + '重新评卷</button>' +
        masteryBtns +
        '<button class="btn btn-secondary" type="button" data-ai-action="close">关闭</button>' +
      '</div>' +
    '</div>';
  }

  function errorTitle(code) {
    const map = {
      AUTH: 'API Key 无效或无权限',
      RATE_LIMIT: '请求频繁或额度不足',
      TIMEOUT: '请求超时',
      NETWORK: '网络连接失败',
      BAD_RESPONSE: '接口返回异常',
      FORMAT: '结果解析失败',
      EMPTY_CONTENT: '模型返回为空',
      BAD_REQUEST: '请求被拒绝',
      TOO_LARGE: '图片请求体过大',
      SERVER: '服务暂不可用',
      NO_KEY: '未配置 API Key',
      EMPTY: '请先输入答案或上传照片'
    };
    return map[code] || 'AI 评卷失败';
  }

  function errorHTML() {
    const err = S.error;
    if (!err) return '';
    const showRetry = !['EMPTY', 'IMAGE_TYPE', 'IMAGE_DECODE', 'IMAGE_SIZE'].includes(err.code);
    const showSettings = ['AUTH', 'NO_KEY', 'BAD_REQUEST', 'TOO_LARGE'].includes(err.code);
    return '<div class="ai-error-box" id="aiErrorRegion" role="alert" tabindex="-1">' +
      '<div class="ai-error-head"><span class="ai-error-icon">' + ICONS.alert + '</span><strong>' + esc(errorTitle(err.code)) + '</strong></div>' +
      '<p class="ai-error-message">' + esc(err.message || '评卷失败，请重试。') + '</p>' +
      '<div class="ai-error-actions">' +
        (showRetry ? '<button class="btn btn-primary btn-sm" type="button" data-ai-action="run">' + ICONS.retry + '重试</button>' : '') +
        (showSettings ? '<button class="btn btn-secondary btn-sm" type="button" data-ai-action="focus-settings">打开 API 设置</button>' : '') +
      '</div>' +
    '</div>';
  }

  function loadingHTML() {
    return '<div class="ai-loading" id="aiLoadingRegion" role="status" aria-live="polite">' +
      '<span class="ai-spinner" aria-hidden="true"></span>' +
      '<div><strong>正在对照采分点评分…</strong><p>已等待 <span id="aiElapsed">0.0</span> 秒</p></div>' +
    '</div>';
  }

  function modalHTML() {
    const o = S.options;
    const busy = S.busy;
    const info = configInfo();
    let region = '';
    if (busy) region = loadingHTML();
    else if (S.error) region = errorHTML();
    else if (S.result) region = resultHTML();
    return '<div class="ai-modal-head">' +
        '<div class="ai-modal-title-wrap">' +
          '<h2 id="aiModalTitle">AI 评卷</h2>' +
          '<div class="ai-modal-sub"><span class="ai-modal-qtitle">' + esc(o.title || '主观题') + '</span><span class="ai-points-chip">满分 ' + esc(formatNumber(o.points)) + ' 分</span></div>' +
        '</div>' +
        '<button class="ai-close" type="button" data-ai-action="close" aria-label="关闭 AI 评卷">' + ICONS.close + '</button>' +
      '</div>' +
      '<div class="ai-modal-body" tabindex="-1">' +
        contextHTML() +
        '<section class="ai-answer-block">' +
          '<div class="ai-block-head"><h3>文字作答</h3></div>' +
          '<textarea id="aiAnswerInput" rows="5" placeholder="输入关键词、公式推导或结论，也可直接上传手写照片…" aria-label="文字答案"' + (busy ? ' disabled' : '') + '>' + esc(S.answerText) + '</textarea>' +
        '</section>' +
        '<section class="ai-upload-block">' +
          '<div class="ai-block-head"><h3>手写照片（' + S.images.length + ' / ' + esc(info.maxImages || 4) + '）</h3></div>' +
          '<div class="ai-dropzone' + (S.images.length ? ' has-images' : '') + '" id="aiDropzone" role="button" tabindex="0" data-ai-action="pick-images">' +
            '<span class="ai-dropzone-icon">' + ICONS.upload + '</span>' +
            '<div class="ai-dropzone-copy"><strong>点击选择、拖拽或 Ctrl+V 粘贴照片</strong><span>自动压缩，支持 JPG / PNG / WebP</span></div>' +
            '<button class="btn btn-soft btn-sm" type="button" data-ai-action="pick-images" tabindex="-1"' + (busy || S.images.length >= (info.maxImages || 4) ? ' disabled' : '') + '>' + ICONS.camera + '选图</button>' +
          '</div>' +
          '<input type="file" id="aiFileInput" accept="image/png,image/jpeg,image/webp,image/gif,image/*" multiple hidden' + (busy ? ' disabled' : '') + '>' +
          thumbsHTML() +
          uploadSummaryHTML() +
        '</section>' +
        settingsHTML() +
        '<div class="ai-action-row">' +
          '<button class="btn btn-primary btn-lg ai-run-btn" type="button" data-ai-action="run"' + (busy || S.uploading ? ' disabled' : '') + '>' + (busy ? '<span class="ai-spinner small" aria-hidden="true"></span>评卷中…' : (S.result ? ICONS.retry + '重新评卷' : ICONS.sparkles + '开始 AI 评卷')) + '</button>' +
          '<span class="ai-disclaimer">评卷需联网调用 DeepSeek API，结果仅供参考。</span>' +
        '</div>' +
        '<div id="aiResultRegion">' + region + '</div>' +
      '</div>';
  }

  /* ================= 渲染与控制 ================= */
  function render(opts) {
    opts = opts || {};
    const p = panel(), ov = overlay();
    if (!p || !ov) return;
    const oldBody = p.querySelector('.ai-modal-body');
    const scrollTop = oldBody ? oldBody.scrollTop : 0;
    p.innerHTML = modalHTML();
    if (M && M.render) M.render(p);
    const body = p.querySelector('.ai-modal-body');
    if (body) body.scrollTop = scrollTop;
    const focusTarget = opts.focus != null ? opts.focus : S.focusAfterRender;
    S.focusAfterRender = '';
    restoreFocus(focusTarget);
    if (opts.scrollResult) {
      const target = p.querySelector('#aiResultRegion .ai-result') || p.querySelector('#aiErrorRegion') || p.querySelector('#aiLoadingRegion');
      if (target && target.scrollIntoView) {
        requestAnimationFrame(() => {
          try { target.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'nearest' }); } catch (err) { /* ignore */ }
        });
      }
    }
    if (S.busy && p.querySelector('#aiElapsed')) updateElapsed();
  }

  function restoreFocus(target) {
    const p = panel();
    if (!p) return;
    const map = {
      answer: '#aiAnswerInput', key: '#aiKeyInput', result: '#aiResultRegion .ai-result',
      error: '#aiErrorRegion', close: '.ai-close', settings: '.ai-settings summary', dropzone: '#aiDropzone'
    };
    const el = map[target] ? p.querySelector(map[target]) : null;
    if (el) { try { el.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
  }

  function updateElapsed() {
    const el = doc.getElementById('aiElapsed');
    if (el && S.startedAt) el.textContent = ((Date.now() - S.startedAt) / 1000).toFixed(1);
  }
  function startTimer() { stopTimer(); S.timer = setInterval(updateElapsed, 200); }
  function stopTimer() { if (S.timer) { clearInterval(S.timer); S.timer = null; } }

  function open(options) {
    if (!overlay() || !panel()) return;
    options = options || {};
    S.options = {
      title: options.title || '主观题',
      typeLabel: options.typeLabel || '',
      chapterLabel: options.chapterLabel || '',
      stemHtml: options.stemHtml || '',
      answerHtml: options.answerHtml || '',
      rubric: Array.isArray(options.rubric) ? options.rubric : [],
      tip: options.tip || '',
      stemText: options.stemText || '',
      referenceText: options.referenceText || '',
      rubricTexts: Array.isArray(options.rubricTexts) ? options.rubricTexts : [],
      points: Number(options.points) || 0,
      origPoints: Number(options.origPoints) || 0,
      sourceLabel: options.sourceLabel || '专项练习',
      onAnswerChange: typeof options.onAnswerChange === 'function' ? options.onAnswerChange : null,
      onResult: typeof options.onResult === 'function' ? options.onResult : null,
      onAdoptScore: typeof options.onAdoptScore === 'function' ? options.onAdoptScore : null,
      onUpdateMastery: typeof options.onUpdateMastery === 'function' ? options.onUpdateMastery : null,
      onClose: typeof options.onClose === 'function' ? options.onClose : null
    };
    S.answerText = String(options.initialAnswer || '');
    S.images = []; S.uploadMsg = null;
    S.result = options.initialResult || null;
    S.resultFromCache = !!options.initialResult;
    S.error = null; S.busy = false; S.testing = false; S.uploading = false;
    S.startedAt = 0; S.abort = null; S.settingsMsg = null;
    S.settingsOpen = false; S.advancedOpen = false; S.contextOpen = false;
    S.dragDepth = 0; S.lastFocused = doc.activeElement; S.open = true;
    const ov = overlay();
    ov.hidden = false; ov.classList.remove('ai-dragover'); ov.classList.add('ai-open');
    doc.body.classList.add('ai-open');
    render({ focus: 'answer' });
  }

  function close() {
    if (!S.open) return;
    S.runId++;
    if (S.abort) { try { S.abort.abort(); } catch (err) { /* ignore */ } }
    stopTimer();
    S.open = false; S.busy = false; S.uploading = false;
    const ov = overlay();
    if (ov) { ov.hidden = true; ov.classList.remove('ai-open', 'ai-dragover'); }
    doc.body.classList.remove('ai-open');
    S.dragDepth = 0;
    const onClose = S.options && S.options.onClose;
    const last = S.lastFocused; S.lastFocused = null;
    if (onClose) { try { onClose(); } catch (err) { /* ignore */ } }
    if (last && last.focus && doc.contains(last)) { try { last.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
  }

  /* ================= 图片与设置 ================= */
  function pickImages() {
    if (S.busy || S.uploading) return;
    const max = configInfo().maxImages || 4;
    if (S.images.length >= max) {
      S.uploadMsg = { type: 'error', text: '最多上传 ' + max + ' 张照片。' };
      render({ focus: 'dropzone' });
      return;
    }
    const input = doc.getElementById('aiFileInput');
    if (input) input.click();
  }

  async function addFiles(fileList) {
    if (S.busy || S.uploading) return;
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    const info = configInfo();
    const max = info.maxImages || 4;
    const remain = max - S.images.length;
    if (remain <= 0) {
      S.uploadMsg = { type: 'error', text: '最多上传 ' + max + ' 张照片。' };
      render({ focus: 'dropzone' });
      return;
    }
    const accepted = files.slice(0, remain);
    S.uploading = true; S.uploadMsg = { type: 'info', text: '正在压缩图片…' };
    render();
    let added = 0; const errors = [];
    const cfg = CFG.getSettings();
    for (const file of accepted) {
      try {
        const img = await AI.compressImageFile(file, { maxSide: info.maxImageSide, quality: cfg.jpegQuality });
        S.images.push(img); added++;
      } catch (err) {
        errors.push((file && file.name ? file.name + '：' : '') + (err && err.message ? err.message : '处理失败'));
      }
    }
    S.uploading = false;
    S.uploadMsg = added > 0
      ? { type: errors.length ? 'info' : 'ok', text: '已添加 ' + added + ' 张照片' + (errors.length ? '；' + errors.join('；') : '。') }
      : { type: 'error', text: errors.length ? errors.join('；') : '没有可用图片。' };
    render({ focus: 'dropzone' });
  }

  function removeImage(index) {
    if (S.busy) return;
    const i = Number(index);
    if (Number.isFinite(i) && i >= 0 && i < S.images.length) {
      S.images.splice(i, 1); S.uploadMsg = null;
      render({ focus: 'dropzone' });
    }
  }

  function readAdvancedInputs() {
    const modelEl = doc.getElementById('aiModelInput');
    const urlEl = doc.getElementById('aiUrlInput');
    const timeoutEl = doc.getElementById('aiTimeoutInput');
    const sec = timeoutEl ? Number(timeoutEl.value) : NaN;
    return {
      model: modelEl ? modelEl.value.trim() : '',
      apiUrl: urlEl ? urlEl.value.trim() : '',
      timeoutMs: Number.isFinite(sec) && sec > 0 ? Math.round(sec * 1000) : 0
    };
  }

  function saveKey() {
    const keyEl = doc.getElementById('aiKeyInput');
    const key = keyEl ? keyEl.value.trim() : '';
    if (!key) { S.settingsMsg = { type: 'error', text: '请输入要覆盖的新 Key。' }; S.settingsOpen = true; render({ focus: 'key' }); return; }
    const adv = readAdvancedInputs();
    const res = CFG.saveOverride({ apiKey: key, model: adv.model, apiUrl: adv.apiUrl, timeoutMs: adv.timeoutMs });
    S.settingsOpen = true;
    S.settingsMsg = res.ok ? { type: 'ok', text: '已保存自定义 Key（仅存本机）。' } : { type: 'error', text: res.error || '保存失败。' };
    if (res.ok) { S.error = null; toast('已保存自定义 Key'); }
    render({ focus: 'settings' });
  }

  function clearKey() {
    const res = CFG.clearKeyOverride();
    S.settingsOpen = true;
    S.settingsMsg = res.ok ? { type: 'ok', text: '已恢复内置默认 Key。' } : { type: 'error', text: res.error || '操作失败。' };
    if (res.ok) { S.error = null; toast('已恢复默认 Key'); }
    render({ focus: 'settings' });
  }

  function saveAdvanced() {
    const adv = readAdvancedInputs();
    const res = CFG.saveOverride(adv);
    S.settingsOpen = true; S.advancedOpen = true;
    S.settingsMsg = res.ok ? { type: 'ok', text: '已保存高级设置。' } : { type: 'error', text: res.error || '保存失败。' };
    if (res.ok) toast('已保存 API 设置');
    render({ focus: 'settings' });
  }

  async function testAPI() {
    if (S.testing || S.busy || !AI) return;
    S.testing = true; S.settingsOpen = true;
    S.settingsMsg = { type: 'ok', text: '正在测试连接…' };
    render();
    try {
      const res = await AI.testConnection();
      S.testing = false;
      S.settingsMsg = { type: 'ok', text: '连接正常（' + res.model + '，' + (res.elapsedMs / 1000).toFixed(1) + ' 秒）。' };
      toast('API 连接正常');
    } catch (err) {
      S.testing = false;
      S.settingsMsg = { type: 'error', text: '连接失败：' + (err && err.message ? err.message : '未知错误') };
    }
    render({ focus: 'settings' });
  }

  function resetSettings() {
    const res = CFG.resetAll();
    S.settingsOpen = true; S.advancedOpen = false;
    S.settingsMsg = res.ok ? { type: 'ok', text: '已恢复全部默认设置。' } : { type: 'error', text: res.error || '操作失败。' };
    if (res.ok) { S.error = null; toast('已恢复默认 API 设置'); }
    render({ focus: 'settings' });
  }

  async function runGrading() {
    if (S.busy || S.uploading) return;
    const answerEl = doc.getElementById('aiAnswerInput');
    if (answerEl) S.answerText = answerEl.value;
    const answer = String(S.answerText || '').trim();
    if (!answer && !S.images.length) {
      S.error = new AI.AIError('EMPTY', '请先输入文字作答或上传手写照片。', { retryable: false });
      S.result = null;
      render({ focus: 'answer', scrollResult: true });
      return;
    }
    const settings = CFG.getSettings();
    if (!settings || !settings.key) {
      S.error = new AI.AIError('NO_KEY', '尚未配置 API Key，请在「API 设置」中填写。', { retryable: false });
      S.settingsOpen = true;
      render({ focus: 'key', scrollResult: true });
      return;
    }
    const o = S.options || {};
    const prompt = AI.buildPrompt({
      title: o.title, typeLabel: o.typeLabel, chapterLabel: o.chapterLabel,
      stem: o.stemText, reference: o.referenceText, rubric: o.rubricTexts,
      tip: o.tip, points: o.points, origPoints: o.origPoints,
      answerText: answer, imageCount: S.images.length
    });
    S.error = null; S.result = null; S.resultFromCache = false;
    S.busy = true; S.startedAt = Date.now();
    S.abort = typeof AbortController === 'function' ? new AbortController() : null;
    const runId = ++S.runId;
    render();
    startTimer();
    let outcome = null, failure = null;
    try {
      outcome = await AI.gradeAnswer({
        prompt: prompt, points: o.points, images: S.images.slice(),
        settings: settings, signal: S.abort ? S.abort.signal : undefined
      });
    } catch (err) {
      if (err && err.code === 'ABORTED') { if (runId === S.runId) stopTimer(); return; }
      failure = err instanceof AI.AIError ? err : new AI.AIError('UNKNOWN', '评卷失败：' + (err && err.message ? err.message : '未知错误'), { retryable: true });
    }
    if (runId !== S.runId) return;
    stopTimer(); S.busy = false; S.abort = null;
    if (!S.open) return;
    if (failure) {
      S.error = failure;
      if (failure.code === 'AUTH' || failure.code === 'NO_KEY') S.settingsOpen = true;
      render({ focus: 'error', scrollResult: true });
    } else if (outcome) {
      S.result = outcome;
      if (S.options && S.options.onResult) { try { S.options.onResult(outcome); } catch (err) { /* ignore */ } }
      render({ focus: 'result', scrollResult: true });
    }
  }

  function handleAction(action, el, event) {
    switch (action) {
      case 'close': close(); return;
      case 'pick-images': pickImages(); return;
      case 'remove-image': event.preventDefault(); event.stopPropagation(); removeImage(el.dataset.index); return;
      case 'run': event.preventDefault(); runGrading(); return;
      case 'save-key': saveKey(); return;
      case 'clear-key': clearKey(); return;
      case 'save-advanced': saveAdvanced(); return;
      case 'test-api': testAPI(); return;
      case 'reset-settings': resetSettings(); return;
      case 'focus-settings': S.settingsOpen = true; render({ focus: 'key' }); return;
      case 'adopt-score':
        if (S.result && S.result.data && S.options && S.options.onAdoptScore) {
          S.options.onAdoptScore(S.result.data.score);
          toast('已采纳 ' + formatNumber(S.result.data.score) + ' 分');
        }
        return;
      case 'sync-mastery':
        if (el.dataset.rate && S.options && S.options.onUpdateMastery) {
          S.options.onUpdateMastery(el.dataset.rate);
          toast('已同步掌握度');
        }
        return;
      default: return;
    }
  }

  function init() {
    const ov = overlay();
    if (!ov) return;
    ov.addEventListener('click', (event) => {
      if (!S.open) return;
      if (event.target === ov) { close(); return; }
      const el = event.target.closest('[data-ai-action]');
      if (!el || el.disabled) return;
      handleAction(el.dataset.aiAction, el, event);
    });
    ov.addEventListener('change', (event) => {
      if (event.target && event.target.id === 'aiFileInput') {
        const files = Array.from(event.target.files || []);
        event.target.value = '';
        addFiles(files);
      }
    });
    ov.addEventListener('input', (event) => {
      if (event.target && event.target.id === 'aiAnswerInput') {
        S.answerText = event.target.value;
        if (S.options && S.options.onAnswerChange) { try { S.options.onAnswerChange(event.target.value); } catch (err) { /* ignore */ } }
      }
    });
    ov.addEventListener('toggle', (event) => {
      const el = event.target;
      if (!el || !el.classList) return;
      if (el.classList.contains('ai-settings')) S.settingsOpen = !!el.open;
      else if (el.classList.contains('ai-context-details')) S.contextOpen = !!el.open;
      else if (el.classList.contains('ai-advanced')) S.advancedOpen = !!el.open;
    }, true);
    doc.addEventListener('keydown', (event) => {
      if (S.open && event.key === 'Escape') { event.preventDefault(); close(); }
    });
    doc.addEventListener('paste', (event) => {
      if (!S.open || S.busy || S.uploading || !event.clipboardData) return;
      const files = [];
      Array.from(event.clipboardData.items || []).forEach((item) => {
        if (item && item.kind === 'file' && /^image\//i.test(item.type || '')) {
          const f = item.getAsFile(); if (f) files.push(f);
        }
      });
      if (files.length) { event.preventDefault(); addFiles(files); }
    });
    const hasFiles = (e) => e.dataTransfer && e.dataTransfer.types && Array.from(e.dataTransfer.types).includes('Files');
    doc.addEventListener('dragover', (e) => { if (S.open && hasFiles(e)) e.preventDefault(); });
    doc.addEventListener('drop', (e) => { if (S.open && hasFiles(e)) e.preventDefault(); });
    ov.addEventListener('dragenter', (e) => { if (S.open && !S.busy && hasFiles(e)) { e.preventDefault(); S.dragDepth++; ov.classList.add('ai-dragover'); } });
    ov.addEventListener('dragleave', () => { if (S.open) { S.dragDepth = Math.max(0, S.dragDepth - 1); if (!S.dragDepth) ov.classList.remove('ai-dragover'); } });
    ov.addEventListener('drop', (e) => {
      if (!S.open || S.busy) return;
      S.dragDepth = 0; ov.classList.remove('ai-dragover');
      const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []).filter(Boolean);
      if (files.length) { e.preventDefault(); e.stopPropagation(); addFiles(files); }
    });
    if (root.addEventListener) root.addEventListener('hashchange', () => { if (S.open) close(); });
  }

  if (doc) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
    else init();
  }

  root.CGAIUI = {
    open: open,
    close: close,
    isOpen: function () { return S.open; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
