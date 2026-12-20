/* CG · 图形学冲刺舱 —— 学习笔记模块
 * 特性：
 * - IndexedDB 持久化（cg_sprint_notes_db_v1 / notes，异常环境优雅降级 localStorage）
 * - 全场景 Ctrl+V 粘贴截图（window 捕获阶段、空态/编辑/预览全支持、兼容空 MIME / text/html dataURI / navigator.clipboard.read() 兜底）
 * - 串行队列防快速连按吞图 + Canvas 自动压缩（长边 ≤ 1400px，JPEG 0.85）
 * - 正文光标处内联插入 ![截图 N](note-img:<id>)，预览态原位图文混排 + KaTeX 公式 + 灯箱大图查看
 * - 与题库双向联动、按章筛选、关键词搜索、笔记包 JSON 导入导出（按 id 合并去重）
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
      // PNG: 89 50 4E 47
      if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return true;
      // JPEG: FF D8 FF
      if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return true;
      // GIF: 47 49 46 38
      if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return true;
      // BMP: 42 4D
      if (b[0] === 0x42 && b[1] === 0x4D) return true;
      // WebP: RIFF....WEBP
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
      // 兼容 Windows 截图工具 MIME 为空且无后缀的场景：校验二进制魔数或尝试图像解码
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

  function flushPendingSave() {
    if (state.saveTimer) {
      clearTimeout(state.saveTimer);
      state.saveTimer = null;
    }
    if (state.dirtyId) {
      const n = getNote(state.dirtyId);
      state.dirtyId = null;
      if (n) dbPut(n);
    }
  }

  function updateSaveIndicator(status) {
    state.saveStatus = status;
    const el = doc && doc.getElementById('notesSaveState');
    if (!el) return;
    el.className = 'notes-save-state' + (status === 'saving' ? ' saving' : (status === 'saved' ? ' saved' : ''));
    el.textContent = status === 'saving' ? '保存中…' : (status === 'saved' ? '已自动保存' : '');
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
      await dbPut(target);
      updateSaveIndicator('saved');
      updateNoteCardMetaInPlace(target);
    }, 240);
  }

  function updateNoteCardMetaInPlace(note) {
    if (!doc || !note) return;
    const titleEl = doc.querySelector('[data-note-card-title="' + note.id + '"]');
    if (titleEl) titleEl.textContent = note.title.trim() || '未命名笔记';
    const timeEl = doc.querySelector('[data-note-card-time="' + note.id + '"]');
    if (timeEl) timeEl.textContent = formatTime(note.updatedAt);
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
    state.saveStatus = 'saved';
    if (!preset.silent) {
      hooks.onUpdate({ keepScroll: true });
      requestAnimationFrame(() => {
        const inp = doc && doc.getElementById('notesTitleInput');
        if (inp && !preset.title) inp.focus();
        else {
          const ta = doc && doc.getElementById('notesContentInput');
          if (ta) ta.focus();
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
    }
    hooks.toast('已删除笔记');
    hooks.onUpdate({ keepScroll: true });
  }

  /* ================= 串行图片入库队列（防连续粘贴吞图 + 光标原位插入） ================= */
  function captureTextareaContext() {
    const ta = doc && doc.getElementById('notesContentInput');
    if (!ta) return { focused: false, start: null, end: null, scrollTop: 0 };
    const focused = doc.activeElement === ta;
    return {
      focused: focused,
      start: typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length,
      end: typeof ta.selectionEnd === 'number' ? ta.selectionEnd : ta.value.length,
      scrollTop: ta.scrollTop || 0
    };
  }

  function insertMarkerIntoContent(content, marker, posStart, posEnd) {
    const text = String(content || '');
    const start = posStart != null ? Math.max(0, Math.min(text.length, posStart)) : text.length;
    const end = posEnd != null ? Math.max(start, Math.min(text.length, posEnd)) : start;
    const before = text.slice(0, start);
    const after = text.slice(end);
    const lead = before.length === 0 ? '' : (before.endsWith('\n') ? '' : '\n');
    const trail = after.length === 0 ? '\n' : (after.startsWith('\n') ? '' : '\n');
    const inserted = lead + marker + trail;
    return {
      text: before + inserted + after,
      caret: before.length + inserted.length
    };
  }

  function enqueueImages(fileList, opts) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    opts = opts || {};
    const ctx = captureTextareaContext();
    state.uploadQueue.push({
      files: files,
      allowUnknownType: !!opts.allowUnknownType,
      sourceLabel: opts.sourceLabel || '图片',
      restoreFocus: ctx.focused,
      selStart: ctx.focused ? ctx.start : null,
      selEnd: ctx.focused ? ctx.end : null,
      scrollTop: ctx.scrollTop
    });
    drainUploadQueue();
  }

  async function drainUploadQueue() {
    if (state.processingQueue) return;
    state.processingQueue = true;
    state.uploading = true;
    let totalAdded = 0;
    let lastError = '';
    let finalCaret = null;
    let shouldRestoreFocus = false;
    let savedScrollTop = 0;
    let syncedLiveNoteId = null;
    const pageScrollY = typeof root.scrollY === 'number' ? root.scrollY : 0;

    try {
      while (state.uploadQueue.length) {
        const job = state.uploadQueue.shift();
        flushPendingSave();
        let note = currentNote();
        if (!note) {
          note = await createNote({ title: '截图笔记', silent: true });
        }
        // 仅在首次处理该笔记时同步输入框里尚未防抖落盘的正文，避免连续队列任务被旧 DOM 覆盖
        const liveTa = doc && doc.getElementById('notesContentInput');
        if (liveTa && state.mode === 'edit' && syncedLiveNoteId !== note.id) {
          note.content = liveTa.value;
          syncedLiveNoteId = note.id;
        }

        let curStart = finalCaret != null ? finalCaret : job.selStart;
        let curEnd = finalCaret != null ? finalCaret : job.selEnd;
        if (job.restoreFocus) {
          shouldRestoreFocus = true;
          savedScrollTop = job.scrollTop;
        }

        let jobAdded = 0;
        for (const file of job.files) {
          try {
            const img = await compressImageFile(file, { allowUnknownType: job.allowUnknownType });
            note.images.push(img);
            const idxNum = note.images.length;
            const marker = '![截图 ' + idxNum + '](note-img:' + img.id + ')';
            const res = insertMarkerIntoContent(note.content, marker, curStart, curEnd);
            note.content = res.text;
            curStart = res.caret;
            curEnd = res.caret;
            finalCaret = res.caret;
            totalAdded++;
            jobAdded++;
          } catch (err) {
            lastError = (err && err.message) ? err.message : '图片处理失败';
          }
        }
        if (jobAdded > 0) {
          if (liveTa && state.mode === 'edit') liveTa.value = note.content;
          note.updatedAt = Date.now();
          await dbPut(note);
          state.saveStatus = 'saved';
        }
      }
    } finally {
      state.uploading = false;
      state.processingQueue = false;
      if (totalAdded > 0) {
        hooks.toast('已插入 ' + totalAdded + ' 张截图（已自动压缩）');
      } else if (lastError) {
        hooks.toast(lastError);
      }
      hooks.onUpdate({ keepScroll: true });
      requestAnimationFrame(() => {
        if (shouldRestoreFocus && state.mode === 'edit') {
          const ta = doc && doc.getElementById('notesContentInput');
          if (ta) {
            try { ta.focus({ preventScroll: true }); } catch (e) { ta.focus(); }
            if (finalCaret != null && typeof ta.setSelectionRange === 'function') {
              ta.setSelectionRange(finalCaret, finalCaret);
            }
            ta.scrollTop = savedScrollTop;
          }
        }
        if (typeof root.scrollTo === 'function') {
          try { root.scrollTo(0, pageScrollY); } catch (e) { /* ignore */ }
        }
      });
    }
  }

  async function pasteFromClipboardAPI(opts) {
    opts = opts || {};
    const res = await readImagesFromClipboardAPI();
    if (res.ok && res.files.length) {
      enqueueImages(res.files, { allowUnknownType: true, sourceLabel: '剪贴板截图' });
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

  async function removeImageFromCurrent(imgId) {
    const note = currentNote();
    if (!note) return;
    const liveTa = doc && doc.getElementById('notesContentInput');
    if (liveTa && state.mode === 'edit') note.content = liveTa.value;
    note.images = note.images.filter((img) => img.id !== imgId);
    // 清理正文内对应引用标记，避免残留死链
    const escapedId = imgId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    note.content = note.content
      .replace(new RegExp('\\n?!\\[[^\\]]*\\]\\(note-img:' + escapedId + '\\)\\n?', 'g'), '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^\n+|\n+$/g, '');
    note.updatedAt = Date.now();
    await dbPut(note);
    state.saveStatus = 'saved';
    hooks.toast('已移除图片');
    hooks.onUpdate({ keepScroll: true });
  }

  /* ================= 导出 / 导入笔记包 ================= */
  function exportNotesBundle() {
    flushPendingSave();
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
    const text = String(note.content || '');
    const imgMap = Object.fromEntries((note.images || []).map((img) => [img.id, img]));
    const referenced = new Set();

    let html = '';
    let last = 0;
    let m;
    INLINE_IMG_RE.lastIndex = 0;
    while ((m = INLINE_IMG_RE.exec(text))) {
      const before = text.slice(last, m.index).replace(/\n+$/, '');
      if (before) html += '<div class="notes-preview-seg">' + renderSeg(before) + '</div>';
      const alt = (m[1] || '').trim() || '笔记截图';
      const imgId = m[2];
      const img = imgMap[imgId];
      if (img) {
        referenced.add(img.id);
        html += '<figure class="notes-inline-fig">' +
          '<button class="notes-inline-img-btn" type="button" data-notes-action="lightbox" data-img-id="' + attr(img.id) + '" aria-label="点击放大查看">' +
            '<img src="' + attr(img.dataUrl) + '" alt="' + attr(alt) + '">' +
          '</button>' +
          '<figcaption><span>' + esc(alt) + '</span><span>' + esc(formatBytes(img.size)) + ' · 点击放大</span></figcaption>' +
        '</figure>';
      }
      last = m.index + m[0].length;
    }
    const tail = text.slice(last).replace(/^\n+/, '');
    if (tail) html += '<div class="notes-preview-seg">' + renderSeg(tail) + '</div>';

    if (!html && (!note.images || !note.images.length)) {
      html = '<p class="muted">（正文为空，切换到「编辑」写下内容，或直接按 Ctrl+V 粘贴截图）</p>';
    }
    const unreferenced = (note.images || []).filter((img) => !referenced.has(img.id));
    return { bodyHtml: html, unreferenced: unreferenced };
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
      const imgBadge = n.images.length ? '<span class="notes-card-imgs">' + ICONS.image + n.images.length + '</span>' : '';
      return '<button class="notes-list-item' + (active ? ' active' : '') + '" type="button" data-notes-action="select" data-id="' + attr(n.id) + '">' +
        '<strong class="notes-card-title" data-note-card-title="' + attr(n.id) + '">' + esc(n.title.trim() || '未命名笔记') + '</strong>' +
        '<div class="notes-card-meta"><span class="notes-card-tag">' + esc(tagText) + '</span>' + imgBadge +
        '<span class="notes-card-time" data-note-card-time="' + attr(n.id) + '">' + esc(formatTime(n.updatedAt)) + '</span></div>' +
      '</button>';
    }).join('');
  }

  function galleryHTML(images, editable) {
    if (!images || !images.length) return '';
    return '<div class="' + (editable ? 'notes-gallery' : 'notes-preview-gallery') + '">' +
      images.map((img, i) =>
        '<div class="notes-img-card">' +
          '<button class="notes-img-trigger" type="button" data-notes-action="lightbox" data-img-id="' + attr(img.id) + '" aria-label="点击查看大图">' +
            '<img src="' + attr(img.dataUrl) + '" alt="' + attr(img.name) + '">' +
          '</button>' +
          '<div class="notes-img-meta"><span>#' + (i + 1) + ' · ' + esc(formatBytes(img.size)) + '</span>' +
            (editable ? '<button class="notes-img-del" type="button" data-notes-action="remove-image" data-img-id="' + attr(img.id) + '" aria-label="删除图片">' + ICONS.close + '</button>' : '') +
          '</div>' +
        '</div>'
      ).join('') +
    '</div>';
  }

  function editorPaneHTML(note) {
    if (!note) {
      return '<div class="panel notes-empty-pane" id="notesEditorPane">' +
        '<h2>开始记录你的第一条图形学笔记</h2>' +
        '<p>支持随时按 <strong>Ctrl+V</strong> 直接粘贴截图（Win+Shift+S / 微信 / QQ / 网页复制图片），也支持 <code>$...$</code>、<code>$$...$$</code> 数学公式预览与题目关联。</p>' +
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
        '<button class="btn btn-soft btn-sm notes-paste-btn" type="button" data-notes-action="paste-clipboard" title="从剪贴板读取截图并插入">' + ICONS.clipboard + '粘贴截图</button>' +
        '<span id="notesSaveState" class="notes-save-state' + (state.saveStatus ? ' ' + state.saveStatus : '') + '">' + esc(saveText) + '</span>' +
        '<button class="btn btn-ghost btn-sm notes-del-btn" type="button" data-notes-action="delete" data-id="' + attr(note.id) + '">' + ICONS.trash + '删除</button>' +
      '</div>' +
    '</div>';

    if (isPreview) {
      const rendered = renderPreviewHTML(note);
      return '<div class="panel notes-editor-pane" id="notesEditorPane">' + topBar +
        '<article class="notes-preview">' +
          '<div class="notes-preview-meta">' +
            '<span class="badge badge-teal">' + esc(chapterLabel(note.chapter)) + '</span>' +
            (linkedQ ? '<button class="notes-q-link" type="button" data-notes-action="goto-question" data-qid="' + attr(linkedQ.id) + '">' + esc(linkedQ.id + ' · ' + linkedQ.title) + ICONS.arrowUpRight + '</button>' : '') +
          '</div>' +
          '<h2 class="notes-preview-title">' + esc(note.title.trim() || '未命名笔记') + '</h2>' +
          '<div class="notes-preview-body">' + rendered.bodyHtml + '</div>' +
          galleryHTML(rendered.unreferenced, false) +
        '</article>' +
      '</div>';
    }

    const chOpts = '<option value="all"' + (note.chapter === 'all' ? ' selected' : '') + '>通用 / 不限章节</option>' +
      chapters.map((c) => '<option value="' + attr(c.id) + '"' + (note.chapter === c.id ? ' selected' : '') + '>' + esc(c.label + ' · ' + c.title) + '</option>').join('');
    const qOpts = '<option value="">不关联题目</option>' +
      questions.map((q) => '<option value="' + attr(q.id) + '"' + (note.questionId === q.id ? ' selected' : '') + '>' + esc(q.id + ' · ' + q.title) + '</option>').join('');

    return '<div class="panel notes-editor-pane" id="notesEditorPane">' + topBar +
      '<div class="notes-editor-body">' +
        '<input id="notesTitleInput" class="notes-title-input" type="text" data-notes-field="title" placeholder="输入笔记标题…" value="' + attr(note.title) + '" aria-label="笔记标题">' +
        '<div class="notes-meta-controls">' +
          '<div class="field"><label for="notesChapterSelect">所属章节</label><select id="notesChapterSelect" data-notes-field="chapter">' + chOpts + '</select></div>' +
          '<div class="field"><label for="notesQuestionSelect">关联题目</label><select id="notesQuestionSelect" data-notes-field="questionId">' + qOpts + '</select></div>' +
          (linkedQ ? '<button class="btn btn-soft btn-sm notes-goto-btn" type="button" data-notes-action="goto-question" data-qid="' + attr(linkedQ.id) + '">查看原题' + ICONS.arrowUpRight + '</button>' : '') +
        '</div>' +
        '<textarea id="notesContentInput" class="notes-textarea" data-notes-field="content" placeholder="支持直接 Ctrl+V 粘贴截图（自动插入光标处，预览态原位显示），也支持 $...$ 行内公式与 $$...$$ 块级公式…" aria-label="笔记正文">' + esc(note.content) + '</textarea>' +
        galleryHTML(note.images, true) +
        '<div class="notes-upload-zone" id="notesDropzone" role="button" tabindex="0" data-notes-action="pick-images">' +
          '<span class="notes-upload-icon">' + ICONS.upload + '</span>' +
          '<div class="notes-upload-copy"><strong>' + (state.uploading ? '正在压缩并插入截图…' : '支持直接 Ctrl+V 粘贴截图、拖拽图片或点此选图') + '</strong><span>自动压缩（长边 ≤ 1400px），预览模式原位图文混排、点击大图放大</span></div>' +
          '<div class="notes-upload-actions">' +
            '<button class="btn btn-teal btn-sm" type="button" data-notes-action="paste-clipboard" tabindex="-1">' + ICONS.clipboard + '粘贴截图</button>' +
            '<button class="btn btn-soft btn-sm" type="button" data-notes-action="pick-images" tabindex="-1">' + ICONS.image + '选择图片</button>' +
          '</div>' +
        '</div>' +
        '<input type="file" id="notesImageInput" accept="image/*" multiple hidden>' +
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
      '<p>笔记与图片保存在当前设备浏览器本地（不同用户/设备互不干扰），支持直接 Ctrl+V 粘贴截图，可通过导出/导入同步。</p></div>' +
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

  /* ================= 全局事件绑定（含捕获阶段全状态 Ctrl+V） ================= */
  function extractClipboardImages(clipboardData) {
    if (!clipboardData) return [];
    const files = [];
    // 1. 优先从 items 提取（覆盖 image/* 与部分 Windows 工具空 MIME 的 file 项）
    const items = clipboardData.items ? Array.from(clipboardData.items) : [];
    for (const item of items) {
      if (!item || item.kind !== 'file') continue;
      const t = String(item.type || '');
      if (/^image\//i.test(t) || !t) {
        const f = item.getAsFile();
        if (f && (f.size > 0 || /^image\//i.test(f.type || ''))) files.push(f);
      }
    }
    // 2. 兜底从 files 提取（仅在 items 未取到时，避免双份重复）
    if (!files.length && clipboardData.files && clipboardData.files.length) {
      for (const f of Array.from(clipboardData.files)) {
        if (!f) continue;
        const t = String(f.type || '');
        const n = String(f.name || '');
        if (/^image\//i.test(t) || !t || /\.(png|jpe?g|jfif|webp|gif|bmp)$/i.test(n)) files.push(f);
      }
    }
    // 3. 兜底从 text/html 提取 <img src="data:image/...">
    if (!files.length && typeof clipboardData.getData === 'function') {
      const html = clipboardData.getData('text/html') || '';
      if (html) extractImagesFromHtml(html).forEach((b) => files.push(b));
    }
    return files;
  }

  function bindEvents() {
    if (!doc || bindEvents._done) return;
    bindEvents._done = true;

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
          state.saveStatus = '';
          hooks.onUpdate({ keepScroll: true });
          return;
        }
        case 'mode': {
          flushPendingSave();
          state.mode = el.dataset.mode === 'preview' ? 'preview' : 'edit';
          hooks.onUpdate({ keepScroll: true });
          return;
        }
        case 'delete': removeNote(el.dataset.id); return;
        case 'filter-chapter': {
          state.filterChapter = el.dataset.chapter || 'all';
          const list = filteredNotes();
          if (list.length && !list.some((n) => n.id === state.selectedId)) state.selectedId = list[0].id;
          hooks.onUpdate({ keepScroll: true });
          return;
        }
        case 'pick-images': {
          event.stopPropagation();
          const inp = doc.getElementById('notesImageInput');
          if (inp) inp.click();
          return;
        }
        case 'paste-clipboard': {
          event.preventDefault();
          event.stopPropagation();
          pasteFromClipboardAPI({ silentOnEmpty: false });
          return;
        }
        case 'remove-image': {
          event.preventDefault();
          event.stopPropagation();
          removeImageFromCurrent(el.dataset.imgId);
          return;
        }
        case 'lightbox': {
          const note = currentNote();
          const img = note && note.images.find((it) => it.id === el.dataset.imgId);
          if (img) openLightbox(img.dataUrl, img.name, img.size);
          return;
        }
        case 'goto-question': {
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
      if (!el || !el.matches) return;
      if (el.matches('[data-notes-search]')) {
        state.search = el.value;
        const body = doc.getElementById('notesListBody');
        if (body) body.innerHTML = noteListItemsHTML(filteredNotes(), state.selectedId);
        return;
      }
      if (el.matches('[data-notes-field="title"]') || el.matches('[data-notes-field="content"]')) {
        const note = currentNote();
        if (!note) return;
        note[el.dataset.notesField] = el.value;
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
        if (files.length) enqueueImages(files, { allowUnknownType: false, sourceLabel: '选择图片' });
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

    // window 捕获阶段监听 paste：空状态、编辑态、预览态、光标在不在输入框内全部生效！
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
        enqueueImages(files, { allowUnknownType: true, sourceLabel: 'Ctrl+V 截图' });
        return;
      }
      // 仅当剪贴板没有纯文本（绝不干扰搜索框/标题框/正文粘贴文字）时，兜底调用 Async Clipboard API
      const plain = data && typeof data.getData === 'function' ? data.getData('text/plain') : '';
      if (!plain) {
        pasteFromClipboardAPI({ silentOnEmpty: true });
      }
    }, true);

    // keydown 兜底：部分浏览器在焦点不在可编辑区时按 Ctrl+V 不触发 paste，延时 40ms 调 clipboard.read()
    targetWin.addEventListener('keydown', (event) => {
      if (state.lightbox.open && event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
        return;
      }
      if ((event.key === 'Enter' || event.key === ' ') && event.target && event.target.id === 'notesDropzone') {
        event.preventDefault();
        const inp = doc.getElementById('notesImageInput');
        if (inp) inp.click();
        return;
      }
      if (!hooks.isActiveView()) return;
      if (root.CGAIUI && root.CGAIUI.isOpen && root.CGAIUI.isOpen()) return;
      if (state.lightbox.open) return;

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

    // 拖拽图片到编辑器/上传区（空状态/编辑/预览全支持）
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
      if (files.length) enqueueImages(files, { allowUnknownType: true, sourceLabel: '拖拽图片' });
    });

    if (root.addEventListener) {
      root.addEventListener('beforeunload', flushPendingSave);
      root.addEventListener('hashchange', () => {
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
    getNotes: function () { return state.notes.slice(); },
    exportNotesBundle: exportNotesBundle
  };

  root.CGNotes = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
