(() => {
'use strict';
const $ = id => document.getElementById(id);
const d = window.MotionDesk;
const native = window.InteractiveDesk;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const ALL = (window.CATALOG || []).filter(x => x.k || (x.nativeId && native.has(x.nativeId)));
const CATS = ['位移與節奏', '文字動效', '轉場與版面', '材質與光學', '粒子與自然', '互動與元件'];
const FAV_KEY = 'fanzo_motion_favs_v2';

function loadFavs() {
  try {
    const raw = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    return new Set(Array.isArray(raw) ? raw : []);
  } catch { return new Set(); }
}
const favs = loadFavs();
function saveFavs() {
  try { localStorage.setItem(FAV_KEY, JSON.stringify([...favs])); } catch {}
  $('favBadge').textContent = favs.size;
}
saveFavs();

const wall = $('list'), modal = $('specimen'), favDialog = $('favDialog');
const ctx = $('stage').getContext('2d');
const duration = 3600;
$('totalCount').textContent = ALL.length;
if ($('mobileCount')) $('mobileCount').textContent = ALL.length;

let state = {
  cat: '',
  onlyFav: false,
  q: '',
  sort: 'featured',
  theme: 'dark',
  mode: reduce.matches ? 'press' : 'auto',
  sample: '動態工房',
  usePng: false,
  pngName: ''
};

let filtered = [], selectedIdx = -1, selected = null;
let cleanup = null, elapsed = 0, playing = false, lastTs, req = 0, opener = null;
let wallFrame = 0, lastWall = 0, seq = 0, wallClock = 0;
const onScreen = new Map();
const cardMap = new WeakMap();
const renderErrors = new Set();
let toastTimer = 0;

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 1900);
}

function make(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}

function norm(t) { return String(t || '').toLowerCase().normalize('NFKC'); }

async function copyText(str, okMsg = '已複製到剪貼簿 ✓') {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(str);
      toast(okMsg);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(ta);
    ta.select();
    ta.setSelectionRange(0, str.length);
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) { toast(okMsg); return true; }
  } catch {}
  toast('瀏覽器阻擋自動複製，請從文字框手動複製');
  return false;
}

function sampleText() { return (state.sample || '動態工房').slice(0, 12); }

/* === Stage theme === */
function setTheme(next) {
  state.theme = next;
  d.setTheme(next);
  for (const [id, val] of [['themeDark','dark'],['themeLight','light'],['themeChecker','checker'],['mThemeDark','dark'],['mThemeLight','light'],['mThemeChecker','checker']]) {
    $(id).setAttribute('aria-pressed', String(next === val));
  }
  onScreen.forEach(item => {
    if (!item.x.nativeId) paint(item, item.lastMs || 650, false);
  });
  frameDetail();
}

/* === Detail modal === */
function frameDetail() {
  if (!selected || !selected.k || selected.nativeId) return;
  d.draw(ctx, selected.k, elapsed / duration, sampleText(), { theme: state.theme, usePng: state.usePng });
  $('seek').value = Math.round(elapsed / duration * 1000);
  $('time').textContent = (elapsed / 1000).toFixed(2);
  $('cue').textContent = playing ? '播放中' : '已暫停';
}

