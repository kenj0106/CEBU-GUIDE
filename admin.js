import { configured } from "./firebase-config.js";
const $ = (id) => document.getElementById(id);
const form = $("edit"),
  modal = $("editor");
let data, editing;
function element(tag, text, style) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (style) node.className = style;
  return node;
}
function button(label, action, style) {
  const b = element("button", label, style);
  b.onclick = action;
  return b;
}
function signedIn(value) {
  $("login").hidden = value;
  $("logout").hidden = $("dashboard").hidden = !value;
  if (!value) {
    data = null;
    modal.close();
    form.reset();
    $("login").reset();
    $("list").replaceChildren();
    $("queue").replaceChildren();
  }
}
async function api(path, method, body) {
  if (!configured)
    throw Error("Firebase setup is pending. See the GitHub README.");
  const { adminAction } = await import("./database.js");
  try {
    return await adminAction(path, method, body);
  } catch (e) {
    if (e.code === "permission-denied" || e.code?.startsWith("auth/"))
      signedIn(false);
    if (e.code?.startsWith("auth/"))
      throw Error("Sign-in failed. Check your email and password.");
    throw e;
  }
}
function showError(e) {
  $(modal.open ? "error" : "notice").textContent = e.message;
}
async function refresh(message = "") {
  data = await api("dashboard");
  signedIn(true);
  $("notice").textContent = message;
  $("total").textContent = data.places.length;
  $("pending").textContent = data.reviews.filter(
    (r) => r.status === "pending",
  ).length;
  $("published").textContent = data.reviews.filter(
    (r) => r.status === "approved",
  ).length;
  $("list").replaceChildren(...data.places.map(placeRow));
  if (!data.places.length)
    $("list").textContent = "Add your first destination.";
  renderReviews();
}
async function change(path, method, body, message) {
  try {
    await api(path, method, body);
    modal.close();
    await refresh(message);
  } catch (e) {
    showError(e);
  }
}
function placeRow(place) {
  const row = element("article", null, "row"),
    copy = element("div", null, "copy"),
    actions = element("div", null, "actions");
  const img = element("img");
  img.src = place.image;
  img.alt = place.alt;
  copy.append(
    element("h3", place.name),
    element("p", place.location + " · " + place.category),
  );
  actions.append(
    button("Edit", () => edit(place)),
    button(
      "Delete",
      () => {
        const n = data.reviews.filter((r) => r.place_id === place.id).length;
        if (
          confirm(
            "Permanently delete " +
              place.name +
              " and all associated reviews (" +
              n +
              ")?",
          )
        )
          change(
            "destinations/" + place.id,
            "DELETE",
            undefined,
            "Destination deleted.",
          );
      },
      "danger",
    ),
  );
  row.append(img, copy, actions);
  return row;
}
function renderReviews() {
  const filter = $("filter").value;
  const rows = data.reviews.filter(
    (r) => filter === "all" || r.status === filter,
  );
  $("queue").replaceChildren();
  if (!rows.length) $("queue").textContent = "No reviews in this view.";
  for (const r of rows) {
    const row = element("article", null, "row"),
      copy = element("div", null, "copy"),
      actions = element("div", null, "actions");
    copy.append(
      element("h3", r.destination + " · " + r.rating + "/5"),
      element("p", r.comment),
      element(
        "small",
        r.status + " · " + new Date(r.created_at).toLocaleDateString(),
      ),
    );
    for (const [status, label] of [
      ["approved", "Approve"],
      ["rejected", "Reject"],
      ["pending", "Return to queue"],
    ]) {
      if (r.status !== status)
        actions.append(
          button(
            label,
            () =>
              change(
                "reviews/" + r.id,
                "PATCH",
                { status },
                status === "pending"
                  ? "Returned to queue."
                  : "Review " + status + ".",
              ),
            status === "approved" ? "primary" : "",
          ),
        );
    }
    row.append(copy, actions);
    $("queue").append(row);
  }
}
function edit(place) {
  editing = place?.id;
  form.reset();
  $("error").textContent = "";
  $("title").textContent = editing ? "Edit destination" : "Add destination";
  form.elements.image.replaceChildren(
    ...data.photos.map((path) => new Option(path.slice(7), path)),
  );
  if (place)
    for (const input of form.elements)
      if (input.name) input.value = place[input.name];
  form.elements.image.onchange();
  modal.showModal();
  modal.scrollTop = 0;
}
form.elements.image.onchange = () =>
  ($("preview").src = form.elements.image.value);
form.onsubmit = async (e) => {
  e.preventDefault();
  const submit = form.querySelector(".primary");
  submit.disabled = true;
  await change(
    editing ? "destinations/" + editing : "destinations",
    editing ? "PUT" : "POST",
    Object.fromEntries(new FormData(form)),
    "Destination saved.",
  );
  submit.disabled = false;
};
$("login").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("login", "POST", Object.fromEntries(new FormData($("login"))));
    $("login").reset();
    await refresh();
  } catch (err) {
    showError(err);
  }
};
$("logout").onclick = async () => {
  try {
    await api("logout", "POST");
    signedIn(false);
    $("notice").textContent = "Signed out.";
  } catch (e) {
    showError(e);
  }
};
$("refresh").onclick = () => refresh("Up to date.").catch(showError);
$("add").onclick = () => edit();
$("cancel").onclick = () => modal.close();
$("filter").onchange = renderReviews;
for (const key of ["places", "reviews"])
  $(key + "Tab").onclick = () => {
    for (const section of ["places", "reviews"]) {
      $(section).hidden = key !== section;
      $(section + "Tab").setAttribute("aria-pressed", String(key === section));
    }
  };
if (!configured)
  $("notice").textContent =
    "Firebase setup is pending. See the project README.";
else
  refresh().catch((e) => {
    signedIn(false);
    if (e.message !== "Sign in to continue.") showError(e);
  });
