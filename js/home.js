/* Home page: the next-word demo, one sample scenario, and buttons that follow your progress. */

document.addEventListener("DOMContentLoaded", () => {
  initDemo(document.getElementById("demo"));

  const sample = document.getElementById("sample-scenario");
  Scenarios.bind(sample, Scenarios.ITEMS[sample.dataset.scenario]);

  document.getElementById("badge-strip").replaceChildren(...SL.BADGES.map(badge => {
    const li = document.createElement("li");
    li.innerHTML = SL.badgeSVG(badge);
    li.append(badge.name);
    return li;
  }));

  paintContinue();
  document.addEventListener("sl:update", paintContinue);
});

/* The main button leads to the visitor's next unfinished step */
function paintContinue() {
  const next = SL.nextStep();
  const started = SL.totalXP() > 0;
  document.querySelectorAll("[data-continue]").forEach(btn => {
    btn.textContent = !next ? "Open your dashboard" : started ? `Continue module ${next.module}` : "Start module 1";
    btn.href = !next ? "dashboard.html" : started ? next.href : "fundamentals.html";
  });
  document.getElementById("dashboard-link").hidden = !next; // the main button already goes there
}

/* ---------- The next-word demo ---------- */

function initDemo(root) {
  const OPENING = ["AI", "is", "a", "set", "of", "tools", "that", "find"]; // from Module 1's first key idea
  const MAX_WORDS = 14;
  const $ = id => root.querySelector(`#demo-${id}`);
  const line = root.querySelector(".sentence"), list = root.querySelector(".guesses");
  const context = $("context"), rest = $("rest"), source = $("source"), pick = $("pick"), reset = $("reset"), retry = $("retry");
  const rows = [...list.querySelectorAll(".row")];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  let model = null;
  let sentence = []; // words chosen so far, each with the odds it had
  let options = [];  // what the model expects next

  const last = () => sentence.at(-1).word;
  const ended = () => last() === TinyModel.END;

  // The training text is this course: the lessons in modules 1 and 2
  async function readLessons() {
    const pages = await Promise.all(["fundamentals.html", "tools.html"].map(async url => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url} answered ${res.status}`);
      const page = new DOMParser().parseFromString(await res.text(), "text/html");
      return [...page.querySelectorAll("[data-lesson] :is(h2, h3, h4, p, li, dt, dd, th, td)")]
        .filter(el => !el.closest(".activity, .check, .finish, figure"))
        .map(el => { el.querySelectorAll(".cite, svg").forEach(mark => mark.remove()); return el.textContent.trim(); })
        .map(text => (/[.!?]["”)]?$/.test(text) ? text : `${text}.`));
    }));
    return pages.flat().join(" ");
  }

  async function load() {
    list.classList.add("is-loading");
    retry.hidden = true;
    try {
      model = TinyModel.train(await readLessons());
      source.textContent = `This model learned from the ${model.words.toLocaleString("en-US")} words in modules 1 and 2, here in your browser. It looks back only one word, so its sentences drift.`;
    } catch {
      model = TinyModel.train(document.getElementById("demo-sample").textContent);
      source.textContent = `The lessons didn’t load, so this model learned from a ${model.words}-word sample instead. Check your connection and try again.`;
      retry.hidden = false;
    }
    list.classList.remove("is-loading");
    rows.forEach(row => { row.disabled = false; });
    reset.disabled = false;
    begin(OPENING);
  }

  // Start from some words the model has seen in this order
  function begin(words) {
    sentence = [{ word: words[0] }];
    for (const word of words.slice(1)) {
      const guess = TinyModel.guesses(model, last()).find(g => g.key === word);
      if (!guess) break;
      sentence.push(guess);
    }
    paint();
  }

  function paint() {
    const full = !ended() && sentence.length >= MAX_WORDS;
    options = full ? [] : TinyModel.guesses(model, last());

    TinyModel.paintSentence(line, sentence);
    if (!full && !ended()) {
      const blank = document.createElement("span");
      blank.className = "blank";
      const tail = document.createElement("span"), word = line.lastElementChild;
      tail.className = "tail";
      word.replaceWith(tail);
      tail.append(word, " ", blank);
    }
    TinyModel.paintGuesses(rows, options);

    const more = options.length - rows.length;
    rest.textContent = more > 0 ? `and ${more} other ${more === 1 ? "word" : "words"}` : "";
    pick.disabled = full;
    context.textContent =
      full ? `This demo stops at ${MAX_WORDS} words. Start over to write another sentence.`
      : ended() ? "To open the next sentence, the model expects"
      : `After “${last()}”, the model expects`;
  }

  function choose(guess, origin) {
    const from = origin.getBoundingClientRect();
    const held = document.activeElement, byKeyboard = held.matches(":focus-visible");
    if (ended()) sentence = [];
    sentence.push(guess);
    paint();
    slide(from);
    // If the button just pressed is gone, the keyboard needs a new place to be
    if (byKeyboard && (held.disabled || held.closest("[hidden]"))) firstButton().focus();
  }

  const firstButton = () => rows.find(row => !row.closest("[hidden]")) || reset;

  // Carry the chosen word from the list into the blank
  function slide(from) {
    const word = [...line.querySelectorAll(".w")].at(-1);
    if (calm.matches || !word) return;
    const to = word.getBoundingClientRect();
    const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.height / to.height})`;
    word.style.transformOrigin = "0 0";
    word.animate([{ transform: start }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" });
  }

  rows.forEach((row, i) => row.addEventListener("click", () => choose(options[i], row.querySelector(".row-name"))));
  pick.addEventListener("click", () => {
    const guess = TinyModel.sample(options);
    const row = rows[options.indexOf(guess)];
    choose(guess, row ? row.querySelector(".row-name") : rest);
  });
  reset.addEventListener("click", () => begin(OPENING.slice(0, 1)));
  retry.addEventListener("click", async () => {
    const byKeyboard = retry.matches(":focus-visible");
    await load();
    if (byKeyboard) (retry.hidden ? firstButton() : retry).focus();
  });

  load();
}
