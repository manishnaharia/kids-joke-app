// Using JokeAPI with Safe Mode and friendly categories for kid-style Q&A jokes
// Docs: https://jokeapi.dev

const STORAGE_KEYS = {
  likes: "giggle-garden-likes",
  favorites: "giggle-garden-favorites",
  settings: "giggle-garden-settings",
  recentIds: "giggle-garden-recent-ids",
  theme: "giggle-garden-theme",
};

const jokeSetupEl = document.getElementById("jokeSetup");
const jokeAnswerEl = document.getElementById("jokeAnswer");
const newJokeBtn = document.getElementById("newJokeBtn");
const revealBtn = document.getElementById("revealBtn");
const likeBtn = document.getElementById("likeBtn");
const likeCountEl = document.getElementById("likeCount");
const jokeIndexLabel = document.getElementById("jokeIndexLabel");
const mascotEl = document.getElementById("mascot");
const themeChips = Array.from(document.querySelectorAll(".chip-theme"));
const categoryChips = Array.from(document.querySelectorAll(".chip-category"));
const favoritesBtn = document.getElementById("favoritesBtn");
const favoritesOverlay = document.getElementById("favoritesOverlay");
const favoritesListEl = document.getElementById("favoritesList");
const closeFavoritesBtn = document.getElementById("closeFavoritesBtn");
const settingsBtn = document.getElementById("settingsBtn");
const settingsOverlay = document.getElementById("settingsOverlay");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");
const autoRevealToggle = document.getElementById("autoRevealToggle");

const state = {
  currentJoke: null,
  likes: {},
  favorites: [],
  recentIds: [],
  settings: {
    autoReveal: false,
    category: "silly",
  },
  stats: {
    jokesSeen: 0,
  },
  isLoading: false,
  autoRevealTimeoutId: null,
};