function syncModal() {
  const x = selected;
  if (!x) return;
  const isNative = !!x.nativeId;
  const canPng = !isNative && !!x.supportsPng;
  $('detailStageBox').classList.toggle('is-native', isNative);
  $('stage').hidden = isNative;
  $('interactive-stage').hidden = !isNative;
  $('mThemeGroup').hidden = isNative;
  $('pngTools').hidden = !canPng;
  if (isNative) {
    $('stageCapNote').hidden = false;
    $('stageCapNote').textContent = '即時互動元件：請直接於上方舞台操作（不套用畫布底色與圖片試套）';
  } else if (!canPng) {
    $('stageCapNote').hidden = false;
    $('stageCapNote').textContent = '此為逐字／幾何動效，僅支援文字與底色切換（不套用上傳圖片）';
  } else {
    $('stageCapNote').hidden = true;
    $('clearPng').hidden = !state.usePng;
    $('pngStatus').textContent = state.usePng ? `已套用：${state.pngName}` : '';
  }

  $('origin').textContent = x.id + ' · ' + x.c;
  $('srcBadge').textContent = x.src || '原子動效';
  $('effectName').textContent = x.n + (x.e ? '  ' + x.e : '');
  $('effectInfo').textContent = isNative ? (native.get(x.nativeId)?.hint || x.desc) : x.desc;
  $('promptText').value = x.prompt;
  $('modalPos').textContent = filtered.length ? `${selectedIdx + 1} / ${filtered.length}` : '';
  $('prevEffect').disabled = selectedIdx <= 0;
  $('nextEffect').disabled = selectedIdx < 0 || selectedIdx >= filtered.length - 1;

  const isFav = favs.has(x.id);
  $('modalFav').setAttribute('aria-pressed', String(isFav));
  $('modalFav').textContent = isFav ? '★ 已收藏' : '☆ 收藏';

  $('play').textContent = playing ? '暫停' : '播放';
  $('replay').textContent = isNative ? '重設互動' : '重播';
  if (isNative) {
    $('cue').textContent = (x.trigger || '操作') + '互動';
    $('time').textContent = '—';
  }
  ['play', 'seek', 'speed', 'loop', 'sample'].forEach(id => { $(id).disabled = isNative; });
  $('stage').setAttribute('aria-label', x.n + ' 動效預覽');
  frameDetail();
}

function detailLoop(now) {
  req = 0;
  if (!playing) return;
  if (lastTs !== undefined) elapsed += Math.min(now - lastTs, 100) * Number($('speed').value);
  lastTs = now;
  if (elapsed >= duration) {
    if ($('loop').checked) elapsed %= duration;
    else { elapsed = duration; pauseDetail(); syncModal(); return; }
  }
  frameDetail();
  req = requestAnimationFrame(detailLoop);
}

function startDetail(reset = false) {
  if (!selected || !selected.k || selected.nativeId) return;
  if (reset || elapsed >= duration) elapsed = 0;
  lastTs = undefined;
  playing = true;
  syncModal();
  if (!req) req = requestAnimationFrame(detailLoop);
}

function pauseDetail() {
  playing = false;
  lastTs = undefined;
  if (req) cancelAnimationFrame(req);
  req = 0;
}

function openDetail(x, triggerBtn) {
  pauseDetail();
  cleanup?.();
  cleanup = null;
  FanzoNav.open(modal,()=>openDetail(x,triggerBtn),FanzoNav.route('motion',x.id))
  selected = x;
  selectedIdx = filtered.findIndex(it => it.id === x.id);
  elapsed = x.nativeId ? 0 : 390;
  if (triggerBtn) opener = triggerBtn;
  if (x.nativeId) cleanup = native.mount(x.nativeId, $('interactive-stage'));
  syncModal();
  if (!document.body.classList.contains("inspecting")) {

    document.body.classList.add('inspecting');
    suspendWall();
  }
  if (!x.nativeId && !reduce.matches) startDetail();
}

function closeDetail() {
  if (modal.open) modal.close();
}

modal.addEventListener('close', () => {
  pauseDetail();
  cleanup?.();
  cleanup = null;
  document.body.classList.remove('inspecting');
  opener?.focus?.({ preventScroll: true });
  kick();
});
modal.addEventListener('click', e => { if (e.target === modal) closeDetail(); });
$('closeSpecimen').onclick = closeDetail;
$('play').onclick = () => playing ? (pauseDetail(), syncModal()) : startDetail();
$('replay').onclick = () => {
  if (!selected) return;
  if (selected.nativeId) openDetail(selected);
  else startDetail(true);
};
$('seek').oninput = e => { pauseDetail(); elapsed = Number(e.target.value) * duration / 1000; syncModal(); };
$('prevEffect').onclick = () => { if (selectedIdx > 0) openDetail(filtered[selectedIdx - 1]); };
$('nextEffect').onclick = () => { if (selectedIdx >= 0 && selectedIdx < filtered.length - 1) openDetail(filtered[selectedIdx + 1]); };
$('copyPromptBtn').onclick = () => { if (selected) copyText(selected.prompt, `已複製「${selected.n}」動作描述 ✓`); };
$('modalFav').onclick = () => {
  if (!selected) return;
  toggleFav(selected.id);
  syncModal();
};

