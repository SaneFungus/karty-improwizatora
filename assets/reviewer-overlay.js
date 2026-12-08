/**
 * Universal Reviewer Mode Overlay (rev-mode)
 * Zero-dependency, Shadow DOM-isolated in-app UI inspector & AI feedback collector.
 *
 * Kopia szablonu ze skilla rev-mode, dostosowana do Karty Improwizatora:
 * - zwykły skrypt (bez import/export), wystawia window.initReviewerOverlay,
 * - privateSelector: w elementach z danymi osób (imiona, archiwum, zdjęcia)
 *   raport nie zapisuje tekstu ani etykiet, tylko położenie i rodzaj elementu.
 *
 * Użycie (assets/app.js):
 *   window.initReviewerOverlay({
 *     appName: 'Karty Improwizatora',
 *     appVersion: '5',
 *     triggerSelector: '#app-version-btn',
 *     privateSelector: '[data-prywatne]',
 *     getAppContext: () => ({ view: 'karty', motyw: 'ciemny' })
 *   });
 */
(function () {
'use strict';

const DEFAULT_CONFIG = {
  appName: '',
  appVersion: '0.0.0',
  storagePrefix: '',
  triggerSelector: null,
  holdDurationMs: 3000,
  holdMoveTolerancePx: 14,
  urlParam: 'review',
  enableHotkey: true, // Ctrl+Shift+. or Cmd+Shift+.
  zIndex: 2147483000,
  getAppContext: null,
  onNotify: null,
  onHaptic: null,
  privateSelector: null, // elementy z danymi osobowymi: bez tekstu w raporcie
  bottomOffsetPx: 0 // podniesienie przycisku Uwagi i paska wskazywania (np. nad dolną nawigacją)
};

const INTERACTIVE_SELECTOR = [
  'button', 'a', 'input', 'select', 'textarea', 'summary', 'label',
  '[role="button"]', '[role="tab"]', '[role="dialog"]',
  '[data-action]', '[data-change-action]', '[data-testid]'
].join(', ');

function slugify(str) {
  return String(str || 'app')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'app';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildShortSelector(el) {
  const parts = [];
  let curr = el;
  for (let depth = 0; depth < 4 && curr && curr.nodeType === 1 && curr !== document.body; depth++) {
    let seg = curr.tagName.toLowerCase();
    if (curr.id) {
      parts.unshift(`#${curr.id}`);
      break;
    }
    const cls = [...curr.classList]
      .filter((c) => !['active', 'open', 'selected', 'focus', 'hover'].includes(c))
      .slice(0, 2);
    if (cls.length) seg += `.${cls.join('.')}`;
    parts.unshift(seg);
    curr = curr.parentElement;
  }
  return parts.join(' > ');
}

// Element jest prywatny, jeśli leży w strefie z danymi osób albo taką strefę zawiera.
function isPrivate(el, privateSelector) {
  if (!privateSelector) return false;
  try {
    return Boolean(el.closest(privateSelector) || el.querySelector(privateSelector));
  } catch {
    return true; // błędny selektor: lepiej nic nie zapisać
  }
}

function describeElement(el, privateSelector) {
  const rect = el.getBoundingClientRect();
  const prywatny = isPrivate(el, privateSelector);
  const attrs = {};
  const attrNames = [
    'data-testid', 'data-action', 'data-change-action', 'data-view',
    'data-tab', 'role', 'name', 'type', 'aria-label'
  ];
  for (const name of attrNames) {
    if (prywatny && name === 'aria-label') continue;
    const val = el.getAttribute(name);
    if (val) attrs[name] = val;
  }
  const rawText = prywatny ? '' : (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('placeholder') || '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    tag: el.tagName.toLowerCase(),
    id: el.id ? `#${el.id}` : null,
    selector: buildShortSelector(el),
    attrs,
    private: prywatny,
    text: rawText.slice(0, 80),
    rect: {
      w: Math.round(rect.width),
      h: Math.round(rect.height),
      y: Math.round(rect.top)
    }
  };
}

function createShadowStyles(zIndex, bottomOffsetPx = 0) {
  return `
    :host {
      all: initial;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color-scheme: dark light;
      --rev-bg: #181a1f;
      --rev-surface: #22252c;
      --rev-border: #343944;
      --rev-text: #eef0f4;
      --rev-muted: #9aa2b1;
      --rev-accent: #7aa2f7;
      --rev-accent-bg: rgba(122, 162, 247, 0.14);
      --rev-warn: #e0af68;
      --rev-ok: #73daca;
      --rev-shadow: 0 10px 28px rgba(0, 0, 0, 0.36);
    }
    @media (prefers-color-scheme: light) {
      :host {
        --rev-bg: #f6f4ef;
        --rev-surface: #ffffff;
        --rev-border: #d7d2c8;
        --rev-text: #1f2328;
        --rev-muted: #5c6470;
        --rev-accent: #2f5fb8;
        --rev-accent-bg: rgba(47, 95, 184, 0.1);
        --rev-warn: #9a5b00;
        --rev-ok: #1b6e4c;
        --rev-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);
      }
    }
    * { box-sizing: border-box; }
    .hidden { display: none !important; }

    .fab {
      position: fixed;
      right: 16px;
      bottom: calc(${20 + bottomOffsetPx}px + env(safe-area-inset-bottom, 0px));
      z-index: ${zIndex};
      display: none;
      align-items: center;
      gap: 8px;
      min-height: 46px;
      padding: 0 14px;
      border-radius: 999px;
      border: 1px solid var(--rev-accent);
      background: var(--rev-surface);
      color: var(--rev-text);
      font-size: 14px;
      font-weight: 600;
      box-shadow: var(--rev-shadow);
      cursor: pointer;
    }
    .fab.visible { display: inline-flex; }
    .count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 22px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--rev-accent-bg);
      color: var(--rev-accent);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
    }

    .picker-banner {
      position: fixed;
      left: 12px;
      right: 12px;
      bottom: calc(${16 + bottomOffsetPx}px + env(safe-area-inset-bottom, 0px));
      z-index: ${zIndex + 1};
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 12px;
      border: 1px solid var(--rev-warn);
      background: var(--rev-surface);
      color: var(--rev-text);
      font-size: 14px;
      font-weight: 600;
      box-shadow: var(--rev-shadow);
    }
    .picker-banner.visible { display: flex; }

    .backdrop {
      position: fixed;
      inset: 0;
      z-index: ${zIndex + 2};
      display: none;
      align-items: center;
      justify-content: center;
      padding: 14px;
      background: rgba(0, 0, 0, 0.58);
    }
    .backdrop.open { display: flex; }

    .modal {
      width: 100%;
      max-width: 460px;
      max-height: 88vh;
      overflow-y: auto;
      padding: 16px;
      border-radius: 16px;
      border: 1px solid var(--rev-border);
      background: var(--rev-surface);
      color: var(--rev-text);
      box-shadow: var(--rev-shadow);
    }
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .title { font-size: 17px; font-weight: 700; }
    .muted { color: var(--rev-muted); font-size: 12px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .break { word-break: break-word; }

    .target-box {
      margin: 12px 0;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--rev-accent);
      background: var(--rev-accent-bg);
    }
    .field { margin: 12px 0; }
    .field label { display: block; margin-bottom: 6px; font-size: 13px; color: var(--rev-muted); }
    textarea {
      width: 100%;
      min-height: 86px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--rev-border);
      background: var(--rev-bg);
      color: var(--rev-text);
      font-family: inherit;
      font-size: 15px;
      line-height: 1.45;
      resize: vertical;
    }

    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 0 12px;
      border-radius: 10px;
      border: 1px solid var(--rev-border);
      background: var(--rev-bg);
      color: var(--rev-text);
      font-family: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-sm { min-height: 36px; padding: 0 10px; font-size: 13px; }
    .btn-icon { min-width: 44px; min-height: 44px; padding: 0; font-size: 16px; }
    .btn-primary { border-color: var(--rev-ok); color: var(--rev-ok); }
    .btn-accent { border-color: var(--rev-accent); color: var(--rev-accent); }
    .btn-warn { border-color: var(--rev-warn); color: var(--rev-warn); }

    .section {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid var(--rev-border);
    }
    .notes-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 210px;
      overflow-y: auto;
      margin-top: 8px;
    }
    .note-item {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--rev-border);
      background: var(--rev-bg);
    }
    .note-body { flex: 1; min-width: 0; }
    .note-text { margin-top: 4px; font-size: 14px; line-height: 1.4; }

    .toast {
      position: fixed;
      left: 50%;
      top: calc(16px + env(safe-area-inset-top, 0px));
      transform: translateX(-50%);
      z-index: ${zIndex + 3};
      display: none;
      max-width: calc(100vw - 24px);
      padding: 10px 14px;
      border-radius: 10px;
      border: 1px solid var(--rev-border);
      background: var(--rev-surface);
      color: var(--rev-text);
      font-size: 14px;
      box-shadow: var(--rev-shadow);
    }
    .toast.visible { display: block; }
  `;
}

function initReviewerOverlay(userConfig = {}) {
  const cfg = {
    ...DEFAULT_CONFIG,
    ...userConfig,
    appName: userConfig.appName || document.title || 'Web App'
  };
  const prefix = cfg.storagePrefix || `rev_mode_${slugify(cfg.appName)}`;
  const MODE_KEY = `${prefix}_active`;
  const NOTES_KEY = `${prefix}_notes`;

  let active = false;
  let pickerActive = false;
  let pendingTarget = null;
  let hostEl = null;
  let shadow = null;
  let toastTimer = null;
  let highlightedEl = null;
  let highlightRestore = null;
  let highlightTimer = null;

  function notify(msg) {
    if (typeof cfg.onNotify === 'function') {
      cfg.onNotify(msg);
      return;
    }
    mountShadow();
    const el = shadow.getElementById('rev-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('visible'), 3800);
  }

  function vibrate(pattern) {
    if (typeof cfg.onHaptic === 'function') {
      cfg.onHaptic(pattern);
      return;
    }
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // ignore
    }
  }

  function loadNotes() {
    try {
      const raw = localStorage.getItem(NOTES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveNotes(notes) {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
      return true;
    } catch {
      notify('Nie udało się zapisać uwagi w localStorage');
      return false;
    }
  }

  function captureContext() {
    const custom = typeof cfg.getAppContext === 'function' ? (cfg.getAppContext() || {}) : {};
    const displayMode = window.matchMedia?.('(display-mode: standalone)').matches
      ? 'pwa-standalone'
      : 'browser';
    return {
      timestamp: new Date().toISOString(),
      appName: cfg.appName,
      appVersion: cfg.appVersion,
      url: `${window.location.pathname}${window.location.hash}`,
      displayMode,
      viewport: `${window.innerWidth}×${window.innerHeight} @${window.devicePixelRatio || 1}x`,
      scrollY: Math.round(window.scrollY),
      custom
    };
  }

  function formatLocation(ctx) {
    const parts = [];
    if (ctx.custom?.view) parts.push(String(ctx.custom.view));
    else parts.push(ctx.url || '/');
    if (ctx.custom?.subview) parts.push(String(ctx.custom.subview));
    if (ctx.custom?.modals?.length) parts.push(`[${ctx.custom.modals.join(', ')}]`);
    return parts.join(' → ');
  }

  function formatMarkdownReport(notes) {
    if (!notes.length) return '';
    const latest = notes[notes.length - 1].context;
    const customSummary = Object.entries(latest.custom || {})
      .filter(([k, v]) => !['view', 'subview', 'modals'].includes(k) && v != null && v !== '')
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ');

    const lines = [
      `### Uwagi z ${latest.appName} v${latest.appVersion}`,
      `Środowisko: ${latest.displayMode} | ${latest.viewport}${customSummary ? ` | ${customSummary}` : ''}`,
      ''
    ];

    notes.forEach((note, idx) => {
      const c = note.context;
      const meta = [formatLocation(c)];
      if (c.scrollY) meta.push(`scrollY: ${c.scrollY}`);
      // czas lokalny urządzenia (sam timestamp jest w UTC)
      if (c.timestamp) meta.push(new Date(c.timestamp).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }));

      if (note.target) {
        const t = note.target;
        const attrStr = Object.entries(t.attrs || {}).map(([k, v]) => `${k}="${v}"`).join(' ');
        const idOrSel = t.id || t.selector;
        lines.push(`${idx + 1}. **[${meta.join(' | ')}] \`${idOrSel}\`${attrStr ? ` (${attrStr})` : ''}**`);
        if (t.private) lines.push(`   Tekst pominięty (dane osób) | Selektor: \`${t.selector}\` | Rozmiar: ${t.rect.w}×${t.rect.h} px (y=${t.rect.y})`);
        else if (t.text) lines.push(`   Tekst: "${t.text}" | Rozmiar: ${t.rect.w}×${t.rect.h} px (y=${t.rect.y})`);
        else lines.push(`   Selektor: \`${t.selector}\` | Rozmiar: ${t.rect.w}×${t.rect.h} px (y=${t.rect.y})`);
      } else {
        lines.push(`${idx + 1}. **[${meta.join(' | ')}] (uwaga ogólna do widoku)**`);
      }
      lines.push(`   Uwaga: ${note.text}`);
      lines.push('');
    });

    return lines.join('\n');
  }

  function mountShadow() {
    if (shadow) return;
    hostEl = document.createElement('div');
    hostEl.setAttribute('data-rev-mode-host', 'true');
    shadow = hostEl.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>${createShadowStyles(cfg.zIndex, cfg.bottomOffsetPx)}</style>
      <div id="rev-toast" class="toast" role="status" aria-live="polite"></div>

      <button type="button" id="rev-fab" class="fab" data-rev-action="open" aria-label="Otwórz notatki recenzenta">
        Uwagi <span id="rev-count" class="count">0</span>
      </button>

      <div id="rev-picker-banner" class="picker-banner" role="region" aria-label="Tryb wskazywania elementu">
        <span>Tryb wskazywania: dotknij element</span>
        <button type="button" class="btn btn-sm" data-rev-action="cancel-picker">Anuluj</button>
      </div>

      <div id="rev-modal" class="backdrop" role="dialog" aria-modal="true" aria-labelledby="rev-title">
        <div class="modal">
          <div class="row">
            <div>
              <div id="rev-title" class="title">Tryb recenzenta</div>
              <div id="rev-ctx" class="muted"></div>
            </div>
            <button type="button" class="btn btn-icon" aria-label="Zamknij" data-rev-action="close">✕</button>
          </div>

          <div id="rev-target-box" class="target-box hidden">
            <div class="row">
              <div class="note-body">
                <div class="muted">Wskazany element</div>
                <div id="rev-target-label" class="mono break"></div>
              </div>
              <button type="button" class="btn btn-icon" aria-label="Usuń wskazany element" data-rev-action="clear-target">✕</button>
            </div>
          </div>

          <div class="field">
            <label for="rev-input">Uwaga / poprawka</label>
            <textarea id="rev-input" placeholder="Opisz zmianę lub problem…"></textarea>
          </div>

          <div class="grid-2">
            <button type="button" class="btn btn-primary" data-rev-action="save">Zapisz uwagę</button>
            <button type="button" class="btn btn-accent" data-rev-action="pick">Wskaż element</button>
          </div>

          <div class="section">
            <div class="row">
              <strong style="font-size:14px;">Zapisane uwagi (<span id="rev-list-count">0</span>)</strong>
              <button type="button" class="btn btn-sm" data-rev-action="clear-all">Wyczyść</button>
            </div>
            <div id="rev-list" class="notes-list"></div>
          </div>

          <div class="section grid-2">
            <button type="button" class="btn btn-warn" data-rev-action="copy">Kopiuj dla AI</button>
            <button type="button" id="rev-share" class="btn" data-rev-action="share">Udostępnij</button>
            <button type="button" class="btn" data-rev-action="download">Pobierz .md</button>
            <button type="button" class="btn" data-rev-action="disable">Wyłącz tryb</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(hostEl);

    if (typeof navigator.share !== 'function') {
      shadow.getElementById('rev-share')?.classList.add('hidden');
    }

    shadow.addEventListener('click', (e) => {
      if (e.target === shadow.getElementById('rev-modal')) {
        closeModal();
        return;
      }
      const btn = e.target.closest('[data-rev-action]');
      if (!btn) return;
      handleAction(btn.dataset.revAction, btn);
    });
  }

  function syncUi() {
    if (!shadow) return;
    const notes = loadNotes();
    shadow.getElementById('rev-count').textContent = String(notes.length);
    shadow.getElementById('rev-fab').classList.toggle('visible', active && !pickerActive);
    shadow.getElementById('rev-picker-banner').classList.toggle('visible', active && pickerActive);
  }

  function renderModal() {
    if (!shadow) return;
    const ctx = captureContext();
    shadow.getElementById('rev-ctx').textContent = `v${ctx.appVersion} · ${formatLocation(ctx)}`;

    const targetBox = shadow.getElementById('rev-target-box');
    const targetLabel = shadow.getElementById('rev-target-label');
    if (pendingTarget) {
      const idOrSel = pendingTarget.id || pendingTarget.selector;
      targetLabel.textContent = `${idOrSel} · ${pendingTarget.rect.w}×${pendingTarget.rect.h} px`;
      targetBox.classList.remove('hidden');
    } else {
      targetBox.classList.add('hidden');
      targetLabel.textContent = '';
    }

    const notes = loadNotes();
    shadow.getElementById('rev-list-count').textContent = String(notes.length);
    const listEl = shadow.getElementById('rev-list');
    if (!notes.length) {
      listEl.innerHTML = '<div class="muted">Brak zapisanych uwag.</div>';
    } else {
      listEl.innerHTML = [...notes].reverse().map((n) => {
        const loc = formatLocation(n.context);
        const target = n.target ? ` · ${n.target.id || n.target.selector}` : '';
        return `
          <div class="note-item">
            <div class="note-body">
              <div class="muted mono break">${escapeHtml(loc + target)}</div>
              <div class="note-text break">${escapeHtml(n.text)}</div>
            </div>
            <button type="button" class="btn btn-icon" aria-label="Usuń uwagę" data-rev-action="delete" data-note-id="${escapeHtml(n.id)}">✕</button>
          </div>
        `;
      }).join('');
    }
    syncUi();
  }

  function openModal() {
    mountShadow();
    renderModal();
    shadow.getElementById('rev-modal').classList.add('open');
    setTimeout(() => shadow.getElementById('rev-input')?.focus(), 40);
  }

  function closeModal() {
    shadow?.getElementById('rev-modal')?.classList.remove('open');
  }

  function clearHighlight() {
    if (highlightTimer) {
      clearTimeout(highlightTimer);
      highlightTimer = null;
    }
    if (highlightedEl && highlightRestore) {
      highlightedEl.style.outline = highlightRestore.outline;
      highlightedEl.style.outlineOffset = highlightRestore.outlineOffset;
    }
    highlightedEl = null;
    highlightRestore = null;
  }

  function isFromOverlay(e) {
    return hostEl && (e.target === hostEl || (typeof e.composedPath === 'function' && e.composedPath().includes(hostEl)));
  }

  function onPickerClick(e) {
    if (!pickerActive || isFromOverlay(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const targetEl = e.target.closest(INTERACTIVE_SELECTOR) || e.target;
    clearHighlight();
    highlightedEl = targetEl;
    highlightRestore = {
      outline: targetEl.style.outline,
      outlineOffset: targetEl.style.outlineOffset
    };
    targetEl.style.outline = '3px solid #e0af68';
    targetEl.style.outlineOffset = '2px';

    pendingTarget = describeElement(targetEl, cfg.privateSelector);
    vibrate(25);

    highlightTimer = setTimeout(() => {
      clearHighlight();
      disablePicker();
      openModal();
    }, 220);
  }

  function onPickerBlock(e) {
    if (!pickerActive || isFromOverlay(e)) return;
    e.preventDefault();
    e.stopPropagation();
  }

  function enablePicker() {
    if (pickerActive) return;
    pickerActive = true;
    document.addEventListener('click', onPickerClick, true);
    document.addEventListener('change', onPickerBlock, true);
    document.addEventListener('submit', onPickerBlock, true);
    syncUi();
  }

  function disablePicker() {
    if (!pickerActive) return;
    pickerActive = false;
    clearHighlight();
    document.removeEventListener('click', onPickerClick, true);
    document.removeEventListener('change', onPickerBlock, true);
    document.removeEventListener('submit', onPickerBlock, true);
    syncUi();
  }

  async function handleAction(action, el) {
    if (action === 'open') return openModal();
    if (action === 'close') return closeModal();
    if (action === 'clear-target') { pendingTarget = null; return renderModal(); }
    if (action === 'pick') { closeModal(); return enablePicker(); }
    if (action === 'cancel-picker') { disablePicker(); return openModal(); }
    if (action === 'disable') return setActive(false);

    if (action === 'save') {
      const input = shadow.getElementById('rev-input');
      const text = input?.value.trim() || '';
      if (!text) return notify('Wpisz treść uwagi przed zapisaniem');
      const notes = loadNotes();
      notes.push({
        id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        context: captureContext(),
        target: pendingTarget,
        text
      });
      if (!saveNotes(notes)) return;
      input.value = '';
      pendingTarget = null;
      vibrate(20);
      renderModal();
      return notify('Uwaga zapisana');
    }

    if (action === 'delete') {
      const id = el.dataset.noteId;
      saveNotes(loadNotes().filter((n) => n.id !== id));
      return renderModal();
    }

    if (action === 'clear-all') {
      const notes = loadNotes();
      if (!notes.length) return;
      if (!confirm(`Usunąć wszystkie zapisane uwagi (${notes.length})?`)) return;
      saveNotes([]);
      renderModal();
      return notify('Wyczyszczono uwagi');
    }

    const notes = loadNotes();
    if (!notes.length) return notify('Brak zapisanych uwag');
    const md = formatMarkdownReport(notes);

    if (action === 'copy') {
      try {
        await navigator.clipboard.writeText(md);
        vibrate(25);
        notify(`Skopiowano raport (${notes.length}) do schowka`);
      } catch {
        notify('Schowek zablokowany — użyj Pobierz .md lub Udostępnij');
      }
      return;
    }

    if (action === 'share') {
      try {
        await navigator.share({ title: `${cfg.appName} v${cfg.appVersion} — uwagi`, text: md });
      } catch (err) {
        if (err?.name !== 'AbortError') notify('Nie udało się udostępnić');
      }
      return;
    }

    if (action === 'download') {
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slugify(cfg.appName)}-uwagi-v${cfg.appVersion}.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Pobrano plik z uwagami');
    }
  }

  function setActive(next, silent = false) {
    active = Boolean(next);
    try {
      localStorage.setItem(MODE_KEY, active ? '1' : '0');
    } catch {
      // ignore
    }
    if (active) {
      mountShadow();
      syncUi();
      if (!silent) notify(`Tryb recenzenta włączony (v${cfg.appVersion})`);
    } else {
      disablePicker();
      closeModal();
      syncUi();
      if (!silent) notify('Tryb recenzenta wyłączony');
    }
  }

  function bindHoldTrigger() {
    if (!cfg.triggerSelector) return;
    const btn = document.querySelector(cfg.triggerSelector);
    if (!btn) return;

    let timer = null;
    let startX = 0;
    let startY = 0;
    let triggered = false;

    const cancel = () => {
      if (timer) { clearTimeout(timer); timer = null; }
    };

    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      cancel();
      triggered = false;
      startX = e.clientX;
      startY = e.clientY;
      timer = setTimeout(() => {
        timer = null;
        triggered = true;
        vibrate([30, 50, 30]);
        setActive(!active);
      }, cfg.holdDurationMs);
    });

    btn.addEventListener('pointermove', (e) => {
      if (!timer) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > cfg.holdMoveTolerancePx) cancel();
    });
    btn.addEventListener('pointerup', cancel);
    btn.addEventListener('pointercancel', cancel);
    btn.addEventListener('pointerleave', cancel);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    btn.addEventListener('click', (e) => {
      if (triggered) {
        triggered = false;
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  function bindHotkey() {
    if (!cfg.enableHotkey) return;
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === '.') {
        e.preventDefault();
        setActive(!active);
      }
    });
  }

  bindHoldTrigger();
  bindHotkey();

  let saved = false;
  try { saved = localStorage.getItem(MODE_KEY) === '1'; } catch { saved = false; }
  const urlOn = cfg.urlParam && new URLSearchParams(window.location.search).get(cfg.urlParam) === '1';
  if (saved || urlOn) setActive(true, true);

  return {
    enable: () => setActive(true),
    disable: () => setActive(false),
    toggle: () => setActive(!active),
    open: openModal
  };
}

window.initReviewerOverlay = initReviewerOverlay;
})();
