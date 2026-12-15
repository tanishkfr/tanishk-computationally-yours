import { experiments } from "./experiments.js";

const list = document.querySelector("#study-list");
const template = document.querySelector("#study-row");
const search = document.querySelector("#study-search");
const phase = document.querySelector("#study-era");
const count = document.querySelector("#result-count");
const empty = document.querySelector("#index-empty");
const dialog = document.querySelector("#study-dialog");
const detailNumber = document.querySelector("#study-number");
const detailTitle = document.querySelector("#study-title");
const detailText = document.querySelector("#study-description");
const detailImage = document.querySelector("#study-image");
const detailImageLink = document.querySelector("#study-image-link");
const detailCaption = document.querySelector("#study-caption");
const detailSource = document.querySelector("#study-source");
const detailNotes = document.querySelector("#study-notes");

function openStudy(experiment) {
  dialog.classList.remove("image-detail");
  detailNumber.hidden = false;
  detailText.hidden = false;
  detailNumber.textContent = experiment.id + " / " + experiment.phase.label;
  detailTitle.textContent = experiment.title;
  detailText.textContent = experiment.description;
  detailImage.src = experiment.image;
  detailImage.alt = "";
  detailImageLink.href = experiment.image;
  detailImageLink.setAttribute("aria-label", "Open the evidence image for experiment " + experiment.id);
  detailCaption.textContent = experiment.evidence;
  detailSource.href = experiment.source;
  detailSource.textContent = experiment.branch ? "GitHub · " + experiment.branch : "See all three local rim comparisons";
  detailNotes.hidden = !experiment.notes;
  if (experiment.notes) detailNotes.href = experiment.notes;
  dialog.showModal();
  dialog.scrollTop = 0;
}

document.querySelectorAll('main figure > a[href^="assets/"] > img').forEach(preview => {
  const link = preview.parentElement;
  const caption = link.parentElement.querySelector("figcaption");
  link.setAttribute("aria-haspopup", "dialog");
  link.addEventListener("click", event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();

    dialog.classList.add("image-detail");
    detailNumber.hidden = true;
    detailText.hidden = true;
    const title = caption?.querySelector("span")?.textContent;
    detailTitle.textContent = title?.trim() || "Artwork detail";
    detailImage.alt = preview.alt;
    detailImage.src = link.href;
    detailImageLink.href = link.href;
    detailImageLink.setAttribute("aria-label", "Open the full-size image file");
    detailCaption.textContent = [...(caption?.childNodes ?? [])]
      .filter(node => node.nodeType === Node.TEXT_NODE)
      .map(node => node.textContent.trim()).filter(Boolean).join(" ");
    detailNotes.hidden = true;
    detailSource.textContent = "Open full-size image";
    detailSource.href = link.href;
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});

dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});

const allRows = experiments.map(experiment => {
  const row = template.content.firstElementChild.cloneNode(true);
  row.id = "experiment-" + experiment.id;
  row.querySelector(".entry-id").textContent = experiment.id;
  row.querySelector(".entry-image").src = "assets/thumbs/" + experiment.id + ".webp";
  row.querySelector(".entry-title").textContent = experiment.title;
  row.querySelector(".entry-description").textContent = experiment.description;

  const action = row.querySelector(".entry-open");
  action.setAttribute("aria-label", "View experiment " + experiment.id + ", " + experiment.title);
  action.addEventListener("click", () => openStudy(experiment));

  const source = row.querySelector(".entry-source");
  source.href = experiment.source;
  source.textContent = experiment.branch ? (experiment.branch === "main" ? "GitHub" : "GitHub branch") : "Local study";
  source.setAttribute("aria-label", source.textContent + " for experiment " + experiment.id +
    (experiment.branch ? " on " + experiment.branch : ""));

  const searchText = [
    experiment.id, Number(experiment.id), experiment.title, experiment.description,
    experiment.evidence, experiment.branch ?? "local", experiment.phase.label
  ].join(" ").toLowerCase();

  return { row, phaseKey: experiment.phase.key, searchText };
});

list.append(...allRows.map(({ row }) => row));
document.querySelector(".index-controls").hidden = false;

function filterStudies() {
  const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let visible = 0;

  for (const { row, phaseKey, searchText } of allRows) {
    const matches = (!phase.value || phaseKey === phase.value) && words.every(word => searchText.includes(word));
    row.hidden = !matches;
    if (matches) visible++;
  }

  count.textContent = visible + (visible === 1 ? " experiment" : " experiments");
  empty.hidden = visible > 0;
}

search.addEventListener("input", filterStudies);
phase.addEventListener("change", filterStudies);
detailSource.addEventListener("click", () => {
  if (detailSource.hash === "#rim-studies") dialog.close();
});
filterStudies();

function revealLinkedStudy() {
  const id = location.hash.slice(1);
  if (!/^experiment-\d{3}$/.test(id)) return;
  const row = document.getElementById(id);
  if (!row) return;

  if (row.hidden) {
    search.value = "";
    phase.value = "";
    filterStudies();
  }

  row.scrollIntoView({ block: "center" });
}

window.addEventListener("hashchange", revealLinkedStudy);
if (location.hash) requestAnimationFrame(revealLinkedStudy);