document.addEventListener('keydown', e => {
  if (!modal.open || document.querySelector('.fanzo-box[open]')) return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'ArrowLeft' && selectedIdx > 0) { e.preventDefault(); openDetail(filtered[selectedIdx - 1]); }
  else if (e.key === 'ArrowRight' && selectedIdx < filtered.length - 1) { e.preventDefault(); openDetail(filtered[selectedIdx + 1]); }
});

/* === PNG upload preview === */
$('pngUpload').addEventListener('change', e => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      d.setUserImage(img);
      state.usePng = true;
      state.pngName = file.name.slice(0, 18);
      if (state.theme === 'dark') setTheme('checker');
      syncModal();
      onScreen.forEach(item => { if (!item.x.nativeId && item.x.supportsPng) paint(item, item.lastMs || 650, false); });
      toast('已套用本機圖片至支援圖片的動效 ✓');
    };
    img.src = String(reader.result);
  };
  reader.readAsDataURL(file);
  e.target.value = '';
});
$('clearPng').onclick = () => {
  d.setUserImage(null);
  state.usePng = false;
  state.pngName = '';
  syncModal();
  onScreen.forEach(item => { if (!item.x.nativeId) paint(item, item.lastMs || 650, false); });
  toast('已恢復文字預覽');
};

/* === Wall rendering & scheduling === */
function paint(item, ms, run = true) {
  if (renderErrors.has(item.x.id)) return;
  item.lastMs = ms;
  try {
    if (item.x.nativeId) {
      if (!item.demo) item.demo = window.WallDemo.create(item.x.nativeId, item.mini);
      if (run) item.demo.paint(ms % 4700, Math.floor(ms / 4700));
    } else {
      const p = Math.min(1, (ms % 4700) / duration);
      d.draw(item.ctx, item.x.k, p, sampleText(), { theme: state.theme, usePng: state.usePng });
    }
  } catch (err) {
    renderErrors.add(item.x.id);
    console.error('Motion wall error:', item.x.id, err);
    item.tile.classList.add('wall-frame-error');
  }
}

function needed() {
  if (state.mode === 'auto') return onScreen.size > 0;
  return [...onScreen.values()].some(i => i.started != null || i.hovered);
}

function kick() {
  if (!wallFrame && !document.hidden && !modal.open && needed()) {
    wallFrame = requestAnimationFrame(tick);
  }
}

function stopWall() {
  if (wallFrame) cancelAnimationFrame(wallFrame);
  wallFrame = 0;
  lastWall = 0;
}

function resetItem(item, discard = false) {
  item.started = null;
  item.hovered = false;
  item.demo?.dispose();
  item.demo = null;
  delete item.tile.dataset.playing;
  if (item.canvas && discard) {
    item.canvas.width = item.canvas.height = 1;
  }
}

function suspendWall() {
  stopWall();
  onScreen.forEach(i => resetItem(i));
}

function tick(now) {
  wallFrame = 0;
  if (document.hidden || modal.open || !needed()) { lastWall = 0; return; }
  if (!lastWall || now - lastWall >= 45) {
    if (lastWall) wallClock += Math.min(now - lastWall, 200);
    lastWall = now;
    const batch = [...onScreen.values()].filter(i => state.mode === 'auto' || i.started != null || i.hovered);
    const budget = Math.min(batch.length, 16);
    for (let j = 0; j < budget; j++) {
      const i = batch[(seq + j) % batch.length];
      if (i.started != null) {
        const t = now - i.started;
        const end = i.x.nativeId === 'v47-inkflow' ? 6500 : 4200;
        if (t >= end) { delete i.tile.dataset.playing; i.started = null; }
        else paint(i, t);
      } else if (i.hovered) {
        if (i.hoverStart == null) i.hoverStart = now;
        paint(i, now - i.hoverStart);
      } else {
        const t = wallClock - i.entered + (i.x.nativeId ? i.offset % 300 : i.offset);
        paint(i, t);
      }
    }
    seq = (seq + budget) % Math.max(batch.length, 1);
  }
  kick();
}

