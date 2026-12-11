// Experiment 065: Universe Press running on 065-flow-rim-v1
// Tidal gravity cliff, per-seed handedness, chiaroscuro mineral palette, stretched
// luminous filaments, wet-on-wet oil seams, organic void integration, and 046 fallback.

import { W, H, clamp, stateAt, stageAt } from '../041/universe.js';
import {
  RENDERER_VERSION_065,
  manualGenesis,
  momentGenesis,
  dailyGenesis,
  verifyOrigin,
  artworkId,
  collectionId,
} from './genesis.js';
import {
  DEFAULT_ENDING,
  DEFAULT_VERSION,
  NOTHING_ENDINGS,
  OPENING_065,
  RENDERER_VERSIONS,
} from './field.js?v=2';
import { createRenderer065, injectPngMetadata } from './renderer.js?v=2';
import { DEFAULT_TIME, STAGE_MOMENTS, advanceTime, nextStageMoment } from './motion.js';

const $ = id => document.getElementById(id);
const qs = sel => document.querySelector(sel);

const CONTROL_NAMES = [
  'regionScale', 'dominance', 'richness', 'density', 'diversity',
  'markScale', 'depth', 'attraction', 'distortion', 'turbulence',
  'destruction', 'memory',
];
const CONFIG_IDS = ['seed', 'time', 'composition', 'harmony', ...CONTROL_NAMES];
const CHAPTERS = ['Existence', 'Desire', 'Attraction', 'Everything', 'Consumption', 'Nothing'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

const SIZE = {
  review: [420, 594, 0],
  high: [1260, 1782, 0],
  a4: [2480, 3508, 300],
  a2: [4961, 7016, 300],
};

export const DEFAULTS = {
  seed: 150,
  time: DEFAULT_TIME,
  composition: 'auto',
  harmony: 'auto',
  regionScale: 1.08,
  dominance: 0.74,
  richness: 1.0,
  density: 0.52,
  diversity: 0.45,
  markScale: 1.0,
  depth: 1.0,
  attraction: 1.0,
  distortion: 1.05,
  turbulence: 1.0,
  destruction: 1.0,
  memory: 1.0,
};

const PRESETS = {
  'seed-150': { seed: 150, composition: 'auto', harmony: 'auto' },
  'seed-194': { seed: 194, composition: 'auto', harmony: 'auto' },
  'seed-156': { seed: 156, composition: 'auto', harmony: 'auto' },
  'seed-216': { seed: 216, composition: 'auto', harmony: 'auto' },
};

const STORAGE_KEY = 'o-press-064-collection';
const FIRST_FRAME_TIMEOUT_MS = 15000;
const FALLBACK_COUNTDOWN_SEC = 8;

const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
const blobOf = canvas => new Promise((resolve, reject) =>
  canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('PNG encoding failed'))), 'image/png')
);

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function randomInt(max) {
  return crypto.getRandomValues(new Uint32Array(1))[0] % max;
}

function formatTime(v) {
  return Number(v).toFixed(2);
}

function announce(text) {
  const el = $('live-status');
  if (el) el.textContent = text;
}

function syncRange(id) {
  const input = $(id);
  if (!input || input.type !== 'range') return;
  const pct = (Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min)) * 100;
  input.style.setProperty('--progress', pct.toFixed(2) + '%');
}

function readStored(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStored(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ -1) >>> 0;
}

function zipFiles(files) {
  const encoder = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const bytes = file.bytes;
    const checksum = crc32(bytes);
    const local = new Uint8Array(30 + name.length);
    const a = new DataView(local.buffer);
    a.setUint32(0, 0x04034b50, true);
    a.setUint16(4, 20, true);
    a.setUint32(14, checksum, true);
    a.setUint32(18, bytes.length, true);
    a.setUint32(22, bytes.length, true);
    a.setUint16(26, name.length, true);
    local.set(name, 30);
    parts.push(local, bytes);

    const entry = new Uint8Array(46 + name.length);
    const b = new DataView(entry.buffer);
    b.setUint32(0, 0x02014b50, true);
    b.setUint16(4, 20, true);
    b.setUint16(6, 20, true);
    b.setUint32(16, checksum, true);
    b.setUint32(20, bytes.length, true);
    b.setUint32(24, bytes.length, true);
    b.setUint16(28, name.length, true);
    b.setUint32(42, offset, true);
    entry.set(name, 46);
    central.push(entry);
    offset += local.length + bytes.length;
  }
  const centralSize = central.reduce((s, e) => s + e.length, 0);
  const end = new Uint8Array(22);
  const view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true);
  view.setUint16(8, files.length, true);
  view.setUint16(10, files.length, true);
  view.setUint32(12, centralSize, true);
  view.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end], { type: 'application/zip' });
}

const canvas = $('art');
const modeButtons = { view: $('view-mode'), create: $('create-mode'), collection: $('edition-mode') };
const controls = $('create-panel');
const scene = qs('.scene');
const timeline = qs('.timeline');
const collectionBar = qs('.workspace-top');
const viewTools = qs('.view-tools');

const urlParams = new URLSearchParams(location.search);
const reducedMotionQuery = matchMedia('(prefers-reduced-motion: reduce)');

let ready = false;
let renderer = null;
let catalogue = null;
let loadingCatalogue = false;
let fallbackTriggered = false;
let fallbackTimer = 0;

function classicUrl() {
  const seed = urlParams.get('seed');
  return seed ? `../046/?seed=${encodeURIComponent(seed)}` : '../046/';
}

function cancelFallbackCountdown() {
  if (fallbackTimer) {
    clearInterval(fallbackTimer);
    fallbackTimer = 0;
  }
  const cd = $('fallback-countdown');
  const cancelBtn = $('fallback-cancel');
  if (cd) cd.hidden = true;
  if (cancelBtn) cancelBtn.hidden = true;
}

