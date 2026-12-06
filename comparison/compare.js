import { manualGenesis, momentGenesis, dailyGenesis } from '../experiments/041/genesis.js';
import archived from '../experiments/041/settings.json' with { type: 'json' };
import { hybrid, sharedKeys } from './versions.js';
import { readJson, previewVersion } from './records.js';

const $ = id => document.getElementById(id);
const original = $('original-frame');
const descent = $('descent-frame');
const status = $('comparison-status');
const controls = $('comparison-controls');
const sync = $('sync');
const canvas = frame => frame.contentDocument.getElementById('art');
const api = frame => frame.contentWindow.press41;
const originalVersion = () => $('original-renderer').value === 'hybrid' ? '047-v1' : '046';
const presets = await readJson('./archive/presets.json');

async function ready(frame) {
  for (let attempt = 0; attempt < 300; attempt++) {
    if (api(frame)) return;
    if (frame.contentDocument.body?.classList.contains('renderer-unavailable')) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(frame.title + ' could not start. WebGL2 is required.');
}

async function open(frame, record) {
  const isDescent = frame === descent;
  const config = { ...record.config };
  for (const key of Object.keys(hybrid)) delete config[key];
  delete config.study;
  if (isDescent || originalVersion() === '047-v1') delete config.openingFrame;
  if (isDescent) Object.assign(config, { study: 'C', time: 0.52 });
  else if (originalVersion() === '047-v1') Object.assign(config, hybrid);
  await api(frame).restore({
    config, genesis: record.genesis, moments: record.moments,
    rendererVersion: isDescent ? previewVersion : originalVersion(),
  });
}

async function openBoth(record) {
  await open(original, record);
  await open(descent, record);
}

function updateLinks() {
  for (const [frame, id] of [[original, 'open-original'], [descent, 'open-descent']]) {
    const url = new URL('./press.html', location.href);
    const press = api(frame);
    if (frame === descent) url.searchParams.set('renderer', 'descent');
    if (frame === original && originalVersion() === '047-v1') url.searchParams.set('renderer', 'hybrid');
    for (const [key, value] of Object.entries(press.getConfig())) url.searchParams.set(key, value);
    url.searchParams.set('moments', press.getMoments().join(','));
    url.searchParams.set('g', JSON.stringify(press.getGenesis()));
    $(id).href = url;
  }
}

function setStatus() {
  const left = api(original).getConfig(), right = api(descent).getConfig();
  status.textContent = sync.checked
    ? 'Seed ' + left.seed + ' · ' + api(original).getGenesis().mode + ' · Everything, t = 0.52'
    : 'Seeds ' + left.seed + ' and ' + right.seed + ' · Infinite Descent holds at t = 0.52';
}

function displayInputs() {
  const host = $('comparison-inputs');
  host.replaceChildren();
  for (const frame of sync.checked ? [original] : [original, descent]) {
    const config = api(frame).getConfig();
    const form = document.createElement('div');
    form.className = 'comparison-nav';
    form.setAttribute('role', 'group');
    form.setAttribute('aria-label', sync.checked ? 'Both artworks' : frame.title);
    const heading = document.createElement('strong');
    heading.textContent = sync.checked ? 'Both artworks' : frame.title;
    form.append(heading);
    const seed = document.createElement('input');
    Object.assign(seed, { type: 'number', min: '1', max: '999999', step: '1', value: config.seed, required: true });
    const label = (name, input) => {
      const element = document.createElement('label');
      element.append(name + ' ', input);
      return element;
    };
    const select = document.createElement('select');
    for (const mode of ['Manual', 'Moment', 'Daily']) select.append(new Option(mode, mode));
    select.value = api(frame).getGenesis().mode;
    const generate = async random => {
      if (!random && select.value === 'Manual' && !seed.reportValidity()) return;
      await guarded(async () => {
        const mode = random ? 'Manual' : select.value;
        const next = { ...archived.baseCfg, ...config, time: sync.checked ? 0.52 : config.time };
        delete next.openingFrame;
        delete next.study;
        for (const key of Object.keys(hybrid)) delete next[key];
        const now = new Date().toISOString();
        let genesis;
        if (mode === 'Moment') genesis = await momentGenesis(now, next);
        else if (mode === 'Daily') genesis = await dailyGenesis(now.slice(0, 10), next);
        else {
          next.seed = random ? 1 + crypto.getRandomValues(new Uint32Array(1))[0] % 999999 : Number(seed.value);
          next.composition = 'auto';
          next.harmony = 'auto';
          genesis = await manualGenesis(next);
        }
        const record = { genesis, config: { ...next, ...genesis.initialConfig } };
        $('preset-select').value = '';
        if (sync.checked) await openBoth(record);
        else await open(frame, record);
      });
    };
    const button = (name, action) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = name;
      el.addEventListener('click', action);
      return el;
    };
    form.append(label('Seed', seed), label('Genesis', select),
      button('Apply origin', () => generate(false)), button('Random seed', () => generate(true)));
    if (!sync.checked && frame === original) {
      const time = document.createElement('input');
      Object.assign(time, { type: 'number', min: '0', max: '1', step: '0.01', value: config.time });
      time.addEventListener('change', () => guarded(async () => {
        if (time.reportValidity()) {
          api(frame).stopPlayback();
          api(frame).seek(Number(time.value));
        }
      }));
      form.append(label('Lifecycle time', time));
    }
    const settings = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Artwork parameters';
    settings.append(summary);
    for (const key of sharedKeys.filter(key => key !== 'density' || (!sync.checked && frame === original))) {
      const source = frame.contentDocument.getElementById(key);
      const input = source.cloneNode(true);
      input.removeAttribute('id');
      input.removeAttribute('aria-describedby');
      input.value = config[key];
      const caption = frame.contentDocument.querySelector('label[for="' + key + '"]').childNodes[0].textContent.trim();
      input.addEventListener('change', () => guarded(async () => {
        const current = await api(frame).getRecord();
        current.config[key] = input.tagName === 'SELECT' ? input.value : Number(input.value);
        $('preset-select').value = '';
        if (sync.checked) await openBoth(current);
        else await open(frame, current);
      }, false));
      settings.append(label(caption, input));
    }
    host.append(form, settings);
  }
}