function activate(tile, item) {
  if (onScreen.has(tile)) return;
  if (item.canvas) {
    item.canvas.width = 440;
    item.canvas.height = 245;
    item.ctx = item.canvas.getContext('2d', { alpha: false });
  }
  item.entered = wallClock;
  onScreen.set(tile, item);
  paint(item, item.x.nativeId ? 0 : 720, false);
}

const observer = new IntersectionObserver(entries => {
  for (const ent of entries) {
    const tile = ent.target, item = cardMap.get(tile);
    if (!item) continue;
    if (!ent.isIntersecting) { onScreen.delete(tile); resetItem(item, true); }
    else activate(tile, item);
  }
  kick();
}, { rootMargin: '120px 0px', threshold: 0 });

/* === Playback mode === */
function setMode(next) {
  state.mode = next;
  $('modeAuto').setAttribute('aria-pressed', String(next === 'auto'));
  $('modeHover').setAttribute('aria-pressed', String(next === 'hover'));
  $('modePress').setAttribute('aria-pressed', String(next === 'press'));
  const helpMap = {
    auto: '自動播放：滑進畫面自動預覽，點畫面可開細節。',
    hover: '懸停播放：滑鼠移到卡片才播，最省效能。',
    press: '按壓播放：點卡片原地播一次，點「細節」開慢放。'
  };
  $('wallHelp').textContent = helpMap[next];
  suspendWall();
  onScreen.forEach(i => { i.entered = wallClock; paint(i, i.x.nativeId ? 0 : 720, false); });
  kick();
}

/* === Favorites === */
function toggleFav(id) {
  if (favs.has(id)) favs.delete(id);
  else favs.add(id);
  saveFavs();
  const btn = wall.querySelector(`.wall-card[data-id="${id}"] .wall-fav`);
  if (btn) {
    const on = favs.has(id);
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? '★' : '☆';
  }
  renderCatChips();
  if (state.onlyFav) rebuild();
}

function renderFavDialog() {
  const box = $('favList');
  box.innerHTML = '';
  const list = ALL.filter(x => favs.has(x.id));
  if (!list.length) {
    box.append(make('p', 'empty-state', '尚未收藏任何動效。點卡片右上角的 ☆ 即可加入清單。'));
    return;
  }
  for (const x of list) {
    const row = make('div', 'fav-item');
    const meta = make('div', 'fav-item-meta');
    meta.append(make('strong', '', `${x.id} ${x.n}`), make('small', '', `${x.c} · ${x.src}`));
    const acts = make('div', 'fav-item-acts');
    const bView = make('button', '', '檢視');
    bView.onclick = () => { openDetail(x); };
    const bDel = make('button', '', '移除');
    bDel.onclick = () => { toggleFav(x.id); renderFavDialog(); };
    acts.append(bView, bDel);
    row.append(meta, acts);
    box.append(row);
  }
}

$('openFavs').onclick = () => { renderFavDialog(); FanzoNav.open(favDialog,()=>$('openFavs').click()); };
$('closeFavs').onclick = () => favDialog.close();
favDialog.addEventListener('click', e => { if (e.target === favDialog) favDialog.close(); });
$('clearFavs').onclick = () => {
  favs.clear();
  saveFavs();
  renderFavDialog();
  rebuild();
  toast('已清空收藏清單');
};
$('copyAllFavs').onclick = () => {
  const list = ALL.filter(x => favs.has(x.id));
  if (!list.length) { toast('收藏清單目前是空的'); return; }
  const txt = list.map((x, i) => `${i + 1}. [${x.id}] ${x.n}（${x.c}）— ${x.prompt}`).join('\n');
  copyText(txt, `已複製 ${list.length} 筆收藏清單 ✓`);
};

/* === Filter, sort & build wall === */
function matchesQuery(x) {
  if (!state.q) return true;
  const terms = state.q.split(/\s+/).filter(Boolean);
  const hay = norm([x.id, x.n, x.e, x.c, x.src, x.tag, x.desc].join(' '));
  return terms.every(t => hay.includes(t));
}

