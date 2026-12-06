// Interface for the 041 Genesis candidate. The approved 039 art rules remain fixed.
import { manualGenesis, momentGenesis, dailyGenesis, verifyOrigin, canonical, sha256, RENDERER_VERSION } from '../experiments/041/genesis.js';
import { version as VERSION, isDescent, isHybrid, hybrid, route } from './versions.js';
import { archiveMaster, printRecord, recordId, printVersion } from './records.js';
import { attachPrintProfile } from './png.js';
import { FIXED_OPENING_FRAME } from './framing.js';
const $ = (selector) => document.querySelector(selector);
const CONTROL_NAMES = ['regionScale','dominance','richness','density','diversity','markScale','depth','attraction','distortion','turbulence','destruction','memory'];
const CHAPTERS = ['Existence','Desire','Attraction','Everything','Consumption','Nothing'];
const ROMAN = ['I','II','III','IV','V','VI'];
const DEFAULT_MOMENTS = [0,0.14,0.22,0.52,0.81,1];
const SIZE = {
  review: [420,594,0],
  high: [1260,1782,0],
  a4: [2480,3508,300],
  a2: [4961,7016,300],
};
const PRESETS = {
  'collection-a': { seed:4, composition:'asymmetric', harmony:'vermilion-cobalt' },
  'diagonal-1': { seed:1, composition:'auto', harmony:'auto' },
  'nested-6': { seed:6, composition:'auto', harmony:'auto' },
  'strata-14': { seed:14, composition:'auto', harmony:'auto' },
  'currents-23': { seed:23, composition:'auto', harmony:'auto' },
};
const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
const blobOf = canvas => new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png'));
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function randomInt(max) {
  const random = crypto.getRandomValues(new Uint32Array(1))[0];
  return random % max;
}
function announce(text) { $('#live-status').textContent = text; }
function formatTime(value) { return Number(value).toFixed(2); }
function clamp(value,min,max) { return Math.max(min,Math.min(max,value)); }
function syncRange(id) {
  const input = $('#'+id);
  if (input.type !== 'range') return;
  const progress = (Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min))*100;
  input.style.setProperty('--progress',progress.toFixed(2)+'%');
}
function validConfig(raw, defaults) {
  const cfg = {};
  for (const id of ['seed','time','composition','harmony',...CONTROL_NAMES]) {
    const input = $('#'+id);
    const value = raw[id] === undefined ? defaults[id] : raw[id];
    if (input.tagName === 'SELECT') {
      if (![...input.options].some(option => option.value === value)) throw new Error('Invalid '+id+' setting');
      cfg[id] = value;
    } else {
      const number = Number(value);
      if (!Number.isFinite(number)) throw new Error('Invalid '+id+' setting');
      cfg[id] = id === 'seed' ? clamp(Math.floor(number),1,999999) : clamp(number,Number(input.min),Number(input.max));
    }
  }
  if (raw.openingFrame !== undefined) {
    if (!$('#art').hasAttribute('data-fixed-opening') || raw.openingFrame !== FIXED_OPENING_FRAME) {
      throw new Error('This Press does not support that opening frame.');
    }
    cfg.openingFrame = raw.openingFrame;
  }
  if (isDescent) return { ...cfg, time: 0.52, study: 'C' };
  return isHybrid ? { ...cfg, ...hybrid } : cfg;
}
function originConfig({ openingFrame, study, spiral, spiralStrength, spiralVoid, spiralPull, spiralDepth, ...config }) {
  return config;
}
function validMoments(raw) {
  if (!Array.isArray(raw) || raw.length !== 6) throw new Error('Six print moments are required');
  const values = raw.map(Number);
  if (values.some(n => !Number.isFinite(n) || n < 0 || n > 1)) throw new Error('Print moments must be from 0 to 1');
  if (values.some((n,i) => i > 0 && n < values[i-1])) throw new Error('Print moments must stay in narrative order');
  return values;
}
async function serialize(cfg, moments, genesis, version) {
  const [artwork, collection, ...prints] = await Promise.all([
    recordId(genesis, cfg, version), sha256(canonical({ originId: genesis.originId, rendererVersion: version, artisticSettings: Object.fromEntries(Object.entries(cfg).filter(([key]) => key !== 'time')), moments })),
    ...(!isDescent ? moments.map(time => recordId(genesis, {...cfg, time}, version)) : []),
  ]);
  return { rendererVersion:version, config:cfg, moments:[...moments], genesis,
    artworkId:artwork, collectionId:collection, printArtworkIds:prints };
}
function readStored(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function writeStored(key, items) {
  try { localStorage.setItem(key,JSON.stringify(items)); return true; }
  catch { return false; }
}
function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let k=0;k<8;k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ -1) >>> 0;
}
function zipFiles(files) {
  const encoder = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const bytes = file.bytes;
    const checksum = crc32(bytes);
    const local = new Uint8Array(30+name.length);
    const a = new DataView(local.buffer);
    a.setUint32(0,0x04034b50,true); a.setUint16(4,20,true);
    a.setUint32(14,checksum,true); a.setUint32(18,bytes.length,true); a.setUint32(22,bytes.length,true);
    a.setUint16(26,name.length,true); local.set(name,30);
    parts.push(local,bytes);
    const entry = new Uint8Array(46+name.length);
    const b = new DataView(entry.buffer);
    b.setUint32(0,0x02014b50,true); b.setUint16(4,20,true); b.setUint16(6,20,true);
    b.setUint32(16,checksum,true); b.setUint32(20,bytes.length,true); b.setUint32(24,bytes.length,true);
    b.setUint16(28,name.length,true); b.setUint32(42,offset,true); entry.set(name,46);
    central.push(entry);
    offset += local.length+bytes.length;
  }
  const centralSize = central.reduce((sum,entry)=>sum+entry.length,0);
  const end = new Uint8Array(22);
  const view = new DataView(end.buffer);
  view.setUint32(0,0x06054b50,true); view.setUint16(8,files.length,true); view.setUint16(10,files.length,true);
  view.setUint32(12,centralSize,true); view.setUint32(16,offset,true);
  return new Blob([...parts,...central,end],{type:'application/zip'});
}
export async function setupInterface({canvas,render,renderTiled,readConfig,injectPngPhys,defaults}) {
  const storageKey = `o-comparison-${VERSION}-collection`;
  const saveRecord = (config, moments, origin) => serialize(config, moments, origin, VERSION);
  let moments = [...DEFAULT_MOMENTS], activeView = 'single', viewBeforePresent = 'single', raf = 0, playing = false, lastFrame = 0;
  let renderFrame = 0, urlTimer = 0, thumbsJob = 0, exporting = false, editingPrint = -1;
  let genesis = null, genesisRevision = 0, identityRevision = 0, originPending = Promise.resolve();
  const configIds = ['seed','time','composition','harmony',...CONTROL_NAMES];
  const newFrame = canvas.hasAttribute('data-fixed-opening') ? { openingFrame: FIXED_OPENING_FRAME } : {};
  const getConfig = () => {
    const cfg = readConfig();
    delete cfg.materialStudy; delete cfg.monochrome;
    return cfg;
  };
  function showGenesisMethod(mode = $('#genesis-mode').value) {
    for (const choice of ['Manual','Moment','Daily']) $('#genesis-'+choice.toLowerCase()).hidden = choice !== mode;
  }
  async function refreshOrigin() {
    if (!genesis) return;
    const revision = ++identityRevision, record = genesis;
    const data = await saveRecord(getConfig(), moments, record);
    if (revision !== identityRevision || record !== genesis) return;
    const origin = record.timestampUtc || record.dateUtc || (record.legacy ? 'Legacy seed; time unavailable' : 'Numerical seed');
    const moon = record.astronomy ? ` · Moon about ${Math.round(record.astronomy.illumination*100)}% illuminated` : '';
    $('#genesis-current').textContent = `Current origin: ${record.mode} · ${origin} · ${record.originId.slice(0,12)}${moon}`;
    const entries = [
      ['Origin ID',record.originId], ['Genesis mode',record.mode], ['Captured UTC',origin],
      ['Lunar record',record.astronomy ? `Approximate phase ${record.astronomy.phase.toFixed(3)} · about ${Math.round(record.astronomy.illumination*100)}% illuminated` : 'Unavailable'],
      ['Numerical seed',String(record.derivedSeed)], ['Renderer',VERSION],
      ['Artwork ID',data.artworkId], ['Collection ID',data.collectionId],
    ];
    const list = $('#origin-summary'); list.replaceChildren();
    for (const [name,value] of entries) {
      const term=document.createElement('dt'), detail=document.createElement('dd');
      term.textContent=name; detail.textContent=value; list.append(term,detail);
    }
    $('#origin-json').textContent=JSON.stringify(data,null,2);
  }
  function assignOrigin(record) {
    genesis = record;
    $('#genesis-mode').value=record.mode;
    showGenesisMethod(record.mode);
    void refreshOrigin();
    scheduleUrl();
  }
  function beginManualOrigin(legacy = false) {
    const revision = ++genesisRevision;
    originPending = manualGenesis(originConfig(getConfig()),{legacy}).then(record => {
      if (revision === genesisRevision) assignOrigin(record);
    });
    return originPending;
  }
  async function restore(data, message = '') {
    if (data.rendererVersion !== VERSION && !(isDescent && data.rendererVersion === printVersion)) {
      const archive = data.rendererVersion === RENDERER_VERSION ? ' Open it in the archived 045 Press.' : '';
      throw new Error('This universe uses renderer '+data.rendererVersion+'.'+archive);
    }
    const cfg = validConfig(data.config || data,defaults);
    if (isDescent && (data.config?.time !== 0.52 || data.config?.study !== 'C')) {
      throw new Error('Infinite Descent requires study C at Everything.');
    }
    if (isHybrid && Object.entries(hybrid).some(([key, value]) => data.config?.[key] !== value)) {
      throw new Error('This Press opens the archived balanced Hybrid settings.');
    }
    const selected = validMoments(data.moments || DEFAULT_MOMENTS);
    const record = data.genesis || await manualGenesis(originConfig(cfg),{legacy:true});
    if (!await verifyOrigin(record) || record.derivedSeed !== cfg.seed) throw new Error('Origin record does not match these settings');
    ++genesisRevision;
    applyConfig(cfg,selected,message);
    assignOrigin(record);
  }
  function stopPlayback() {
    playing = false; lastFrame = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = 0; $('#play').textContent = 'Play'; $('#play').setAttribute('aria-label','Play timeline');
  }
  function applyConfig(raw, newMoments = moments, message = '') {
    stopPlayback();
    const cfg = validConfig(raw,defaults);
    for (const id of configIds) { $('#'+id).value = String(cfg[id]); syncRange(id); }
    if (cfg.openingFrame) canvas.dataset.openingFrame = cfg.openingFrame;
    else delete canvas.dataset.openingFrame;
    moments = validMoments(newMoments);
    render();
    buildChapters();
    if (activeView === 'collection') updateThumbnails();
    scheduleUrl();
    if (message) announce(message);
  }
  function urlConfig() {
    const query = new URLSearchParams(location.search);
    if (![...query.keys()].some(key => configIds.includes(key))) return null;
    const raw = {...defaults};
    for (const id of configIds) if (query.has(id)) raw[id] = query.get(id);
    if (query.has('openingFrame')) raw.openingFrame = query.get('openingFrame');
    let marks = [...DEFAULT_MOMENTS];
    if (query.has('moments')) marks = query.get('moments').split(',');
    return { rendererVersion: VERSION, config: { ...raw, ...(isHybrid ? hybrid : {}), ...(isDescent ? {study:'C', time:0.52} : {}) }, moments:marks, genesis:query.has('g') ? JSON.parse(query.get('g')) : null };
  }
  function scheduleUrl() {
    clearTimeout(urlTimer);
    urlTimer = setTimeout(() => {
      const query = new URLSearchParams();
      for (const key of ['renderer', 'embed']) if (route.has(key)) query.set(key, route.get(key));
      const cfg = getConfig();
      for (const id of configIds) query.set(id,String(cfg[id]));
      if (cfg.openingFrame) query.set('openingFrame',cfg.openingFrame);
      query.set('moments',moments.join(','));
      if (genesis) query.set('g',JSON.stringify(genesis));
      history.replaceState(null,'',location.pathname+'?'+query.toString()+location.hash);
    },250);
    void refreshOrigin();
  }
  function buildChapters() {
    const wrap = $('#chapters');
    wrap.replaceChildren();
    moments.forEach((moment,index) => {
      const button = document.createElement('button');
      button.type = 'button';
      const numeral = document.createElement('span');
      numeral.textContent = ROMAN[index];
      const name = document.createElement('span');
      name.textContent = CHAPTERS[index];
      const value = document.createElement('span');
      value.textContent = formatTime(moment);
      button.append(numeral,' ',name,' ',value);
      button.title = CHAPTERS[index]+' at '+formatTime(moment);
      button.setAttribute('aria-label',ROMAN[index]+' '+CHAPTERS[index]+' '+formatTime(moment)+'; go to chapter');
      button.setAttribute('aria-current',String(Math.abs(Number($('#time').value)-moment) < 0.001));
      button.addEventListener('click',() => seek(moment));
      wrap.append(button);
    });
  }
  function seek(time) {
    $('#time').value = String(clamp(time,0,1));
    syncRange('time');
    render();
    buildChapters();
    scheduleUrl();
    announce('Moved to '+formatTime(time));
  }
  function queueRender() {
    if (renderFrame) return;
    renderFrame = requestAnimationFrame(() => {
      renderFrame = 0; render(); buildChapters(); scheduleUrl();
      if (activeView === 'collection') updateThumbnails();
    });
  }
  function tick(now) {
    if (!playing) return;
    const elapsed = lastFrame ? Math.min(200,now-lastFrame) : 0;
    lastFrame = now;
    const next = Math.min(1,Number($('#time').value)+elapsed/24000);
    $('#time').value = next.toFixed(3);
    syncRange('time');
    render(); buildChapters();
    if (next >= 1) { stopPlayback(); scheduleUrl(); announce('Nothing. The universe is exhausted.'); }
    else raf = requestAnimationFrame(tick);
  }
  function setView(view) {
    stopPlayback();
    activeView = view;
    $('#single-view').hidden = view !== 'single';
    $('#collection-view').hidden = view !== 'collection';
    $('#single-tab').classList.toggle('active',view === 'single');
    $('#collection-tab').classList.toggle('active',view === 'collection');
    $('#single-tab').setAttribute('aria-pressed',String(view === 'single'));
    $('#collection-tab').setAttribute('aria-pressed',String(view === 'collection'));
    document.body.classList.toggle('collection-mode',view === 'collection');
    if (view === 'collection') updateThumbnails();
    else render();
  }
  function setCollectionLayout(layout) {
    const collection = $('#collection-view');
    collection.classList.toggle('collection-overview',layout === 'overview');
    collection.classList.toggle('collection-detail',layout === 'detail');
    $('#overview-mode').setAttribute('aria-pressed',String(layout === 'overview'));
    $('#detail-mode').setAttribute('aria-pressed',String(layout === 'detail'));
    collection.scrollTop = 0;
  }
  function makeCards() {
    const grid = $('#collection-grid');
    grid.replaceChildren();
    moments.forEach((moment,index) => {
      const card = document.createElement('article');
      card.className = 'print-card';
      const image = document.createElement('img');
      image.alt = ROMAN[index]+' — '+CHAPTERS[index]+' artwork';
      image.dataset.print = String(index);
      const imageButton = document.createElement('button');
      imageButton.type = 'button'; imageButton.className = 'print-image-button';
      imageButton.setAttribute('aria-label','Inspect '+CHAPTERS[index]+' artwork');
      imageButton.append(image);
      imageButton.addEventListener('click',() => { setView('single'); seek(moments[index]); });
      const meta = document.createElement('div');
      meta.className = 'print-meta';
      const title = document.createElement('strong');
      title.textContent = ROMAN[index]+' — '+CHAPTERS[index];
      const value = document.createElement('span');
      value.textContent = formatTime(moment);
      meta.append(title,value);
      const time = document.createElement('label');
      time.className = 'print-time';
      time.textContent = 'Moment';
      const editor = document.createElement('details');
      editor.className = 'print-editor';
      editor.open = editingPrint === index;
      const summary = document.createElement('summary');
      summary.textContent = 'Adjust moment';
      editor.append(summary,time);
      editor.addEventListener('toggle',() => {
        if (editor.open) {
          editingPrint = index;
          document.querySelectorAll('.print-editor').forEach(other => { if (other !== editor) other.open = false; });
        } else if (editingPrint === index) editingPrint = -1;
      });
      const input = document.createElement('input');
      input.type = 'number'; input.min = '0'; input.max = '1'; input.step = '0.001'; input.value = String(moment);
      input.setAttribute('aria-label',CHAPTERS[index]+' print moment');
      time.append(input);
      input.addEventListener('change',() => {
        const n = Number(input.value);
        if (!Number.isFinite(n) || n < 0 || n > 1 || (index > 0 && n < moments[index-1]) || (index < 5 && n > moments[index+1])) {
          input.value = String(moments[index]); announce('Keep this moment between its neighbouring chapters.'); return;
        }
        moments[index] = n; value.textContent = formatTime(n);
        buildChapters(); scheduleUrl(); updateThumbnails();
      });
      const actions = document.createElement('div');
      actions.className = 'print-actions';
      const inspect = document.createElement('button'); inspect.type='button'; inspect.textContent='Inspect';
      inspect.addEventListener('click',() => { setView('single'); seek(moments[index]); });
      const exportOne = document.createElement('button'); exportOne.type='button'; exportOne.textContent='Export';
      exportOne.addEventListener('click',() => { seek(moments[index]); $('#export-scope').value='single'; openExport(); });
      actions.append(inspect,exportOne);
      card.append(imageButton,meta,actions,editor); grid.append(card);
    });
  }
  async function updateThumbnails() {
    const job = ++thumbsJob;
    makeCards();
    await nextFrame();
    for (let i=0;i<6;i++) {
      if (job !== thumbsJob || activeView !== 'collection') break;
      render(0.5,{time:moments[i]});
      const image = $('#collection-grid img[data-print="'+i+'"]');
      if (image) image.src = canvas.toDataURL('image/png');
      await nextFrame();
    }
    if (job === thumbsJob) render();
  }
  function openExport() {
    $('#export-status').textContent=''; updateExportInfo(); $('#export-dialog').showModal(); $('#download').focus();
  }
  function updateExportInfo() {
    const [width,height,ppi] = SIZE[$('#export-size').value];
    const collection = $('#export-scope').value === 'collection';
    const memory = Math.ceil(width*height*4/1048576);
    $('#export-info').textContent = width+' × '+height+' pixels'+(ppi ? ' · 300 PPI metadata' : ' · screen resolution')+
      ' · at least '+memory+' MB canvas memory'+(collection ? ' per print · six PNGs and settings in a ZIP' : '')+'.'+
      (collection && $('#export-size').value === 'a2' ? ' A2 needs substantial memory; if the ZIP fails, export moments individually from Detail & edit.' : ' PNG file size depends on the artwork.');
    $('#download').textContent = collection ? 'Download six-print ZIP' : 'Download PNG';
  }
  async function makePng(width,height,ppi,time) {
    if (isDescent && width === 4961) {
      const archived = await archiveMaster(getConfig(), genesis);
      if (archived) return archived;
    }
    const output = width > 1260 ? await renderTiled(width,height,1024,{time}) : (render(width/420,{time}),canvas);
    let png;
    try { png = await blobOf(output); }
    finally { if (output !== canvas) { output.width = 0; output.height = 0; } }
    if (!ppi) return png;
    const bytes = new Uint8Array(await png.arrayBuffer());
    const print = injectPngPhys(bytes,ppi);
    return isDescent ? attachPrintProfile(print) : new Blob([print],{type:'image/png'});
  }
  async function exportArt() {
    if (exporting) return;
    exporting = true; stopPlayback();
    $('#download').disabled = true;
    const status = $('#export-status');
    try {
      await originPending;
      const [width,height,ppi] = SIZE[$('#export-size').value];
      const collection = $('#export-scope').value === 'collection';
      const cfg = getConfig();
      if (collection) {
        const files = [];
        for (let i=0;i<6;i++) {
          status.textContent = 'Rendering '+(i+1)+' of 6: '+CHAPTERS[i]+'…';
          await nextFrame();
          const png = await makePng(width,height,ppi,moments[i]);
          files.push({name:String(i+1).padStart(2,'0')+'-'+CHAPTERS[i].toLowerCase()+'.png',bytes:new Uint8Array(await png.arrayBuffer())});
        }
        const reproduction = await saveRecord(cfg,moments,genesis);
        files.push({name:'reproduction-settings.json',bytes:new TextEncoder().encode(JSON.stringify(reproduction,null,2))});
        files.push({name:'origin-record.txt',bytes:new TextEncoder().encode(
          `O — Origin Record\nOrigin ID: ${genesis.originId}\nGenesis mode: ${genesis.mode}\nCaptured UTC: ${genesis.timestampUtc || genesis.dateUtc || 'Unavailable'}\nLunar phase: ${genesis.astronomy?.phase ?? 'Unavailable'}\nNumerical seed: ${genesis.derivedSeed}\nRenderer: ${VERSION}\nCollection ID: ${reproduction.collectionId}\n`)});
        status.textContent = 'Packaging six prints…';
        await nextFrame();
        downloadBlob(zipFiles(files),'O_seed-'+cfg.seed+'_six-prints_'+$('#export-size').value+'.zip');
        status.textContent = 'Six prints and settings saved.';
      } else {
        status.textContent = 'Rendering native artwork…';
        await nextFrame();
        const png = await makePng(width,height,ppi,cfg.time);
        const id = await recordId(genesis,cfg,isDescent && width === 4961 ? printVersion : VERSION);
        downloadBlob(png,'O_'+id.slice(0,12)+'_seed-'+cfg.seed+'_t-'+cfg.time+'_'+width+'x'+height+'.png');
        status.textContent = 'Saved '+width+' × '+height+' PNG.';
      }
      announce(status.textContent);
    } catch (error) {
      status.textContent = 'Export failed: '+error.message;
      announce(status.textContent);
    } finally {
      render(); exporting = false; $('#download').disabled = false;
    }
  }
  function renderSaved() {
    const list = $('#saved-list');
    list.replaceChildren();
    const items = readStored(storageKey);
    if (!items.length) { list.textContent = 'No universes saved in this browser.'; return; }
    for (const item of items) {
      const row = document.createElement('div'); row.className='saved-item';
      const name = document.createElement('span'); name.textContent=item.name;
      const open = document.createElement('button'); open.type='button'; open.textContent='Open';
      open.addEventListener('click',async () => {
        try {
          await restore(item,'Opened '+item.name); $('#save-dialog').close();
        } catch(error) { $('#save-status').textContent=error.message; announce(error.message); }
      });
      const rename = document.createElement('button'); rename.type='button'; rename.textContent='Rename';
      rename.addEventListener('click',() => {
        const next = prompt('Name this universe',item.name);
        if (next === null || !next.trim()) return;
        item.name=next.trim().slice(0,80);
        if (writeStored(storageKey, items)) renderSaved(); else announce('Browser storage is unavailable or full.');
      });
      const remove = document.createElement('button'); remove.type='button'; remove.textContent='Delete';
      remove.addEventListener('click',() => {
        if (!confirm('Delete '+item.name+' from this browser?')) return;
        if (writeStored(storageKey, items.filter(saved => saved.id !== item.id))) renderSaved();
        else announce('Browser storage is unavailable or full.');
      });
      row.append(name,open,rename,remove); list.append(row);
    }
  }
  async function saveCurrent(event) {
    event.preventDefault();
    await originPending;
    const items = readStored(storageKey);
    const name = $('#save-name').value.trim().slice(0,80) || 'Untitled universe';
    items.push({id:crypto.randomUUID(),name,createdAt:new Date().toISOString(),...await saveRecord(getConfig(),moments,genesis)});
    if (writeStored(storageKey, items)) { renderSaved(); $('#save-status').textContent='Saved '+name+' in this browser.'; announce($('#save-status').textContent); }
    else { $('#save-status').textContent='Browser storage is unavailable or full. Download settings JSON to keep this universe.'; announce($('#save-status').textContent); }
  }
  function setPreset(key) {
    if (!PRESETS[key]) return;
    applyConfig({...defaults,...PRESETS[key],...newFrame},DEFAULT_MOMENTS,'Loaded '+$('#preset').selectedOptions[0].textContent);
    void beginManualOrigin();
  }
  for (const id of configIds) {
    $('#'+id).addEventListener('input',() => {
      syncRange(id);
      if (id !== 'time') $('#preset').value='';
      if (id === 'time') buildChapters();
      if (CONTROL_NAMES.includes(id)) $('#'+id+'Value').textContent = Number($('#'+id).value).toFixed(2);
      if (id === 'time') $('#timeValue').textContent = formatTime($('#time').value);
      if (id === 'seed' && Number($('#seed').value) >= 1 && Number($('#seed').value) <= 999999) {
        Object.assign(canvas.dataset, newFrame);
        void beginManualOrigin();
      }
      queueRender();
    });
  }
  $('#preset').addEventListener('change',event => setPreset(event.target.value));
  $('#seed-rand').addEventListener('click',() => {
    let next = Number($('#seed').value);
    while (next === Number($('#seed').value)) next = randomInt(999999)+1;
    $('#seed').value=String(next); $('#composition').value='auto'; $('#harmony').value='auto'; $('#preset').value='';
    Object.assign(canvas.dataset, newFrame);
    void beginManualOrigin();
    queueRender(); announce('Created seeded universe '+next+'.');
  });
  $('#palette-rand').addEventListener('click',() => {
    const options = [...$('#harmony').options].map(x=>x.value).filter(x=>x && x !== 'auto' && x !== $('#harmony').value);
    $('#harmony').value=options[randomInt(options.length)]; $('#preset').value='';
    queueRender(); announce('Changed colour harmony.');
  });
  $('#composition-rand').addEventListener('click',() => {
    const options = [...$('#composition').options].map(x=>x.value).filter(x=>x !== 'auto' && x !== $('#composition').value);
    $('#composition').value=options[randomInt(options.length)]; $('#preset').value='';
    queueRender(); announce('Changed composition.');
  });
  $('#reset').addEventListener('click',() => { $('#preset').value='collection-a'; applyConfig(defaults,DEFAULT_MOMENTS,'Reset to Collection A.'); void beginManualOrigin(); });
  $('#genesis-mode').addEventListener('change',() => showGenesisMethod());
  $('#capture-moment').addEventListener('click',async () => {
    const timestamp = new Date().toISOString();
    const button=$('#capture-moment'); button.disabled=true;
    try {
      const record=await momentGenesis(timestamp,defaults);
      ++genesisRevision; applyConfig({...record.initialConfig,...newFrame},DEFAULT_MOMENTS);
      $('#preset').value=''; assignOrigin(record); announce('Captured a Moment universe at '+timestamp+'.');
    } catch(error) { announce('Could not capture this moment: '+error.message); }
    finally { button.disabled=false; }
  });
  $('#discover-daily').addEventListener('click',async () => {
    const date = new Date().toISOString().slice(0,10);
    const button=$('#discover-daily'); button.disabled=true;
    try {
      const record=await dailyGenesis(date,defaults);
      ++genesisRevision; applyConfig({...record.initialConfig,...newFrame},DEFAULT_MOMENTS);
      $('#preset').value=''; assignOrigin(record); announce('Discovered the shared UTC universe for '+date+'.');
    } catch(error) { announce('Could not discover this Daily universe: '+error.message); }
    finally { button.disabled=false; }
  });
  $('#origin-open').addEventListener('click',async () => { await refreshOrigin(); $('#origin-copy-status').textContent=''; $('#origin-dialog').showModal(); });
  $('#origin-copy').addEventListener('click',async () => {
    try { await navigator.clipboard.writeText($('#origin-json').textContent); $('#origin-copy-status').textContent='Complete reproduction data copied.'; }
    catch { $('#origin-copy-status').textContent='Copy unavailable here. Select the complete reproduction data below.'; }
  });
  $('#play').addEventListener('click',() => {
    if (playing) { stopPlayback(); scheduleUrl(); return; }
    if (Number($('#time').value) >= 1) seek(0);
    playing=true; lastFrame=0; $('#play').textContent='Pause'; $('#play').setAttribute('aria-label','Pause timeline');
    raf=requestAnimationFrame(tick);
  });
  $('#restart').addEventListener('click',() => { stopPlayback(); seek(0); });
  document.querySelectorAll('.chapter-shortcut').forEach(button => button.addEventListener('click',() => seek(moments[Number(button.dataset.chapter)])));
  $('#single-tab').addEventListener('click',() => setView('single'));
  $('#collection-tab').addEventListener('click',() => setView('collection'));
  $('#overview-mode').addEventListener('click',() => setCollectionLayout('overview'));
  $('#detail-mode').addEventListener('click',() => setCollectionLayout('detail'));
  $('#moments-reset').addEventListener('click',() => { moments=[...DEFAULT_MOMENTS]; buildChapters(); updateThumbnails(); scheduleUrl(); announce('Restored the six selected moments.'); });
  $('#fit').addEventListener('click',() => { $('#detail').setAttribute('aria-pressed','false'); $('.artwrap').classList.remove('inspect'); render(); });
  $('#detail').addEventListener('click',() => {
    const next = $('#detail').getAttribute('aria-pressed') !== 'true';
    $('#detail').setAttribute('aria-pressed',String(next));
    $('.artwrap').classList.toggle('inspect',next); render();
  });
  $('#about-open').addEventListener('click',() => $('#about-dialog').showModal());
  $('#save-open').addEventListener('click',() => { renderSaved(); $('#save-status').textContent=''; $('#save-dialog').showModal(); });
  $('#save-form').addEventListener('submit',saveCurrent);
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click',() => $('#'+button.dataset.close).close()));
  $('#settings-export').addEventListener('click',async () => { await originPending; downloadBlob(new Blob([JSON.stringify(await saveRecord(getConfig(),moments,genesis),null,2)],{type:'application/json'}),'O_seed-'+$('#seed').value+'_settings.json'); });
  $('#settings-import').addEventListener('change',async event => {
    const file=event.target.files[0]; if (!file) return;
    try {
      const data=JSON.parse(await file.text());
      await restore(data,'Imported settings.');
      $('#preset').value=''; $('#save-dialog').close();
    } catch(error) { $('#save-status').textContent='Could not import settings: '+error.message; announce($('#save-status').textContent); }
    event.target.value='';
  });
  $('#export-open').addEventListener('click',() => { $('#export-scope').value=activeView === 'collection' ? 'collection' : 'single'; openExport(); });
  $('#export-size').addEventListener('change',updateExportInfo);
  $('#export-scope').addEventListener('change',updateExportInfo);
  $('#download').addEventListener('click',exportArt);
  $('#download-reproduction').addEventListener('click',async () => {
    await originPending;
    const data = isDescent && $('#export-size').value === 'a2'
      ? await printRecord(getConfig(), genesis) : await saveRecord(getConfig(),moments,genesis);
    downloadBlob(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),
      'O_'+data.artworkId.slice(0,12)+'_reproduction.json');
    $('#export-status').textContent='Reproduction record saved.';
  });
  $('#present').addEventListener('click',() => {
    viewBeforePresent = activeView; setView('single');
    document.body.classList.add('presenting'); $('#exit-present').hidden=false; $('#exit-present').focus();
  });
  $('#exit-present').addEventListener('click',() => {
    document.body.classList.remove('presenting'); $('#exit-present').hidden=true; setView(viewBeforePresent); $('#present').focus();
  });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && document.body.classList.contains('presenting')) $('#exit-present').click();
  });
  $('#controls-toggle').addEventListener('click',() => {
    const closed = $('.controls').toggleAttribute('data-collapsed');
    $('#controls-toggle').setAttribute('aria-expanded',String(!closed));
    $('#controls-toggle span').textContent=closed ? '+' : '−';
  });
  let activeControlGroup = 'universe-heading';
  const desktopControls = matchMedia('(min-width:701px)');
  function showControlGroup(target = activeControlGroup) {
    activeControlGroup = target;
    document.querySelectorAll('.control-nav button').forEach(button => {
      button.setAttribute('aria-pressed',String(button.dataset.target === target));
    });
    document.querySelectorAll('.control-group').forEach(group => {
      group.hidden = desktopControls.matches && group.querySelector('h2').id !== target;
    });
    $('#control-body').scrollTop = 0;
  }
  document.querySelectorAll('.control-nav button').forEach(button => button.addEventListener('click',() => showControlGroup(button.dataset.target)));
  desktopControls.addEventListener('change',() => showControlGroup());
  showControlGroup();
  if (matchMedia('(max-width:700px)').matches) $('.controls').setAttribute('data-collapsed','');
  else $('#controls-toggle').setAttribute('aria-expanded','true');
  try {
    const fromUrl=urlConfig();
    if (fromUrl) { await restore(fromUrl); $('#preset').value=''; }
    else { applyConfig(defaults,DEFAULT_MOMENTS); await beginManualOrigin(); $('#preset').value='collection-a'; }
  } catch(error) {
    applyConfig(defaults,DEFAULT_MOMENTS,'Invalid share link: '+error.message+'. Loaded Collection A.'); await beginManualOrigin();
    $('#preset').value='collection-a';
  }
  window.press41 = { getConfig, getMoments:()=>[...moments], getGenesis:()=>structuredClone(genesis), getRecord:async()=>{ await originPending; return saveRecord(getConfig(), moments, genesis); }, seek, applyConfig, restore, setView, stopPlayback };
  window.press39 = window.press41; // Existing study and comparison scripts use this handle.
}