function safeLoad(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeSave(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

function loadState() {
  state.likes = safeLoad(STORAGE_KEYS.likes, {});
  state.favorites = safeLoad(STORAGE_KEYS.favorites, []);
  state.settings = {
    autoReveal: false,
    category: "silly",
    ...safeLoad(STORAGE_KEYS.settings, {}),
  };
  state.recentIds = safeLoad(STORAGE_KEYS.recentIds, []);

  const storedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  if (storedTheme) {
    document.body.setAttribute("data-theme", storedTheme);
  } else {
    document.body.setAttribute("data-theme", "unicorn");
  }
}

function persistState() {
  safeSave(STORAGE_KEYS.likes, state.likes);
  safeSave(STORAGE_KEYS.favorites, state.favorites);
  safeSave(STORAGE_KEYS.settings, state.settings);
  safeSave(STORAGE_KEYS.recentIds, state.recentIds);
}

function getCategoryParams() {
  switch (state.settings.category) {
    case "animals":
      return "Pun?type=twopart&contains=cat,pet,dog,animal";
    case "school":
      return "Misc?type=twopart&contains=school,teacher,homework,class";
    default:
      return "Pun,Misc?type=twopart";
  }
}

function buildApiUrl() {
  const base = "https://v2.jokeapi.dev/joke/";
  const categoryPart = getCategoryParams();
  const filters =
    "&safe-mode&blacklistFlags=nsfw,religious,political,racist,sexist,explicit";
  return `${base}${categoryPart}${filters}`;
}

function showLoading() {
  state.isLoading = true;
  jokeSetupEl.textContent = "Growing a new giggle...";
  jokeAnswerEl.textContent = "";
  jokeAnswerEl.classList.add("hidden");
  revealBtn.disabled = true;
  jokeIndexLabel.textContent = "Loading joke...";
}

function showError(message) {
  jokeSetupEl.textContent = message;
  jokeAnswerEl.textContent = "";
  jokeAnswerEl.classList.add("hidden");
  revealBtn.disabled = true;
  jokeIndexLabel.textContent = "No joke loaded";
}

function updateThemeChips() {
  const currentTheme =
    document.body.getAttribute("data-theme") || "unicorn";
  themeChips.forEach((chip) => {
    const chipTheme = chip.getAttribute("data-theme");
    chip.classList.toggle("chip-selected", chipTheme === currentTheme);
  });
}

function updateCategoryChips() {
  categoryChips.forEach((chip) => {
    const cat = chip.getAttribute("data-category");
    chip.classList.toggle("chip-selected", cat === state.settings.category);
  });
}

function addToRecentIds(id) {
  if (!id) return;
  state.recentIds = [id, ...state.recentIds.filter((x) => x !== id)].slice(
    0,
    20
  );
}

async function fetchJokeFromApi() {
  if (state.isLoading) return;

  showLoading();

  try {
    const url = buildApiUrl();
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Failed to load jokes");
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(data.message || "JokeAPI returned an error");
    }

    if (!(data.type === "twopart" && data.setup && data.delivery)) {
      throw new Error("Unexpected joke format from API");
    }

    if (state.recentIds.includes(data.id)) {
      // Try once more for a different joke
      const retryResponse = await fetch(url);
      if (retryResponse.ok) {
        const retryData = await retryResponse.json();
        if (
          !retryData.error &&
          retryData.type === "twopart" &&
          retryData.setup &&
          retryData.delivery
        ) {
          data.id = retryData.id;
          data.setup = retryData.setup;
          data.delivery = retryData.delivery;
        }
      }
    }

    const id = data.id ?? `api-${Date.now()}`;
    state.currentJoke = {
      id,
      setup: data.setup,
      answer: data.delivery,
    };
    addToRecentIds(id);
    persistState();
    showJoke();
  } catch (err) {
    console.error(err);
    showError(
      "Hmm, I couldn't reach the joke garden right now. Please check your internet or API URL."
    );
  } finally {
    state.isLoading = false;
  }
}

function showJoke() {
  if (!state.currentJoke) return;

  jokeSetupEl.textContent = state.currentJoke.setup;
  jokeAnswerEl.textContent = state.currentJoke.answer;
  jokeAnswerEl.classList.add("hidden");
  jokeAnswerEl.classList.remove("revealed");
  revealBtn.disabled = false;

  const likesForJoke = state.likes[state.currentJoke.id] || 0;
  likeCountEl.textContent = likesForJoke;

  jokeIndexLabel.textContent = "Fresh joke from the cloud";

  mascotEl.classList.remove("mascot-bounce");
  void mascotEl.offsetWidth;
  mascotEl.classList.add("mascot-bounce");

  state.stats.jokesSeen += 1;

  if (state.autoRevealTimeoutId) {
    clearTimeout(state.autoRevealTimeoutId);
  }
  if (state.settings.autoReveal) {
    state.autoRevealTimeoutId = setTimeout(() => {
      revealAnswer();
    }, 4000);
  }
}

function revealAnswer() {
  if (!state.currentJoke) return;
  jokeAnswerEl.classList.remove("hidden");
  jokeAnswerEl.classList.add("revealed");
  revealBtn.disabled = true;
}

function handleNewJoke() {
  if (state.isLoading) return;
  fetchJokeFromApi();
}

function handleReveal() {
  revealAnswer();
}

function handleLike() {
  if (!state.currentJoke) return;
  const id = state.currentJoke.id;
  state.likes[id] = (state.likes[id] || 0) + 1;
  likeCountEl.textContent = state.likes[id];
  persistState();
}

function openOverlay(overlayEl) {
  overlayEl.classList.remove("hidden");
  overlayEl.setAttribute("aria-hidden", "false");
}

function closeOverlay(overlayEl) {
  overlayEl.classList.add("hidden");
  overlayEl.setAttribute("aria-hidden", "true");
}

function isFavorite(id) {
  return state.favorites.some((fav) => fav.id === id);
}

function toggleFavorite() {
  if (!state.currentJoke) return;
  const existingIndex = state.favorites.findIndex(
    (fav) => fav.id === state.currentJoke.id
  );
  if (existingIndex >= 0) {
    state.favorites.splice(existingIndex, 1);
  } else {
    state.favorites.push({
      id: state.currentJoke.id,
      setup: state.currentJoke.setup,
      answer: state.currentJoke.answer,
    });
  }
  persistState();
  renderFavoritesList();
}

function renderFavoritesList() {
  if (!favoritesListEl) return;

  if (!state.favorites.length) {
    favoritesListEl.innerHTML =
      '<p class="panel-empty">You haven\'t starred any jokes yet.</p>';
    return;
  }

  favoritesListEl.innerHTML = state.favorites
    .map(
      (fav) =>
        `<div class="favorite-item"><div class="favorite-setup">${fav.setup}</div><div class="favorite-answer">${fav.answer}</div></div>`
    )
    .join("");
}

function handleThemeClick(event) {
  const chip = event.currentTarget;
  const theme = chip.getAttribute("data-theme");
  if (!theme) return;
  document.body.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_KEYS.theme, theme);
  updateThemeChips();
}

function handleCategoryClick(event) {
  const chip = event.currentTarget;
  const category = chip.getAttribute("data-category");
  if (!category) return;
  state.settings.category = category;
  persistState();
  updateCategoryChips();
  fetchJokeFromApi();
}

function init() {
  loadState();
  updateThemeChips();
  updateCategoryChips();

  autoRevealToggle.checked = !!state.settings.autoReveal;

  newJokeBtn.addEventListener("click", handleNewJoke);
  revealBtn.addEventListener("click", handleReveal);
  likeBtn.addEventListener("click", handleLike);

  themeChips.forEach((chip) =>
    chip.addEventListener("click", handleThemeClick)
  );
  categoryChips.forEach((chip) =>
    chip.addEventListener("click", handleCategoryClick)
  );

  if (favoritesBtn && favoritesOverlay && closeFavoritesBtn) {
    favoritesBtn.addEventListener("click", () => {
      renderFavoritesList();
      openOverlay(favoritesOverlay);
    });
    closeFavoritesBtn.addEventListener("click", () =>
      closeOverlay(favoritesOverlay)
    );
  }

  if (settingsBtn && settingsOverlay && closeSettingsBtn) {
    settingsBtn.addEventListener("click", () =>
      openOverlay(settingsOverlay)
    );
    closeSettingsBtn.addEventListener("click", () =>
      closeOverlay(settingsOverlay)
    );
  }

  autoRevealToggle.addEventListener("change", (event) => {
    state.settings.autoReveal = !!event.target.checked;
    persistState();
  });

  fetchJokeFromApi();
}

document.addEventListener("DOMContentLoaded", init);

