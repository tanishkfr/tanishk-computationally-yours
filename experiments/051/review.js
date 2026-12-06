import { STUDIES } from './gravity.js';
import { DEFAULT_CONFIG } from './records.js';
import { createRenderer } from './render.js';

const canvas = document.querySelector('#art');
const form = document.querySelector('#settings');
const status = document.querySelector('#status');
const { study, seed, time } = form.elements;
for (const [value, item] of Object.entries(STUDIES)) study.add(new Option(item.title, value));
study.value = DEFAULT_CONFIG.study;
seed.value = DEFAULT_CONFIG.seed;
time.value = DEFAULT_CONFIG.time;

function report(error) {
  status.hidden = false;
  status.textContent = error.message;
}

try {
  const { render } = createRenderer(canvas);
  render(DEFAULT_CONFIG);
  window.review051 = { render };
  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      render({ study: study.value, seed: seed.valueAsNumber, time: time.valueAsNumber });
      canvas.setAttribute('aria-label', `${STUDIES[study.value].title}, seed ${seed.value}, time ${time.value}.`);
      status.hidden = true;
    } catch (error) {
      report(error);
    }
  });
} catch (error) {
  report(error);
  canvas.hidden = true;
  for (const control of form.elements) control.disabled = true;
}
