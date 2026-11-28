import { CATEGORIES, convertValue } from './units.js';
import { evaluateExpression, formatNumber } from './math.js';

const STORAGE_KEY = 'engunit_state_v1';

const state = {
  categoryId: 'pressure',
  fromUnit: 'MPa',
  toUnit: 'psi',
  inputRaw: '1',
  notation: 'auto',
  sigFigs: 6,
  theme: 'dark',
  pins: [
    { categoryId: 'pressure', fromUnit: 'MPa', toUnit: 'psi' },
    { categoryId: 'torque', fromUnit: 'Nm', toUnit: 'lbf_ft' },
    { categoryId: 'flow', fromUnit: 'lpm', toUnit: 'gpm' },
  ],
};

// DOM refs
const els = {
  categoryList: document.getElementById('categoryList'),
  pinnedSection: document.getElementById('pinnedSection'),
  pinnedList: document.getElementById('pinnedList'),
  categoryTitle: document.getElementById('categoryTitle'),
  categoryDim: document.getElementById('categoryDim'),
  categoryBase: document.getElementById('categoryBase'),
  allUnitsTitle: document.getElementById('allUnitsTitle'),
  inputValue: document.getElementById('inputValue'),
  outputValue: document.getElementById('outputValue'),
  evalPreview: document.getElementById('evalPreview'),
  fromUnit: document.getElementById('fromUnit'),
  toUnit: document.getElementById('toUnit'),
  swapBtn: document.getElementById('swapBtn'),
  copyMainBtn: document.getElementById('copyMainBtn'),
  shareLinkBtn: document.getElementById('shareLinkBtn'),
  pinPairBtn: document.getElementById('pinPairBtn'),
  factorBanner: document.getElementById('factorBanner'),
  allUnitsGrid: document.getElementById('allUnitsGrid'),
  notationSelect: document.getElementById('notationSelect'),
  sigFigsSelect: document.getElementById('sigFigsSelect'),
  themeToggle: document.getElementById('themeToggle'),
  themeIcon: document.getElementById('themeIcon'),
  quickSearch: document.getElementById('quickSearch'),
  searchResults: document.getElementById('searchResults'),
  toast: document.getElementById('toast'),
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      Object.assign(state, saved);
    }
  } catch {
    // ignore storage errors
  }

  const params = new URLSearchParams(window.location.search);
  const cat = params.get('cat');
  const from = params.get('from');
  const to = params.get('to');
  const v = params.get('v');
  if (cat && CATEGORIES.some((c) => c.id === cat)) {
    state.categoryId = cat;
    const catObj = getCategory();
    if (from && catObj.units.some((u) => u.id === from)) state.fromUnit = from;
    if (to && catObj.units.some((u) => u.id === to)) state.toUnit = to;
  }
  if (v !== null && v.trim() !== '') {
    state.inputRaw = v;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function getCategory() {
  return CATEGORIES.find((c) => c.id === state.categoryId) || CATEGORIES[0];
}

let toastTimer;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 1800);
}

async function copyText(text) {
  if (!text || text === '—') return;
  try {
    await navigator.clipboard.writeText(text);
    showToast(`Copied: ${text}`);
  } catch {
    showToast('Copy failed');
  }
}

const SUN_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
const MOON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  els.themeIcon.innerHTML = state.theme === 'dark' ? SUN_SVG : MOON_SVG;
}

function renderSidebar() {
  els.categoryList.innerHTML = '';
  for (const cat of CATEGORIES) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `nav-btn${cat.id === state.categoryId ? ' active' : ''}`;
    btn.innerHTML = `<span>${cat.name}</span><span class="nav-dim">${cat.dimension}</span>`;
    btn.addEventListener('click', () => selectCategory(cat.id));
    li.appendChild(btn);
    els.categoryList.appendChild(li);
  }

  els.pinnedList.innerHTML = '';
  els.pinnedSection.hidden = state.pins.length === 0;
  state.pins.forEach((pin, idx) => {
    const cat = CATEGORIES.find((c) => c.id === pin.categoryId);
    if (!cat) return;
    const fromU = cat.units.find((u) => u.id === pin.fromUnit);
    const toU = cat.units.find((u) => u.id === pin.toUnit);
    if (!fromU || !toU) return;

    const li = document.createElement('li');
    li.className = 'pin-row';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-btn';
    btn.innerHTML = `<span>${fromU.symbol} → ${toU.symbol}</span><span class="nav-dim">${cat.name}</span>`;
    btn.addEventListener('click', () => {
      state.categoryId = pin.categoryId;
      state.fromUnit = pin.fromUnit;
      state.toUnit = pin.toUnit;
      saveState();
      renderAll();
    });

    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'pin-remove';
    rm.title = 'Remove pin';
    rm.textContent = '×';
    rm.addEventListener('click', () => {
      state.pins.splice(idx, 1);
      saveState();
      renderSidebar();
      updatePinButton();
    });

    li.append(btn, rm);
    els.pinnedList.appendChild(li);
  });
}

