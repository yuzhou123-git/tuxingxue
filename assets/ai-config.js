/* 计算机图形学 AI 评卷本地配置（独立前缀 cg_sprint_）
 * - 公开发布版默认不包含内置 API Key，请在页面「API 设置」中自行填写（仅存本机 localStorage）。
 * - 用户可在「API 设置」中填写覆盖 Key，覆盖值仅保存在本机 localStorage。
 */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'cg_sprint_ai_settings_v1';
  const DEFAULTS = {
    apiUrl: 'https://api.deepseek.com/chat/completions',
    model: 'deepseek-flash',
    defaultKey: '',
    maxImages: 4,
    maxImageSide: 1280,
    jpegQuality: 0.85,
    timeoutMs: 90000,
    maxTokens: 1600
  };

  function storage() {
    try {
      if (typeof localStorage === 'undefined') return null;
      return localStorage;
    } catch (err) {
      return null;
    }
  }

  function readOverride() {
    const store = storage();
    if (!store) return {};
    try {
      const raw = JSON.parse(store.getItem(STORAGE_KEY) || '{}');
      if (!raw || typeof raw !== 'object') return {};
      const timeout = Number(raw.timeoutMs);
      return {
        apiKey: typeof raw.apiKey === 'string' ? raw.apiKey.trim() : '',
        model: typeof raw.model === 'string' ? raw.model.trim() : '',
        apiUrl: typeof raw.apiUrl === 'string' ? raw.apiUrl.trim() : '',
        timeoutMs: Number.isFinite(timeout) && timeout >= 500 && timeout <= 180000 ? Math.round(timeout) : 0
      };
    } catch (err) {
      return {};
    }
  }

  function writeOverride(data) {
    const store = storage();
    if (!store) return false;
    try {
      const next = {};
      if (data.apiKey) next.apiKey = data.apiKey;
      if (data.model) next.model = data.model;
      if (data.apiUrl) next.apiUrl = data.apiUrl;
      if (data.timeoutMs) next.timeoutMs = data.timeoutMs;
      if (!next.apiKey && !next.model && !next.apiUrl && !next.timeoutMs) store.removeItem(STORAGE_KEY);
      else store.setItem(STORAGE_KEY, JSON.stringify(next));
      return true;
    } catch (err) {
      return false;
    }
  }

  function normalizeApiUrl(url) {
    const s = String(url || '').trim();
    if (!s || !/^https?:\/\/[^\s]+$/i.test(s)) return DEFAULTS.apiUrl;
    return s;
  }

  function normalizeModel(model) {
    const s = String(model || '').trim();
    return s ? s.slice(0, 80) : DEFAULTS.model;
  }

  function getSettings() {
    const ov = readOverride();
    const hasOverride = !!(ov.apiKey && ov.apiKey.length > 0);
    return {
      apiUrl: normalizeApiUrl(ov.apiUrl || DEFAULTS.apiUrl),
      model: normalizeModel(ov.model || DEFAULTS.model),
      key: hasOverride ? ov.apiKey : DEFAULTS.defaultKey,
      hasOverride: hasOverride,
      hasDefaultKey: !!DEFAULTS.defaultKey,
      maxImages: DEFAULTS.maxImages,
      maxImageSide: DEFAULTS.maxImageSide,
      jpegQuality: DEFAULTS.jpegQuality,
      timeoutMs: ov.timeoutMs || DEFAULTS.timeoutMs,
      maxTokens: DEFAULTS.maxTokens
    };
  }

  function getConfigInfo() {
    const ov = readOverride();
    const s = getSettings();
    return {
      hasDefaultKey: !!DEFAULTS.defaultKey,
      hasOverride: !!(ov.apiKey && ov.apiKey.length > 0),
      model: s.model,
      apiUrl: s.apiUrl,
      defaultModel: DEFAULTS.model,
      defaultApiUrl: DEFAULTS.apiUrl,
      maxImages: DEFAULTS.maxImages,
      maxImageSide: DEFAULTS.maxImageSide,
      timeoutMs: s.timeoutMs,
      defaultTimeoutMs: DEFAULTS.timeoutMs
    };
  }

  function saveOverride(patch) {
    patch = patch || {};
    const cur = readOverride();
    const next = {
      apiKey: cur.apiKey,
      model: cur.model,
      apiUrl: cur.apiUrl,
      timeoutMs: cur.timeoutMs || 0
    };
    if (typeof patch.timeoutMs === 'number') {
      if (patch.timeoutMs === 0) next.timeoutMs = 0;
      else if (patch.timeoutMs >= 500 && patch.timeoutMs <= 180000) next.timeoutMs = Math.round(patch.timeoutMs);
      else return { ok: false, error: '超时时间需在 1～180 秒之间。' };
    }
    if (typeof patch.apiKey === 'string' && patch.apiKey.trim()) next.apiKey = patch.apiKey.trim();
    if (typeof patch.model === 'string') next.model = patch.model.trim();
    if (typeof patch.apiUrl === 'string') next.apiUrl = patch.apiUrl.trim();
    if (next.apiUrl && !/^https?:\/\/[^\s]+$/i.test(next.apiUrl)) {
      return { ok: false, error: 'API 地址必须以 http:// 或 https:// 开头。' };
    }
    if (next.model && next.model.length > 80) {
      return { ok: false, error: '模型名称过长。' };
    }
    const ok = writeOverride(next);
    return ok ? { ok: true } : { ok: false, error: '本机 localStorage 不可用，无法保存设置。' };
  }

  function clearKeyOverride() {
    const cur = readOverride();
    cur.apiKey = '';
    const ok = writeOverride(cur);
    return ok ? { ok: true } : { ok: false, error: '本机 localStorage 不可用，无法修改设置。' };
  }

  function resetAll() {
    const store = storage();
    if (!store) return { ok: false, error: '本机 localStorage 不可用，无法修改设置。' };
    try {
      store.removeItem(STORAGE_KEY);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: '本机 localStorage 不可用，无法修改设置。' };
    }
  }

  const api = {
    STORAGE_KEY: STORAGE_KEY,
    getSettings: getSettings,
    getConfigInfo: getConfigInfo,
    saveOverride: saveOverride,
    clearKeyOverride: clearKeyOverride,
    resetAll: resetAll,
    normalizeApiUrl: normalizeApiUrl,
    normalizeModel: normalizeModel
  };
  root.CGAIConfig = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
