/* CG · 图形学冲刺舱 —— Word 式图文混排学习笔记模块
 * 特性：
 * - 所见即所得 contenteditable="true" 文档编辑器（#notesRichEditor），图片原位插入、严格保持「文字→图→文字」顺序
 * - 删除冗余底部上传框与分离图库，顶栏简洁保留「插入图片」与「粘贴截图」按钮
 * - IndexedDB 持久化（cg_sprint_notes_db_v1 / notes，异常环境优雅降级 localStorage）
 * - 全场景 Ctrl+V 粘贴截图（window 捕获阶段、空态/编辑/预览全支持、兼容空 MIME 魔数 / text/html dataURI / navigator.clipboard.read() 兜底）
 * - 串行队列防快速连按吞图 + Canvas 自动压缩（长边 ≤ 1400px，JPEG 0.85）+ 灯箱大图查看 + Backspace/Delete 删图
 * - 无损序列化存储（![截图](note-img:<id>)），预览态按完全相同顺序渲染 KaTeX 公式与原位大图
 */
(function (root) {
  'use strict';

  const DB_NAME = 'cg_sprint_notes_db_v1';
  const DB_VERSION = 1;
  const STORE_NAME = 'notes';
  const FALLBACK_KEY = 'cg_sprint_notes_fallback_v1';
  const MAX_IMAGE_SIDE = 1400;
  const JPEG_QUALITY = 0.85;
  const MAX_FILE_BYTES = 25 * 1024 * 1024;
  const INLINE_IMG_RE = /!\[([^\]]*)\]\(note-img:([A-Za-z0-9_-]+)\)/g;

  const doc = root.document;
  const M = () => root.CGMath || null;

  const ICONS = {
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    upload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12M7 11l5 5 5-5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>',
    image: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 17 5-5 4 4 2.5-2.5L20 18"/></svg>',
    clipboard: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="2.5" width="8" height="4" rx="1.2"/><path d="M16 4.5h2a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h2"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M9 7V4h6v3"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
    arrowUpRight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
  };

  let hooks = {
    isActiveView: () => false,
    getChapters: () => [],
    getQuestions: () => [],
    getQuestionById: () => null,
    navigateToNotes: () => {},
    openQuestion: () => {},
    toast: () => {},
    onUpdate: () => {}
  };

  const state = {
    ready: false,
    useFallback: false,
    db: null,
    notes: [],
    filterChapter: 'all',
    search: '',
    selectedId: null,
    mode: 'edit', // 'edit' | 'preview'
    saveStatus: '', // '' | 'saving' | 'saved'
    uploading: false,
    uploadQueue: [],
    processingQueue: false,
    lastPasteAt: 0,
    savedRange: null,
    savedRangeNoteId: null,
    saveTimer: null,
    dirtyId: null,
    lightbox: { open: false, src: '', name: '', size: 0 }
  };

  /* ================= 通用工具 ================= */
  function esc(v) {
    const mathApi = M();
    if (mathApi && mathApi.escapeHtml) return mathApi.escapeHtml(v);
    return String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }
  function attr(v) { return esc(v).replace(/`/g, '&#96;'); }
  function uid(prefix) {
    return (prefix || 'note') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n >= 1024 * 1024) return (n / 1048576).toFixed(1) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }
  function formatTime(ts) {
    const d = new Date(Number(ts) || Date.now());
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return m + '-' + day + ' ' + hh + ':' + mm;
  }
  function dataUrlBytes(dataUrl) {
    const s = String(dataUrl || '');
    const idx = s.indexOf(',');
    if (idx === -1) return 0;
    const b64 = s.slice(idx + 1);
    const pad = b64.endsWith('==') ? 2 : (b64.endsWith('=') ? 1 : 0);
    return Math.max(0, Math.floor(b64.length * 3 / 4) - pad);
  }
  function sortNotes(list) {
    return list.sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
  }
  function isEditableEl(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName;
    if (tag === 'TEXTAREA') return !el.disabled && !el.readOnly;
    if (tag === 'INPUT') {
      const t = String(el.type || 'text').toLowerCase();
      return !el.disabled && !el.readOnly && !['button', 'submit', 'reset', 'checkbox', 'radio', 'file', 'range'].includes(t);
    }
    return false;
  }
  function sanitizeImage(img) {
    if (!img || typeof img !== 'object' || typeof img.dataUrl !== 'string' || !img.dataUrl.startsWith('data:image/')) return null;
    return {
      id: typeof img.id === 'string' && img.id ? img.id : uid('img'),
      dataUrl: img.dataUrl,
      name: String(img.name || '截图.jpg').slice(0, 120),
      size: Number(img.size) > 0 ? Math.round(Number(img.size)) : dataUrlBytes(img.dataUrl)
    };
  }
  function sanitizeNote(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const now = Date.now();
    const createdAt = Number(raw.createdAt) || now;
    const updatedAt = Number(raw.updatedAt) || createdAt;
    const validChapters = new Set(['all'].concat(hooks.getChapters().map((c) => c.id)));
    const ch = validChapters.has(raw.chapter) ? raw.chapter : 'all';
    const qid = (typeof raw.questionId === 'string' && hooks.getQuestionById(raw.questionId)) ? raw.questionId : '';
    const images = Array.isArray(raw.images) ? raw.images.map(sanitizeImage).filter(Boolean) : [];
    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : uid('note'),
      title: String(raw.title == null ? '' : raw.title).slice(0, 160),
      chapter: ch,
      questionId: qid,
      content: String(raw.content == null ? '' : raw.content),
      images: images,
      createdAt: createdAt,
      updatedAt: updatedAt
    };
  }

  /* ================= IndexedDB + localStorage 降级 ================= */
  function openDB() {
    return new Promise((resolve, reject) => {
      if (typeof root.indexedDB === 'undefined' || !root.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      try {
        const req = root.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            store.createIndex('updatedAt', 'updatedAt', { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
      } catch (err) {
        reject(err);
      }
    });
  }

  function readFallback() {
    try {
      const parsed = JSON.parse(localStorage.getItem(FALLBACK_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.map(sanitizeNote).filter(Boolean) : [];
    } catch (err) {
      return [];
    }
  }

  function writeFallback(list) {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(list));
      return true;
    } catch (err) {
      hooks.toast('本地存储空间不足，建议先导出笔记包备份');
      return false;
    }
  }

  function dbGetAll() {
    if (state.useFallback || !state.db) return Promise.resolve(readFallback());
    return new Promise((resolve) => {
      try {
        const tx = state.db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result.map(sanitizeNote).filter(Boolean) : []);
        req.onerror = () => resolve([]);
      } catch (err) {
        resolve([]);
      }
    });
  }

  function dbPut(note) {
    const clean = sanitizeNote(note);
    if (!clean) return Promise.resolve(false);
    const idx = state.notes.findIndex((n) => n.id === clean.id);
    if (idx >= 0) state.notes[idx] = clean;
    else state.notes.unshift(clean);
    sortNotes(state.notes);

    if (state.useFallback || !state.db) {
      return Promise.resolve(writeFallback(state.notes));
    }
    return new Promise((resolve) => {
      try {
        const tx = state.db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(clean);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (err) {
        resolve(false);
      }
    });
  }

  function dbDelete(id) {
    state.notes = state.notes.filter((n) => n.id !== id);
    if (state.useFallback || !state.db) {
      return Promise.resolve(writeFallback(state.notes));
    }
    return new Promise((resolve) => {
      try {
        const tx = state.db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (err) {
        resolve(false);
      }
    });
  }

  /* ================= 剪贴板图片解析 & Canvas 压缩 ================= */
  function dataUrlToBlob(dataUrl) {
    try {
      const m = String(dataUrl || '').match(/^data:(image\/[a-zA-Z0-9.+-]+)(;base64)?,([\s\S]+)$/);
      if (!m) return null;
      const mime = m[1].toLowerCase();
      if (/svg/i.test(mime)) return null;
      const isB64 = !!m[2];
      const payload = m[3];
      let bytes;
      if (isB64) {
        const bin = root.atob(payload.replace(/\s+/g, ''));
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } else {
        const str = decodeURIComponent(payload);
        bytes = new Uint8Array(str.length);
        for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i);
      }
      const ext = mime.split('/')[1].replace(/[^a-z0-9]/g, '') || 'png';
      const blob = new Blob([bytes], { type: mime });
      blob.name = '粘贴截图.' + ext;
      return blob;
    } catch (err) {
      return null;
    }
  }

  function extractImagesFromHtml(html) {
    if (!html || html.indexOf('data:image/') === -1) return [];
    const blobs = [];
    const re = /src\s*=\s*["'](data:image\/[^"']+)["']/gi;
    let match;
    while ((match = re.exec(html))) {
      const b = dataUrlToBlob(match[1]);
      if (b) blobs.push(b);
      if (blobs.length >= 8) break;
    }
    return blobs;
  }

  async function hasImageMagicBytes(blob) {
    if (!blob || typeof blob.slice !== 'function') return false;
    try {
      const head = blob.slice(0, 12);
      let buf;
      if (typeof head.arrayBuffer === 'function') {
        buf = await head.arrayBuffer();
      } else {
        buf = await new Promise((resolve, reject) => {
          const fr = new FileReader();
          fr.onload = () => resolve(fr.result);
          fr.onerror = reject;
          fr.readAsArrayBuffer(head);
        });
      }
      const b = new Uint8Array(buf);
      if (b.length < 4) return false;
      if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return true;
      if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return true;
      if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return true;
      if (b[0] === 0x42 && b[1] === 0x4D) return true;
      if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
          b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return true;
      return false;
    } catch (err) {
      return false;
    }
  }

  function loadImageEl(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片无法解码')); };
      img.src = url;
    });
  }

  async function compressImageFile(file, opts) {
    opts = opts || {};
    if (!file) throw new Error('未选择图片');
    const type = String(file.type || '');
    const name = String(file.name || '截图.jpg');
    if (/svg/i.test(type)) throw new Error('不支持 SVG 图片');
    if (file.size && file.size > MAX_FILE_BYTES) throw new Error('单张图片不能超过 25 MB');

    const byMimeOrExt = /^image\//i.test(type) || /\.(png|jpe?g|jfif|webp|gif|bmp)$/i.test(name);
    if (!byMimeOrExt) {
      const magicOk = await hasImageMagicBytes(file);
      if (!magicOk && !opts.allowUnknownType) {
        throw new Error('仅支持 JPG / PNG / WebP / GIF / BMP 图片');
      }
    }

    let source = null, width = 0, height = 0;
    if (typeof root.createImageBitmap === 'function') {
      try {
        source = await root.createImageBitmap(file, { imageOrientation: 'from-image' });
        width = source.width; height = source.height;
      } catch (err) { source = null; }
    }
    if (!source) {
      const img = await loadImageEl(file);
      source = img; width = img.naturalWidth || img.width; height = img.naturalHeight || img.height;
    }
    if (!width || !height) throw new Error('图片尺寸无效');

    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(width, height));
    const cw = Math.max(1, Math.round(width * scale));
    const ch = Math.max(1, Math.round(height * scale));
    const canvas = doc.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('浏览器不支持 Canvas 压缩');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, cw, ch);
    if (source && typeof source.close === 'function') { try { source.close(); } catch (err) { /* ignore */ } }

    const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const cleanName = (name && name.trim() ? name.trim() : '截图').replace(/\.[^.]+$/, '') + '.jpg';
    return {
      id: uid('img'),
      dataUrl: dataUrl,
      name: cleanName,
      size: dataUrlBytes(dataUrl)
    };
  }

  async function readImagesFromClipboardAPI() {
    const clip = root.navigator && root.navigator.clipboard;
    if (!clip || typeof clip.read !== 'function') {
      return { ok: false, reason: 'UNSUPPORTED', files: [] };
    }
    try {
      const items = await clip.read();
      const files = [];
      for (const item of items) {
        const types = Array.isArray(item.types) ? item.types : [];
        const imgType = types.find((t) => /^image\//i.test(t) && !/svg/i.test(t));
        if (imgType) {
          const blob = await item.getType(imgType);
          if (blob && blob.size > 0) {
            const ext = imgType.split('/')[1].replace(/[^a-z0-9]/g, '') || 'png';
            blob.name = '剪贴板截图.' + ext;
            files.push(blob);
          }
          continue;
        }
        if (types.includes('text/html')) {
          const htmlBlob = await item.getType('text/html');
          const htmlText = await htmlBlob.text();
          extractImagesFromHtml(htmlText).forEach((b) => files.push(b));
        }
      }
      return { ok: true, reason: files.length ? 'OK' : 'NO_IMAGE', files: files };
    } catch (err) {
      return { ok: false, reason: 'DENIED', error: err, files: [] };
    }
  }

  function extractClipboardImages(clipboardData) {
    if (!clipboardData) return [];
    const files = [];
    const items = clipboardData.items ? Array.from(clipboardData.items) : [];
    for (const item of items) {
      if (!item || item.kind !== 'file') continue;
      const t = String(item.type || '');
      if (/^image\//i.test(t) || !t) {
        const f = item.getAsFile();
        if (f && (f.size > 0 || /^image\//i.test(f.type || ''))) files.push(f);
      }
    }
    if (!files.length && clipboardData.files && clipboardData.files.length) {
      for (const f of Array.from(clipboardData.files)) {
        if (!f) continue;
        const t = String(f.type || '');
        const n = String(f.name || '');
        if (/^image\//i.test(t) || !t || /\.(png|jpe?g|jfif|webp|gif|bmp)$/i.test(n)) files.push(f);
      }
    }
    if (!files.length && typeof clipboardData.getData === 'function') {
      const html = clipboardData.getData('text/html') || '';
      if (html) extractImagesFromHtml(html).forEach((b) => files.push(b));
    }
    return files;
  }

  /* ================= Word 式富文本 DOM 构造、序列化与选区管理 ================= */
  function createDocLineEl(text) {
    const div = doc.createElement('div');
    div.className = 'notes-doc-line';
    if (text) div.textContent = text;
    else div.appendChild(doc.createElement('br'));
    return div;
  }

  function createDocFigureHTML(img, alt) {
    const label = (alt && alt.trim()) ? alt.trim() : (img.name || '截图');
    return '<figure class="notes-doc-img" contenteditable="false" data-img-id="' + attr(img.id) + '">' +
      '<img src="' + attr(img.dataUrl) + '" alt="' + attr(label) + '" data-notes-action="lightbox" data-img-id="' + attr(img.id) + '">' +
      '<button type="button" class="notes-doc-img-del" data-notes-action="remove-doc-img" data-img-id="' + attr(img.id) + '" aria-label="删除图片">×</button>' +
    '</figure>';
  }

  function createDocFigureEl(img, alt) {
    const wrap = doc.createElement('div');
    wrap.innerHTML = createDocFigureHTML(img, alt);
    return wrap.firstChild;
  }

  /** 将 note.content + note.images 还原为所见即所得 HTML（历史未引用图片自动追加文末） */
  function buildEditorHTML(note) {
    const text = String(note.content || '').replace(/\r\n?/g, '\n');
    const imgMap = Object.fromEntries((note.images || []).map((img) => [img.id, img]));
    const usedIds = new Set();
    const parts = [];

    const pushTextBlock = (chunk, trimLeadNl, trimTrailNl) => {
      let s = chunk;
      if (trimLeadNl && s.startsWith('\n')) s = s.slice(1);
      if (trimTrailNl && s.endsWith('\n')) s = s.slice(0, -1);
      if (!s) return;
      s.split('\n').forEach((line) => {
        parts.push('<div class="notes-doc-line">' + (line ? esc(line) : '<br>') + '</div>');
      });
    };

    let last = 0;
    let m;
    let hadPrevImg = false;
    INLINE_IMG_RE.lastIndex = 0;
    while ((m = INLINE_IMG_RE.exec(text))) {
      const before = text.slice(last, m.index);
      if (before) pushTextBlock(before, hadPrevImg, true);
      const alt = (m[1] || '').trim() || '截图';
      const img = imgMap[m[2]];
      if (img) {
        usedIds.add(img.id);
        parts.push(createDocFigureHTML(img, alt));
        hadPrevImg = true;
      }
      last = m.index + m[0].length;
    }
    const tail = text.slice(last);
    if (tail) pushTextBlock(tail, hadPrevImg, false);

    // 兼容旧笔记：未在正文中引用的图片统一追加在文末
    (note.images || []).forEach((img, idx) => {
      if (!usedIds.has(img.id)) {
        parts.push(createDocFigureHTML(img, '截图 ' + (idx + 1)));
      }
    });

    // 确保文档始终有可点击落光标的行（特别是空文档或文末为图片时）
    if (!parts.length || parts[parts.length - 1].startsWith('<figure')) {
      parts.push('<div class="notes-doc-line"><br></div>');
    }
    return parts.join('');
  }

  /** 将 #notesRichEditor 的 DOM 子树按严格先后顺序无损序列化为 note.content，并同步有效图片集合 */
  function serializeEditor(editorEl, note) {
    if (!editorEl) return { content: note ? note.content : '', usedIds: new Set() };
    const blocks = [];
    const usedIds = new Set();
    let inlineBuf = '';

    const flushInline = () => {
      if (inlineBuf !== '') {
        blocks.push({ kind: 'text', text: inlineBuf });
        inlineBuf = '';
      }
    };

    const isBlockTag = (tag) => /^(DIV|P|LI|H[1-6]|BLOCKQUOTE|PRE|SECTION|ARTICLE)$/.test(tag);

    function walkBlockChildren(el) {
      let lineBuf = '';
      const children = Array.from(el.childNodes);
      // 单个 <br> 占位的空行：只产出 1 个空文本块
      if (children.length === 1 && children[0].nodeType === 1 && children[0].tagName === 'BR') {
        blocks.push({ kind: 'text', text: '' });
        return;
      }
      for (let i = 0; i < children.length; i++) {
        const ch = children[i];
        if (ch.nodeType === 3) {
          lineBuf += (ch.nodeValue || '').replace(/\u200B/g, '');
        } else if (ch.nodeType === 1) {
          if (ch.classList && ch.classList.contains('notes-doc-img')) {
            if (lineBuf !== '') { blocks.push({ kind: 'text', text: lineBuf }); lineBuf = ''; }
            const id = ch.getAttribute('data-img-id') || '';
            if (id) {
              usedIds.add(id);
              const imgEl = ch.querySelector('img');
              blocks.push({ kind: 'img', id: id, alt: (imgEl && imgEl.getAttribute('alt')) || '截图' });
            }
          } else if (ch.tagName === 'BR') {
            // 忽略非空块末尾浏览器自动补的哨兵 <br>
            const isTrailingSentinel = (i === children.length - 1) && lineBuf !== '';
            if (!isTrailingSentinel) {
              blocks.push({ kind: 'text', text: lineBuf });
              lineBuf = '';
            }
          } else if (isBlockTag(ch.tagName)) {
            if (lineBuf !== '') { blocks.push({ kind: 'text', text: lineBuf }); lineBuf = ''; }
            walkBlockChildren(ch);
          } else {
            lineBuf += (ch.textContent || '').replace(/\u200B/g, '');
          }
        }
      }
      if (lineBuf !== '' || children.length === 0) {
        blocks.push({ kind: 'text', text: lineBuf });
      }
    }

    for (const node of Array.from(editorEl.childNodes)) {
      if (node.nodeType === 3) {
        inlineBuf += (node.nodeValue || '').replace(/\u200B/g, '');
      } else if (node.nodeType === 1) {
        if (node.classList && node.classList.contains('notes-doc-img')) {
          flushInline();
          const id = node.getAttribute('data-img-id') || '';
          if (id) {
            usedIds.add(id);
            const imgEl = node.querySelector('img');
            blocks.push({ kind: 'img', id: id, alt: (imgEl && imgEl.getAttribute('alt')) || '截图' });
          }
        } else if (node.tagName === 'BR') {
          blocks.push({ kind: 'text', text: inlineBuf });
          inlineBuf = '';
        } else if (isBlockTag(node.tagName)) {
          flushInline();
          walkBlockChildren(node);
        } else {
          inlineBuf += (node.textContent || '').replace(/\u200B/g, '');
        }
      }
    }
    flushInline();

    // 去掉文末仅作光标占位的单个空行（保持数据干净，加载时会自动恢复可点空行）
    while (blocks.length > 0 && blocks[blocks.length - 1].kind === 'text' && blocks[blocks.length - 1].text === '') {
      // 若前一项也是空文本行，仅去掉最后一个占位；若最后紧接图片则去掉图片下方的自动占位空行
      blocks.pop();
      if (blocks.length && blocks[blocks.length - 1].kind === 'img') break;
    }

    const lines = blocks.map((b) => {
      if (b.kind === 'img') return '![' + String(b.alt || '截图').replace(/[\[\]]/g, '') + '](note-img:' + b.id + ')';
      return b.text;
    });
    return { content: lines.join('\n'), usedIds: usedIds };
  }

  function updateEditorEmptyClass(editorEl) {
    if (!editorEl) return;
    const hasImg = !!editorEl.querySelector('.notes-doc-img');
    const hasText = (editorEl.textContent || '').replace(/[\u200B\s]/g, '').length > 0;
    editorEl.classList.toggle('is-empty', !hasImg && !hasText);
  }

  function saveCurrentSelection() {
    if (!doc || !root.getSelection) return;
    const editor = doc.getElementById('notesRichEditor');
    if (!editor) return;
    const sel = root.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      state.savedRange = range.cloneRange();
      state.savedRangeNoteId = editor.getAttribute('data-note-id') || null;
    }
  }

  function placeCaretAtStart(el) {
    if (!el || !root.getSelection || !doc.createRange) return;
    const range = doc.createRange();
    if (el.firstChild && el.firstChild.nodeType === 3) {
      range.setStart(el.firstChild, 0);
    } else {
      range.setStart(el, 0);
    }
    range.collapse(true);
    const sel = root.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    state.savedRange = range.cloneRange();
    const editor = doc.getElementById('notesRichEditor');
    state.savedRangeNoteId = editor ? editor.getAttribute('data-note-id') : null;
  }

  function placeCaretAtEnd(el) {
    if (!el || !root.getSelection || !doc.createRange) return;
    const range = doc.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = root.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    state.savedRange = range.cloneRange();
    const editor = doc.getElementById('notesRichEditor');
    state.savedRangeNoteId = editor ? editor.getAttribute('data-note-id') : null;
  }

  function findTopLevelChild(editor, node) {
    let cur = node;
    while (cur && cur !== editor && cur.parentNode !== editor) cur = cur.parentNode;
    return (cur && cur.parentNode === editor) ? cur : null;
  }

  function isLineBlockEmpty(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.querySelector('.notes-doc-img')) return false;
    return (el.textContent || '').replace(/[\u200B]/g, '').length === 0;
  }

  function getRangeInEditor(editor, noteId) {
    if (root.getSelection) {
      const sel = root.getSelection();
      if (sel && sel.rangeCount > 0) {
        const r = sel.getRangeAt(0);
        if (editor.contains(r.commonAncestorContainer)) return r.cloneRange();
      }
    }
    if (state.savedRange && state.savedRangeNoteId === noteId && editor.contains(state.savedRange.commonAncestorContainer)) {
      return state.savedRange.cloneRange();
    }
    const r = doc.createRange();
    r.selectNodeContents(editor);
    r.collapse(false);
    return r;
  }

  /** 直接操作 DOM 在光标原位插入图片块，并自动在下方落光标（不重绘编辑器、零闪烁） */
  function insertFigureAtCaret(editor, noteId, img, alt) {
    const range = getRangeInEditor(editor, noteId);
    if (!range.collapsed) range.deleteContents();

    const fig = createDocFigureEl(img, alt);
    let afterLine = null;

    if (range.startContainer === editor) {
      const refNode = editor.childNodes[range.startOffset] || null;
      if (refNode && refNode.nodeType === 1 && !refNode.classList.contains('notes-doc-img') && isLineBlockEmpty(refNode)) {
        editor.replaceChild(fig, refNode);
      } else {
        editor.insertBefore(fig, refNode);
      }
    } else {
      const topNode = findTopLevelChild(editor, range.startContainer);
      if (!topNode) {
        editor.appendChild(fig);
      } else if (topNode.nodeType === 3) {
        // 顶层裸文本节点：拆分为前段、图片、后段
        const fullText = topNode.nodeValue || '';
        const offset = Math.max(0, Math.min(fullText.length, range.startOffset));
        const beforeText = fullText.slice(0, offset);
        const afterText = fullText.slice(offset);
        const ref = topNode.nextSibling;
        if (beforeText) editor.replaceChild(createDocLineEl(beforeText), topNode);
        else editor.removeChild(topNode);
        editor.insertBefore(fig, ref);
        if (afterText) {
          afterLine = createDocLineEl(afterText);
          editor.insertBefore(afterLine, fig.nextSibling);
        }
      } else if (topNode.classList && topNode.classList.contains('notes-doc-img')) {
        editor.insertBefore(fig, topNode.nextSibling);
      } else {
        // 常规段落块：按光标拆分前半段与后半段
        const afterRange = doc.createRange();
        afterRange.setStart(range.startContainer, range.startOffset);
        afterRange.setEnd(topNode, topNode.childNodes.length);
        const afterFrag = afterRange.extractContents();
        const afterText = (afterFrag.textContent || '').replace(/[\u200B]/g, '');

        const topEmpty = isLineBlockEmpty(topNode);
        if (topEmpty) {
          editor.replaceChild(fig, topNode);
        } else {
          editor.insertBefore(fig, topNode.nextSibling);
        }
        if (afterText.length > 0) {
          afterLine = createDocLineEl(afterText);
          editor.insertBefore(afterLine, fig.nextSibling);
        }
      }
    }

    // 确保图片下方紧跟可编辑行，并把光标落到图片下方
    if (!afterLine) {
      const next = fig.nextElementSibling;
      if (next && !next.classList.contains('notes-doc-img')) {
        afterLine = next;
      } else {
        afterLine = createDocLineEl('');
        editor.insertBefore(afterLine, fig.nextSibling);
      }
    }

    updateEditorEmptyClass(editor);
    try { editor.focus({ preventScroll: true }); } catch (e) { editor.focus(); }
    placeCaretAtStart(afterLine);
    return fig;
  }

  /** 在 #notesRichEditor 中以纯文本插入粘贴的文字（剔除外部 HTML 样式） */
  function insertPlainTextAtCaret(editor, text) {
    const clean = String(text || '').replace(/\r\n?/g, '\n');
    if (!clean) return;
    const lines = clean.split('\n');
    const sel = root.getSelection && root.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return;
    range.deleteContents();

    if (lines.length === 1) {
      const tn = doc.createTextNode(lines[0]);
      range.insertNode(tn);
      range.setStartAfter(tn);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      const topNode = findTopLevelChild(editor, range.startContainer);
      if (topNode && topNode.nodeType === 1 && !topNode.classList.contains('notes-doc-img')) {
        const afterRange = doc.createRange();
        afterRange.setStart(range.startContainer, range.startOffset);
        afterRange.setEnd(topNode, topNode.childNodes.length);
        const afterFrag = afterRange.extractContents();
        const tailText = (afterFrag.textContent || '').replace(/[\u200B]/g, '');

        const firstTn = doc.createTextNode(lines[0]);
        range.insertNode(firstTn);
        let anchor = topNode;
        for (let i = 1; i < lines.length; i++) {
          const lineText = (i === lines.length - 1) ? (lines[i] + tailText) : lines[i];
          const nextEl = createDocLineEl(lineText);
          editor.insertBefore(nextEl, anchor.nextSibling);
          anchor = nextEl;
        }
        placeCaretAtEnd(anchor);
      } else {
        let lastEl = null;
        lines.forEach((ln) => {
          const el = createDocLineEl(ln);
          editor.appendChild(el);
          lastEl = el;
        });
        if (lastEl) placeCaretAtEnd(lastEl);
      }
    }
    updateEditorEmptyClass(editor);
    saveCurrentSelection();
  }

  function isCaretAtBlockStart(block, range) {
    if (!block || !range || !range.collapsed) return false;
    const probe = doc.createRange();
    probe.setStart(block, 0);
    probe.setEnd(range.startContainer, range.startOffset);
    return (probe.toString() || '').replace(/[\u200B]/g, '').length === 0;
  }

  function isCaretAtBlockEnd(block, range) {
    if (!block || !range || !range.collapsed) return false;
    const probe = doc.createRange();
    probe.setStart(range.endContainer, range.endOffset);
    probe.setEnd(block, block.childNodes.length);
    return (probe.toString() || '').replace(/[\u200B]/g, '').length === 0;
  }

  /* ================= 业务逻辑 ================= */
  function getNote(id) {
    return state.notes.find((n) => n.id === id) || null;
  }

  function filteredNotes() {
    const kw = String(state.search || '').trim().toLowerCase();
    return state.notes.filter((n) => {
      if (state.filterChapter !== 'all' && n.chapter !== state.filterChapter) return false;
      if (kw) {
        const hay = ((n.title || '') + ' ' + (n.content || '') + ' ' + (n.questionId || '')).toLowerCase();
        if (hay.indexOf(kw) === -1) return false;
      }
      return true;
    });
  }

  function currentNote() {
    if (state.selectedId) {
      const found = getNote(state.selectedId);
      if (found) return found;
    }
    const list = filteredNotes();
    if (list.length) {
      state.selectedId = list[0].id;
      return list[0];
    }
    if (state.notes.length) {
      state.selectedId = state.notes[0].id;
      return state.notes[0];
    }
    return null;
  }

  function syncNoteFromEditorDOM(note, pruneImages) {
    if (!doc || !note || state.mode !== 'edit') return false;
    const editor = doc.getElementById('notesRichEditor');
    if (!editor || editor.getAttribute('data-note-id') !== note.id) return false;
    const ser = serializeEditor(editor, note);
    note.content = ser.content;
    if (pruneImages) {
      note.images = (note.images || []).filter((img) => ser.usedIds.has(img.id));
    }
    updateEditorEmptyClass(editor);
    return true;
  }

  function flushPendingSave() {
    if (state.saveTimer) {
      clearTimeout(state.saveTimer);
      state.saveTimer = null;
    }
    if (state.dirtyId) {
      const n = getNote(state.dirtyId);
      state.dirtyId = null;
      if (n) {
        syncNoteFromEditorDOM(n, true);
        dbPut(n);
      }
    }
  }

  function updateSaveIndicator(status) {
    state.saveStatus = status;
    const el = doc && doc.getElementById('notesSaveState');
    if (!el) return;
    el.className = 'notes-save-state' + (status === 'saving' ? ' saving' : (status === 'saved' ? ' saved' : ''));
    el.textContent = status === 'saving' ? '保存中…' : (status === 'saved' ? '已自动保存' : '');
  }

  function updateNoteCardMetaInPlace(note) {
    if (!doc || !note) return;
    const titleEl = doc.querySelector('[data-note-card-title="' + note.id + '"]');
    if (titleEl) titleEl.textContent = note.title.trim() || '未命名笔记';
    const timeEl = doc.querySelector('[data-note-card-time="' + note.id + '"]');
    if (timeEl) timeEl.textContent = formatTime(note.updatedAt);
    const imgEl = doc.querySelector('[data-note-card-imgs="' + note.id + '"]');
    if (imgEl) {
      if (note.images.length) {
        imgEl.hidden = false;
        imgEl.innerHTML = ICONS.image + note.images.length;
      } else {
        imgEl.hidden = true;
      }
    }
  }

  function scheduleSave(note) {
    if (!note) return;
    note.updatedAt = Date.now();
    state.dirtyId = note.id;
    updateSaveIndicator('saving');
    if (state.saveTimer) clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(async () => {
      state.saveTimer = null;
      const targetId = state.dirtyId;
      state.dirtyId = null;
      const target = getNote(targetId);
      if (!target) return;
      syncNoteFromEditorDOM(target, true);
      await dbPut(target);
      updateSaveIndicator('saved');
      updateNoteCardMetaInPlace(target);
    }, 240);
  }

  async function createNote(preset) {
    flushPendingSave();
    preset = preset || {};
    const now = Date.now();
    const note = sanitizeNote({
      id: uid('note'),
      title: preset.title || '',
      chapter: preset.chapter || (state.filterChapter !== 'all' ? state.filterChapter : 'all'),
      questionId: preset.questionId || '',
      content: preset.content || '',
      images: [],
      createdAt: now,
      updatedAt: now
    });
    await dbPut(note);
    state.selectedId = note.id;
    state.mode = 'edit';
    state.savedRange = null;
    state.savedRangeNoteId = null;
    state.saveStatus = 'saved';
    if (!preset.silent) {
      hooks.onUpdate({ keepScroll: true });
      requestAnimationFrame(() => {
        const inp = doc && doc.getElementById('notesTitleInput');
        if (inp && !preset.title) inp.focus();
        else {
          const ed = doc && doc.getElementById('notesRichEditor');
          if (ed) { ed.focus(); placeCaretAtEnd(ed); }
        }
      });
    }
    return note;
  }

  async function removeNote(id) {
    const target = getNote(id);
    if (!target) return;
    const title = target.title.trim() || '未命名笔记';
    if (!root.confirm('确定删除笔记「' + title + '」吗？此操作不可恢复。')) return;
    if (state.dirtyId === id) {
      clearTimeout(state.saveTimer);
      state.saveTimer = null;
      state.dirtyId = null;
    }
    await dbDelete(id);
    if (state.selectedId === id) {
      const rest = filteredNotes();
      state.selectedId = rest.length ? rest[0].id : (state.notes.length ? state.notes[0].id : null);
      state.savedRange = null;
      state.savedRangeNoteId = null;
    }
    hooks.toast('已删除笔记');
    hooks.onUpdate({ keepScroll: true });
  }

  /* ================= 串行图片入库队列（Word 原位 DOM 插入，不闪烁不吞图） ================= */
  function enqueueImages(fileList, opts) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    opts = opts || {};
    saveCurrentSelection();
    state.uploadQueue.push({
      files: files,
      allowUnknownType: !!opts.allowUnknownType
    });
    drainUploadQueue();
  }

  async function drainUploadQueue() {
    if (state.processingQueue) return;
    state.processingQueue = true;
    state.uploading = true;
    updateSaveIndicator('saving');

    let totalAdded = 0;
    let lastError = '';
    let needsFullRender = false;
    let focusEndAfterRender = false;

    try {
      while (state.uploadQueue.length) {
        const job = state.uploadQueue.shift();
        flushPendingSave();
        let note = currentNote();
        if (!note) {
          note = await createNote({ title: '截图笔记', silent: true });
          needsFullRender = true;
          focusEndAfterRender = true;
        }

        const editor = (!needsFullRender && state.mode === 'edit') ? (doc && doc.getElementById('notesRichEditor')) : null;
        const canMutateDOM = !!(editor && editor.getAttribute('data-note-id') === note.id);

        let jobAdded = 0;
        for (const file of job.files) {
          try {
            const img = await compressImageFile(file, { allowUnknownType: job.allowUnknownType });
            note.images.push(img);
            const alt = '截图 ' + note.images.length;

            if (canMutateDOM) {
              insertFigureAtCaret(editor, note.id, img, alt);
            } else {
              // 空态新建或预览态粘贴：按先后顺序追加在文末
              const marker = '![' + alt + '](note-img:' + img.id + ')';
              note.content = note.content
                ? (note.content.replace(/\n+$/, '') + '\n' + marker)
                : marker;
              needsFullRender = true;
            }
            totalAdded++;
            jobAdded++;
          } catch (err) {
            lastError = (err && err.message) ? err.message : '图片处理失败';
          }
        }

        if (jobAdded > 0) {
          if (canMutateDOM) syncNoteFromEditorDOM(note, false);
          note.updatedAt = Date.now();
          await dbPut(note);
          updateSaveIndicator('saved');
          updateNoteCardMetaInPlace(note);
        }
      }
    } finally {
      state.uploading = false;
      state.processingQueue = false;
      if (totalAdded > 0) {
        hooks.toast('已插入 ' + totalAdded + ' 张图片');
      } else if (lastError) {
        updateSaveIndicator('');
        hooks.toast(lastError);
      }
      if (needsFullRender) {
        hooks.onUpdate({ keepScroll: true });
        if (focusEndAfterRender) {
          requestAnimationFrame(() => {
            const ed = doc && doc.getElementById('notesRichEditor');
            if (ed) { ed.focus(); placeCaretAtEnd(ed); }
          });
        }
      }
    }
  }

  async function pasteFromClipboardAPI(opts) {
    opts = opts || {};
    const res = await readImagesFromClipboardAPI();
    if (res.ok && res.files.length) {
      enqueueImages(res.files, { allowUnknownType: true });
      return true;
    }
    if (!opts.silentOnEmpty) {
      if (res.reason === 'UNSUPPORTED') {
        hooks.toast('当前环境不支持一键读取剪贴板，请直接按 Ctrl+V 或点击「插入图片」');
      } else if (res.reason === 'DENIED') {
        hooks.toast('浏览器未允许读取剪贴板，请直接按 Ctrl+V 或点击「插入图片」');
      } else {
        hooks.toast('剪贴板中未检测到图片，请先截图后再粘贴');
      }
    }
    return false;
  }

  async function removeDocImage(imgId, figureEl) {
    const note = currentNote();
    if (!note || !imgId) return;
    const editor = doc && doc.getElementById('notesRichEditor');
    const fig = figureEl || (editor && editor.querySelector('.notes-doc-img[data-img-id="' + imgId + '"]'));

    if (fig && fig.parentNode) {
      const nextLine = fig.nextElementSibling;
      const prevLine = fig.previousElementSibling;
      fig.parentNode.removeChild(fig);
      if (editor && !editor.children.length) {
        editor.appendChild(createDocLineEl(''));
      }
      if (nextLine && !nextLine.classList.contains('notes-doc-img')) placeCaretAtStart(nextLine);
      else if (prevLine && !prevLine.classList.contains('notes-doc-img')) placeCaretAtEnd(prevLine);
      else if (editor) placeCaretAtEnd(editor);
      syncNoteFromEditorDOM(note, true);
    } else {
      note.images = (note.images || []).filter((img) => img.id !== imgId);
      const escapedId = imgId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      note.content = note.content
        .replace(new RegExp('\\n?!\\[[^\\]]*\\]\\(note-img:' + escapedId + '\\)\\n?', 'g'), '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/^\n+|\n+$/g, '');
    }

    note.updatedAt = Date.now();
    await dbPut(note);
    updateSaveIndicator('saved');
    updateNoteCardMetaInPlace(note);
    hooks.toast('已删除图片');
    if (state.mode === 'preview') hooks.onUpdate({ keepScroll: true });
  }

  /* ================= 导出 / 导入笔记包 ================= */
  function exportNotesBundle() {
    flushPendingSave();
    const cur = currentNote();
    if (cur) syncNoteFromEditorDOM(cur, true);
    if (!state.notes.length) {
      hooks.toast('当前还没有可导出的笔记');
      return;
    }
    try {
      const payload = {
        app: 'cg-sprint-notes',
        version: 1,
        exportedAt: new Date().toISOString(),
        notes: state.notes
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = 'cg-sprint-notes-' + new Date().toISOString().slice(0, 10) + '.json';
      doc.body.appendChild(a);
      a.click();
      doc.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      hooks.toast('已导出 ' + state.notes.length + ' 条笔记（含图片）');
    } catch (err) {
      hooks.toast('导出笔记包失败');
    }
  }

  function importNotesBundle(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.notes) ? parsed.notes : null);
        if (!list) throw new Error('无效的笔记包格式');
        let added = 0, updated = 0;
        for (const raw of list) {
          const clean = sanitizeNote(raw);
          if (!clean) continue;
          const existing = getNote(clean.id);
          if (!existing) {
            await dbPut(clean);
            added++;
          } else if ((clean.updatedAt || 0) >= (existing.updatedAt || 0)) {
            await dbPut(clean);
            updated++;
          }
        }
        if (state.notes.length && !state.selectedId) state.selectedId = state.notes[0].id;
        hooks.toast('导入完成：新增 ' + added + ' 条，合并更新 ' + updated + ' 条');
        hooks.onUpdate({ keepScroll: true });
      } catch (err) {
        hooks.toast('导入失败：JSON 格式不正确');
      }
    };
    reader.readAsText(file);
  }

  /* ================= 题目联动 ================= */
  function countForQuestion(qid) {
    if (!qid) return 0;
    let c = 0;
    for (let i = 0; i < state.notes.length; i++) {
      if (state.notes[i].questionId === qid) c++;
    }
    return c;
  }

  async function openForQuestion(qid) {
    flushPendingSave();
    const q = hooks.getQuestionById(qid);
    state.filterChapter = 'all';
    state.search = '';
    const existing = state.notes.find((n) => n.questionId === qid);
    if (existing) {
      state.selectedId = existing.id;
      state.mode = 'edit';
      hooks.navigateToNotes();
      return;
    }
    await createNote({
      title: q ? (q.id + ' · ' + q.title) : (qid + ' 笔记'),
      chapter: q && q.chapter ? q.chapter : 'all',
      questionId: q ? q.id : ''
    });
    hooks.navigateToNotes();
  }

  /* ================= 灯箱大图查看 ================= */
  function openLightbox(src, name, size) {
    const box = doc && doc.getElementById('notesLightbox');
    if (!box || !src) return;
    state.lightbox = { open: true, src: src, name: name || '图片预览', size: Number(size) || 0 };
    box.innerHTML =
      '<div class="notes-lb-inner" role="dialog" aria-modal="true" aria-label="图片大图预览">' +
        '<button class="notes-lb-close" type="button" data-notes-lb="close" aria-label="关闭大图">' + ICONS.close + '</button>' +
        '<img src="' + attr(src) + '" alt="' + attr(state.lightbox.name) + '">' +
        '<div class="notes-lb-caption"><span>' + esc(state.lightbox.name) + '</span>' +
          (state.lightbox.size ? '<span>' + esc(formatBytes(state.lightbox.size)) + '</span>' : '') +
        '</div>' +
      '</div>';
    box.hidden = false;
    doc.body.classList.add('notes-lb-open');
  }

  function closeLightbox() {
    if (!state.lightbox.open) return;
    state.lightbox.open = false;
    const box = doc && doc.getElementById('notesLightbox');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    if (doc) doc.body.classList.remove('notes-lb-open');
  }

  /* ================= 预览图文混排渲染 ================= */
  function renderPreviewHTML(note) {
    const mathApi = M();
    const renderSeg = (seg) => {
      if (!seg) return '';
      return mathApi && mathApi.richText ? mathApi.richText(seg) : esc(seg).replace(/\n/g, '<br>');
    };
    const text = String(note.content || '').replace(/\r\n?/g, '\n');
    const imgMap = Object.fromEntries((note.images || []).map((img) => [img.id, img]));
    const referenced = new Set();

    let html = '';
    let last = 0;
    let m;
    let hadPrevImg = false;
    INLINE_IMG_RE.lastIndex = 0;
    while ((m = INLINE_IMG_RE.exec(text))) {
      let before = text.slice(last, m.index);
      if (hadPrevImg && before.startsWith('\n')) before = before.slice(1);
      if (before.endsWith('\n')) before = before.slice(0, -1);
      if (before) html += '<div class="notes-preview-seg">' + renderSeg(before) + '</div>';
      const alt = (m[1] || '').trim() || '截图';
      const img = imgMap[m[2]];
      if (img) {
        referenced.add(img.id);
        html += '<figure class="notes-inline-fig">' +
          '<button class="notes-inline-img-btn" type="button" data-notes-action="lightbox" data-img-id="' + attr(img.id) + '" aria-label="点击放大查看">' +
            '<img src="' + attr(img.dataUrl) + '" alt="' + attr(alt) + '">' +
          '</button>' +
        '</figure>';
        hadPrevImg = true;
      }
      last = m.index + m[0].length;
    }
    let tail = text.slice(last);
    if (hadPrevImg && tail.startsWith('\n')) tail = tail.slice(1);
    if (tail) html += '<div class="notes-preview-seg">' + renderSeg(tail) + '</div>';

    // 兼容历史旧笔记中未在正文引用的图片，按顺序补在末尾
    (note.images || []).forEach((img, idx) => {
      if (!referenced.has(img.id)) {
        html += '<figure class="notes-inline-fig">' +
          '<button class="notes-inline-img-btn" type="button" data-notes-action="lightbox" data-img-id="' + attr(img.id) + '" aria-label="点击放大查看">' +
            '<img src="' + attr(img.dataUrl) + '" alt="截图 ' + (idx + 1) + '">' +
          '</button>' +
        '</figure>';
      }
    });

    if (!html) {
      html = '<p class="muted">（正文为空，切换到「编辑」输入文字或直接按 Ctrl+V 粘贴截图）</p>';
    }
    return html;
  }

  /* ================= 视图 HTML 渲染 ================= */
  function chapterLabel(chId) {
    if (!chId || chId === 'all') return '通用笔记';
    const found = hooks.getChapters().find((c) => c.id === chId);
    return found ? found.label : chId;
  }

  function noteListItemsHTML(list, activeId) {
    if (!list.length) {
      return '<div class="notes-list-empty"><p>' + (state.notes.length ? '没有匹配当前筛选的笔记' : '还没有学习笔记') + '</p>' +
        '<button class="btn btn-primary btn-sm" type="button" data-notes-action="new">' + ICONS.plus + '新建笔记</button></div>';
    }
    return list.map((n) => {
      const active = n.id === activeId;
      const tagText = n.questionId ? (n.questionId + ' · ' + chapterLabel(n.chapter)) : chapterLabel(n.chapter);
      const imgCount = (n.images || []).length;
      return '<button class="notes-list-item' + (active ? ' active' : '') + '" type="button" data-notes-action="select" data-id="' + attr(n.id) + '">' +
        '<strong class="notes-card-title" data-note-card-title="' + attr(n.id) + '">' + esc(n.title.trim() || '未命名笔记') + '</strong>' +
        '<div class="notes-card-meta"><span class="notes-card-tag">' + esc(tagText) + '</span>' +
        '<span class="notes-card-imgs" data-note-card-imgs="' + attr(n.id) + '"' + (imgCount ? '' : ' hidden') + '>' + (imgCount ? ICONS.image + imgCount : '') + '</span>' +
        '<span class="notes-card-time" data-note-card-time="' + attr(n.id) + '">' + esc(formatTime(n.updatedAt)) + '</span></div>' +
      '</button>';
    }).join('');
  }

  function editorPaneHTML(note) {
    if (!note) {
      return '<div class="panel notes-empty-pane" id="notesEditorPane">' +
        '<h2>开始记录你的第一条图形学笔记</h2>' +
        '<p>像 Word 文档一样自由图文混排，随时按 <strong>Ctrl+V</strong> 在光标处粘贴截图，支持 <code>$...$</code>、<code>$$...$$</code> 数学公式预览与题目关联。</p>' +
        '<div class="notes-empty-actions">' +
          '<button class="btn btn-primary btn-lg" type="button" data-notes-action="new">' + ICONS.plus + '新建第一条笔记</button>' +
          '<button class="btn btn-teal btn-lg" type="button" data-notes-action="paste-clipboard">' + ICONS.clipboard + '粘贴截图新建</button>' +
        '</div>' +
      '</div>';
    }

    const chapters = hooks.getChapters();
    const questions = hooks.getQuestions();
    const linkedQ = note.questionId ? hooks.getQuestionById(note.questionId) : null;
    const isPreview = state.mode === 'preview';
    const saveText = state.saveStatus === 'saving' ? '保存中…' : (state.saveStatus === 'saved' ? '已自动保存' : '');

    const topBar = '<div class="notes-editor-bar">' +
      '<div class="notes-mode-switch" role="tablist">' +
        '<button class="notes-mode-btn' + (!isPreview ? ' active' : '') + '" type="button" data-notes-action="mode" data-mode="edit">' + ICONS.edit + '编辑</button>' +
        '<button class="notes-mode-btn' + (isPreview ? ' active' : '') + '" type="button" data-notes-action="mode" data-mode="preview">' + ICONS.eye + '预览</button>' +
      '</div>' +
      '<div class="notes-bar-right">' +
        '<button class="btn btn-soft btn-sm" type="button" data-notes-action="pick-images">' + ICONS.image + '插入图片</button>' +
        '<button class="btn btn-teal btn-sm" type="button" data-notes-action="paste-clipboard">' + ICONS.clipboard + '粘贴截图</button>' +
        '<span id="notesSaveState" class="notes-save-state' + (state.saveStatus ? ' ' + state.saveStatus : '') + '">' + esc(saveText) + '</span>' +
        '<button class="btn btn-ghost btn-sm notes-del-btn" type="button" data-notes-action="delete" data-id="' + attr(note.id) + '">' + ICONS.trash + '删除</button>' +
      '</div>' +
    '</div>' +
    '<input type="file" id="notesImageInput" accept="image/*" multiple hidden>';

    if (isPreview) {
      return '<div class="panel notes-editor-pane" id="notesEditorPane">' + topBar +
        '<article class="notes-preview">' +
          '<div class="notes-preview-meta">' +
            '<span class="badge badge-teal">' + esc(chapterLabel(note.chapter)) + '</span>' +
            (linkedQ ? '<button class="notes-q-link" type="button" data-notes-action="goto-question" data-qid="' + attr(linkedQ.id) + '">' + esc(linkedQ.id + ' · ' + linkedQ.title) + ICONS.arrowUpRight + '</button>' : '') +
          '</div>' +
          '<h2 class="notes-preview-title">' + esc(note.title.trim() || '未命名笔记') + '</h2>' +
          '<div class="notes-preview-body">' + renderPreviewHTML(note) + '</div>' +
        '</article>' +
      '</div>';
    }

    const chOpts = '<option value="all"' + (note.chapter === 'all' ? ' selected' : '') + '>通用 / 不限章节</option>' +
      chapters.map((c) => '<option value="' + attr(c.id) + '"' + (note.chapter === c.id ? ' selected' : '') + '>' + esc(c.label + ' · ' + c.title) + '</option>').join('');
    const qOpts = '<option value="">不关联题目</option>' +
      questions.map((q) => '<option value="' + attr(q.id) + '"' + (note.questionId === q.id ? ' selected' : '') + '>' + esc(q.id + ' · ' + q.title) + '</option>').join('');
    const isEmpty = !(note.content && note.content.trim()) && !(note.images && note.images.length);

    return '<div class="panel notes-editor-pane" id="notesEditorPane">' + topBar +
      '<div class="notes-editor-body">' +
        '<input id="notesTitleInput" class="notes-title-input" type="text" data-notes-field="title" placeholder="输入笔记标题…" value="' + attr(note.title) + '" aria-label="笔记标题">' +
        '<div class="notes-meta-controls">' +
          '<div class="field"><label for="notesChapterSelect">所属章节</label><select id="notesChapterSelect" data-notes-field="chapter">' + chOpts + '</select></div>' +
          '<div class="field"><label for="notesQuestionSelect">关联题目</label><select id="notesQuestionSelect" data-notes-field="questionId">' + qOpts + '</select></div>' +
          (linkedQ ? '<button class="btn btn-soft btn-sm notes-goto-btn" type="button" data-notes-action="goto-question" data-qid="' + attr(linkedQ.id) + '">查看原题' + ICONS.arrowUpRight + '</button>' : '') +
        '</div>' +
        '<div id="notesRichEditor" class="notes-rich-editor' + (isEmpty ? ' is-empty' : '') + '" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-label="笔记正文" data-note-id="' + attr(note.id) + '" data-placeholder="像 Word 文档一样直接打字，按 Ctrl+V 直接在光标处贴截图，也可拖拽图片或点击上方「插入图片」；支持 $...$ 与 $$...$$ 公式…">' +
          buildEditorHTML(note) +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderView() {
    const chapters = hooks.getChapters();
    const list = filteredNotes();
    const active = currentNote();
    const chapterPills = [{ id: 'all', label: '全部' }].concat(chapters.map((c) => ({ id: c.id, label: c.label }))).map((c) =>
      '<button class="filter-pill' + (state.filterChapter === c.id ? ' active' : '') + '" type="button" data-notes-action="filter-chapter" data-chapter="' + attr(c.id) + '">' + esc(c.label) + '</button>'
    ).join('');

    const actions =
      '<button class="btn btn-primary" type="button" data-notes-action="new">' + ICONS.plus + '新建笔记</button>' +
      '<button class="btn btn-secondary" type="button" data-notes-action="export">' + ICONS.download + '导出笔记包</button>' +
      '<button class="btn btn-soft" type="button" data-notes-action="import">' + ICONS.upload + '导入笔记包</button>' +
      '<input type="file" id="notesImportInput" accept="application/json,.json" hidden>';

    return '<div class="page-enter">' +
      '<div class="page-head"><div><div class="eyebrow"><span class="dot"></span>学习笔记</div><h1>图形学笔记本</h1>' +
      '<p>笔记与图片保存在当前设备浏览器本地（不同用户/设备互不干扰），可像文档一样图文混排并随时导出备份。</p></div>' +
      '<div class="page-head-actions">' + actions + '</div></div>' +
      '<div class="notes-layout">' +
        '<aside class="panel notes-sidebar">' +
          '<div class="notes-search-wrap">' + ICONS.search +
            '<input id="notesSearchInput" class="notes-search-input" type="search" data-notes-search="1" placeholder="搜索笔记标题或内容…" value="' + attr(state.search) + '" aria-label="搜索笔记">' +
          '</div>' +
          '<div class="notes-chapter-pills">' + chapterPills + '</div>' +
          '<div class="notes-list" id="notesListBody">' + noteListItemsHTML(list, active ? active.id : null) + '</div>' +
        '</aside>' +
        editorPaneHTML(active) +
      '</div>' +
    '</div>';
  }

  /* ================= 事件绑定 ================= */
  function bindEvents() {
    if (!doc || bindEvents._done) return;
    bindEvents._done = true;

    // 实时追踪编辑器内光标选区，保证点顶栏「插入图片」「粘贴截图」也能精准插回上次光标位置
    doc.addEventListener('selectionchange', () => {
      if (hooks.isActiveView() && state.mode === 'edit') saveCurrentSelection();
    });
    doc.addEventListener('keyup', (e) => {
      if (e.target && e.target.id === 'notesRichEditor') saveCurrentSelection();
    }, true);
    doc.addEventListener('mouseup', (e) => {
      if (e.target && e.target.closest && e.target.closest('#notesRichEditor')) saveCurrentSelection();
    }, true);
    doc.addEventListener('blur', (e) => {
      if (e.target && e.target.id === 'notesRichEditor') saveCurrentSelection();
    }, true);

    doc.addEventListener('click', (event) => {
      const lbEl = event.target.closest('[data-notes-lb="close"]');
      if (lbEl || (state.lightbox.open && event.target.id === 'notesLightbox')) {
        closeLightbox();
        return;
      }
      const el = event.target.closest('[data-notes-action]');
      if (!el || el.disabled) return;
      const action = el.dataset.notesAction;
      switch (action) {
        case 'new': createNote(); return;
        case 'select': {
          flushPendingSave();
          state.selectedId = el.dataset.id || null;
          state.savedRange = null;
          state.savedRangeNoteId = null;
          state.saveStatus = '';
          hooks.onUpdate({ keepScroll: true });
          return;
        }
        case 'mode': {
          const cur = currentNote();
          if (cur && state.mode === 'edit') syncNoteFromEditorDOM(cur, true);
          flushPendingSave();
          state.mode = el.dataset.mode === 'preview' ? 'preview' : 'edit';
          hooks.onUpdate({ keepScroll: true });
          return;
        }
        case 'delete': removeNote(el.dataset.id); return;
        case 'filter-chapter': {
          flushPendingSave();
          state.filterChapter = el.dataset.chapter || 'all';
          const list = filteredNotes();
          if (list.length && !list.some((n) => n.id === state.selectedId)) state.selectedId = list[0].id;
          hooks.onUpdate({ keepScroll: true });
          return;
        }
        case 'pick-images': {
          event.stopPropagation();
          saveCurrentSelection();
          const inp = doc.getElementById('notesImageInput');
          if (inp) inp.click();
          return;
        }
        case 'paste-clipboard': {
          event.preventDefault();
          event.stopPropagation();
          saveCurrentSelection();
          pasteFromClipboardAPI({ silentOnEmpty: false });
          return;
        }
        case 'remove-doc-img': {
          event.preventDefault();
          event.stopPropagation();
          removeDocImage(el.dataset.imgId, el.closest('.notes-doc-img'));
          return;
        }
        case 'lightbox': {
          event.preventDefault();
          event.stopPropagation();
          const note = currentNote();
          const img = note && (note.images || []).find((it) => it.id === el.dataset.imgId);
          if (img) openLightbox(img.dataUrl, img.name, img.size);
          return;
        }
        case 'goto-question': {
          const cur = currentNote();
          if (cur && state.mode === 'edit') syncNoteFromEditorDOM(cur, true);
          flushPendingSave();
          if (el.dataset.qid) hooks.openQuestion(el.dataset.qid);
          return;
        }
        case 'export': exportNotesBundle(); return;
        case 'import': {
          const inp = doc.getElementById('notesImportInput');
          if (inp) inp.click();
          return;
        }
        default: return;
      }
    });

    doc.addEventListener('input', (event) => {
      const el = event.target;
      if (!el) return;
      if (el.matches && el.matches('[data-notes-search]')) {
        state.search = el.value;
        const body = doc.getElementById('notesListBody');
        if (body) body.innerHTML = noteListItemsHTML(filteredNotes(), state.selectedId);
        return;
      }
      if (el.matches && el.matches('[data-notes-field="title"]')) {
        const note = currentNote();
        if (!note) return;
        note.title = el.value;
        updateNoteCardMetaInPlace(note);
        scheduleSave(note);
        return;
      }
      if (el.id === 'notesRichEditor') {
        const note = currentNote();
        if (!note) return;
        syncNoteFromEditorDOM(note, false);
        saveCurrentSelection();
        updateNoteCardMetaInPlace(note);
        scheduleSave(note);
      }
    });

    doc.addEventListener('change', (event) => {
      const el = event.target;
      if (!el) return;
      if (el.id === 'notesImageInput') {
        const files = Array.from(el.files || []);
        el.value = '';
        if (files.length) enqueueImages(files, { allowUnknownType: false });
        return;
      }
      if (el.id === 'notesImportInput') {
        const f = el.files && el.files[0];
        el.value = '';
        if (f) importNotesBundle(f);
        return;
      }
      if (el.matches && (el.matches('[data-notes-field="chapter"]') || el.matches('[data-notes-field="questionId"]'))) {
        const note = currentNote();
        if (!note) return;
        syncNoteFromEditorDOM(note, true);
        const field = el.dataset.notesField;
        note[field] = el.value;
        if (field === 'questionId' && el.value) {
          const q = hooks.getQuestionById(el.value);
          if (q && note.chapter === 'all') note.chapter = q.chapter;
        }
        note.updatedAt = Date.now();
        dbPut(note).then(() => {
          state.saveStatus = 'saved';
          hooks.onUpdate({ keepScroll: true });
        });
      }
    });

    // window 捕获阶段监听 paste：
    // 1) 剪贴板含图片 → 无论空态/编辑态/预览态直接原位插图；
    // 2) 在 #notesRichEditor 中粘贴纯文字 → 清洗外部 HTML 样式、仅插入纯文本；
    // 3) 搜索框/标题框粘贴纯文字 → 完全放行原生行为。
    const targetWin = root.addEventListener ? root : doc;
    targetWin.addEventListener('paste', (event) => {
      if (!hooks.isActiveView()) return;
      if (root.CGAIUI && root.CGAIUI.isOpen && root.CGAIUI.isOpen()) return;
      if (state.lightbox.open) return;

      state.lastPasteAt = Date.now();
      const data = event.clipboardData || root.clipboardData;
      const files = extractClipboardImages(data);
      if (files.length) {
        event.preventDefault();
        enqueueImages(files, { allowUnknownType: true });
        return;
      }

      const plain = data && typeof data.getData === 'function' ? data.getData('text/plain') : '';
      const active = doc.activeElement;
      if (active && active.id === 'notesRichEditor') {
        if (plain) {
          event.preventDefault();
          insertPlainTextAtCaret(active, plain);
          const note = currentNote();
          if (note) {
            syncNoteFromEditorDOM(note, false);
            scheduleSave(note);
          }
          return;
        }
      }
      if (!plain) {
        pasteFromClipboardAPI({ silentOnEmpty: true });
      }
    }, true);

    // keydown：灯箱 Esc、Word 式 Backspace/Delete 删除相邻图片块、非输入区 Ctrl+V 兜底
    targetWin.addEventListener('keydown', (event) => {
      if (state.lightbox.open && event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
        return;
      }
      if (!hooks.isActiveView()) return;
      if (root.CGAIUI && root.CGAIUI.isOpen && root.CGAIUI.isOpen()) return;
      if (state.lightbox.open) return;

      // Word 式删图：图片下方行首按 Backspace 或图片上方行尾按 Delete 直接删除该图片块
      const editor = doc.getElementById('notesRichEditor');
      if (editor && doc.activeElement === editor && (event.key === 'Backspace' || event.key === 'Delete')) {
        const sel = root.getSelection && root.getSelection();
        if (sel && sel.rangeCount > 0 && sel.isCollapsed) {
          const range = sel.getRangeAt(0);
          const topBlock = findTopLevelChild(editor, range.startContainer);
          if (event.key === 'Backspace') {
            if (range.startContainer === editor && range.startOffset > 0) {
              const prev = editor.childNodes[range.startOffset - 1];
              if (prev && prev.nodeType === 1 && prev.classList.contains('notes-doc-img')) {
                event.preventDefault();
                removeDocImage(prev.getAttribute('data-img-id'), prev);
                return;
              }
            } else if (topBlock && topBlock.nodeType === 1 && isCaretAtBlockStart(topBlock, range)) {
              const prev = topBlock.previousElementSibling;
              if (prev && prev.classList.contains('notes-doc-img')) {
                event.preventDefault();
                removeDocImage(prev.getAttribute('data-img-id'), prev);
                return;
              }
            }
          } else if (event.key === 'Delete') {
            if (range.startContainer === editor && range.startOffset < editor.childNodes.length) {
              const next = editor.childNodes[range.startOffset];
              if (next && next.nodeType === 1 && next.classList.contains('notes-doc-img')) {
                event.preventDefault();
                removeDocImage(next.getAttribute('data-img-id'), next);
                return;
              }
            } else if (topBlock && topBlock.nodeType === 1 && isCaretAtBlockEnd(topBlock, range)) {
              const next = topBlock.nextElementSibling;
              if (next && next.classList.contains('notes-doc-img')) {
                event.preventDefault();
                removeDocImage(next.getAttribute('data-img-id'), next);
                return;
              }
            }
          }
        }
      }

      if ((event.ctrlKey || event.metaKey) && !event.altKey && String(event.key || '').toLowerCase() === 'v') {
        if (isEditableEl(doc.activeElement)) return;
        const pressedAt = Date.now();
        setTimeout(() => {
          if (state.lastPasteAt < pressedAt) {
            pasteFromClipboardAPI({ silentOnEmpty: true });
          }
        }, 40);
      }
    }, true);

    // 拖拽图片到编辑器直接原位插入
    const hasFiles = (e) => e.dataTransfer && e.dataTransfer.types && Array.from(e.dataTransfer.types).includes('Files');
    doc.addEventListener('dragover', (e) => {
      if (!hooks.isActiveView() || !hasFiles(e)) return;
      e.preventDefault();
      const pane = doc.getElementById('notesEditorPane');
      if (pane) pane.classList.add('is-dragover');
    });
    doc.addEventListener('dragleave', (e) => {
      if (!hooks.isActiveView()) return;
      if (e.relatedTarget === null) {
        const pane = doc.getElementById('notesEditorPane');
        if (pane) pane.classList.remove('is-dragover');
      }
    });
    doc.addEventListener('drop', (e) => {
      if (!hooks.isActiveView() || !hasFiles(e)) return;
      e.preventDefault();
      const pane = doc.getElementById('notesEditorPane');
      if (pane) pane.classList.remove('is-dragover');
      const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []).filter(Boolean);
      if (files.length) enqueueImages(files, { allowUnknownType: true });
    });

    if (root.addEventListener) {
      root.addEventListener('beforeunload', () => {
        const cur = currentNote();
        if (cur && state.mode === 'edit') syncNoteFromEditorDOM(cur, true);
        flushPendingSave();
      });
      root.addEventListener('hashchange', () => {
        const cur = currentNote();
        if (cur && state.mode === 'edit') syncNoteFromEditorDOM(cur, true);
        flushPendingSave();
        closeLightbox();
      });
    }
  }

  /* ================= 初始化 ================= */
  async function init(userHooks) {
    hooks = Object.assign({}, hooks, userHooks || {});
    bindEvents();
    try {
      state.db = await openDB();
      state.useFallback = false;
    } catch (err) {
      state.db = null;
      state.useFallback = true;
    }
    const list = await dbGetAll();
    state.notes = sortNotes(list);
    if (state.notes.length && !state.selectedId) state.selectedId = state.notes[0].id;
    state.ready = true;
    hooks.onUpdate({ keepScroll: true, fromInit: true });
    return state.notes;
  }

  const api = {
    DB_NAME: DB_NAME,
    STORE_NAME: STORE_NAME,
    init: init,
    renderView: renderView,
    createNote: createNote,
    openForQuestion: openForQuestion,
    countForQuestion: countForQuestion,
    totalCount: function () { return state.notes.length; },
    isLightboxOpen: function () { return state.lightbox.open; },
    closeLightbox: closeLightbox,
    compressImageFile: compressImageFile,
    pasteFromClipboardAPI: pasteFromClipboardAPI,
    extractImagesFromHtml: extractImagesFromHtml,
    serializeEditor: serializeEditor,
    buildEditorHTML: buildEditorHTML,
    getNotes: function () { return state.notes.slice(); },
    exportNotesBundle: exportNotesBundle
  };

  root.CGNotes = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