function populateUnitSelects(cat) {
  const optionsHtml = cat.units
    .map((u) => `<option value="${u.id}">${u.symbol} — ${u.name}</option>`)
    .join('');
  els.fromUnit.innerHTML = optionsHtml;
  els.toUnit.innerHTML = optionsHtml;

  if (!cat.units.some((u) => u.id === state.fromUnit)) {
    state.fromUnit = cat.defaultFrom;
  }
  if (!cat.units.some((u) => u.id === state.toUnit)) {
    state.toUnit = cat.defaultTo;
  }

  els.fromUnit.value = state.fromUnit;
  els.toUnit.value = state.toUnit;
}

function updatePinButton() {
  const exists = state.pins.some(
    (p) =>
      p.categoryId === state.categoryId &&
      p.fromUnit === state.fromUnit &&
      p.toUnit === state.toUnit
  );
  els.pinPairBtn.textContent = exists ? 'Pinned' : 'Pin Pair';
  els.pinPairBtn.classList.toggle('pinned', exists);
}

function renderConversions(skipOutputUpdate = false) {
  const cat = getCategory();
  const evaluated = evaluateExpression(state.inputRaw);
  const isExpr =
    state.inputRaw.trim() !== '' &&
    !/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(state.inputRaw.trim());

  if (isExpr && Number.isFinite(evaluated)) {
    els.evalPreview.textContent = `= ${formatNumber(evaluated, state.notation, state.sigFigs)}`;
    els.evalPreview.hidden = false;
  } else if (isExpr && !Number.isFinite(evaluated)) {
    els.evalPreview.textContent = 'Invalid expression';
    els.evalPreview.hidden = false;
  } else {
    els.evalPreview.hidden = true;
  }

  const out = convertValue(cat, evaluated, state.fromUnit, state.toUnit);
  if (!skipOutputUpdate) {
    els.outputValue.value = formatNumber(out, state.notation, state.sigFigs);
  }

  // Factor banner
  const fromU = cat.units.find((u) => u.id === state.fromUnit);
  const toU = cat.units.find((u) => u.id === state.toUnit);
  if (cat.isAffine) {
    els.factorBanner.innerHTML = `<span>Affine scale (non-proportional offset). Δ1 ${fromU.symbol} ≠ Δ1 ${toU.symbol} for °C/K vs °F/°R.</span>`;
  } else {
    const f1 = convertValue(cat, 1, state.fromUnit, state.toUnit);
    const f2 = convertValue(cat, 1, state.toUnit, state.fromUnit);
    els.factorBanner.innerHTML = `
      <span>1 ${fromU.symbol} = ${formatNumber(f1, 'auto', 8)} ${toU.symbol}</span>
      <span>1 ${toU.symbol} = ${formatNumber(f2, 'auto', 8)} ${fromU.symbol}</span>
    `;
  }

  // All units grid
  els.allUnitsGrid.innerHTML = '';
  for (const unit of cat.units) {
    const val = convertValue(cat, evaluated, state.fromUnit, unit.id);
    const formatted = formatNumber(val, state.notation, state.sigFigs);

    const tile = document.createElement('div');
    tile.className = `unit-tile${unit.id === state.toUnit ? ' active-target' : ''}`;

    const top = document.createElement('div');
    top.className = 'unit-tile-top';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'unit-tile-name';
    nameSpan.textContent = unit.name;

    const symBtn = document.createElement('button');
    symBtn.type = 'button';
    symBtn.className = 'unit-tile-symbol';
    symBtn.textContent = unit.symbol;
    symBtn.title = `Set ${unit.symbol} as target unit`;
    symBtn.addEventListener('click', () => {
      state.toUnit = unit.id;
      els.toUnit.value = unit.id;
      saveState();
      updatePinButton();
      renderConversions();
    });

    top.append(nameSpan, symBtn);

    const valBtn = document.createElement('button');
    valBtn.type = 'button';
    valBtn.className = 'unit-tile-value';
    valBtn.textContent = formatted;
    valBtn.title = 'Click to copy value';
    valBtn.addEventListener('click', () => copyText(formatted));

    tile.append(top, valBtn);
    els.allUnitsGrid.appendChild(tile);
  }
}

function renderAll() {
  const cat = getCategory();
  els.categoryTitle.textContent = cat.name;
  els.allUnitsTitle.textContent = cat.name;
  els.categoryDim.textContent = cat.dimension;
  const baseUnitObj = cat.units.find((u) => u.id === cat.baseUnit);
  els.categoryBase.textContent = baseUnitObj ? baseUnitObj.symbol : cat.baseUnit;
  els.inputValue.value = state.inputRaw;
  els.notationSelect.value = state.notation;
  els.sigFigsSelect.value = String(state.sigFigs);

  applyTheme();
  renderSidebar();
  populateUnitSelects(cat);
  updatePinButton();
  renderConversions();
}