function triggerFallback(reason, error = null) {
  if (fallbackTriggered) return;
  fallbackTriggered = true;
  const message = error ? `${reason}: ${error.message || error}` : reason;
  console.error('[O Press 065 fallback -> 046]', message, error || '');

  ready = false;
  document.body.classList.add('renderer-unavailable');
  document.body.classList.remove('presenting');
  $('art-loading').hidden = true;
  canvas.hidden = true;
  $('exit-present').hidden = true;
  $('canvas-fallback').hidden = false;
  $('fallback-reason').textContent = message;
  $('fallback-classic').href = classicUrl();
  announce('065 Press could not start. Classic Press (046) is available.');

  for (const name of ['view', 'create']) modeButtons[name].disabled = true;
  for (const id of ['collection-tab', 'export-open', 'present']) $(id).disabled = true;
  modeButtons.collection.disabled = false;
  $('about-open').disabled = false;
  controls.hidden = true;
  timeline.hidden = true;
  viewTools.hidden = true;
  scene.hidden = false;
  document.body.dataset.mode = 'view';

  $('about-open').onclick = () => $('about-dialog').showModal();
  modeButtons.collection.onclick = () => {
    cancelFallbackCountdown();
    showMode('collection', 'edition');
  };
  $('fallback-edition').onclick = () => {
    cancelFallbackCountdown();
    showMode('collection', 'edition');
    modeButtons.collection.focus();
  };
  $('fallback-cancel').onclick = () => {
    cancelFallbackCountdown();
    announce('Automatic redirect cancelled.');
  };

  window.press065Fallback = { triggered: true, reason: message, classicHref: classicUrl() };
  window.press064Fallback = window.press065Fallback;
  window.press063Fallback = window.press065Fallback;
  window.press062Fallback = window.press063Fallback;
  window.press061Fallback = window.press063Fallback;

  const skipRedirect = reducedMotionQuery.matches || urlParams.get('nofallbackredirect') === '1';
  if (!skipRedirect) {
    let remaining = FALLBACK_COUNTDOWN_SEC;
    const cd = $('fallback-countdown');
    const cancelBtn = $('fallback-cancel');
    cd.hidden = false;
    cancelBtn.hidden = false;
    cd.textContent = `Opening Classic Press (046) in ${remaining} s…`;
    fallbackTimer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(fallbackTimer);
        fallbackTimer = 0;
        location.href = classicUrl();
      } else {
        cd.textContent = `Opening Classic Press (046) in ${remaining} s…`;
      }
    }, 1000);
  }
}

let setPressView = () => {};
let restorePress = async () => {};

function showMode(mode, subview = 'edition') {
  if (!ready && mode !== 'collection') return;
  document.body.dataset.mode = mode;
  for (const [name, button] of Object.entries(modeButtons)) {
    button.setAttribute('aria-pressed', String(name === mode));
  }
  const isCollection = mode === 'collection';
  controls.hidden = mode !== 'create';
  scene.hidden = isCollection;
  viewTools.hidden = isCollection || !ready;
  timeline.hidden = isCollection || !ready;
  collectionBar.hidden = !isCollection;
  $('edition-view').hidden = !isCollection || subview !== 'edition';
  $('collection-print').hidden = !ready || subview !== 'moments';
  $('edition-tab').setAttribute('aria-pressed', String(subview === 'edition'));
  if (ready) {
    setPressView(subview === 'moments' ? 'collection' : 'single');
  } else {
    $('collection-view').hidden = true;
  }
  if (!$('edition-view').hidden) void loadCatalogue();
}

async function loadCatalogue() {
  if (catalogue || loadingCatalogue) return;
  loadingCatalogue = true;
  $('edition-retry').hidden = true;
  const status = $('edition-status');
  status.textContent = 'Opening the exhibition…';
  try {
    const response = await fetch('./catalogue.json');
    if (!response.ok) throw new Error('Catalogue unavailable');
    const works = await response.json();
    const items = works.map((work, index) => {
      const article = document.createElement('article');
      article.className = 'edition-work';

      const preview = document.createElement('button');
      preview.type = 'button';
      preview.className = 'edition-preview';
      preview.setAttribute('aria-label', `Open ${work.title} in the Press`);
      preview.disabled = !ready;

      const image = document.createElement('img');
      image.src = work.preview;
      image.alt = work.description;
      image.width = 630;
      image.height = 891;
      image.loading = index < 4 ? 'eager' : 'lazy';
      image.decoding = 'async';
      preview.append(image);

      async function openWork() {
        if (!ready) return false;
        preview.disabled = true;
        status.textContent = `Opening ${work.title}…`;
        try {
          const recResp = await fetch(work.record);
          if (!recResp.ok) throw new Error('Reproduction record unavailable');
          await restorePress(await recResp.json(), `Opened ${work.title}.`);
          const presetKey = `seed-${work.seed}`;
          $('preset').value = Object.hasOwn(PRESETS, presetKey) ? presetKey : '';
          showMode('view');
          modeButtons.view.focus();
          window.scrollTo(0, 0);
          status.textContent = '';
          return true;
        } catch (err) {
          status.textContent = `Could not open ${work.title}: ${err.message}`;
          return false;
        } finally {
          preview.disabled = !ready;
        }
      }
      preview.addEventListener('click', openWork);

      const caption = document.createElement('div');
      caption.className = 'edition-caption';
      const title = document.createElement('h3');
      title.textContent = work.title;
      const number = document.createElement('span');
      number.textContent = work.number;

      const printBtn = document.createElement('button');
      printBtn.type = 'button';
      printBtn.className = 'edition-print text-action';
      printBtn.disabled = !ready;
      printBtn.textContent = 'Print ↗';
      printBtn.setAttribute('aria-label', `Prepare a print of ${work.title}`);
      printBtn.addEventListener('click', async () => {
        printBtn.disabled = true;
        try {
          if (await openWork()) $('export-open').click();
        } finally {
          printBtn.disabled = !ready;
        }
      });

      const recordLink = document.createElement('a');
      recordLink.href = work.record;
      recordLink.download = '';
      recordLink.textContent = 'Record';
      recordLink.setAttribute('aria-label', `Download reproduction record of ${work.title}`);

      caption.append(title, number);
      article.append(preview, caption, printBtn, recordLink);
      return article;
    });

    $('edition-grid').replaceChildren(...items);
    catalogue = works;
    status.textContent = works.length ? '' : 'No exhibition works found.';
  } catch {
    status.textContent = 'The exhibition collection could not load.';
    $('edition-retry').hidden = false;
  } finally {
    loadingCatalogue = false;
  }
}

$('edition-retry').addEventListener('click', loadCatalogue);