async function guarded(action, refresh = true) {
  controls.disabled = true;
  try {
    await action();
    if (refresh) displayInputs();
    updateLinks();
    setStatus();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    controls.disabled = false;
  }
}

try {
  await Promise.all([ready(original), ready(descent)]);
  for (const preset of presets) {
    $('preset-select').append(new Option(preset.title + (preset.original ? ' · Original selection' : ''), preset.slug));
  }
  $('preset-select').addEventListener('change', () => guarded(async () => {
    const preset = presets.find(item => item.slug === $('preset-select').value);
    if (preset) {
      sync.checked = true;
      await openBoth(preset.record);
    }
  }));
  sync.addEventListener('change', () => guarded(async () => {
    if (sync.checked) {
      const record = await api(original).getRecord();
      record.config.time = 0.52;
      await openBoth(record);
    }
  }));
  $('everything').addEventListener('click', () => guarded(async () => {
    api(original).stopPlayback();
    api(original).seek(0.52);
  }));
  $('original-renderer').addEventListener('change', () => guarded(async () => {
    const record = await api(original).getRecord();
    await new Promise(resolve => {
      original.addEventListener('load', resolve, { once: true });
      original.src = './press.html?embed=1&renderer=' + $('original-renderer').value;
    });
    await ready(original);
    await open(original, record);
  }));
  $('export-pair').addEventListener('click', () => guarded(async () => {
    const left = canvas(original), right = canvas(descent);
    const output = document.createElement('canvas');
    output.width = left.width * 2;
    output.height = left.height;
    const context = output.getContext('2d', { alpha: false });
    context.drawImage(left, 0, 0);
    context.drawImage(right, left.width, 0, left.width, left.height);
    const png = await new Promise(resolve => output.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('Could not encode the comparison image.');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(png);
    link.download = 'O_comparison_' + api(original).getConfig().seed + '-' + api(descent).getConfig().seed + '.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }));
  const initial = presets.find(preset => preset.slug === new URLSearchParams(location.search).get('preset'));
  if (initial) {
    $('preset-select').value = initial.slug;
    await openBoth(initial.record);
  } else await openBoth(await api(original).getRecord());
  displayInputs();
  updateLinks();
  setStatus();
  controls.disabled = false;
} catch (error) {
  status.textContent = error.message;
}