function renderCatChips() {
  const box = $('filters');
  box.innerHTML = '';
  const baseMatched = ALL.filter(x => matchesQuery(x) && (!state.onlyFav || favs.has(x.id)));

  const addChip = (label, count, pressed, onClick) => {
    const b = make('button', 'cat-chip');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(pressed));
    b.innerHTML = `${label} <small>${count}</small>`;
    b.onclick = onClick;
    box.append(b);
  };

  addChip('全部', baseMatched.length, !state.cat && !state.onlyFav, () => {
    state.cat = ''; state.onlyFav = false; rebuild();
  });
  for (const c of CATS) {
    const cnt = baseMatched.filter(x => x.c === c).length;
    addChip(c, cnt, state.cat === c && !state.onlyFav, () => {
      state.cat = c; state.onlyFav = false; rebuild();
    });
  }
  addChip('★ 只看收藏', favs.size, state.onlyFav, () => {
    state.onlyFav = !state.onlyFav;
    if (state.onlyFav) state.cat = '';
    rebuild();
  });

  $('clearFilters').hidden = !(state.cat || state.onlyFav || state.q);
}

function sortItems(arr) {
  const copy = [...arr];
  if (state.sort === 'id') return copy.sort((a, b) => a.id.localeCompare(b.id));
  if (state.sort === 'category') return copy.sort((a, b) => CATS.indexOf(a.c) - CATS.indexOf(b.c) || a.id.localeCompare(b.id));
  if (state.sort === 'interactive') return copy.sort((a, b) => Number(!!b.nativeId) - Number(!!a.nativeId) || a.id.localeCompare(b.id));
  return copy; // featured order (new 20 atomic highlights first)
}

function rebuild() {
  renderCatChips();
  filtered = sortItems(ALL.filter(x =>
    (!state.cat || x.c === state.cat) &&
    (!state.onlyFav || favs.has(x.id)) &&
    matchesQuery(x)
  ));
  $('shownCount').textContent = filtered.length;

  observer.disconnect();
  onScreen.forEach(i => resetItem(i, true));
  onScreen.clear();
  stopWall();

  const frag = document.createDocumentFragment();
  const tiles = [];

  if (!filtered.length) {
    frag.append(make('p', 'empty-state', '沒有符合條件的動效。試試清除篩選或換個關鍵字。'));
  }

  for (let i = 0; i < filtered.length; i++) {
    const x = filtered[i];
    const card = make('article', 'wall-card');
    card.dataset.id = x.id;

    const tile = make('div', 'wall-preview');
    tile.tabIndex = 0;
    tile.setAttribute('role', 'button');
    tile.setAttribute('aria-label', `預覽 ${x.n}`);

    const badge = make('span', 'wall-badge' + (x.tag === '精選' ? ' is-featured' : ''), x.tag);
    tile.append(badge);

    const favBtn = make('button', 'wall-fav', favs.has(x.id) ? '★' : '☆');
    favBtn.type = 'button';
    favBtn.setAttribute('aria-label', `收藏 ${x.n}`);
    favBtn.setAttribute('aria-pressed', String(favs.has(x.id)));
    favBtn.onclick = e => { e.stopPropagation(); toggleFav(x.id); };

    const item = { x, tile, offset: (i * 521) % 3600, lastMs: 720 };
    if (x.nativeId) {
      const mini = make('span', 'wall-mini');
      mini.inert = true;
      mini.setAttribute('aria-hidden', 'true');
      for (const ev of ['click', 'keydown', 'keyup', 'pointerdown', 'pointerup', 'input', 'change', 'drop']) {
        mini.addEventListener(ev, e => e.stopPropagation());
      }
      tile.append(mini);
      item.mini = mini;
    } else {
      const c = make('canvas');
      c.width = c.height = 1;
      c.setAttribute('aria-hidden', 'true');
      tile.append(c);
      item.canvas = c;
    }

    tile.addEventListener('pointerenter', () => {
      if (state.mode !== 'hover') return;
      activate(tile, item);
      item.hovered = true;
      item.hoverStart = performance.now();
      tile.dataset.playing = 'true';
      kick();
    });
    tile.addEventListener('pointerleave', () => {
      if (state.mode !== 'hover') return;
      item.hovered = false;
      item.hoverStart = null;
      delete tile.dataset.playing;
    });
    const triggerTile = () => {
      if (state.mode === 'press') {
        activate(tile, item);
        resetItem(item);
        item.started = performance.now();
        tile.dataset.playing = 'true';
        paint(item, 0);
        kick();
      } else {
        openDetail(x, tile);
      }
    };
    tile.onclick = e => {
      if (!e.isTrusted) return;
      triggerTile();
    };
    tile.onkeydown = e => {
      if (!e.isTrusted || e.target !== tile) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerTile();
      }
    };

    const foot = make('div', 'wall-foot');
    const titleRow = make('div', 'wall-title-row');
    titleRow.append(make('strong', '', x.n), make('span', 'wall-code', x.id));
    const sub = make('div', 'wall-sub', `${x.c} · ${x.src}`);

    const acts = make('div', 'wall-actions');
    const bCopy = make('button', '', '複製描述');
    bCopy.type = 'button';
    bCopy.onclick = () => copyText(x.prompt, `已複製「${x.n}」動作描述 ✓`);
    const bDet = make('button', 'btn-detail', '細節');
    bDet.type = 'button';
    bDet.onclick = () => openDetail(x, bDet);
    acts.append(bCopy, bDet);

    foot.append(titleRow, sub, acts);
    card.append(tile, favBtn, foot);
    cardMap.set(tile, item);
    tiles.push(tile);
    frag.append(card);
  }

  wall.replaceChildren(frag);
  tiles.forEach(t => observer.observe(t));
}

