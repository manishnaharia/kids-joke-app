// Using JokeAPI with Safe Mode and friendly categories for kid-style Q&A jokes
// Docs: https://jokeapi.dev
const API_URL =
  "https://v2.jokeapi.dev/joke/Pun,Misc?type=twopart&safe-mode&blacklistFlags=nsfw,religious,political,racist,sexist,explicit";
const STORAGE_KEY = "giggle-garden-likes";

const jokeSetupEl = document.getElementById("jokeSetup");
const jokeAnswerEl = document.getElementById("jokeAnswer");
const newJokeBtn = document.getElementById("newJokeBtn");
const revealBtn = document.getElementById("revealBtn");
const likeBtn = document.getElementById("likeBtn");
const likeCountEl = document.getElementById("likeCount");
const jokeIndexLabel = document.getElementById("jokeIndexLabel");

let currentJoke = null;
let likeMap = {};
let isLoading = false;

function loadLikes() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    likeMap = stored ? JSON.parse(stored) : {};
  } catch {
    likeMap = {};
  }
}

function saveLikes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(likeMap));
  } catch {
    // ignore storage errors
  }
}

async function fetchJokeFromApi() {
  isLoading = true;
  jokeSetupEl.textContent = "Growing new jokes from the internet...";
  jokeAnswerEl.textContent = "";
  jokeAnswerEl.classList.add("hidden");
  revealBtn.disabled = true;
  jokeIndexLabel.textContent = "Loading jokes...";

  try {
    const response = await fetch(API_URL);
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

    const id = data.id ?? `api-${Date.now()}`;
    currentJoke = {
      id,
      setup: data.setup,
      answer: data.delivery,
    };

    showJoke();
  } catch (err) {
    console.error(err);
    jokeSetupEl.textContent =
      "Hmm, I couldn't reach the joke garden right now. Please check your internet or API URL.";
    jokeAnswerEl.textContent = "";
    jokeAnswerEl.classList.add("hidden");
    revealBtn.disabled = true;
    jokeIndexLabel.textContent = "No joke loaded";
  } finally {
    isLoading = false;
  }
}

function showJoke() {
  if (!currentJoke) return;

  jokeSetupEl.textContent = currentJoke.setup;
  jokeAnswerEl.textContent = currentJoke.answer;
  jokeAnswerEl.classList.add("hidden");
  revealBtn.disabled = false;

  const likesForJoke = likeMap[currentJoke.id] || 0;
  likeCountEl.textContent = likesForJoke;

  jokeIndexLabel.textContent = "Fresh joke from the cloud";
}

function handleNewJoke() {
  if (isLoading) return;
  fetchJokeFromApi();
}

function handleReveal() {
  if (!currentJoke) return;
  jokeAnswerEl.classList.remove("hidden");
  revealBtn.disabled = true;
}

function handleLike() {
  if (!currentJoke) return;
  likeMap[currentJoke.id] = (likeMap[currentJoke.id] || 0) + 1;
  likeCountEl.textContent = likeMap[currentJoke.id];
  saveLikes();
}

function init() {
  loadLikes();
  fetchJokeFromApi();

  newJokeBtn.addEventListener("click", handleNewJoke);
  revealBtn.addEventListener("click", handleReveal);
  likeBtn.addEventListener("click", handleLike);
}

document.addEventListener("DOMContentLoaded", init);

