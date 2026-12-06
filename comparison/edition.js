import { stageAt } from '../experiments/041/universe.js';

import { version, isDescent, isHybrid, embedded } from './versions.js';

const $ = id => document.getElementById(id);
const modeButtons = { view: $('view-mode'), create: $('create-mode'), collection: $('edition-mode') };
const controls = $('create-panel');
const scene = document.querySelector('.scene');
const timeline = document.querySelector('.timeline');
const collectionBar = document.querySelector('.workspace-top');
const viewTools = document.querySelector('.view-tools');
let ready = false;
let catalogue = null;
let loadingCatalogue = false;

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
  timeline.hidden = isCollection || !ready || isDescent;
  collectionBar.hidden = !isCollection;
  $('edition-view').hidden = !isCollection || subview !== 'edition';
  $('collection-print').hidden = subview !== 'moments';
  $('edition-tab').setAttribute('aria-pressed', String(subview === 'edition'));
  if (ready) window.press41.setView(subview === 'moments' ? 'collection' : 'single');
  else $('collection-view').hidden = true;
  if (!$('edition-view').hidden) void loadCatalogue();
}

async function loadCatalogue() {
  if (catalogue || loadingCatalogue) return;
  loadingCatalogue = true;
  $('edition-retry').hidden = true;
  const status = $('edition-status');
  status.textContent = 'Opening the collection…';
  try {
    const { catalogueFor } = await import('./records.js');
    const works = await catalogueFor(version);
    const items = works.map((work, index) => {
      const article = document.createElement('article');
      article.className = 'edition-work';
      const preview = document.createElement('button');
      preview.type = 'button';
      preview.className = 'edition-preview';
      preview.setAttribute('aria-label', 'Open ' + work.title + ' in the Press');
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
        preview.disabled = true;
        status.textContent = 'Opening ' + work.title + '…';
        try {
          const record = await fetch(work.record);
          if (!record.ok) throw new Error('Reproduction record unavailable');
          await window.press41.restore(await record.json());
          $('preset').value = '';
          showMode('view');
          modeButtons.view.focus();
          window.scrollTo(0, 0);
          status.textContent = '';
          return true;
        } catch {
          status.textContent = 'Could not open ' + work.title + ' in the Press.';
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
      const print = document.createElement(work.print ? 'a' : 'button');
      if (work.print) {
        print.href = work.print;
        print.download = '';
        print.textContent = 'A2 PNG ↗';
        print.setAttribute('aria-label', 'Download A2 PNG of ' + work.title);
      } else {
        print.type = 'button';
        print.className = 'edition-print text-action';
        print.disabled = !ready;
        print.textContent = 'Print ↗';
        print.setAttribute('aria-label', 'Prepare a print of ' + work.title);
        print.addEventListener('click', async () => {
          print.disabled = true;
          try {
            if (await openWork()) $('export-open').click();
          } finally { print.disabled = !ready; }
        });
      }
      const record = document.createElement('a');
      record.href = work.record;
      record.download = '';
      record.textContent = 'Record';
      record.setAttribute('aria-label', 'Download reproduction record of ' + work.title);
      caption.append(title, number);
      article.append(preview, caption, print, record);
      return article;
    });
    $('edition-grid').replaceChildren(...items);
    catalogue = works;
    status.textContent = works.length ? '' : 'The edition has no works yet.';
  } catch {
    status.textContent = 'The collection could not load.';
    $('edition-retry').hidden = false;
  } finally {
    loadingCatalogue = false;
  }
}

function updateStage() {
  const [numeral, name] = $('stage-label').textContent.split(' — ');
  if (name === $('stage-name').textContent) return;
  $('stage-name').textContent = name;
  $('stage-number').textContent = numeral + ' / VI';
  timeline.dataset.stage = numeral;
}

function showArtwork() {
  showMode('view');
  modeButtons.view.focus();
}

function wirePress() {
  ready = true;
  for (const button of [...Object.values(modeButtons), $('export-open'), $('present')]) button.disabled = false;
  $('art-loading').hidden = true;
  modeButtons.view.addEventListener('click', () => showMode('view'));
  modeButtons.create.addEventListener('click', () => {
    if (document.body.dataset.mode !== 'create') showMode('create');
    controls.scrollIntoView({ block: 'nearest' });
    $('create-title').setAttribute('tabindex', '-1');
    $('create-title').focus({ preventScroll: true });
  });
  modeButtons.collection.addEventListener('click', () => showMode('collection'));
  $('edition-tab').addEventListener('click', () => showMode('collection'));
  $('collection-tab').addEventListener('click', () => {
    if (document.body.dataset.mode === 'collection') {
      $('edition-view').hidden = true;
      $('edition-tab').setAttribute('aria-pressed', 'false');
      $('collection-print').hidden = false;
    }
  });
  $('collection-print').addEventListener('click', () => $('export-open').click());
  $('restart').addEventListener('click', () => $('play').click());
  $('create-done').addEventListener('click', showArtwork);
  const printDialog = $('export-dialog');
  function describePrintSelection() {
    if (!printDialog.open) return;
    const stage = $('export-scope').value === 'collection'
      ? 'Six moments'
      : stageAt(window.press41.getConfig().time);
    $('print-context').textContent = $('seed-caption').textContent + ' · ' + stage;
  }
  $('export-scope').addEventListener('change', describePrintSelection);
  new MutationObserver(describePrintSelection).observe(printDialog, { attributes: true, attributeFilter: ['open'] });
  const download = $('download');
  new MutationObserver(() => {
    for (const id of ['export-scope', 'export-size', 'download-reproduction']) $(id).disabled = download.disabled;
    printDialog.querySelector('.dialog-close').disabled = download.disabled;
  }).observe(download, { attributes: true, attributeFilter: ['disabled'] });
  printDialog.addEventListener('cancel', event => { if (download.disabled) event.preventDefault(); });
  const groupButtons = [...document.querySelectorAll('.control-nav button')];
  function showFocusedGroup() {
    const active = groupButtons.find(button => button.getAttribute('aria-pressed') === 'true');
    document.querySelectorAll('.control-group').forEach(group => {
      group.hidden = group.getAttribute('aria-labelledby') !== active.dataset.target;
    });
  }
  groupButtons.forEach(button => button.addEventListener('click', showFocusedGroup));
  matchMedia('(min-width:701px)').addEventListener('change', showFocusedGroup);
  showFocusedGroup();

  // The 041 interface can open a moment directly from its print grid.
  $('collection-grid').addEventListener('click', event => {
    if ($('collection-view').hidden && event.target.closest('button')) showArtwork();
  });
  const artFrame = document.querySelector('.artwrap');
  function updateDetailFocus() {
    $('fit').hidden = $('detail').getAttribute('aria-pressed') === 'false';
    if ($('fit').hidden) {
      for (const attribute of ['tabindex', 'role', 'aria-label']) artFrame.removeAttribute(attribute);
    } else {
      artFrame.tabIndex = 0;
      artFrame.setAttribute('role', 'region');
      artFrame.setAttribute('aria-label', 'Scrollable artwork detail');
    }
  }
  $('detail').addEventListener('click', updateDetailFocus);
  $('fit').addEventListener('click', () => {
    updateDetailFocus();
    $('detail').focus();
  });
  $('present').addEventListener('click', () => { scene.hidden = false; });
  $('exit-present').addEventListener('click', () => {
    scene.hidden = document.body.dataset.mode === 'collection';
  });

  // 041 rebuilds the chapter buttons after a seek. Give focus back to the same chapter.
  const chapters = $('chapters');
  chapters.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || document.activeElement !== button) return;
    const index = Array.from(chapters.children).indexOf(button);
    window.press41.stopPlayback();
    queueMicrotask(() => chapters.children[index]?.focus({ preventScroll: true }));
  }, { capture: true });
  chapters.addEventListener('focusin', () => window.press41.stopPlayback());
  new MutationObserver(updateStage).observe($('stage-label'), { childList: true });
  updateStage();
  showMode(location.hash === '#collection' ? 'collection' : 'view');
}