function selectCategory(categoryId) {
  const cat = CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return;
  state.categoryId = cat.id;
  state.fromUnit = cat.defaultFrom;
  state.toUnit = cat.defaultTo;
  saveState();
  renderAll();
}

// Quick search across all categories & units
function handleSearch(query) {
  const q = query.trim().toLowerCase();
  if (!q) {
    els.searchResults.hidden = true;
    return;
  }

  const matches = [];
  for (const cat of CATEGORIES) {
    if (cat.name.toLowerCase().includes(q)) {
      matches.push({
        label: cat.name,
        meta: `Category • ${cat.dimension}`,
        action: () => selectCategory(cat.id),
      });
    }
    for (const u of cat.units) {
      if (
        u.name.toLowerCase().includes(q) ||
        u.symbol.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q)
      ) {
        matches.push({
          label: `${u.symbol} — ${u.name}`,
          meta: cat.name,
          action: () => {
            state.categoryId = cat.id;
            state.fromUnit = u.id;
            state.toUnit =
              cat.defaultTo === u.id ? cat.defaultFrom : cat.defaultTo;
            saveState();
            renderAll();
          },
        });
      }
    }
  }

  els.searchResults.innerHTML = '';
  if (matches.length === 0) {
    els.searchResults.innerHTML =
      '<div class="search-item"><span>No matching units</span></div>';
  } else {
    for (const m of matches.slice(0, 12)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-item';
      btn.innerHTML = `<span>${m.label}</span><span class="search-item-meta">${m.meta}</span>`;
      btn.addEventListener('click', () => {
        m.action();
        els.quickSearch.value = '';
        els.searchResults.hidden = true;
      });
      els.searchResults.appendChild(btn);
    }
  }
  els.searchResults.hidden = false;
}

// Event Listeners
els.inputValue.addEventListener('input', (e) => {
  state.inputRaw = e.target.value;
  saveState();
  renderConversions();
});

els.outputValue.addEventListener('input', (e) => {
  const cat = getCategory();
  const revVal = evaluateExpression(e.target.value);
  if (Number.isFinite(revVal)) {
    const fromVal = convertValue(cat, revVal, state.toUnit, state.fromUnit);
    const formattedFrom = formatNumber(fromVal, state.notation, state.sigFigs);
    state.inputRaw = String(Number(fromVal.toPrecision(12)));
    els.inputValue.value = formattedFrom;
    saveState();
    renderConversions(true);
  } else {
    els.inputValue.value = '—';
  }
});

els.shareLinkBtn.addEventListener('click', () => {
  const url = new URL(window.location.href);
  url.searchParams.set('cat', state.categoryId);
  url.searchParams.set('from', state.fromUnit);
  url.searchParams.set('to', state.toUnit);
  url.searchParams.set('v', state.inputRaw);
  url.hash = '';
  window.history.replaceState({}, '', url);
  copyText(url.toString());
});

els.fromUnit.addEventListener('change', (e) => {
  state.fromUnit = e.target.value;
  saveState();
  updatePinButton();
  renderConversions();
});

els.toUnit.addEventListener('change', (e) => {
  state.toUnit = e.target.value;
  saveState();
  updatePinButton();
  renderConversions();
});

els.swapBtn.addEventListener('click', () => {
  const prevFrom = state.fromUnit;
  state.fromUnit = state.toUnit;
  state.toUnit = prevFrom;
  els.fromUnit.value = state.fromUnit;
  els.toUnit.value = state.toUnit;
  saveState();
  updatePinButton();
  renderConversions();
});

els.copyMainBtn.addEventListener('click', () => copyText(els.outputValue.value));

els.pinPairBtn.addEventListener('click', () => {
  const idx = state.pins.findIndex(
    (p) =>
      p.categoryId === state.categoryId &&
      p.fromUnit === state.fromUnit &&
      p.toUnit === state.toUnit
  );
  if (idx >= 0) {
    state.pins.splice(idx, 1);
  } else {
    state.pins.unshift({
      categoryId: state.categoryId,
      fromUnit: state.fromUnit,
      toUnit: state.toUnit,
    });
  }
  saveState();
  renderSidebar();
  updatePinButton();
});

els.notationSelect.addEventListener('change', (e) => {
  state.notation = e.target.value;
  saveState();
  renderConversions();
});

els.sigFigsSelect.addEventListener('change', (e) => {
  state.sigFigs = Number(e.target.value);
  saveState();
  renderConversions();
});

els.themeToggle.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveState();
  applyTheme();
});

els.quickSearch.addEventListener('input', (e) => handleSearch(e.target.value));

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrap')) {
    els.searchResults.hidden = true;
  }
});

document.addEventListener('keydown', (e) => {
  if ((e.key === '/' && document.activeElement.tagName !== 'INPUT') || (e.ctrlKey && e.key.toLowerCase() === 'k')) {
    e.preventDefault();
    els.quickSearch.focus();
    els.quickSearch.select();
  } else if (e.key === 'Escape') {
    els.searchResults.hidden = true;
    els.quickSearch.blur();
  }
});

// Boot
loadState();
renderAll();
