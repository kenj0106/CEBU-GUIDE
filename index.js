import { configured } from "./firebase-config.js";
let cloud, catalogue;
const $ = (selector) => document.querySelector(selector);
const grid = $(".card-grid"),
  search = $("#destination-search"),
  category = $("#category-filter");
const form = $("#feedback"),
  select = form.elements.place_id,
  results = $("#results");
const original = [...grid.children];
const template = original[0].cloneNode(true);
const menu = $("#menu-button"),
  nav = $("#site-nav");
function setMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.classList.add("ready");
nav.classList.add("ready");
menu.onclick = () => setMenu(!nav.classList.contains("open"));
nav.onclick = () => setMenu(false);
grid.onclick = (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const details = button.nextElementSibling;
  details.hidden = !details.hidden;
  button.setAttribute("aria-expanded", String(!details.hidden));
  button.textContent = details.hidden ? "Learn More" : "Show Less";
};
function count(n) {
  results.textContent = n
    ? n + " destination" + (n === 1 ? "" : "s")
    : "No matches. Try another name or category.";
}
function offline() {
  const normalize = (s) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  const shown = original.filter(
    (card) =>
      (category.value === "all" || category.value === card.dataset.category) &&
      normalize(card.querySelector("h3").textContent).includes(
        normalize(search.value),
      ),
  );
  grid.replaceChildren(...shown);
  count(shown.length);
  if (configured)
    results.textContent += " · Offline guide, information may be out of date.";
}
function card(p) {
  const node = template.cloneNode(true);
  node.dataset.category = p.category;
  const pic = node.querySelector("img");
  pic.src = p.image;
  pic.alt = p.alt;
  node.querySelector("h3").textContent = p.name;
  node.querySelector(".category").textContent =
    p.category[0].toUpperCase() + p.category.slice(1);
  for (const field of ["description", "details", "location"])
    node.querySelector("." + field).textContent = p[field];
  node.querySelector(".details").id = "info-" + p.id;
  node.querySelector("button").setAttribute("aria-controls", "info-" + p.id);
  if (p.total)
    node
      .querySelector(".location")
      .append(" · " + p.score.toFixed(1) + "/5 (" + p.total + ")");
  return node;
}
function load() {
  if (!catalogue) return offline();
  const normalize = (s) =>
    s
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const shown = catalogue.places.filter(
    (p) =>
      (category.value === "all" || category.value === p.category) &&
      normalize(p.name).includes(normalize(search.value)),
  );
  grid.replaceChildren(...shown.map(card));
  count(shown.length);
}
search.oninput = category.onchange = load;
async function reviews() {
  const recent = $("#recent");
  try {
    const rows = catalogue.reviews.slice(0, 10);
    recent.textContent = rows.length ? "" : "No published reviews yet.";
    for (const row of rows) {
      const article = document.createElement("article"),
        title = document.createElement("strong"),
        body = document.createElement("p");
      title.textContent = row.destination + " · " + row.rating + "/5";
      body.textContent = row.comment;
      article.append(title, body);
      recent.append(article);
    }
  } catch {
    recent.textContent = "Reviews unavailable. Reload to try again.";
  }
}
form.onsubmit = async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(form));
  body.rating = Number(body.rating);
  const button = form.querySelector("button"),
    status = $("#message");
  button.disabled = true;
  status.textContent = "Submitting…";
  try {
    await cloud.submitReview(body);
    form.reset();
    status.textContent = "Thank you. Your review is awaiting approval.";
  } catch (err) {
    status.textContent = err.message || "Unable to confirm delivery.";
  } finally {
    button.disabled = false;
  }
};
form.hidden = true;
load();
if (configured) {
  $("#admin-link").hidden = false;
  try {
    cloud = await import("./database.js");
    catalogue = await cloud.catalogue();
    load();
    select.replaceChildren(
      new Option("Choose a place", ""),
      ...catalogue.places.map((p) => new Option(p.name, p.id)),
    );
    form.hidden = !catalogue.places.length;
    $("#reviews").hidden = false;
    $('a[href="#reviews"]').hidden = false;
    reviews();
  } catch (e) {
    console.warn("Using the static guide.", e.code || e.message);
  }
}
