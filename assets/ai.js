/* 计算机图形学 AI 评卷核心（纯前端，DeepSeek OpenAI 兼容接口）
 * 负责：图形学阅卷提示词、图片压缩、请求发送、稳健 JSON 解析、结果归一化与错误分类。
 */
(function (root) {
  'use strict';

  const CONFIG = root.CGAIConfig;
  const DEFAULT_LEVELS = ['优秀', '良好', '及格', '待提高'];

  class AIError extends Error {
    constructor(code, message, extra) {
      super(message);
      this.name = 'AIError';
      this.code = code || 'UNKNOWN';
      extra = extra || {};
      this.detail = extra.detail || '';
      this.status = extra.status || 0;
      this.retryable = extra.retryable !== undefined ? !!extra.retryable : true;
      this.rawExcerpt = extra.rawExcerpt || '';
    }
  }

  function clip(value, max) {
    const s = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    const n = max || 300;
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  function redactSecrets(value) {
    return String(value == null ? '' : value)
      .replace(/sk-[A-Za-z0-9_-]{6,}/g, 'sk-***')
      .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer ***');
  }

  /* ================= 提示词 ================= */
  function buildPrompt(input) {
    input = input || {};
    const points = Number(input.points) || 0;
    const images = Number(input.imageCount) || 0;
    const rubric = Array.isArray(input.rubric) ? input.rubric.filter(Boolean) : [];
    const answerText = String(input.answerText || '').trim();
    const stem = String(input.stem || '').trim();
    const reference = String(input.reference || '').trim();
    const lines = [];

    lines.push('你是一名严谨的《计算机图形学》课程阅卷老师，熟悉渲染管线、齐次坐标变换与投影、光栅化与多边形填充、裁剪、三角形与 CSG 几何、Lambert 漫反射与雾化光照、B 样条曲线曲面等本科期末评分标准。请严格依据下面的题目、参考答案与采分点，对学生作答评分。');
    lines.push('');
    lines.push('【题目信息】');
    lines.push('标题：' + (input.title || '（未命名题目）'));
    if (input.typeLabel) lines.push('题型：' + input.typeLabel);
    if (input.chapterLabel) lines.push('章节：' + input.chapterLabel);
    lines.push('');
    lines.push('【题干】');
    lines.push(stem || '（题干为空）');
    lines.push('');
    lines.push('【参考答案】');
    lines.push(reference || '（无参考答案）');
    lines.push('');
    lines.push('【采分点】');
    if (rubric.length) rubric.forEach((item, i) => lines.push((i + 1) + '. ' + item));
    else lines.push('（未单独列出采分点，请按参考答案的要点合理分配分数）');
    lines.push('');
    lines.push('【满分】');
    lines.push(points + ' 分');
    if (input.origPoints && Number(input.origPoints) > 0 && Number(input.origPoints) !== points) {
      lines.push('（注意：上方采分点为原题 ' + Number(input.origPoints) + ' 分制，本次模考该题满分为 ' + points + ' 分，请严格按比例折算，绝对不得超过 ' + points + ' 分。）');
    }
    lines.push('');
    lines.push('【学生文字作答】');
    lines.push(answerText || '（学生未提供文字作答）');
    lines.push('');
    lines.push('【学生手写答案图片】');
    if (images > 0) {
      lines.push('共 ' + images + ' 张手写答案照片随本消息附上。请：');
      lines.push('- 只识别并评价学生自己的解答、矩阵推导、像素坐标表或示意图；不要把题干文字当成学生答案；');
      lines.push('- 将识别出的手写内容写入 recognized；字迹模糊处如实说明，不要臆造；');
      lines.push('- 若文字与图片重复请合并评分，不重复加扣分。');
    } else {
      lines.push('本次未上传手写图片，仅根据学生文字作答评分。recognized 填空字符串。');
    }
    lines.push('');
    if (input.tip) {
      lines.push('【阅卷提示】');
      lines.push(String(input.tip).trim());
      lines.push('');
    }
    lines.push('【评分规则】');
    lines.push('1. 严格对照采分点给分：等价数学表达（如行向量/列向量约定一致、合理约分）含义正确即可得分；变换矩阵乘法顺序颠倒、法线未归一化、遗漏关键步骤应相应扣分。');
    lines.push('2. score 必须是 0 到 ' + points + ' 之间的数字（可含 0.5 分），绝不能超过满分或为负。');
    lines.push('3. level 仅取：优秀（≥90%）、良好（≥75%）、及格（≥60%）、待提高（<60%）。');
    lines.push('4. summary 用 1～2 句话概括得分与主要问题；correct / missing / errors / suggestions 各给 0～6 条简短要点，无内容给 []。');
    lines.push('5. 数学公式请使用 LaTeX 并以 $...$ 包裹（例如 $I_d = k_d I_l \\max(0, \\mathbf{n}\\cdot\\mathbf{l})$、$C = f C_s + (1-f) C_f$），JSON 字符串中正确转义反斜杠。');
    lines.push('');
    lines.push('【输出格式】');
    lines.push('请只输出一个严格合法的 JSON 对象，不要输出 Markdown 代码块或额外文字：');
    lines.push('{"score": 8.0, "level": "良好", "summary": "一句话总评", "correct": ["命中点"], "missing": ["遗漏点"], "errors": ["错误点"], "suggestions": ["改进建议"], "recognized": "识别出的手写文本"}');
    return lines.join('\n');
  }

  /* ================= 图片压缩 ================= */
  function dataUrlBytes(dataUrl) {
    const s = String(dataUrl || '');
    const idx = s.indexOf(',');
    if (idx === -1) return 0;
    const b64 = s.slice(idx + 1);
    const padding = b64.endsWith('==') ? 2 : (b64.endsWith('=') ? 1 : 0);
    return Math.max(0, Math.floor(b64.length * 3 / 4) - padding);
  }

  function loadImageElement(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new AIError('IMAGE_DECODE', '图片无法解码，请换一张 JPG / PNG / WebP / GIF 图片。', { retryable: false })); };
      img.src = url;
    });
  }

  async function compressImageFile(file, opts) {
    opts = opts || {};
    if (!file) throw new AIError('IMAGE_TYPE', '没有选择图片。', { retryable: false });
    const type = String(file.type || '');
    const name = String(file.name || '图片');
    const isImage = /^image\//i.test(type) || /\.(png|jpe?g|jfif|webp|gif|bmp)$/i.test(name);
    const noExtUnknown = !type && !/\.[a-z0-9]{2,5}$/i.test(name);
    if ((!isImage && !noExtUnknown) || /svg/i.test(type)) throw new AIError('IMAGE_TYPE', '仅支持 JPG / PNG / WebP / GIF 图片（不支持 SVG）。', { retryable: false });
    if (file.size && file.size > 25 * 1024 * 1024) throw new AIError('IMAGE_SIZE', '单张图片不能超过 25 MB，请先裁剪或换一张更小的图片。', { retryable: false });

    const cfg = CONFIG ? CONFIG.getSettings() : {};
    const maxSide = opts.maxSide || cfg.maxImageSide || 1280;
    const quality = opts.quality || cfg.jpegQuality || 0.85;

    let source = null;
    let width = 0, height = 0;
    if (typeof createImageBitmap === 'function') {
      try {
        source = await createImageBitmap(file, { imageOrientation: 'from-image' });
        width = source.width; height = source.height;
      } catch (err) { source = null; }
    }
    if (!source) {
      const img = await loadImageElement(file);
      source = img; width = img.naturalWidth || img.width; height = img.naturalHeight || img.height;
    }
    if (!width || !height) throw new AIError('IMAGE_DECODE', '图片尺寸无效，请换一张图片。', { retryable: false });

    const scale = Math.min(1, maxSide / Math.max(width, height));
    const cw = Math.max(1, Math.round(width * scale));
    const ch = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new AIError('IMAGE_PROCESS', '当前浏览器无法处理图片（canvas 不可用）。', { retryable: false });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, cw, ch);
    if (source && typeof source.close === 'function') { try { source.close(); } catch (err) { /* ignore */ } }

    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    let bytes = dataUrlBytes(dataUrl);
    if (bytes > 1.6 * 1024 * 1024) {
      dataUrl = canvas.toDataURL('image/jpeg', Math.max(0.6, quality - 0.12));
      bytes = dataUrlBytes(dataUrl);
    }
    return {
      name: name,
      dataUrl: dataUrl,
      width: cw,
      height: ch,
      bytes: bytes,
      originalBytes: Number(file.size) || 0,
      mime: 'image/jpeg'
    };
  }

  function estimatePayloadBytes(prompt, images) {
    let chars = String(prompt || '').length + 600;
    (images || []).forEach((img) => {
      const url = typeof img === 'string' ? img : (img && (img.dataUrl || img.url)) || '';
      chars += String(url).length;
    });
    return Math.round(chars * 1.08);
  }

  /* ================= 稳健 JSON 解析 ================= */
  function findMatchingBrace(text, start) {
    let depth = 0, inString = false, escaped = false;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) { escaped = false; continue; }
        if (ch === '\\') { escaped = true; continue; }
        if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') { inString = true; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) return i;
      }
    }
    return -1;
  }

  function repairInvalidJsonEscapes(text) {
    let out = '';
    let inString = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (!inString) {
        if (ch === '"') inString = true;
        out += ch;
        continue;
      }
      if (ch === '"') { inString = false; out += ch; continue; }
      if (ch === '\\') {
        const next = text[i + 1];
        if (next === undefined) { out += '\\\\'; continue; }
        if (next === '"' || next === '\\' || next === '/' || next === 'b' || next === 'f' || next === 'n' || next === 'r' || next === 't') {
          out += '\\' + next; i++; continue;
        }
        if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) {
          out += text.slice(i, i + 6); i += 5; continue;
        }
        out += '\\\\' + next; i++; continue;
      }
      out += ch;
    }
    return out;
  }

  function parseJsonLoose(text) {
    const raw = String(text == null ? '' : text).replace(/^\uFEFF/, '').trim();
    const excerpt = clip(redactSecrets(raw), 400);
    if (!raw) return { ok: false, error: '模型返回内容为空。', rawExcerpt: excerpt };
    let t = raw.replace(/^```(?:json|JSON)?\s*/i, '').replace(/```\s*$/i, '').trim();
    const fenceMatch = t.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);
    if (fenceMatch && fenceMatch[1]) t = fenceMatch[1].trim();

    const candidates = [];
    const push = (value) => { if (value && !candidates.includes(value)) candidates.push(value); };
    push(t);
    const first = t.indexOf('{');
    const last = t.lastIndexOf('}');
    if (first >= 0 && last > first) push(t.slice(first, last + 1));
    let scanStart = first, scanned = 0;
    while (scanStart >= 0 && scanned < 8) {
      const end = findMatchingBrace(t, scanStart);
      if (end > scanStart) push(t.slice(scanStart, end + 1));
      scanStart = t.indexOf('{', scanStart + 1);
      scanned++;
    }

    function accept(candidate) {
      try {
        const value = JSON.parse(candidate);
        if (value && typeof value === 'object' && !Array.isArray(value)) return { ok: true, value: value, rawExcerpt: excerpt };
        if (Array.isArray(value) && value.length && value[0] && typeof value[0] === 'object') return { ok: true, value: value[0], rawExcerpt: excerpt };
      } catch (err) { /* try next */ }
      return null;
    }
    for (const candidate of candidates) {
      const hit = accept(candidate);
      if (hit) return hit;
    }
    for (const candidate of candidates) {
      const slashFixed = repairInvalidJsonEscapes(candidate);
      if (slashFixed !== candidate) {
        const hit = accept(slashFixed);
        if (hit) return hit;
      }
      const commaFixed = slashFixed.replace(/,\s*([}\]])/g, '$1');
      if (commaFixed !== slashFixed) {
        const hit = accept(commaFixed);
        if (hit) return hit;
      }
    }
    return { ok: false, error: '模型返回的内容不是合法 JSON。', rawExcerpt: excerpt };
  }

  /* ================= 结果归一化 ================= */
  function repairModelEscapes(value) {
    return String(value == null ? '' : value)
      .replace(/\f(?=(?:rac|orall|lat|rown)\b)/g, '\\f')
      .replace(/\x08(?=(?:eta|ar|egin|oldsymbol|mod|ig|inom|ullet|m\b))/g, '\\b')
      .replace(/\t(?=(?:imes|heta|au|ext|frac|riangle|op|iny|an)\b)/g, '\\t')
      .replace(/\t(?=o\b)/g, '\\t')
      .replace(/\r(?=(?:ho|ightarrow|angle|floor|ceil|eq|m\b))/g, '\\r')
      .replace(/\n(?=(?:eq|ot|abla|exists|ewline)\b)/g, '\\n');
  }

  function toList(value) {
    if (Array.isArray(value)) {
      return value.map((item) => {
        if (item == null) return '';
        if (typeof item === 'string') return repairModelEscapes(item).trim();
        if (typeof item === 'number' || typeof item === 'boolean') return String(item);
        if (typeof item === 'object') {
          if (typeof item.text === 'string') return repairModelEscapes(item.text).trim();
          if (typeof item.content === 'string') return repairModelEscapes(item.content).trim();
          try { return repairModelEscapes(JSON.stringify(item)); } catch (err) { return ''; }
        }
        return String(item).trim();
      }).filter(Boolean);
    }
    if (typeof value === 'string' && value.trim()) {
      return repairModelEscapes(value).split(/\n+/).map((s) => s.replace(/^[-•\d.、)\s]+/, '').trim()).filter(Boolean);
    }
    return [];
  }

  function toText(value) {
    if (value == null) return '';
    if (typeof value === 'string') return repairModelEscapes(value).trim();
    if (Array.isArray(value)) return value.map((v) => toText(v)).filter(Boolean).join('\n');
    if (typeof value === 'object') {
      if (typeof value.text === 'string') return repairModelEscapes(value.text).trim();
      if (typeof value.content === 'string') return repairModelEscapes(value.content).trim();
      if (typeof value.recognized === 'string') return repairModelEscapes(value.recognized).trim();
      try { return repairModelEscapes(JSON.stringify(value, null, 2)); } catch (err) { return ''; }
    }
    return String(value).trim();
  }

  function normalizeLevel(value) {
    const s = String(value == null ? '' : value).trim();
    if (!s) return '';
    if (/优秀|优$|excellent/i.test(s)) return '优秀';
    if (/良好|良$|good/i.test(s)) return '良好';
    if (/及格|合格|pass/i.test(s)) return '及格';
    if (/待提高|不及格|薄弱|poor|needs/i.test(s)) return '待提高';
    return clip(s, 12);
  }

  function levelFromPercent(percent) {
    if (percent >= 90) return '优秀';
    if (percent >= 75) return '良好';
    if (percent >= 60) return '及格';
    return '待提高';
  }

  function normalizeResult(value, fullPoints) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new AIError('FORMAT', '模型返回的 JSON 不是对象，无法评分。请重试。', { retryable: true, rawExcerpt: clip(JSON.stringify(value), 300) });
    }
    const max = Number(fullPoints);
    const full = Number.isFinite(max) && max > 0 ? max : 100;
    let scoreRaw = value.score;
    if (typeof scoreRaw === 'string') {
      const match = scoreRaw.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
      scoreRaw = match ? Number(match[0]) : NaN;
    } else if (typeof scoreRaw !== 'number') {
      scoreRaw = NaN;
    }
    if (!Number.isFinite(scoreRaw)) {
      throw new AIError('FORMAT', '模型返回的 JSON 缺少有效的 score 字段。请重试。', { retryable: true, rawExcerpt: clip(JSON.stringify(value), 300) });
    }
    const wasClamped = scoreRaw < 0 || scoreRaw > full;
    const score = Math.max(0, Math.min(full, Math.round(scoreRaw * 10) / 10));
    const percent = Math.round((score / full) * 1000) / 10;
    const derivedLevel = levelFromPercent(percent);
    return {
      score: score,
      full: full,
      percent: percent,
      level: derivedLevel,
      modelLevel: normalizeLevel(value.level),
      levelDerived: derivedLevel,
      summary: toText(value.summary),
      correct: toList(value.correct),
      missing: toList(value.missing),
      errors: toList(value.errors),
      suggestions: toList(value.suggestions),
      recognized: toText(value.recognized),
      rawScore: scoreRaw,
      wasClamped: wasClamped
    };
  }

  /* ================= 请求与错误分类 ================= */
  function apiErrorFromResponse(status, rawText) {
    let apiMsg = '', payload = null;
    try { payload = JSON.parse(rawText); } catch (err) { payload = null; }
    if (payload) {
      if (payload.error && typeof payload.error === 'object') apiMsg = payload.error.message || payload.error.msg || '';
      else if (payload.error) apiMsg = String(payload.error);
      else if (payload.message) apiMsg = String(payload.message);
    }
    if (!apiMsg) apiMsg = clip(rawText, 240);
    apiMsg = clip(redactSecrets(apiMsg), 320);
    let code = 'HTTP', message = '';
    if (status === 401) {
      code = 'AUTH'; message = 'API Key 无效或未授权（HTTP 401），请在「API 设置」中检查。';
    } else if (status === 403) {
      code = 'AUTH'; message = '当前 Key 没有访问权限（HTTP 403），请检查 Key 或模型设置。';
    } else if (status === 429) {
      code = 'RATE_LIMIT'; message = '请求过于频繁或额度不足（HTTP 429），请稍后重试。';
    } else if (status === 400) {
      code = 'BAD_REQUEST'; message = '请求被拒绝（HTTP 400）。' + (apiMsg ? '说明：' + apiMsg : '');
    } else if (status === 413) {
      code = 'TOO_LARGE'; message = '请求体过大（HTTP 413），请减少手写图片数量后重试。';
    } else if (status === 408) {
      code = 'TIMEOUT'; message = '模型服务处理超时（HTTP 408），请重试。';
    } else if (status >= 500) {
      code = 'SERVER'; message = '模型服务暂时不可用（HTTP ' + status + '），请稍后重试。';
    } else {
      message = '请求失败（HTTP ' + status + '）。' + (apiMsg ? '说明：' + apiMsg : '');
    }
    return new AIError(code, message, {
      status: status,
      detail: apiMsg,
      retryable: status === 429 || status === 408 || status >= 500
    });
  }

  function buildUserContent(prompt, images) {
    if (!images || !images.length) return prompt;
    const parts = [{ type: 'text', text: prompt }];
    images.forEach((img) => {
      const url = typeof img === 'string' ? img : (img && (img.dataUrl || img.url)) || '';
      if (url) parts.push({ type: 'image_url', image_url: { url: url } });
    });
    return parts;
  }

  async function requestCompletion(options) {
    const settings = options.settings;
    const fetchFn = options.fetchImpl || root.fetch;
    if (typeof fetchFn !== 'function') {
      throw new AIError('NETWORK', '当前浏览器不支持 fetch，无法调用 AI 评卷。', { retryable: false });
    }
    const timeoutMs = Number(settings.timeoutMs) || 90000;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (controller) { try { controller.abort(); } catch (err) { /* ignore */ } }
    }, timeoutMs);
    let externalAbort = null;
    if (controller && options.signal) {
      if (options.signal.aborted) { try { controller.abort(); } catch (err) { /* ignore */ } }
      else {
        externalAbort = () => { try { controller.abort(); } catch (err) { /* ignore */ } };
        options.signal.addEventListener('abort', externalAbort, { once: true });
      }
    }
    const body = {
      model: settings.model || 'deepseek-flash',
      messages: [
        { role: 'system', content: '你是一名严谨的《计算机图形学》课程阅卷老师。你只输出一个严格合法的 JSON 对象，不输出 Markdown 代码块或任何额外文字。' },
        { role: 'user', content: buildUserContent(options.prompt, options.images) }
      ],
      temperature: 0.2,
      max_tokens: options.maxTokens || settings.maxTokens || 1600,
      response_format: { type: 'json_object' },
      stream: false
    };
    if (!options.omitThinking) body.thinking = { type: 'disabled' };
    try {
      let response;
      try {
        response = await fetchFn(settings.apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + settings.key
          },
          body: JSON.stringify(body),
          signal: controller ? controller.signal : undefined
        });
      } catch (err) {
        if (timedOut) throw new AIError('TIMEOUT', '请求超时（已等待 ' + Math.round(timeoutMs / 1000) + ' 秒），请重试。', { retryable: true });
        if (err && err.name === 'AbortError') throw new AIError('ABORTED', '评卷请求已取消。', { retryable: true });
        throw new AIError('NETWORK', '网络请求失败：请检查网络连接或 API 地址设置。', { retryable: true, detail: err && err.message });
      }
      let rawText = '';
      try {
        rawText = await response.text();
      } catch (err) {
        if (timedOut) throw new AIError('TIMEOUT', '读取响应超时，请重试。', { retryable: true });
        throw new AIError('NETWORK', '读取响应失败，请重试。', { retryable: true, detail: err && err.message });
      }
      if (!response.ok) throw apiErrorFromResponse(response.status, rawText);
      let payload;
      try {
        payload = JSON.parse(rawText);
      } catch (err) {
        throw new AIError('BAD_RESPONSE', '接口返回了非 JSON 响应（HTTP ' + response.status + '），请重试。', {
          status: response.status, rawExcerpt: clip(redactSecrets(rawText), 300), retryable: true
        });
      }
      if (payload && payload.error) throw apiErrorFromResponse(response.status || 500, rawText);
      const choice = payload && Array.isArray(payload.choices) ? payload.choices[0] : null;
      if (!choice) {
        throw new AIError('BAD_RESPONSE', '接口响应缺少 choices，请重试。', { rawExcerpt: clip(redactSecrets(rawText), 300), retryable: true });
      }
      const message = choice.message || {};
      let content = '';
      if (typeof message.content === 'string') content = message.content;
      else if (Array.isArray(message.content)) {
        content = message.content.map((part) => (typeof part === 'string' ? part : ((part && (part.text || part.content)) || ''))).join('');
      }
      return {
        content: content,
        reasoning: String(message.reasoning_content || message.reasoning || ''),
        finishReason: choice.finish_reason || '',
        usage: payload.usage || null
      };
    } finally {
      clearTimeout(timer);
      if (options.signal && externalAbort) {
        try { options.signal.removeEventListener('abort', externalAbort); } catch (err) { /* ignore */ }
      }
    }
  }

  async function gradeAnswer(options) {
    options = options || {};
    const settings = Object.assign({}, CONFIG.getSettings(), options.settings || {});
    if (!settings.key) throw new AIError('NO_KEY', '尚未配置 API Key，请在「API 设置」中填写后重试。', { retryable: false });
    const points = Number(options.points) || 0;
    const images = Array.isArray(options.images) ? options.images.slice(0, settings.maxImages || 4) : [];
    const prompt = options.prompt || buildPrompt(options);
    const startedAt = Date.now();
    let maxTokens = Number(options.maxTokens) || settings.maxTokens || 1600;
    let omitThinking = false, bumpedTokens = false, attempts = 0, lastError = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      attempts++;
      try {
        const resp = await requestCompletion({
          settings: settings, prompt: prompt, images: images, maxTokens: maxTokens,
          omitThinking: omitThinking, fetchImpl: options.fetchImpl, signal: options.signal
        });
        if (!resp.content || !resp.content.trim()) {
          if (!bumpedTokens && attempt < 2) {
            bumpedTokens = true;
            maxTokens = Math.max(2600, maxTokens * 2);
            lastError = new AIError('EMPTY_CONTENT', '模型返回内容为空，正在自动重试。', { retryable: true });
            continue;
          }
          throw new AIError('EMPTY_CONTENT', '模型返回了空内容，请稍后重试或在「API 设置」中确认模型名称。', {
            retryable: true, rawExcerpt: clip(resp.reasoning, 240)
          });
        }
        const parsed = parseJsonLoose(resp.content);
        if (!parsed.ok) {
          const truncated = resp.finishReason === 'length';
          if (truncated && !bumpedTokens && attempt < 2) {
            bumpedTokens = true;
            maxTokens = Math.max(2800, maxTokens * 2);
            lastError = new AIError('FORMAT', '模型返回被截断，正在提高长度重试。', { retryable: true });
            continue;
          }
          throw new AIError('FORMAT', '模型返回的内容不是合法 JSON，请点击重试。', {
            retryable: true, rawExcerpt: parsed.rawExcerpt || clip(redactSecrets(resp.content), 400)
          });
        }
        const data = normalizeResult(parsed.value, points);
        return {
          data: data,
          rawContent: resp.content,
          meta: {
            elapsedMs: Date.now() - startedAt,
            model: settings.model,
            attempts: attempts,
            autoRetried: attempts > 1,
            finishReason: resp.finishReason || '',
            usage: resp.usage || null,
            imageCount: images.length,
            hadReasoning: !!resp.reasoning,
            gradedAt: Date.now()
          }
        };
      } catch (err) {
        const e = err instanceof AIError ? err : new AIError('UNKNOWN', '评卷请求发生错误：' + (err && err.message ? err.message : String(err)), { retryable: true });
        lastError = e;
        if ((e.code === 'BAD_REQUEST' || e.status === 422) && !omitThinking && attempt < 2 &&
          /thinking|reasoning|unknown|unsupported|extra|unrecognized/i.test((e.detail || '') + ' ' + e.message)) {
          omitThinking = true;
          continue;
        }
        if (e.code === 'EMPTY_CONTENT' && !bumpedTokens && attempt < 2) {
          bumpedTokens = true;
          maxTokens = Math.max(2600, maxTokens * 2);
          continue;
        }
        break;
      }
    }
    throw lastError || new AIError('UNKNOWN', '评卷失败，请重试。', { retryable: true });
  }

  async function testConnection(options) {
    options = options || {};
    const settings = Object.assign({}, CONFIG.getSettings(), options.settings || {});
    settings.timeoutMs = Math.min(Number(settings.timeoutMs) || 20000, 20000);
    if (!settings.key) throw new AIError('NO_KEY', '尚未配置 API Key，请先填写 Key。', { retryable: false });
    const startedAt = Date.now();
    let omitThinking = false;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await requestCompletion({
          settings: settings, prompt: '请只输出合法 JSON：{"ok": true}', images: [],
          maxTokens: 32, omitThinking: omitThinking, fetchImpl: options.fetchImpl, signal: options.signal
        });
        return { ok: true, elapsedMs: Date.now() - startedAt, model: settings.model };
      } catch (err) {
        if ((err && (err.code === 'BAD_REQUEST' || err.status === 422)) && !omitThinking && attempt === 0) {
          omitThinking = true;
          continue;
        }
        throw err;
      }
    }
  }

  const api = {
    AIError: AIError,
    DEFAULT_LEVELS: DEFAULT_LEVELS,
    buildPrompt: buildPrompt,
    compressImageFile: compressImageFile,
    dataUrlBytes: dataUrlBytes,
    estimatePayloadBytes: estimatePayloadBytes,
    gradeAnswer: gradeAnswer,
    testConnection: testConnection,
    parseJsonLoose: parseJsonLoose,
    repairInvalidJsonEscapes: repairInvalidJsonEscapes,
    normalizeResult: normalizeResult,
    normalizeLevel: normalizeLevel,
    levelFromPercent: levelFromPercent,
    repairModelEscapes: repairModelEscapes,
    redactSecrets: redactSecrets,
    buildUserContent: buildUserContent,
    clip: clip
  };
  root.CGAI = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