/* === Event wiring === */
$('themeDark').onclick = $('mThemeDark').onclick = () => setTheme('dark');
$('themeLight').onclick = $('mThemeLight').onclick = () => setTheme('light');
$('themeChecker').onclick = $('mThemeChecker').onclick = () => setTheme('checker');
$('modeAuto').onclick = () => setMode('auto');
$('modeHover').onclick = () => setMode('hover');
$('modePress').onclick = () => setMode('press');

$('density').onclick = () => {
  const dense = wall.classList.toggle('dense');
  $('density').setAttribute('aria-pressed', String(dense));
  $('density').textContent = dense ? '標準檢視' : '緊湊檢視';
};

$('query').addEventListener('input', e => { state.q = norm(e.target.value.trim()); rebuild(); });
$('sortOrder').addEventListener('change', e => { state.sort = e.target.value; rebuild(); });
$('clearFilters').onclick = () => {
  state.cat = ''; state.onlyFav = false; state.q = '';
  $('query').value = '';
  rebuild();
};

function syncSampleText(val) {
  state.sample = val.trim() || '動態工房';
  if ($('wallSample').value !== val) $('wallSample').value = val;
  if ($('sample').value !== val) $('sample').value = val;
  frameDetail();
  onScreen.forEach(item => { if (!item.x.nativeId) paint(item, item.lastMs || 720, false); });
}
$('wallSample').addEventListener('input', e => syncSampleText(e.target.value));
$('sample').addEventListener('input', e => syncSampleText(e.target.value));

reduce.addEventListener('change', e => setMode(e.matches ? 'press' : 'auto'));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    suspendWall();
    if (playing) { pauseDetail(); syncModal(); }
  } else {
    onScreen.forEach(i => { i.entered = wallClock; paint(i, i.x.nativeId ? 0 : 720, false); });
    kick();
  }
});

/* === Mobile collapsible secondary toolbar === */
const extraTools = $('extraTools');
const toggleMoreBtn = $('toggleMoreTools');
if (extraTools && toggleMoreBtn) {
  if (window.innerWidth <= 640) {
    extraTools.classList.add('mobile-collapsed');
    toggleMoreBtn.setAttribute('aria-expanded', 'false');
  }
  toggleMoreBtn.onclick = () => {
    const collapsed = extraTools.classList.toggle('mobile-collapsed');
    toggleMoreBtn.setAttribute('aria-expanded', String(!collapsed));
    toggleMoreBtn.textContent = collapsed ? '篩選設定 ▾' : '收起設定 ▴';
  };
}

setTheme('dark');
setMode(state.mode);
rebuild();
FanzoNav.share($('modalPos'))
const id=new URL(location.href).searchParams.get('view')
const initial=ALL.find(x=>'motion-'+x.id===id)
if(initial){FanzoNav.replace(FanzoNav.route());openDetail(initial)}
})();