async function bootPress065() {
  const firstFrameTimer = setTimeout(() => {
    if (!ready) {
      triggerFallback(`First frame timed out after ${FIRST_FRAME_TIMEOUT_MS / 1000} s`);
    }
  }, FIRST_FRAME_TIMEOUT_MS);

  try {
    const forceFail = urlParams.get('forceShaderFail') === '1' || Boolean(window.__FORCE_065_SHADER_FAIL__);
    renderer = createRenderer065(canvas, { forceShaderFail: forceFail });
  } catch (err) {
    clearTimeout(firstFrameTimer);
    triggerFallback('WebGL2 / shader initialization failed', err);
    return;
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    triggerFallback('WebGL2 graphics context was lost');
  }, { once: true });

  let moments = [...STAGE_MOMENTS];
  let activeView = 'single';
  let viewBeforePresent = 'single';
  let playing = false;
  let scrubbing = false;
  let lastFrameTs = 0;
  let rafId = 0;
  let renderRafId = 0;
  let settleTimer = 0;
  let urlTimer = 0;
  let thumbsJob = 0;
  let exporting = false;
  let editingPrint = -1;
  let genesis = null;
  let genesisRevision = 0;
  let identityRevision = 0;
  let originPending = Promise.resolve();
  let lastWorldKeyReadout = '';

  function currentEnding() {
    const val = $('nothing-ending')?.value;
    return Object.hasOwn(NOTHING_ENDINGS, val) ? val : DEFAULT_ENDING;
  }

  function readConfig() {
    const cfg = {
      seed: clamp(Math.floor(Number($('seed').value) || DEFAULTS.seed), 1, 999999),
      time: clamp(Number($('time').value), 0, 1),
      composition: $('composition').value,
      harmony: $('harmony').value,
    };
    for (const name of CONTROL_NAMES) {
      cfg[name] = Number($(name).value);
    }
    return cfg;
  }

  function validConfig(raw) {
    const cfg = {};
    for (const id of CONFIG_IDS) {
      const input = $(id);
      const value = raw[id] === undefined ? DEFAULTS[id] : raw[id];
      if (input.tagName === 'SELECT') {
        if (![...input.options].some(opt => opt.value === value)) throw new Error(`Invalid ${id} setting`);
        cfg[id] = value;
      } else {
        const num = Number(value);
        if (!Number.isFinite(num)) throw new Error(`Invalid ${id} setting`);
        cfg[id] = id === 'seed' ? clamp(Math.floor(num), 1, 999999) : clamp(num, Number(input.min), Number(input.max));
      }
    }
    return cfg;
  }

  function validMoments(raw) {
    if (!Array.isArray(raw) || raw.length !== 6) throw new Error('Six print moments are required');
    const values = raw.map(Number);
    if (values.some(n => !Number.isFinite(n) || n < 0 || n > 1)) throw new Error('Print moments must be from 0 to 1');
    if (values.some((n, i) => i > 0 && n < values[i - 1])) throw new Error('Print moments must stay in narrative order');
    return values;
  }

  function currentPrintVersion() {
    const val = $('export-variant')?.value;
    return Object.hasOwn(RENDERER_VERSIONS, val) ? val : DEFAULT_VERSION;
  }

  function printRenderIdentity(version, ending) {
    return `${RENDERER_VERSION_065}:${version}:${ending}`;
  }

  async function serialize(cfg, selMoments, origin, version = currentPrintVersion()) {
    const recConfig = { ...cfg, study: 'C' };
    const ending = currentEnding();
    const renderIdentity = printRenderIdentity(version, ending);
    const [artId, colId, ...prints] = await Promise.all([
      artworkId(origin, recConfig, renderIdentity),
      collectionId(origin, recConfig, selMoments, renderIdentity),
      ...selMoments.map(t => artworkId(origin, { ...recConfig, time: t }, renderIdentity)),
    ]);
    return {
      rendererVersion: version,
      consumptionVersion: RENDERER_VERSION_065,
      nothingEnding: ending,
      opening: OPENING_065,
      config: recConfig,
      moments: [...selMoments],
      genesis: origin,
      artworkId: artId,
      collectionId: colId,
      printArtworkIds: prints,
    };
  }

  function updateUniverseReadout(cfg, world) {
    const bins = Array.from({ length: 12 }, () => ({ r: 0, g: 0, b: 0, weight: 0 }));
    for (const sample of world.inventory) {
      const [r, g, b] = [sample.r, sample.g, sample.b];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      let hue = 0;
      if (max !== min) {
        if (max === r) hue = ((g - b) / (max - min) + 6) % 6;
        else if (max === g) hue = (b - r) / (max - min) + 2;
        else hue = (r - g) / (max - min) + 4;
      }
      const bin = bins[Math.floor(hue * 2) % 12];
      bin.r += r * sample.weight;
      bin.g += g * sample.weight;
      bin.b += b * sample.weight;
      bin.weight += sample.weight;
    }
    const swatches = $('palette-swatches');
    swatches.replaceChildren();
    for (const [index, bin] of bins.sort((a, b) => b.weight - a.weight).slice(0, 6).entries()) {
      if (!bin.weight) continue;
      const rgb = [bin.r, bin.g, bin.b].map(n => Math.round(n / bin.weight * 255));
      const swatch = document.createElement('span');
      swatch.style.backgroundColor = `rgb(${rgb.join(',')})`;
      swatch.title = `Generated pigment ${rgb.join(', ')}`;
      swatches.append(swatch);
      if (index === 0) document.documentElement.style.setProperty('--pigment', `rgb(${rgb.join(',')})`);
    }
    $('harmony-caption').textContent = world.harmonyLabel;
    $('composition-caption').textContent = world.kind.replace(/^./, c => c.toUpperCase());
    $('seed-caption').textContent = `Seed ${cfg.seed}`;
    const materials = ['Mineral', 'Engraved', 'Granular', 'Cellular', 'Pigment'];
    const counts = Array.from({ length: materials.length }, () => 0);
    world.colonies.forEach(c => { counts[c.matId]++; });
    const top = counts.map((n, i) => [n, materials[i]]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]);
    $('renderer-details').textContent =
      `${RENDERER_VERSION_065} (${currentEnding()}) · Opening 22.4 mm · ${top.join(' + ')} · ${world.harmonyLabel} · ${world.kind} · ${renderer.gpu}`;
  }

  function updateStageDisplay(time) {
    const stage = stageAt(time);
    const stageIndex = CHAPTERS.indexOf(stage);
    const numeral = ROMAN[stageIndex] || 'IV';
    const full = `${numeral} — ${stage}`;
    $('stage-label').textContent = full;
    $('art-stage').textContent = full;
    $('stage-name').textContent = stage;
    $('stage-number').textContent = `${numeral} / VI`;
    timeline.dataset.stage = numeral;
  }

  function render({ scale = null, overrides = null, moving = false, version = DEFAULT_VERSION, ending = currentEnding() } = {}) {
    const started = performance.now();
    const cfg = readConfig();
    if (overrides) Object.assign(cfg, overrides);

    for (const name of CONTROL_NAMES) {
      $(`${name}Value`).textContent = cfg[name].toFixed(2);
    }
    $('timeValue').textContent = formatTime(cfg.time);

    let targetScale;
    if (typeof scale === 'number') {
      targetScale = scale;
    } else if (moving) {
      targetScale = renderer.isSoftwareGpu ? 0.55 : 0.75;
    } else {
      targetScale = $('detail').getAttribute('aria-pressed') === 'true' ? 2 : 1;
    }
    const width = Math.max(120, Math.round(W * targetScale));
    const height = Math.max(170, Math.round(H * targetScale));

    const drawStart = performance.now();
    const info = renderer.renderFrame(cfg, width, height, { version, ending, checkError: !moving });
    const drawMs = performance.now() - drawStart;
    const totalMs = performance.now() - started;

    const world = info.world;
    const wKey = `${cfg.seed}:${cfg.composition}:${cfg.harmony}:${cfg.regionScale}:${cfg.dominance}:${cfg.diversity}:${ending}`;
    if (info.rebuiltWorld || wKey !== lastWorldKeyReadout) {
      lastWorldKeyReadout = wKey;
      updateUniverseReadout(cfg, world);
    }

    updateStageDisplay(cfg.time);
    let state = null;
    if (!moving) {
      state = stateAt(world, cfg.time, cfg.seed, cfg);
      $('ledger').textContent =
        `Material samples: ${state.active.toLocaleString()} remaining · ${state.consumed.toLocaleString()} consumed · ${state.waiting.toLocaleString()} waiting`;
      const consumedPercent = state.total ? (state.consumed / state.total) * 100 : 0;
      $('consumption-progress').value = consumedPercent;
      $('consumption-value').textContent = `${Math.round(consumedPercent)}%`;
    }
    $('renderer-details').dataset.drawMs = drawMs.toFixed(1);

    window.studyState = {
      ...cfg,
      rendererVersion: version,
      consumptionVersion: RENDERER_VERSION_065,
      nothingEnding: ending,
      opening: info.layoutInfo.opening,
      composition: world.kind,
      harmony: world.harmony,
      harmonyLabel: world.harmonyLabel,
      colonyCount: world.colonies.length,
      rebuiltWorld: info.rebuiltWorld,
      resolution: targetScale,
      width,
      height,
      moving,
      stage: stageAt(cfg.time),
      horizon: state ? state.horizon : window.studyState?.horizon ?? 0,
      consumed: state ? state.consumed : window.studyState?.consumed ?? 0,
      waiting: state ? state.waiting : window.studyState?.waiting ?? 0,
      active: state ? state.active : window.studyState?.active ?? 0,
      total: state ? state.total : window.studyState?.total ?? 0,
      drawMs,
      renderMs: totalMs,
      gpuRenderer: renderer.gpu,
      isSoftwareGpu: renderer.isSoftwareGpu,
    };
    return window.studyState;
  }

  function showGenesisMethod(mode = $('genesis-mode').value) {
    for (const choice of ['Manual', 'Moment', 'Daily']) {
      $(`genesis-${choice.toLowerCase()}`).hidden = choice !== mode;
    }
  }

  async function refreshOrigin() {
    if (!genesis) return;
    const rev = ++identityRevision;
    const record = genesis;
    const data = await serialize(readConfig(), moments, record);
    if (rev !== identityRevision || record !== genesis) return;
    const originText = record.timestampUtc || record.dateUtc || (record.legacy ? 'Legacy seed; time unavailable' : 'Numerical seed');
    const moon = record.astronomy ? ` · Moon about ${Math.round(record.astronomy.illumination * 100)}% illuminated` : '';
    $('genesis-current').textContent = `Current origin: ${record.mode} · ${originText} · ${record.originId.slice(0, 12)}${moon}`;
    const entries = [
      ['Origin ID', record.originId],
      ['Genesis mode', record.mode],
      ['Genesis renderer', record.rendererVersion],
      ['Captured UTC', originText],
      ['Lunar record', record.astronomy ? `Approximate phase ${record.astronomy.phase.toFixed(3)} · about ${Math.round(record.astronomy.illumination * 100)}% illuminated` : 'Unavailable'],
      ['Numerical seed', String(record.derivedSeed)],
      ['Renderer', `${RENDERER_VERSION_065}`],
      ['Nothing ending', currentEnding()],
      ['Opening', '22.4 mm · ratio 1.06'],
      ['Artwork ID', data.artworkId],
      ['Collection ID', data.collectionId],
    ];
    const list = $('origin-summary');
    list.replaceChildren();
    for (const [k, v] of entries) {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = k;
      dd.textContent = v;
      list.append(dt, dd);
    }
    $('origin-json').textContent = JSON.stringify(data, null, 2);
  }

  function assignOrigin(record) {
    genesis = record;
    $('genesis-mode').value = record.mode;
    showGenesisMethod(record.mode);
    void refreshOrigin();
    scheduleUrl();
  }

  function beginManualOrigin(legacy = false) {
    const rev = ++genesisRevision;
    originPending = manualGenesis(readConfig(), { legacy, rendererVersion: RENDERER_VERSION_065 }).then(record => {
      if (rev === genesisRevision) assignOrigin(record);
    });
    return originPending;
  }

  function stopPlayback({ renderFull = true } = {}) {
    const wasPlaying = playing;
    playing = false;
    lastFrameTs = 0;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    $('play').textContent = reducedMotionQuery.matches ? 'Next stage' : 'Play';
    $('play').setAttribute('aria-label', reducedMotionQuery.matches ? 'Step to next stage' : 'Play timeline');
    if (wasPlaying && renderFull && activeView === 'single') {
      render({ moving: false });
    }
  }

  function scheduleUrl() {
    clearTimeout(urlTimer);
    urlTimer = setTimeout(() => {
      const query = new URLSearchParams();
      const cfg = readConfig();
      for (const id of CONFIG_IDS) query.set(id, String(cfg[id]));
      query.set('ending', currentEnding());
      query.set('moments', moments.join(','));
      if (genesis) query.set('g', JSON.stringify(genesis));
      history.replaceState(null, '', `${location.pathname}?${query.toString()}${location.hash}`);
    }, 250);
    void refreshOrigin();
  }

  function buildChapters() {
    const wrap = $('chapters');
    wrap.replaceChildren();
    const curTime = Number($('time').value);
    moments.forEach((moment, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const numeral = document.createElement('span');
      numeral.textContent = ROMAN[index];
      const name = document.createElement('span');
      name.textContent = CHAPTERS[index];
      const value = document.createElement('span');
      value.textContent = formatTime(moment);
      btn.append(numeral, ' ', name, ' ', value);
      btn.title = `${CHAPTERS[index]} at ${formatTime(moment)}`;
      btn.setAttribute('aria-label', `${ROMAN[index]} ${CHAPTERS[index]} ${formatTime(moment)}; go to chapter`);
      btn.setAttribute('aria-current', String(Math.abs(curTime - moment) < 0.001));
      btn.addEventListener('click', () => {
        stopPlayback({ renderFull: false });
        seek(moment);
        queueMicrotask(() => wrap.children[index]?.focus({ preventScroll: true }));
      });
      wrap.append(btn);
    });
  }

  function seek(time, { announceMove = true } = {}) {
    const clamped = clamp(time, 0, 1);
    $('time').value = String(clamped);
    syncRange('time');
    render({ moving: false });
    buildChapters();
    scheduleUrl();
    if (announceMove) announce(`Moved to ${stageAt(clamped)} at ${formatTime(clamped)}`);
  }

  function applyConfig(raw, newMoments = moments, message = '') {
    stopPlayback({ renderFull: false });
    const cfg = validConfig(raw);
    for (const id of CONFIG_IDS) {
      $(id).value = String(cfg[id]);
      syncRange(id);
    }
    if (raw.nothingEnding && Object.hasOwn(NOTHING_ENDINGS, raw.nothingEnding)) {
      $('nothing-ending').value = raw.nothingEnding;
    }
    moments = validMoments(newMoments);
    render({ moving: false });
    buildChapters();
    if (activeView === 'collection') void updateThumbnails();
    scheduleUrl();
    if (message) announce(message);
  }

  async function restore(data, message = '') {
    const rawCfg = data.config || data;
    let note = message;
    if (data.rendererVersion && !Object.hasOwn(RENDERER_VERSIONS, data.rendererVersion) && data.rendererVersion !== RENDERER_VERSION_065) {
      note = note || `Opened ${data.rendererVersion} settings in 065 (open in Classic Press 046 for the original 046 render).`;
    }
    const cfg = validConfig(rawCfg);
    if (data.nothingEnding && Object.hasOwn(NOTHING_ENDINGS, data.nothingEnding)) {
      cfg.nothingEnding = data.nothingEnding;
    }
    const selected = validMoments(data.moments || STAGE_MOMENTS);
    let record = data.genesis;
    if (record) {
      const ok = await verifyOrigin(record);
      if (!ok || record.derivedSeed !== cfg.seed) {
        record = await manualGenesis(cfg, { legacy: true, rendererVersion: RENDERER_VERSION_065 });
      }
    } else {
      record = await manualGenesis(cfg, { legacy: true, rendererVersion: RENDERER_VERSION_065 });
    }
    ++genesisRevision;
    applyConfig(cfg, selected, note);
    assignOrigin(record);
  }
  restorePress = restore;

  function queueRender(isMoving = false) {
    if (renderRafId) return;
    renderRafId = requestAnimationFrame(() => {
      renderRafId = 0;
      render({ moving: isMoving });
      if (isMoving) {
        syncChapterCurrent(Number($('time').value));
      } else {
        buildChapters();
        scheduleUrl();
        if (activeView === 'collection') void updateThumbnails();
      }
    });
  }

  function scheduleFullSettle() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      if (!playing && !scrubbing && activeView === 'single') {
        render({ moving: false });
        scheduleUrl();
      }
    }, 120);
  }

  function syncChapterCurrent(curTime) {
    const buttons = $('chapters').children;
    for (let i = 0; i < buttons.length && i < moments.length; i++) {
      buttons[i].setAttribute('aria-current', String(Math.abs(curTime - moments[i]) < 0.001));
    }
  }

  function tick(now) {
    if (!playing) return;
    const elapsed = lastFrameTs ? Math.min(100, now - lastFrameTs) : 16.67;
    lastFrameTs = now;
    const cur = Number($('time').value);
    const next = advanceTime(cur, elapsed);
    $('time').value = next.toFixed(4);
    syncRange('time');
    render({ moving: next < 1 });
    syncChapterCurrent(next);
    if (next >= 1) {
      $('time').value = '1';
      syncRange('time');
      stopPlayback({ renderFull: true });
      syncChapterCurrent(1);
      scheduleUrl();
      announce('Nothing. The universe is exhausted.');
    } else {
      rafId = requestAnimationFrame(tick);
    }
  }

  function setView(view) {
    stopPlayback({ renderFull: false });
    activeView = view;
    $('single-view').hidden = view !== 'single';
    $('collection-view').hidden = view !== 'collection';
    $('single-tab').classList.toggle('active', view === 'single');
    $('collection-tab').classList.toggle('active', view === 'collection');
    $('single-tab').setAttribute('aria-pressed', String(view === 'single'));
    $('collection-tab').setAttribute('aria-pressed', String(view === 'collection'));
    document.body.classList.toggle('collection-mode', view === 'collection');
    if (view === 'collection') void updateThumbnails();
    else render({ moving: false });
  }
  setPressView = setView;

  function setCollectionLayout(layout) {
    const col = $('collection-view');
    col.classList.toggle('collection-overview', layout === 'overview');
    col.classList.toggle('collection-detail', layout === 'detail');
    $('overview-mode').setAttribute('aria-pressed', String(layout === 'overview'));
    $('detail-mode').setAttribute('aria-pressed', String(layout === 'detail'));
    col.scrollTop = 0;
  }

  function makeCards() {
    const grid = $('collection-grid');
    grid.replaceChildren();
    moments.forEach((moment, index) => {
      const card = document.createElement('article');
      card.className = 'print-card';
      const image = document.createElement('img');
      image.alt = `${ROMAN[index]} — ${CHAPTERS[index]} artwork`;
      image.dataset.print = String(index);
      const imageButton = document.createElement('button');
      imageButton.type = 'button';
      imageButton.className = 'print-image-button';
      imageButton.setAttribute('aria-label', `Inspect ${CHAPTERS[index]} artwork`);
      imageButton.append(image);
      imageButton.addEventListener('click', () => {
        showMode('view');
        seek(moments[index]);
      });

      const meta = document.createElement('div');
      meta.className = 'print-meta';
      const title = document.createElement('strong');
      title.textContent = `${ROMAN[index]} — ${CHAPTERS[index]}`;
      const value = document.createElement('span');
      value.textContent = formatTime(moment);
      meta.append(title, value);

      const timeLabel = document.createElement('label');
      timeLabel.className = 'print-time';
      timeLabel.textContent = 'Moment';
      const editor = document.createElement('details');
      editor.className = 'print-editor';
      editor.open = editingPrint === index;
      const summary = document.createElement('summary');
      summary.textContent = 'Adjust moment';
      editor.append(summary, timeLabel);
      editor.addEventListener('toggle', () => {
        if (editor.open) {
          editingPrint = index;
          document.querySelectorAll('.print-editor').forEach(other => {
            if (other !== editor) other.open = false;
          });
        } else if (editingPrint === index) {
          editingPrint = -1;
        }
      });

      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = '1';
      input.step = '0.001';
      input.value = String(moment);
      input.setAttribute('aria-label', `${CHAPTERS[index]} print moment`);
      timeLabel.append(input);
      input.addEventListener('change', () => {
        const n = Number(input.value);
        if (!Number.isFinite(n) || n < 0 || n > 1 || (index > 0 && n < moments[index - 1]) || (index < 5 && n > moments[index + 1])) {
          input.value = String(moments[index]);
          announce('Keep this moment between its neighbouring chapters.');
          return;
        }
        moments[index] = n;
        value.textContent = formatTime(n);
        buildChapters();
        scheduleUrl();
        void updateThumbnails();
      });

      const actions = document.createElement('div');
      actions.className = 'print-actions';
      const inspect = document.createElement('button');
      inspect.type = 'button';
      inspect.textContent = 'Inspect';
      inspect.addEventListener('click', () => {
        showMode('view');
        seek(moments[index]);
      });
      const exportOne = document.createElement('button');
      exportOne.type = 'button';
      exportOne.textContent = 'Export';
      exportOne.addEventListener('click', () => {
        seek(moments[index], { announceMove: false });
        $('export-scope').value = 'single';
        openExport();
      });
      actions.append(inspect, exportOne);
      card.append(imageButton, meta, actions, editor);
      grid.append(card);
    });
  }

  async function updateThumbnails() {
    const job = ++thumbsJob;
    makeCards();
    await nextFrame();
    for (let i = 0; i < 6; i++) {
      if (job !== thumbsJob || activeView !== 'collection') break;
      render({ scale: 0.5, overrides: { time: moments[i] }, moving: false });
      const img = qs(`#collection-grid img[data-print="${i}"]`);
      if (img) img.src = canvas.toDataURL('image/png');
      await nextFrame();
    }
    if (job === thumbsJob) render({ moving: false });
  }

  function describePrintSelection() {
    const dlg = $('export-dialog');
    if (!dlg.open) return;
    const cfg = readConfig();
    const stage = $('export-scope').value === 'collection' ? 'Six moments' : `${stageAt(cfg.time)} (${formatTime(cfg.time)})`;
    $('print-context').textContent = `Seed ${cfg.seed} · ${stage} · ${currentPrintVersion()}`;
  }

  function updateExportInfo() {
    const [width, height, ppi] = SIZE[$('export-size').value];
    const isCollection = $('export-scope').value === 'collection';
    const version = currentPrintVersion();
    const memory = Math.ceil((width * height * 4) / 1048576);
    $('export-info').textContent =
      `${width} × ${height} px · ${version}` +
      (ppi ? ' · 300 PPI sRGB · 060 5-sample tiled path' : ' · screen proof') +
      ` · ~${memory} MB canvas memory` +
      (isCollection ? ' per print · six PNGs + reproduction JSON in a ZIP.' : '.');
    $('download').textContent = isCollection ? 'Download six-print ZIP' : 'Download PNG';
    describePrintSelection();
  }

  function openExport() {
    $('export-status').textContent = '';
    updateExportInfo();
    $('export-dialog').showModal();
    $('download').focus();
  }

  async function makePng(width, height, ppi, time, version, onProgress = null) {
    const cfg = { ...readConfig(), time };
    let outCanvas;
    if (width > 1260) {
      const res = await renderer.renderTiled060(cfg, width, height, {
        version,
        ending: currentEnding(),
        tileSize: 1664,
        onProgress,
      });
      outCanvas = res.canvas;
    } else {
      render({ scale: width / W, overrides: { time }, moving: false, version, ending: currentEnding() });
      outCanvas = canvas;
    }
    let pngBlob;
    try {
      pngBlob = await blobOf(outCanvas);
    } finally {
      if (outCanvas !== canvas) {
        outCanvas.width = 0;
        outCanvas.height = 0;
      }
    }
    const bytes = new Uint8Array(await pngBlob.arrayBuffer());
    return new Blob([injectPngMetadata(bytes, ppi)], { type: 'image/png' });
  }

  async function exportArt() {
    if (exporting) return;
    exporting = true;
    stopPlayback({ renderFull: false });
    const dlg = $('export-dialog');
    const lockIds = ['download', 'export-scope', 'export-size', 'export-variant', 'download-reproduction'];
    for (const id of lockIds) $(id).disabled = true;
    dlg.querySelector('.dialog-close').disabled = true;

    const status = $('export-status');
    try {
      await originPending;
      const [width, height, ppi] = SIZE[$('export-size').value];
      const isCollection = $('export-scope').value === 'collection';
      const version = currentPrintVersion();
      const cfg = readConfig();
      const variantTag = version === '060-surface-finish-printsafe-v1' ? 'printsafe' : 'default';

      if (isCollection) {
        const files = [];
        for (let i = 0; i < 6; i++) {
          status.textContent = `Rendering ${i + 1} of 6: ${CHAPTERS[i]}…`;
          await nextFrame();
          const png = await makePng(width, height, ppi, moments[i], version, (ti, total) => {
            status.textContent = `Rendering ${i + 1}/6 (${CHAPTERS[i]}) · tile ${ti + 1}/${total}…`;
          });
          files.push({
            name: `${String(i + 1).padStart(2, '0')}-${CHAPTERS[i].toLowerCase()}.png`,
            bytes: new Uint8Array(await png.arrayBuffer()),
          });
        }
        const reproduction = await serialize(cfg, moments, genesis, version);
        files.push({
          name: 'reproduction-settings.json',
          bytes: new TextEncoder().encode(JSON.stringify(reproduction, null, 2)),
        });
        status.textContent = 'Packaging six prints…';
        await nextFrame();
        downloadBlob(zipFiles(files), `O_seed-${cfg.seed}-${variantTag}_six-prints_${$('export-size').value}.zip`);
        status.textContent = 'Six prints and settings saved.';
      } else {
      status.textContent = 'Rendering 065 print…';
        await nextFrame();
        const png = await makePng(width, height, ppi, cfg.time, version, (ti, total) => {
          status.textContent = `Rendering 065 print · tile ${ti + 1}/${total}…`;
        });
        const id = await artworkId(genesis, { ...cfg, study: 'C' }, printRenderIdentity(version, currentEnding()));
        downloadBlob(png, `O_${id.slice(0, 12)}_seed-${cfg.seed}-${variantTag}_t-${cfg.time}_${width}x${height}.png`);
        status.textContent = `Saved ${width} × ${height} PNG (${version}).`;
      }
      announce(status.textContent);
    } catch (error) {
      status.textContent = `Export failed: ${error.message}`;
      announce(status.textContent);
    } finally {
      render({ moving: false });
      exporting = false;
      for (const id of lockIds) $(id).disabled = false;
      dlg.querySelector('.dialog-close').disabled = false;
    }
  }

  function renderSaved() {
    const list = $('saved-list');
    list.replaceChildren();
    const items = readStored(STORAGE_KEY);
    if (!items.length) {
      list.textContent = 'No universes saved in this browser.';
      return;
    }
    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'saved-item';
      const name = document.createElement('span');
      name.textContent = item.name;
      const open = document.createElement('button');
      open.type = 'button';
      open.textContent = 'Open';
      open.addEventListener('click', async () => {
        try {
          await restore(item, `Opened ${item.name}`);
          $('save-dialog').close();
        } catch (err) {
          $('save-status').textContent = err.message;
          announce(err.message);
        }
      });
      const rename = document.createElement('button');
      rename.type = 'button';
      rename.textContent = 'Rename';
      rename.addEventListener('click', () => {
        const next = prompt('Name this universe', item.name);
        if (next === null || !next.trim()) return;
        item.name = next.trim().slice(0, 80);
        if (writeStored(STORAGE_KEY, items)) renderSaved();
        else announce('Browser storage is unavailable or full.');
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Delete';
      remove.addEventListener('click', () => {
        if (!confirm(`Delete ${item.name} from this browser?`)) return;
        if (writeStored(STORAGE_KEY, items.filter(s => s.id !== item.id))) renderSaved();
        else announce('Browser storage is unavailable or full.');
      });
      row.append(name, open, rename, remove);
      list.append(row);
    }
  }

  function syncReducedMotionUI() {
    const reduced = reducedMotionQuery.matches;
    $('reduced-motion-note').hidden = !reduced;
    if (!playing) {
      $('play').textContent = reduced ? 'Next stage' : 'Play';
      $('play').setAttribute('aria-label', reduced ? 'Step to next stage' : 'Play timeline');
    }
  }
  reducedMotionQuery.addEventListener('change', syncReducedMotionUI);
  syncReducedMotionUI();

  for (const id of CONFIG_IDS) {
    const el = $(id);
    if (id === 'time') {
      el.addEventListener('pointerdown', () => { scrubbing = true; stopPlayback({ renderFull: false }); });
      el.addEventListener('pointerup', () => { scrubbing = false; scheduleFullSettle(); });
      el.addEventListener('change', () => { scrubbing = false; render({ moving: false }); scheduleUrl(); });
    }
    el.addEventListener('input', () => {
      syncRange(id);
      if (id !== 'time') $('preset').value = '';
      if (id === 'time') {
        $('timeValue').textContent = formatTime(el.value);
        queueRender(true);
        scheduleFullSettle();
        return;
      }
      if (CONTROL_NAMES.includes(id)) $(`${id}Value`).textContent = Number(el.value).toFixed(2);
      if (id === 'seed' && Number(el.value) >= 1 && Number(el.value) <= 999999) {
        void beginManualOrigin();
      }
      queueRender(false);
    });
  }

  $('nothing-ending').addEventListener('change', () => {
    render({ moving: false });
    scheduleUrl();
    announce(`Switched Nothing ending to ${NOTHING_ENDINGS[currentEnding()].label}.`);
  });

  $('preset').addEventListener('change', e => {
    const key = e.target.value;
    if (!PRESETS[key]) return;
    applyConfig({ ...DEFAULTS, ...PRESETS[key] }, STAGE_MOMENTS, `Loaded ${e.target.selectedOptions[0].textContent}`);
    void beginManualOrigin();
  });

  $('seed-rand').addEventListener('click', () => {
    let next = Number($('seed').value);
    while (next === Number($('seed').value)) next = randomInt(999999) + 1;
    $('seed').value = String(next);
    $('composition').value = 'auto';
    $('harmony').value = 'auto';
    $('preset').value = '';
    void beginManualOrigin();
    queueRender(false);
    announce(`Created seeded universe ${next}.`);
  });

  $('reset').addEventListener('click', () => {
    $('preset').value = 'seed-150';
    $('nothing-ending').value = DEFAULT_ENDING;
    applyConfig(DEFAULTS, STAGE_MOMENTS, 'Reset to Seed 150 at Everything (0.52).');
    void beginManualOrigin();
  });

  $('genesis-mode').addEventListener('change', () => showGenesisMethod());
  $('capture-moment').addEventListener('click', async () => {
    const timestamp = new Date().toISOString();
    const btn = $('capture-moment');
    btn.disabled = true;
    try {
      const record = await momentGenesis(timestamp, DEFAULTS, RENDERER_VERSION_065);
      ++genesisRevision;
      applyConfig({ ...record.initialConfig, time: DEFAULT_TIME }, STAGE_MOMENTS);
      $('preset').value = '';
      assignOrigin(record);
      announce(`Captured a Moment universe at ${timestamp}.`);
    } catch (err) {
      announce(`Could not capture this moment: ${err.message}`);
    } finally {
      btn.disabled = false;
    }
  });

  $('discover-daily').addEventListener('click', async () => {
    const date = new Date().toISOString().slice(0, 10);
    const btn = $('discover-daily');
    btn.disabled = true;
    try {
      const record = await dailyGenesis(date, DEFAULTS, RENDERER_VERSION_065);
      ++genesisRevision;
      applyConfig({ ...record.initialConfig, time: DEFAULT_TIME }, STAGE_MOMENTS);
      $('preset').value = '';
      assignOrigin(record);
      announce(`Discovered the shared UTC universe for ${date}.`);
    } catch (err) {
      announce(`Could not discover this Daily universe: ${err.message}`);
    } finally {
      btn.disabled = false;
    }
  });

  $('origin-open').addEventListener('click', async () => {
    await refreshOrigin();
    $('origin-copy-status').textContent = '';
    $('origin-dialog').showModal();
  });
  $('origin-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('origin-json').textContent);
      $('origin-copy-status').textContent = 'Complete reproduction data copied.';
    } catch {
      $('origin-copy-status').textContent = 'Copy unavailable here. Select the complete reproduction data below.';
    }
  });

  $('play').addEventListener('click', () => {
    if (reducedMotionQuery.matches) {
      const next = nextStageMoment(Number($('time').value), moments);
      seek(next);
      return;
    }
    if (playing) {
      stopPlayback({ renderFull: true });
      scheduleUrl();
      return;
    }
    if (Number($('time').value) >= 0.999) {
      seek(0, { announceMove: false });
    }
    playing = true;
    lastFrameTs = 0;
    $('play').textContent = 'Pause';
    $('play').setAttribute('aria-label', 'Pause timeline');
    rafId = requestAnimationFrame(tick);
  });

  $('restart').addEventListener('click', () => {
    stopPlayback({ renderFull: false });
    seek(0);
    if (!reducedMotionQuery.matches) {
      playing = true;
      lastFrameTs = 0;
      $('play').textContent = 'Pause';
      $('play').setAttribute('aria-label', 'Pause timeline');
      rafId = requestAnimationFrame(tick);
    }
  });

  $('return-everything').addEventListener('click', () => {
    stopPlayback({ renderFull: false });
    seek(DEFAULT_TIME);
  });

  document.querySelectorAll('.chapter-shortcut').forEach(btn =>
    btn.addEventListener('click', () => seek(moments[Number(btn.dataset.chapter)]))
  );

  modeButtons.view.addEventListener('click', () => showMode('view'));
  modeButtons.create.addEventListener('click', () => {
    if (document.body.dataset.mode !== 'create') showMode('create');
    controls.scrollIntoView({ block: 'nearest' });
    $('create-title').setAttribute('tabindex', '-1');
    $('create-title').focus({ preventScroll: true });
  });
  modeButtons.collection.addEventListener('click', () => showMode('collection', 'edition'));
  $('edition-tab').addEventListener('click', () => showMode('collection', 'edition'));
  $('collection-tab').addEventListener('click', () => showMode('collection', 'moments'));
  $('single-tab').addEventListener('click', () => showMode('view'));
  $('collection-print').addEventListener('click', () => $('export-open').click());
  $('create-done').addEventListener('click', () => {
    showMode('view');
    modeButtons.view.focus();
  });

  $('overview-mode').addEventListener('click', () => setCollectionLayout('overview'));
  $('detail-mode').addEventListener('click', () => setCollectionLayout('detail'));
  $('moments-reset').addEventListener('click', () => {
    moments = [...STAGE_MOMENTS];
    buildChapters();
    void updateThumbnails();
    scheduleUrl();
    announce('Restored the six selected moments.');
  });

  const artFrame = qs('.artwrap');
  function updateDetailFocus() {
    $('fit').hidden = $('detail').getAttribute('aria-pressed') === 'false';
    if ($('fit').hidden) {
      for (const attr of ['tabindex', 'role', 'aria-label']) artFrame.removeAttribute(attr);
    } else {
      artFrame.tabIndex = 0;
      artFrame.setAttribute('role', 'region');
      artFrame.setAttribute('aria-label', 'Scrollable artwork detail');
    }
  }
  $('detail').addEventListener('click', () => {
    const next = $('detail').getAttribute('aria-pressed') !== 'true';
    $('detail').setAttribute('aria-pressed', String(next));
    artFrame.classList.toggle('inspect', next);
    updateDetailFocus();
    render({ moving: false });
  });
  $('fit').addEventListener('click', () => {
    $('detail').setAttribute('aria-pressed', 'false');
    artFrame.classList.remove('inspect');
    updateDetailFocus();
    render({ moving: false });
    $('detail').focus();
  });

  $('about-open').addEventListener('click', () => $('about-dialog').showModal());
  $('save-open').addEventListener('click', () => {
    renderSaved();
    $('save-status').textContent = '';
    $('save-dialog').showModal();
  });
  $('save-form').addEventListener('submit', async e => {
    e.preventDefault();
    await originPending;
    const items = readStored(STORAGE_KEY);
    const name = $('save-name').value.trim().slice(0, 80) || 'Untitled universe';
    items.push({ id: crypto.randomUUID(), name, ...(await serialize(readConfig(), moments, genesis)) });
    if (writeStored(STORAGE_KEY, items)) {
      renderSaved();
      $('save-status').textContent = `Saved ${name} in this browser.`;
      announce($('save-status').textContent);
    } else {
      $('save-status').textContent = 'Browser storage is unavailable or full. Download settings JSON instead.';
      announce($('save-status').textContent);
    }
  });
  document.querySelectorAll('[data-close]').forEach(btn =>
    btn.addEventListener('click', () => $(btn.dataset.close).close())
  );

  $('settings-export').addEventListener('click', async () => {
    await originPending;
    const data = await serialize(readConfig(), moments, genesis);
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `O_seed-${$('seed').value}_065_settings.json`);
  });
  $('settings-import').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      await restore(data, 'Imported settings.');
      $('preset').value = '';
      $('save-dialog').close();
    } catch (err) {
      $('save-status').textContent = `Could not import settings: ${err.message}`;
      announce($('save-status').textContent);
    }
    e.target.value = '';
  });

  $('export-open').addEventListener('click', () => {
    $('export-scope').value = activeView === 'collection' ? 'collection' : 'single';
    openExport();
  });
  $('export-size').addEventListener('change', updateExportInfo);
  $('export-scope').addEventListener('change', updateExportInfo);
  $('export-variant').addEventListener('change', updateExportInfo);
  $('download').addEventListener('click', exportArt);
  $('export-dialog').addEventListener('cancel', e => {
    if (exporting) e.preventDefault();
  });
  $('download-reproduction').addEventListener('click', async () => {
    await originPending;
    const data = await serialize(readConfig(), moments, genesis, currentPrintVersion());
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `O_${data.artworkId.slice(0, 12)}_reproduction.json`);
    $('export-status').textContent = 'Reproduction record saved.';
  });

  $('present').addEventListener('click', () => {
    viewBeforePresent = activeView;
    scene.hidden = false;
    setView('single');
    document.body.classList.add('presenting');
    $('exit-present').hidden = false;
    $('exit-present').focus();
  });
  $('exit-present').addEventListener('click', () => {
    document.body.classList.remove('presenting');
    $('exit-present').hidden = true;
    scene.hidden = document.body.dataset.mode === 'collection';
    setView(viewBeforePresent);
    $('present').focus();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('presenting')) {
      $('exit-present').click();
    }
  });

  const groupButtons = [...document.querySelectorAll('.control-nav button')];
  let activeGroup = 'universe-heading';
  function showControlGroup(target = activeGroup) {
    activeGroup = target;
    groupButtons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.target === target)));
    document.querySelectorAll('.control-group').forEach(group => {
      group.hidden = group.getAttribute('aria-labelledby') !== target;
    });
    $('control-body').scrollTop = 0;
  }
  groupButtons.forEach(btn => btn.addEventListener('click', () => showControlGroup(btn.dataset.target)));
  showControlGroup();

  function urlConfig() {
    if (![...urlParams.keys()].some(k => CONFIG_IDS.includes(k) || k === 'ending')) return null;
    const raw = { ...DEFAULTS };
    for (const id of CONFIG_IDS) {
      if (urlParams.has(id)) raw[id] = urlParams.get(id);
    }
    const endingParam = urlParams.get('ending');
    if (endingParam === 'ground' || endingParam === 'A') raw.nothingEnding = '062-nothing-ground-v1';
    else if (endingParam === 'lastlight' || endingParam === 'B') raw.nothingEnding = '062-nothing-lastlight-v1';
    else if (endingParam && Object.hasOwn(NOTHING_ENDINGS, endingParam)) raw.nothingEnding = endingParam;
    const marks = urlParams.has('moments') ? urlParams.get('moments').split(',') : [...STAGE_MOMENTS];
    return { config: raw, nothingEnding: raw.nothingEnding, moments: marks, genesis: urlParams.has('g') ? JSON.parse(urlParams.get('g')) : null };
  }

  try {
    await renderer.whenReady(DEFAULT_VERSION, DEFAULT_ENDING);
    const fromUrl = urlConfig();
    if (fromUrl) {
      await restore(fromUrl);
      clearTimeout(firstFrameTimer);
      $('preset').value = '';
    } else {
      applyConfig(DEFAULTS, STAGE_MOMENTS);
      clearTimeout(firstFrameTimer);
      await beginManualOrigin();
      $('preset').value = 'seed-150';
    }
  } catch (err) {
    clearTimeout(firstFrameTimer);
    triggerFallback('First frame render failed', err);
    return;
  }

  if (fallbackTriggered) return;
  clearTimeout(firstFrameTimer);
  ready = true;
  $('art-loading').hidden = true;
  for (const btn of [...Object.values(modeButtons), $('export-open'), $('present')]) {
    btn.disabled = false;
  }
  if (location.hash === '#collection') {
    showMode('collection');
  } else {
    document.body.dataset.mode = 'view';
    controls.hidden = true;
    scene.hidden = false;
    viewTools.hidden = false;
    timeline.hidden = false;
    collectionBar.hidden = true;
  }
  // Pre-compile motion shaders in the background so pressing Play or scrubbing never freezes.
  renderer.warmMotionInBackground(currentEnding());

  window.press065 = {
    getConfig: readConfig,
    getMoments: () => [...moments],
    getGenesis: () => structuredClone(genesis),
    getEnding: currentEnding,
    setEnding: id => {
      if (!Object.hasOwn(NOTHING_ENDINGS, id)) throw new Error(`Unknown ending: ${id}`);
      $('nothing-ending').value = id;
      render({ moving: false });
      scheduleUrl();
    },
    applyConfig,
    restore,
    seek,
    setView,
    showMode,
    stopPlayback,
    render,
    renderTiled060: (w, h, opts) => renderer.renderTiled060(readConfig(), w, h, { ending: currentEnding(), ...opts }),
    renderer,
  };
  window.press064 = window.press065;
  window.press063 = window.press065;
  window.press062 = window.press065;
  window.press061 = window.press065;
  window.press41 = window.press065;
  window.studyRender = opts => render(opts);
}

void bootPress065();
