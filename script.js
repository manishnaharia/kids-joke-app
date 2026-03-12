// Using JokeAPI with Safe Mode and friendly categories for kid-style Q&A jokes
// Docs: https://jokeapi.dev
const API_URL =
  "https://v2.jokeapi.dev/joke/Pun,Misc?type=twopart&safe-mode&amount=10&blacklistFlags=nsfw,religious,political,racist,sexist,explicit";
const STORAGE_KEY = "giggle-garden-likes";

const jokeSetupEl = document.getElementById("jokeSetup");
const jokeAnswerEl = document.getElementById("jokeAnswer");
const newJokeBtn = document.getElementById("newJokeBtn");
const revealBtn = document.getElementById("revealBtn");
const likeBtn = document.getElementById("likeBtn");
const likeCountEl = document.getElementById("likeCount");
const jokeIndexLabel = document.getElementById("jokeIndexLabel");

let jokes = [];
let currentJokeIndex = -1;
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

async function fetchJokesFromApi() {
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

    const rawJokes = Array.isArray(data.jokes) ? data.jokes : [data];

    jokes = rawJokes
      .map((item, index) => {
        const id = item.id ?? `api-${index}`;

        if (item.type === "twopart" && item.setup && item.delivery) {
          return { id, setup: item.setup, answer: item.delivery };
        }

        return null;
      })
      .filter((j) => j && j.setup && j.answer);

    if (!jokes.length) {
      throw new Error("No jokes received from API");
    }

    showJoke(0);
  } catch (err) {
    console.error(err);
    jokeSetupEl.textContent =
      "Hmm, I couldn't reach the joke garden right now. Please check your internet or API URL.";
    jokeAnswerEl.textContent = "";
    jokeAnswerEl.classList.add("hidden");
    revealBtn.disabled = true;
    jokeIndexLabel.textContent = "No jokes loaded";
  } finally {
    isLoading = false;
  }
}

function getRandomJokeIndex(excludeIndex) {
  if (jokes.length <= 1) return 0;
  let idx;
  do {
    idx = Math.floor(Math.random() * jokes.length);
  } while (idx === excludeIndex);
  return idx;
}

function showJoke(index) {
  const joke = jokes[index];
  currentJokeIndex = index;
  jokeSetupEl.textContent = joke.setup;
  jokeAnswerEl.textContent = joke.answer;
  jokeAnswerEl.classList.add("hidden");
  revealBtn.disabled = false;

  const likesForJoke = likeMap[joke.id] || 0;
  likeCountEl.textContent = likesForJoke;

  jokeIndexLabel.textContent = `Joke ${index + 1} of ${jokes.length}`;
}

function handleNewJoke() {
  if (!jokes.length || isLoading) return;
  const nextIndex = getRandomJokeIndex(currentJokeIndex);
  showJoke(nextIndex);
}

function handleReveal() {
  if (currentJokeIndex === -1) return;
  jokeAnswerEl.classList.remove("hidden");
  revealBtn.disabled = true;
}

function handleLike() {
  if (currentJokeIndex === -1) return;
  const joke = jokes[currentJokeIndex];
  likeMap[joke.id] = (likeMap[joke.id] || 0) + 1;
  likeCountEl.textContent = likeMap[joke.id];
  saveLikes();
}

function init() {
  loadLikes();
  fetchJokesFromApi();

  newJokeBtn.addEventListener("click", handleNewJoke);
  revealBtn.addEventListener("click", handleReveal);
  likeBtn.addEventListener("click", handleLike);
}

document.addEventListener("DOMContentLoaded", init);

