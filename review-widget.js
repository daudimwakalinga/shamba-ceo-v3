/*!
 * Shamba CEO Masterclass — Universal Cloud Voice & Text Co-Founder Review Widget
 * Auto-saves written notes & recorded voice notes straight to Render persistent storage.
 * Zero login required. Hidden from public customers on register.html unless ?review=1 or reviewer flag is set.
 */
(function () {
  'use strict';

  const API_BASE = 'https://kba-whatsapp-ai.onrender.com/api/shamba-ceo-review';
  const scriptEl = document.currentScript || document.querySelector('script[src*="review-widget.js"]');
  if (!scriptEl) return;

  const PAGE_ID = (scriptEl.dataset.page || 'portal').trim();
  const PAGE_LABEL = (scriptEl.dataset.pageLabel || document.title || PAGE_ID).trim();
  const REQUIRE_REVIEWER = scriptEl.dataset.requireReviewer === '1';

  const qs = new URLSearchParams(window.location.search);
  const urlHasReview = qs.get('review') === '1';

  if (PAGE_ID === 'portal' || urlHasReview) {
    try { localStorage.setItem('shamba_ceo_reviewer', '1'); } catch (e) {}
  }

  let isReviewer = false;
  try { isReviewer = localStorage.getItem('shamba_ceo_reviewer') === '1'; } catch (e) {}

  if (REQUIRE_REVIEWER && !urlHasReview && !isReviewer) {
    return; // Stay 100% invisible to public ad visitors on register.html
  }

  function getDeviceId() {
    try {
      let id = localStorage.getItem('sc_rev_device');
      if (!id) {
        id = 'dev_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        localStorage.setItem('sc_rev_device', id);
      }
      return id;
    } catch (e) {
      return 'dev_session';
    }
  }
  const DEVICE_ID = getDeviceId();

  // Inject clean scoped CSS once
  if (!document.getElementById('sc-rev-styles')) {
    const st = document.createElement('style');
    st.id = 'sc-rev-styles';
    st.textContent = `
      .sc-rev-mount { margin-top: 10px; font-family: 'Plus Jakarta Sans', 'Segoe UI', -apple-system, sans-serif; color: #131D19; max-width: 100%; }
      .sc-rev-toggle {
        width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 7px;
        padding: 9px 13px; border-radius: 10px; cursor: pointer;
        border: 1.5px solid #CCA045; background: #FFFBF0; color: #0A221B;
        font-size: 12.4px; font-weight: 700; line-height: 1.2; transition: all 0.18s ease;
        text-align: center; box-sizing: border-box;
      }
      .sc-rev-toggle:hover { background: #FBF1D6; }
      .sc-rev-toggle.has-notes { background: #E9F7EF; border-color: #167649; color: #0D4B2E; }
      .sc-rev-toggle.dark { background: rgba(255,255,255,0.08); border-color: #D4A442; color: #F2D388; }
      .sc-rev-toggle.dark.has-notes { background: rgba(22,121,75,0.28); border-color: #5CE0A0; color: #B4F8D7; }
      .sc-rev-panel {
        display: none; margin-top: 8px; padding: 12px; border-radius: 12px;
        background: #FAF8F3; border: 1.5px solid #D9C9A3; box-shadow: 0 8px 20px rgba(4,18,14,0.08);
        text-align: left; box-sizing: border-box; max-width: 100%;
      }
      .sc-rev-panel.open { display: block; }
      .sc-rev-label { font-size: 11.4px; font-weight: 700; color: #0A221B; margin: 0 0 7px; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .sc-rev-ta {
        width: 100%; min-height: 78px; padding: 10px 11px; border-radius: 10px;
        border: 1.5px solid #CFC6B4; background: #fff; color: #131D19;
        font-family: inherit; font-size: 13px; line-height: 1.45; resize: vertical; box-sizing: border-box;
      }
      .sc-rev-ta:focus { outline: none; border-color: #0A221B; box-shadow: 0 0 0 3px rgba(10,34,27,0.1); }
      .sc-rev-controls { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 8px; align-items: center; }
      .sc-rev-btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 5px;
        padding: 7px 11px; border-radius: 999px; font-size: 11.8px; font-weight: 700;
        border: 1.5px solid transparent; cursor: pointer; line-height: 1.2; text-decoration: none;
        white-space: nowrap; box-sizing: border-box;
      }
      .sc-rev-btn-save { background: #0A221B; color: #F0D28A; }
      .sc-rev-btn-rec { background: #B42318; color: #fff; }
      .sc-rev-btn-rec.recording { background: #7A271A; animation: scPulse 1.1s infinite; }
      .sc-rev-btn-upload { background: #fff; color: #0A221B; border-color: #0A221B; }
      .sc-rev-btn-new { background: #EFECE4; color: #131D19; border-color: #CFC6B4; }
      .sc-rev-status { font-size: 11px; font-weight: 700; color: #167649; margin-top: 6px; min-height: 15px; }
      .sc-rev-status.err { color: #B42318; }
      .sc-rev-list { display: grid; gap: 8px; margin-top: 10px; }
      .sc-rev-entry {
        background: #fff; border: 1px solid #E2DACB; border-left: 3.5px solid #CCA045;
        border-radius: 9px; padding: 9px 10px; font-size: 12.4px; color: #131D19;
      }
      .sc-rev-entry.applied { border-left-color: #167649; background: #F2FBF6; }
      .sc-rev-entry-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: 10.6px; color: #566760; margin-bottom: 4px; flex-wrap: wrap; }
      .sc-rev-badge-ok { background: #167649; color: #fff; padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 700; }
      .sc-rev-badge-open { background: #FBF1D6; color: #7A5200; padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 700; }
      .sc-rev-del { background: transparent; border: none; color: #A82E24; font-size: 11px; font-weight: 700; cursor: pointer; padding: 2px 4px; }
      .sc-rev-entry audio { width: 100%; height: 34px; margin-top: 5px; display: block; }
      .sc-rev-tr { margin-top: 5px; padding: 6px 8px; background: #F6F3EC; border-radius: 7px; font-size: 11.6px; color: #2D3D37; font-style: italic; }
      .sc-rev-dot { width: 8px; height: 8px; border-radius: 50%; background: #FFCECE; display: inline-block; }

      /* Floating Page Drawer (for documents & quick notes anywhere) */
      .sc-rev-fab {
        position: fixed; right: 16px; bottom: 18px; z-index: 99990;
        background: linear-gradient(135deg, #0A221B, #13392E); color: #F0D28A;
        border: 2px solid #CCA045; border-radius: 999px; padding: 11px 16px;
        font-family: 'Plus Jakarta Sans', 'Segoe UI', sans-serif; font-size: 13px; font-weight: 800;
        box-shadow: 0 12px 28px rgba(4,18,14,0.34); cursor: pointer; display: inline-flex; align-items: center; gap: 7px;
      }
      .sc-rev-drawer {
        position: fixed; right: 14px; bottom: 72px; z-index: 99991;
        width: min(390px, calc(100vw - 28px)); max-height: 76vh; overflow-y: auto;
        background: #FAF8F3; border: 2px solid #CCA045; border-radius: 18px;
        box-shadow: 0 22px 54px rgba(4,18,14,0.38); padding: 16px; display: none;
        font-family: 'Plus Jakarta Sans', 'Segoe UI', sans-serif; color: #131D19; box-sizing: border-box;
      }
      .sc-rev-drawer.open { display: block; }
      .sc-rev-drawer-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; border-bottom: 1.5px solid #E2DACB; padding-bottom: 9px; margin-bottom: 10px; }
      .sc-rev-drawer-head strong { font-size: 14px; color: #0A221B; }
      .sc-rev-select { width: 100%; padding: 8px 10px; border-radius: 9px; border: 1.5px solid #CFC6B4; background: #fff; font-size: 12.5px; margin-bottom: 9px; box-sizing: border-box; }

      /* Global Cloud Feed on index.html */
      .sc-feed-wrap { display: grid; gap: 12px; margin-top: 14px; }
      .sc-feed-group { background: #fff; border: 1px solid #E2DACB; border-top: 3px solid #0A221B; border-radius: 13px; padding: 13px 15px; }
      .sc-feed-group h4 { margin: 0 0 8px; font-size: 14px; color: #0A221B; font-family: 'Cormorant Garamond', Georgia, serif; }
      .sc-feed-empty { background: #FAF8F3; border: 1.5px dashed #D6C9AD; border-radius: 12px; padding: 18px; text-align: center; font-size: 13.4px; color: #566760; }

      /* Register.html subtle reviewer wrap */
      .sc-lp-inline-wrap { margin-top: 20px; max-width: 560px; }

      @keyframes scPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.65; } }
      @media print { .sc-rev-fab, .sc-rev-drawer, .sc-rev-mount { display: none !important; } }
    `;
    document.head.appendChild(st);
  }

  let ALL_ENTRIES = [];
  const widgetControllers = [];
  let fabBtn = null;
  let drawerController = null;

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function formatEatTime(iso) {
    if (!iso) return '';
    try {
      const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
      const d = new Date(normalized);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleString('en-GB', {
        timeZone: 'Africa/Dar_es_Salaam',
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
      });
    } catch (e) {
      return iso;
    }
  }

  function formatDur(sec) {
    const s = Math.max(0, Math.round(Number(sec || 0)));
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function pickRecorderMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', ''];
    for (const m of candidates) {
      if (!m || (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m))) return m;
    }
    return '';
  }

  function extForMime(mime) {
    const m = String(mime || '').toLowerCase();
    if (m.includes('video/mp4')) return '.mp4';
    if (m.includes('quicktime')) return '.mov';
    if (m.includes('3gpp')) return '.3gp';
    if (m.includes('image/jpeg')) return '.jpg';
    if (m.includes('image/png')) return '.png';
    if (m.includes('image/webp')) return '.webp';
    if (m.includes('mp4') || m.includes('m4a') || m.includes('aac')) return '.m4a';
    if (m.includes('ogg')) return '.ogg';
    if (m.includes('mpeg') || m.includes('mp3')) return '.mp3';
    if (m.includes('wav')) return '.wav';
    return '.webm';
  }

  function draftKeyFor(pageId, sectionId) {
    return `${DEVICE_ID}:${pageId}:${sectionId}:draft`;
  }

  function cacheLocal(key, val) {
    try { localStorage.setItem('sc_draft_' + key, val); } catch (e) {}
  }

  function readLocal(key) {
    try { return localStorage.getItem('sc_draft_' + key) || ''; } catch (e) { return ''; }
  }

  async function fetchAllEntries() {
    try {
      const r = await fetch(`${API_BASE}/entries`, { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      if (data && data.ok && Array.isArray(data.entries)) {
        ALL_ENTRIES = data.entries;
        refreshAllUI();
      }
    } catch (err) {
      console.warn('[Shamba CEO Review] Fetch failed:', err);
    }
  }

  function entriesFor(pageId, sectionId) {
    return ALL_ENTRIES.filter((e) => e.page_id === pageId && e.section_id === sectionId);
  }

  function upsertLocalEntry(entry) {
    if (!entry) return;
    const idx = ALL_ENTRIES.findIndex((e) => e.id === entry.id);
    if (idx >= 0) ALL_ENTRIES[idx] = entry;
    else ALL_ENTRIES.push(entry);
    refreshAllUI();
  }

  function removeLocalEntry(id) {
    ALL_ENTRIES = ALL_ENTRIES.filter((e) => e.id !== id);
    refreshAllUI();
  }

  function renderEntryCardHtml(e) {
    const isApplied = e.status === 'applied';
    const badge = isApplied
      ? `<span class="sc-rev-badge-ok">✓ Imefanyiwa Kazi</span>`
      : `<span class="sc-rev-badge-open">● Imehifadhiwa Cloud</span>`;
    const bodyHtml = e.text_body
      ? `<div style="white-space:pre-wrap; margin-top:2px;">${esc(e.text_body)}</div>`
      : '';
    const mime = String(e.audio_mime || '').toLowerCase();
    const fname = String(e.audio_filename || '').toLowerCase();
    const isVideo = mime.startsWith('video/') || /\.(mp4|mov|3gp)$/i.test(fname);
    const isImage = mime.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(fname);
    const mediaHtml = e.audio_url
      ? (isVideo
        ? `<video controls playsinline preload="metadata" src="${esc(e.audio_url)}" style="width:auto; max-width:100%; max-height:360px; height:auto; border-radius:10px; margin:8px 0 4px; background:transparent; display:block; box-shadow:0 6px 18px rgba(4,18,14,0.14);"></video>`
        : isImage
          ? `<img src="${esc(e.audio_url)}" alt="Uploaded review image" style="width:100%; max-height:280px; object-fit:cover; border-radius:8px; margin-top:6px; display:block;">`
          : `<audio controls preload="metadata" src="${esc(e.audio_url)}"></audio>`)
      : '';
    const trHtml = e.transcript
      ? `<div class="sc-rev-tr"><strong>Transcript (AI):</strong> ${esc(e.transcript)}</div>`
      : (e.audio_url && !isVideo && !isImage ? `<div class="sc-rev-tr" style="color:#6D7B75;">Sauti imehifadhiwa mtandaoni (unukuzi wa AI unaandaliwa...).</div>` : '');
    const resHtml = e.resolution_note
      ? `<div style="margin-top:5px; font-size:11.6px; color:#0D4B2E; font-weight:700;">↳ Majibu: ${esc(e.resolution_note)}</div>`
      : '';
    return `
      <div class="sc-rev-entry ${isApplied ? 'applied' : ''}">
        <div class="sc-rev-entry-head">
          <span><strong>${esc(e.author || 'Lukamaja')}</strong> · ${formatEatTime(e.created_at)}${e.audio_duration_sec ? ' · ' + formatDur(e.audio_duration_sec) : ''}</span>
          <span style="display:inline-flex; gap:5px; align-items:center;">${badge}<button type="button" class="sc-rev-del" data-del-id="${e.id}" title="Futa maoni">Futa</button></span>
        </div>
        ${bodyHtml}${mediaHtml}${trHtml}${resHtml}
      </div>
    `;
  }

  function bindDeleteButtons(container) {
    container.querySelectorAll('[data-del-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-del-id'));
        if (!id || !window.confirm('Futa maoni haya?')) return;
        btn.disabled = true;
        try {
          const r = await fetch(`${API_BASE}/entries/${id}`, { method: 'DELETE' });
          if (r.ok) removeLocalEntry(id);
        } catch (e) {
          btn.disabled = false;
        }
      });
    });
  }

  function createNotepadBox(mountEl, { pageId, sectionId, sectionLabel, darkTheme = false, startOpen = false, hideToggle = false }) {
    const dk = draftKeyFor(pageId, sectionId);
    const wrap = document.createElement('div');
    wrap.className = 'sc-rev-mount';

    let toggleBtn = null;
    if (!hideToggle) {
      toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'sc-rev-toggle' + (darkTheme ? ' dark' : '');
      toggleBtn.textContent = '🎙️ / ✍️ Weka Maoni Hapa';
      wrap.appendChild(toggleBtn);
    }

    const panel = document.createElement('div');
    panel.className = 'sc-rev-panel' + (startOpen ? ' open' : '');
    panel.innerHTML = `
      <div class="sc-rev-label">
        <span>📝 ${esc(sectionLabel)}</span>
      </div>
      <textarea class="sc-rev-ta" placeholder="Andika maoni yako hapa... (yanajisave yenyewe mtandaoni)"></textarea>
      <div class="sc-rev-controls">
        <button type="button" class="sc-rev-btn sc-rev-btn-save" data-act="save">💾 Hifadhi Maandishi</button>
        <button type="button" class="sc-rev-btn sc-rev-btn-rec" data-act="rec">🎙️ Rekodi Sauti</button>
        <label class="sc-rev-btn sc-rev-btn-upload">📎 Pakia Sauti / Video / Picha<input type="file" accept="audio/*,video/*,image/*" style="display:none;" data-act="file"></label>
        <button type="button" class="sc-rev-btn sc-rev-btn-new" data-act="new">+ Maoni Mapya</button>
      </div>
      <div class="sc-rev-status"></div>
      <div class="sc-rev-list"></div>
    `;
    wrap.appendChild(panel);
    mountEl.innerHTML = '';
    mountEl.appendChild(wrap);

    const ta = panel.querySelector('.sc-rev-ta');
    const saveBtn = panel.querySelector('[data-act="save"]');
    const recBtn = panel.querySelector('[data-act="rec"]');
    const fileInput = panel.querySelector('[data-act="file"]');
    const newBtn = panel.querySelector('[data-act="new"]');
    const statusEl = panel.querySelector('.sc-rev-status');
    const listEl = panel.querySelector('.sc-rev-list');

    let curPageId = pageId;
    let curSectionId = sectionId;
    let curSectionLabel = sectionLabel;
    let curDraftKey = dk;
    let debounceTimer = null;
    let mediaRecorder = null;
    let recStream = null;
    let recChunks = [];
    let recStartTs = 0;
    let recTimer = null;

    function setStatus(msg, isErr = false) {
      statusEl.textContent = msg;
      statusEl.className = 'sc-rev-status' + (isErr ? ' err' : '');
    }

    function loadDraftIntoTextarea() {
      const existingDraft = ALL_ENTRIES.find((e) => e.draft_key === curDraftKey);
      if (existingDraft && existingDraft.text_body !== undefined) {
        ta.value = existingDraft.text_body;
      } else {
        ta.value = readLocal(curDraftKey);
      }
    }

    async function saveText(forceStandalone = false) {
      clearTimeout(debounceTimer);
      const val = ta.value.trim();
      cacheLocal(curDraftKey, ta.value);
      if (forceStandalone && !val) {
        setStatus('Andika maoni kwanza kabla ya kuhifadhi.', true);
        return;
      }
      setStatus('Inahifadhi mtandaoni...');
      try {
        const payload = {
          page_id: curPageId,
          section_id: curSectionId,
          section_label: curSectionLabel,
          author: 'Lukamaja',
          text_body: val,
        };
        if (!forceStandalone) payload.draft_key = curDraftKey;
        const r = await fetch(`${API_BASE}/entries`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await r.json();
        if (!r.ok || !data.ok) throw new Error(data.error || 'Save failed');
        if (data.entry) upsertLocalEntry(data.entry);
        if (forceStandalone) {
          ta.value = '';
          cacheLocal(curDraftKey, '');
          // Pick a fresh standalone draft key so subsequent edits stay cleanly separated
          curDraftKey = draftKeyFor(curPageId, curSectionId) + '_' + Date.now().toString(36);
        }
        setStatus('✓ Imehifadhiwa mtandaoni!');
      } catch (err) {
        setStatus('Mtandao unasumbua — imehifadhiwa kwenye simu, jaribu tena.', true);
      }
    }

    async function uploadAudioBlob(blob, durationSec, origName) {
      setStatus('Inahifadhi sauti mtandaoni...');
      recBtn.disabled = true;
      try {
        const fd = new FormData();
        fd.append('page_id', curPageId);
        fd.append('section_id', curSectionId);
        fd.append('section_label', curSectionLabel);
        fd.append('author', 'Lukamaja');
        fd.append('audio_duration_sec', String(durationSec || 0));
        if (ta.value.trim()) fd.append('text_body', ta.value.trim());
        const fname = origName || ('voice_note' + extForMime(blob.type));
        fd.append('audio', blob, fname);

        const r = await fetch(`${API_BASE}/entries`, { method: 'POST', body: fd });
        const data = await r.json();
        if (!r.ok || !data.ok) throw new Error(data.error || 'Upload failed');
        if (data.entry) upsertLocalEntry(data.entry);
        if (ta.value.trim()) {
          ta.value = '';
          cacheLocal(curDraftKey, '');
        }
        setStatus('✓ Sauti imehifadhiwa mtandaoni!');
      } catch (err) {
        setStatus('Imeshindwa kupakia sauti — angalia mtandao au tumia "Pakia Sauti".', true);
      } finally {
        recBtn.disabled = false;
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        panel.classList.toggle('open');
        if (panel.classList.contains('open')) loadDraftIntoTextarea();
      });
    }

    ta.addEventListener('input', () => {
      cacheLocal(curDraftKey, ta.value);
      setStatus('Inaandika... itahifadhi yenyewe');
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => saveText(false), 1200);
    });

    saveBtn.addEventListener('click', () => saveText(false));
    newBtn.addEventListener('click', () => saveText(true));

    fileInput.addEventListener('change', () => {
      const f = fileInput.files && fileInput.files[0];
      if (!f) return;
      uploadAudioBlob(f, 0, f.name);
      fileInput.value = '';
    });

    recBtn.addEventListener('click', async () => {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
        setStatus('Simu/browser hii hairuhusu kurekodi hapa — bonyeza "📎 Pakia Sauti".', true);
        return;
      }
      try {
        recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mime = pickRecorderMime();
        mediaRecorder = mime ? new MediaRecorder(recStream, { mimeType: mime }) : new MediaRecorder(recStream);
        recChunks = [];
        recStartTs = Date.now();
        mediaRecorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) recChunks.push(ev.data);
        };
        mediaRecorder.onstop = () => {
          clearInterval(recTimer);
          if (recStream) {
            recStream.getTracks().forEach((t) => t.stop());
            recStream = null;
          }
          recBtn.classList.remove('recording');
          recBtn.innerHTML = '🎙️ Rekodi Sauti';
          const dur = (Date.now() - recStartTs) / 1000;
          const outMime = mediaRecorder.mimeType || mime || 'audio/webm';
          const blob = new Blob(recChunks, { type: outMime });
          if (blob.size > 200) uploadAudioBlob(blob, dur);
          else setStatus('Sauti fupi sana — jaribu kurekodi tena.', true);
        };
        mediaRecorder.start();
        recBtn.classList.add('recording');
        recBtn.innerHTML = `<span class="sc-rev-dot"></span> ⏹️ Maliza (00:00)`;
        setStatus('Inarekodi... ukimaliza bonyeza "Maliza"');
        recTimer = setInterval(() => {
          recBtn.innerHTML = `<span class="sc-rev-dot"></span> ⏹️ Maliza (${formatDur((Date.now() - recStartTs) / 1000)})`;
        }, 500);
      } catch (err) {
        setStatus('Ruhusu microphone au tumia "📎 Pakia Sauti".', true);
      }
    });

    function refresh() {
      const items = entriesFor(curPageId, curSectionId);
      if (toggleBtn) {
        if (items.length > 0) {
          const hasApplied = items.some((x) => x.status === 'applied');
          toggleBtn.classList.add('has-notes');
          toggleBtn.textContent = `🎙️ / ✍️ Maoni (${items.length}${hasApplied ? ' ✓' : ''})`;
        } else {
          toggleBtn.classList.remove('has-notes');
          toggleBtn.textContent = '🎙️ / ✍️ Weka Maoni Hapa';
        }
      }
      if (items.length === 0) {
        listEl.innerHTML = '';
      } else {
        listEl.innerHTML = items.map(renderEntryCardHtml).join('');
        bindDeleteButtons(listEl);
      }
    }

    function switchTarget(nextPageId, nextSectionId, nextLabel) {
      curPageId = nextPageId;
      curSectionId = nextSectionId;
      curSectionLabel = nextLabel;
      curDraftKey = draftKeyFor(curPageId, curSectionId);
      panel.querySelector('.sc-rev-label span').textContent = '📝 ' + nextLabel;
      setStatus('');
      loadDraftIntoTextarea();
      refresh();
    }

    const ctrl = { refresh, switchTarget, loadDraftIntoTextarea };
    widgetControllers.push(ctrl);
    loadDraftIntoTextarea();
    refresh();
    return ctrl;
  }

  function renderGlobalFeed() {
    const feed = document.getElementById('cloud-feedback-feed');
    if (!feed) return;
    if (ALL_ENTRIES.length === 0) {
      feed.innerHTML = `<div class="sc-feed-empty">Hakuna maoni yaliyohifadhiwa bado. Bonyeza <strong>&ldquo;🎙️ / ✍️ Weka Maoni Hapa&rdquo;</strong> chini ya video, slide, au ukurasa wowote kurekodi sauti au kuandika &mdash; yataonekana hapa papo hapo!</div>`;
      return;
    }
    const groups = new Map();
    ALL_ENTRIES.forEach((e) => {
      const k = `${e.page_id}::${e.section_id}`;
      if (!groups.has(k)) groups.set(k, { label: e.section_label || e.section_id, pageId: e.page_id, items: [] });
      groups.get(k).items.push(e);
    });
    const html = [];
    groups.forEach((g) => {
      html.push(`<div class="sc-feed-group"><h4>${esc(g.label)} <small style="font-family:monospace; color:#6D7B75; font-size:10.5px;">[${esc(g.pageId)}]</small></h4><div class="sc-rev-list">${g.items.map(renderEntryCardHtml).join('')}</div></div>`);
    });
    feed.innerHTML = `<div class="sc-feed-wrap">${html.join('')}</div>`;
    bindDeleteButtons(feed);
  }

  function refreshAllUI() {
    widgetControllers.forEach((c) => c.refresh());
    renderGlobalFeed();
    if (fabBtn) {
      const count = ALL_ENTRIES.filter((e) => e.page_id === PAGE_ID).length;
      fabBtn.textContent = count > 0 ? `🎙️ / 📝 Maoni (${count})` : '🎙️ / 📝 Weka Maoni (Cloud)';
    }
  }

  // On register.html in Reviewer Mode, dynamically inject inline section review buttons cleanly
  function injectRegisterSectionMounts() {
    const targets = [
      { sel: '.hero .hero-copy', id: 'lp_hero', label: 'Landing Page — Hero Headline & Promise' },
      { sel: '#why-this-room .wrap', id: 'lp_confession', label: 'Landing Page — Emotional Story & Both-Worlds Proof' },
      { sel: '.qa-sec .wrap', id: 'lp_4_questions', label: 'Landing Page — 4 Executive Questions' },
      { sel: '.logic-banner', id: 'lp_proof_pricing_pathway', label: 'Landing Page — Proof, Pricing & 3-Module Pathway', after: true },
      { sel: '#register .wrap', id: 'lp_3step_wizard', label: 'Landing Page — 3-Step Registration & Payment Wizard' },
    ];
    targets.forEach((t) => {
      const anchor = document.querySelector(t.sel);
      if (!anchor) return;
      const div = document.createElement('div');
      div.className = 'sc-lp-inline-wrap';
      div.setAttribute('data-review-section', t.id);
      div.setAttribute('data-review-label', t.label);
      if (t.id === 'lp_hero') div.setAttribute('data-review-dark', '1');
      if (t.after && anchor.parentNode) anchor.parentNode.insertBefore(div, anchor.nextSibling);
      else anchor.appendChild(div);
    });
  }

  function mountFloatingDrawer(sectionChoices) {
    fabBtn = document.createElement('button');
    fabBtn.type = 'button';
    fabBtn.className = 'sc-rev-fab';
    fabBtn.textContent = '🎙️ / 📝 Weka Maoni (Cloud)';
    document.body.appendChild(fabBtn);

    const drawer = document.createElement('div');
    drawer.className = 'sc-rev-drawer';
    drawer.innerHTML = `
      <div class="sc-rev-drawer-head">
        <strong>☁️ Maoni ya Cloud — ${esc(PAGE_LABEL)}</strong>
        <button type="button" class="sc-rev-btn sc-rev-btn-new" data-close="1" style="padding:4px 9px;">✕</button>
      </div>
      <div data-drawer-picker="1"></div>
      <div data-drawer-body="1"></div>
    `;
    document.body.appendChild(drawer);

    const bodyMount = drawer.querySelector('[data-drawer-body]');
    const initial = sectionChoices[0] || { id: 'page_general', label: PAGE_LABEL + ' — General Notes' };
    drawerController = createNotepadBox(bodyMount, {
      pageId: PAGE_ID,
      sectionId: initial.id,
      sectionLabel: initial.label,
      startOpen: true,
      hideToggle: true,
    });

    if (sectionChoices.length > 1) {
      const pickerWrap = drawer.querySelector('[data-drawer-picker]');
      const sel = document.createElement('select');
      sel.className = 'sc-rev-select';
      sectionChoices.forEach((sc) => {
        const opt = document.createElement('option');
        opt.value = sc.id;
        opt.textContent = sc.label;
        sel.appendChild(opt);
      });
      sel.addEventListener('change', () => {
        const chosen = sectionChoices.find((x) => x.id === sel.value) || initial;
        drawerController.switchTarget(PAGE_ID, chosen.id, chosen.label);
      });
      pickerWrap.appendChild(sel);
    }

    fabBtn.addEventListener('click', () => {
      drawer.classList.toggle('open');
      if (drawer.classList.contains('open')) drawerController.loadDraftIntoTextarea();
    });
    drawer.querySelector('[data-close]').addEventListener('click', () => drawer.classList.remove('open'));
  }

  function init() {
    if (PAGE_ID === 'register') injectRegisterSectionMounts();

    const mounts = Array.from(document.querySelectorAll('[data-review-section]'));
    const sectionChoices = [{ id: 'page_general', label: PAGE_LABEL + ' — Maoni ya Jumla' }];

    mounts.forEach((el) => {
      const secId = el.getAttribute('data-review-section');
      const secLabel = el.getAttribute('data-review-label') || secId;
      const darkTheme = el.getAttribute('data-review-dark') === '1';
      const startOpen = el.getAttribute('data-review-open') === '1';
      sectionChoices.push({ id: secId, label: secLabel });
      createNotepadBox(el, {
        pageId: PAGE_ID,
        sectionId: secId,
        sectionLabel: secLabel,
        darkTheme,
        startOpen,
      });
    });

    mountFloatingDrawer(sectionChoices);

    const refreshBtn = document.getElementById('sc-refresh-cloud-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        refreshBtn.disabled = true;
        refreshBtn.textContent = 'Inapakia...';
        await fetchAllEntries();
        refreshBtn.disabled = false;
        refreshBtn.textContent = '🔄 Refresh Maoni';
      });
    }

    fetchAllEntries();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
