const moments = [
  {
    name: "Existence",
    file: "01-existence.webp",
    description: "The pigment fills the page around a small black opening.",
    alt: "Mostly flat washes of teal, green and violet meet a small black opening."
  },
  {
    name: "Desire",
    file: "02-desire.webp",
    description: "The edges of the colour fields start to bend toward the centre.",
    alt: "The violet and green edges begin bending toward the opening."
  },
  {
    name: "Attraction",
    file: "03-attraction.webp",
    description: "The pull draws the broad fields into a turning flow.",
    alt: "Teal and purple fields curve into a tighter swirl around the black opening."
  },
  {
    name: "Everything",
    file: "04-everything.webp",
    description: "The composition reaches its fullest stage as pigment winds into the opening.",
    alt: "Broad fields of teal, green and violet pigment turn into a black opening."
  },
  {
    name: "Consumption",
    file: "05-consumption.webp",
    description: "Pigment tears and thins into narrow strands as it is pulled inward.",
    alt: "Dark gaps break apart the coloured bands, leaving a thin teal and violet spiral."
  },
  {
    name: "Nothing",
    file: "06-nothing.webp",
    description: "The surrounding colour is gone. Only the opening remains.",
    alt: "A black circle sits in an almost black field, with the surrounding pigment gone."
  }
];

const rail = document.querySelector(".moment-rail");
const momentButtons = [...rail.querySelectorAll("[data-moment]")];
const plate = document.querySelector("#moment-image");
const count = document.querySelector("#moment-count");
const momentName = document.querySelector("#moment-name");
const description = document.querySelector("#moment-description");
const advance = document.querySelector("#advance-moment");
const advanceLabel = document.querySelector("#advance-label");
const errorMessage = document.querySelector("#moment-error");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let current = 3;
let requested = current;
let requestNumber = 0;

function frameUrl(moment) {
  return "assets/" + moment.file;
}

async function showMoment(index, animate) {
  if (index === requested) return;

  requested = index;
  const request = ++requestNumber;
  errorMessage.hidden = true;

  if (index === current) {
    plate.removeAttribute("aria-busy");
    return;
  }

  const moment = moments[index];
  const image = new Image();
  image.className = "plate-image";
  image.alt = moment.alt;
  image.src = frameUrl(moment);
  plate.setAttribute("aria-busy", "true");

  try {
    await image.decode();
  } catch {
    if (request === requestNumber) {
      requested = current;
      plate.removeAttribute("aria-busy");
      errorMessage.hidden = false;
    }
    return;
  }

  if (request !== requestNumber) return;

  const previous = plate.lastElementChild;
  if (animate && !reducedMotion.matches) {
    // The outgoing image stays visible while the decoded frame settles above it.
    plate.replaceChildren(previous, image);
    previous.alt = "";
    image.classList.add("is-entering");
    const removePrevious = () => previous.remove();
    image.addEventListener("animationend", removePrevious, { once: true });
    image.addEventListener("animationcancel", removePrevious, { once: true });
  } else {
    plate.replaceChildren(image);
  }

  current = index;
  plate.removeAttribute("aria-busy");
  count.textContent = String(index + 1).padStart(2, "0") + " / 06";
  momentName.textContent = moment.name;
  description.textContent = moment.description;
  momentButtons.forEach((button, position) => {
    button.setAttribute("aria-pressed", String(position === current));
  });

  const next = moments[(current + 1) % moments.length];
  advanceLabel.textContent = next.name === "Existence" ? "Back to Existence" : "See " + next.name;
}

momentButtons.forEach((button, index) => {
  button.addEventListener("click", event => showMoment(index, event.detail > 0));
});
advance.addEventListener("click", event => {
  showMoment((requested + 1) % moments.length, event.detail > 0);
});

rail.hidden = false;
advance.hidden = false;
