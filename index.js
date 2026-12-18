// For GitHub Pages set this to the HTTPS server origin, without a trailing slash.
const renderOrigin = "";
const local =
  location.hostname !== "kenj0106.github.io" && location.protocol !== "file:";
const origin = local ? location.origin : renderOrigin;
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
  if (origin) results.textContent += " · Offline guide, information may be out of date.";
}
function card(p) {
  const node = template.cloneNode(true);
  node.dataset.category = p.category;
  const pic = node.querySelector("img");
  pic.src = new URL(p.image, origin + "/").href;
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
async function request(path, options = {}) {
  const response = await fetch(origin + "/api/" + path, {
    signal: AbortSignal.timeout(75000),
    ...options,
  });
  const data = await response.json();
  if (!response.ok)
    throw Error(data.error || "Refresh the guide and try again.");
  return data;
}
let sequence = 0,
  timer;
async function load() {
  const current = ++sequence;
  if (!origin) return offline();
  const args = new URLSearchParams({
    search: search.value,
    category: category.value,
  });
  try {
    const rows = await request("destinations?" + args);
    if (current !== sequence) return;
    grid.replaceChildren(...rows.map(card));
    count(rows.length);
  } catch {
    if (current === sequence) offline();
  }
}
search.oninput = () => {
  sequence++;
  clearTimeout(timer);
  timer = setTimeout(load, 200);
};
category.onchange = () => {
  clearTimeout(timer);
  load();
};
async function reviews() {
  const recent = $("#recent");
  try {
    const rows = await request("feedback");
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
    await request("feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    form.reset();
    status.textContent = "Thank you. Your review is awaiting approval.";
  } catch (err) {
    status.textContent = err.message || "Unable to confirm delivery.";
  } finally {
    button.disabled = false;
  }
};
form.hidden = true;
if (origin) {
  $("#admin-link").href = origin + "/admin";
  request("destinations")
    .then((rows) => {
      select.replaceChildren(
        new Option("Choose a place", ""),
        ...rows.map((p) => new Option(p.name, p.id)),
      );
      form.hidden = !rows.length;
    })
    .catch(
      () =>
        ($("#message").textContent =
          "Reviews are temporarily closed. Reload to retry."),
    );
  reviews();
} else {
  $("#admin-link").hidden = true;
  $("#reviews").hidden = true;
  $('a[href="#reviews"]').hidden = true;
}
load();
