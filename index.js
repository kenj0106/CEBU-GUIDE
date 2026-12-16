// The defer attribute in index.html lets the browser read the HTML first.
const searchBox = document.getElementById("destination-search");
const categoryFilter = document.getElementById("category-filter");
const cards = document.querySelectorAll(".card");
const results = document.getElementById("results");
const learnButtons = document.querySelectorAll(".learn-button");
const menuButton = document.getElementById("menu-button");
const siteNav = document.getElementById("site-nav");
const navLinks = siteNav.querySelectorAll("a");

// Treat "Osmena" like "Osmeña" and ignore differences in capitalization.
function normalizeName(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// A card stays visible only when it matches both controls.
function filterDestinations() {
  const searchText = normalizeName(searchBox.value.trim());
  const selectedCategory = categoryFilter.value;
  let visibleCount = 0;

  for (const card of cards) {
    const name = normalizeName(card.querySelector("h3").textContent);
    const matchesName = name.includes(searchText);
    const matchesCategory = selectedCategory === "all" ||
      card.dataset.category === selectedCategory;

    card.hidden = !(matchesName && matchesCategory);
    if (!card.hidden) {
      visibleCount++;
    }
  }

  if (visibleCount === 0) {
    results.textContent = "No matching destinations. Try a different name or category.";
  } else if (visibleCount === 1) {
    results.textContent = "1 destination";
  } else {
    results.textContent = visibleCount + " destinations";
  }
}

// aria-controls gives us the matching paragraph ID for the clicked button.
function toggleDetails(event) {
  const button = event.currentTarget;
  const details = document.getElementById(button.getAttribute("aria-controls"));
  details.hidden = !details.hidden;

  if (details.hidden) {
    button.textContent = "Learn More";
    button.setAttribute("aria-expanded", "false");
  } else {
    button.textContent = "Show Less";
    button.setAttribute("aria-expanded", "true");
  }
}

function toggleMenu() {
  const menuIsOpen = siteNav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(menuIsOpen));
}

function closeMenu() {
  siteNav.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}

searchBox.addEventListener("input", filterDestinations);
categoryFilter.addEventListener("change", filterDestinations);

for (const button of learnButtons) {
  button.addEventListener("click", toggleDetails);
}

menuButton.addEventListener("click", toggleMenu);

// Close the small-screen menu after the visitor chooses a section.
for (const link of navLinks) {
  link.addEventListener("click", closeMenu);
}

menuButton.classList.add("ready");
siteNav.classList.add("ready");
filterDestinations();