function wireFallback() {
  const lostContext = ready;
  ready = false;
  $('art-loading').hidden = true;
  $('art').hidden = true;
  $('canvas-fallback').hidden = false;
  for (const name of ['view', 'create']) modeButtons[name].disabled = true;
  for (const id of ['collection-tab', 'export-open', 'present']) $(id).disabled = true;
  modeButtons.collection.disabled = false;
  $('about-open').disabled = false;
  if (!lostContext) {
    $('about-open').addEventListener('click', () => $('about-dialog').showModal());
    modeButtons.collection.addEventListener('click', () => showMode('collection'));
  }
  $('fallback-edition').addEventListener('click', () => {
    showMode('collection');
    modeButtons.collection.focus();
  });
  document.querySelectorAll('.edition-preview, .edition-print').forEach(button => { button.disabled = true; });
  if (location.hash === '#collection' || document.body.dataset.mode === 'collection') showMode('collection');
  else {
    document.body.dataset.mode = 'view';
    document.body.classList.remove('presenting');
    $('exit-present').hidden = true;
    scene.hidden = false;
  }
}

$('edition-retry').addEventListener('click', loadCatalogue);
try {
  document.body.classList.toggle('embedded', embedded);
  document.body.classList.toggle('descent', isDescent);
  const name = isDescent ? 'O / Infinite Descent' : 'O / Original';
  $('press-name').textContent = document.title = name;
  $('renderer-choice').hidden = isDescent;
  $('renderer').value = isHybrid ? 'hybrid' : 'original';
  $('renderer').addEventListener('change', () => {
    const next = new URLSearchParams(location.search);
    next.set('renderer', $('renderer').value);
    next.delete('openingFrame');
    location.search = next.toString();
  });
  if (isDescent) {
    document.querySelector('#about-dialog p').textContent =
      'Infinite Descent is held at the archived Everything state.';
  }
  $('renderer-note').textContent = isDescent
    ? '053 C preview and 055 Study A print. The archived renderer holds Everything at t = 0.52.'
    : isHybrid ? '047 Hybrid uses the archived balanced settings.' : '046 uses the archived organic renderer.';
  if (isHybrid || isDescent) $('art').removeAttribute('data-fixed-opening');
  if (isDescent) {
    $('collection-tab').hidden = true;
    $('export-scope').querySelector('[value=collection]').remove();
    $('export-size').querySelector('[value=a4]').remove();
    document.querySelector('[data-target=gravity-heading]').hidden = true;
    document.querySelector('[aria-labelledby=gravity-heading]').hidden = true;
    document.querySelector('.technical').hidden = true;
    $('density').closest('.field').hidden = true;
    document.querySelectorAll('.chapter-shortcut').forEach(button => button.hidden = true);
    await import('./descent.js');
  } else if (isHybrid) await import('./hybrid.js');
  else await import('./original.js');
  const deadline = performance.now() + 10000;
  while (!window.press41 && !document.body.classList.contains('renderer-unavailable') && performance.now() < deadline) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
  if (window.press41) {
    wirePress();
    $('art').addEventListener('webglcontextlost', wireFallback, { once: true });
  } else {
    wireFallback();
  }
} catch (error) {
  console.error(error);
  wireFallback();
}
