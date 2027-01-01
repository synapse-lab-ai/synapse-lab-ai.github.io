/* The three module activities, plus the AI use note and the digit reader in Module 3. Each one runs only if its container is on the page. */

document.addEventListener("DOMContentLoaded", () => {
  initTinyModel(document.getElementById("bigram"));
  initPromptBuilder(document.getElementById("prompt-builder"));
  initScenarios(document.getElementById("scenarios"));
  initUseNote(document.getElementById("use-note"));
  initDigitReader(document.getElementById("digit-reader"));
});

/* Copy an element's text. If the browser says no, select it so the visitor can copy it. */
async function copyText(el, advice) {
  try {
    await navigator.clipboard.writeText(el.textContent);
    SL.toast("Copied", advice);
  } catch {
    getSelection().selectAllChildren(el);
    SL.toast("Press Ctrl or Cmd + C", "The text is selected and ready to copy");
  }
}

/* ---------- Module 1: train a tiny language model ---------- */

function initTinyModel(root) {
  if (!root) return;
  const MIN_WORDS = 10, MAX_LENGTH = 15;
  const $ = id => root.querySelector(`#${id}`);
  const corpus = $("corpus"), start = $("start-word"), info = $("train-info"),
        guessLabel = $("guess-label"), write = $("gen-btn"), out = $("gen-out");
  const list = root.querySelector(".guesses"), rows = [...list.querySelectorAll(".row")];
  let model = null;

  // The start word exactly as the model would read it
  const startWord = () => TinyModel.tokenize(start.value).find(t => t !== TinyModel.END);

  function train() {
    const trained = TinyModel.train(corpus.value);
    if (trained.words < MIN_WORDS) {
      model = null;
      info.textContent = `Add more text first. The model needs at least ${MIN_WORDS} words to find any patterns.`;
    } else {
      model = trained;
      info.textContent = `Trained on ${model.words} words, ${model.vocabulary} of them different.`;
    }
    out.textContent = "";
    paint();
  }

  function paint() {
    const word = startWord();
    const guesses = model && word ? TinyModel.guesses(model, word) : null;
    TinyModel.paintGuesses(rows, guesses);
    list.setAttribute("aria-hidden", !guesses?.length); // blank lines mean nothing when read aloud
    write.disabled = !guesses?.length;
    SL.write(guessLabel,
      !model ? "Train the model to see which words it expects."
      : !word ? "Type a start word."
      : !guesses.length ? `The model never saw “${word}” in its training text, so it has no guess. Try a word from the text.`
      : `After “${word}”, the model expects`);
  }

  root.querySelector("#train-btn").addEventListener("click", train);
  start.addEventListener("input", paint);
  corpus.addEventListener("input", () => {
    if (model) SL.write(info, "The text has changed. Train the model again to use it.");
  });
  root.querySelectorAll("[data-corpus]").forEach(btn => btn.addEventListener("click", () => {
    corpus.value = document.getElementById(btn.dataset.corpus).textContent.trim();
    train();
  }));

  write.addEventListener("click", () => {
    const words = [{ word: startWord() }];
    while (words.length < MAX_LENGTH && words.at(-1).word !== TinyModel.END) {
      const guesses = TinyModel.guesses(model, words.at(-1).word);
      if (!guesses.length) break;
      words.push(TinyModel.sample(guesses));
    }
    TinyModel.paintSentence(out, words);
    SL.completeActivity("act-bigram");
  });

  paint();
}

/* ---------- Module 2: build a prompt in five parts ---------- */

function initPromptBuilder(root) {
  if (!root) return;
  const MIN_WORDS = 3;
  const parts = ["role", "context", "task", "format", "constraints"];
  const examples = {
    biology: {
      role: "Act as a patient biology tutor.",
      context: "I’m a 10th grader studying for a test on cell respiration. I understand glycolysis but get lost after that.",
      task: "Explain the Krebs cycle step by step, then ask me 3 questions to check I understood.",
      format: "Use short numbered steps and one everyday analogy. Keep it under 250 words.",
      constraints: "Wait for my replies before you give me the answers.",
    },
    essay: {
      role: "Act as a writing coach who gives feedback and never rewrites my work.",
      context: "I’ll paste my draft introduction for an English essay on The Great Gatsby. My teacher allows AI feedback but no AI writing.",
      task: "Point out where my thesis is unclear and what evidence would strengthen it.",
      format: "Give 3 bullet points, most important first.",
      constraints: "Don’t write any sentences for me. Quote my own words when you point to a problem.",
    },
  };

  const fields = Object.fromEntries(parts.map(p => [p, root.querySelector(`#pb-${p}`)]));
  const out = root.querySelector("#pb-out"), tip = root.querySelector("#pb-tip"),
        bar = root.querySelector("#pb-bar"), copy = root.querySelector("#pb-copy"), clear = root.querySelector("#pb-clear");
  const text = p => fields[p].value.trim();

  function paint() {
    const missing = parts.filter(p => text(p).split(/\s+/).filter(Boolean).length < MIN_WORDS);
    const written = parts.filter(text);
    const filled = parts.length - missing.length;

    out.textContent = written.length ? "" : "Your prompt appears here as you fill in the parts.";
    written.forEach((p, i) => {
      const mark = document.createElement("mark"); // each part keeps its color from the lesson
      mark.className = `p-${p}`;
      mark.textContent = text(p);
      out.append(i ? "\n\n" : "", mark);
    });
    out.classList.toggle("is-empty", !written.length);
    copy.disabled = clear.disabled = !written.length;
    bar.style.setProperty("--fill", filled / parts.length);
    SL.write(tip, missing.length
      ? `${filled} of ${parts.length} parts. Still to add: ${missing.join(", ")}.`
      : "All five parts are in. The AI knows who to be, who you are, what to do, how to answer and what to avoid.");
    if (!missing.length) SL.completeActivity("act-prompt");
  }

  function fill(values) {
    parts.forEach(p => { fields[p].value = values[p] || ""; });
    paint();
  }

  // Ask before wiping the visitor's own words. Empty fields and untouched examples are fine to replace.
  async function mayReplace(question, detail, yes) {
    const untouched = [{}, ...Object.values(examples)].some(ex => parts.every(p => text(p) === (ex[p] || "")));
    return untouched || SL.ask({ question, detail, yes, no: "Keep my prompt" });
  }

  parts.forEach(p => fields[p].addEventListener("input", paint));
  root.querySelectorAll("[data-example]").forEach(btn => btn.addEventListener("click", async () => {
    if (await mayReplace("Use this example?", "It replaces everything you typed.", "Use the example")) fill(examples[btn.dataset.example]);
  }));
  clear.addEventListener("click", async () => {
    if (!await mayReplace("Clear your prompt?", "Everything you typed will be gone.", "Clear my prompt")) return;
    fill({});
    fields.role.focus();
  });
  copy.addEventListener("click", () => copyText(out, "Paste it into a chatbot to try it"));

  paint();
}

/* ---------- Module 3: make the call ---------- */

function initScenarios(root) {
  if (!root) return;
  const list = root.querySelector(".scenarios"), count = root.querySelector(".count"), bar = root.querySelector(".bar > span"),
        back = root.querySelector(".scenario-back"), next = root.querySelector(".scenario-next"), result = root.querySelector(".scenario-result");
  const total = Scenarios.ITEMS.length;
  const first = new Map(); // item -> did the visitor's first choice match ours?
  let at = 0;

  Scenarios.ITEMS.forEach(item => Scenarios.build(list, item, same => {
    if (!first.has(item)) first.set(item, same);
    paint();
    if (first.size === total) SL.completeActivity("act-scenarios");
  }));
  const cards = [...list.children];

  // One card at a time. Next appears once you have decided, so nobody skips past the reason.
  function paint() {
    const done = first.size === total;
    cards.forEach((card, i) => { card.hidden = i !== at; });
    SL.write(count, `Scenario ${at + 1} of ${total}`);
    bar.style.setProperty("--fill", first.size / total);
    back.hidden = at === 0;
    next.hidden = at === total - 1 || !first.has(Scenarios.ITEMS[at]);
    const agreed = [...first.values()].filter(Boolean).length;
    SL.write(result, done ? `All six decided. Your first choice matched ours on ${agreed} of ${total}. Where we differ, your school’s rules decide.` : "");
  }

  // Move the keyboard to the new scenario, so it is read out and Tab goes to its choices
  function turn(step) {
    at += step;
    paint();
    const text = cards[at].querySelector("p");
    text.tabIndex = -1;
    text.focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: "instant" });
  }
  back.addEventListener("click", () => turn(-1));
  next.addEventListener("click", () => turn(1));
  paint();
}

/* ---------- Module 3: train an unfair digit reader, then fix it ---------- */

function initDigitReader(root) {
  if (!root) return;
  const slider = root.querySelector("#from-b"), learned = root.querySelector("#learned"), message = root.querySelector("#reader-message");
  const panels = Object.fromEntries(["a", "b"].map(g => [g, root.querySelector(`[data-group="${g}"]`)]));

  function paint() {
    const fromB = Number(slider.value);
    const examples = DigitReader.train(fromB);
    const score = {};
    for (const [group, panel] of Object.entries(panels)) {
      const results = DigitReader.test(examples, group);
      score[group] = results.filter(r => r.right).length;
      panel.querySelector(".score").textContent = `${score[group]} of ${results.length} right`;
      panel.querySelector(".bar > span").style.setProperty("--fill", score[group] / results.length);
      panel.querySelector(".digits").innerHTML = results
        .map(r => `<span class="digit${r.right ? "" : " wrong"}">${DigitReader.draw(r.digit)}<span>${r.right ? "" : "✗ "}${r.said}</span></span>`).join("");
    }
    const all = score.a + score.b;
    learned.textContent = `${DigitReader.SIZE - fromB} digits from Group A and ${fromB} from Group B`;
    slider.setAttribute("aria-valuetext", learned.textContent);

    const numbers = `Group A gets ${score.a} of 10 and Group B gets ${score.b} of 10.`;
    const fair = score.a === score.b;
    const story = fair
      ? "Now it works equally well for both. You changed only the examples. The code stayed the same."
      : fromB === 0
        ? `It never saw a 1 with a long stroke, so it calls some of them 7s. The overall score is ${all} of 20, or ${all * 5}%, which hides who gets the mistakes.`
        : "Better, but every mistake still lands on Group B. Keep going.";
    SL.write(message, `${numbers} ${story}`);
    message.classList.toggle("fixed", fair);
  }

  slider.max = DigitReader.MOST_B;
  slider.value = 0; // some browsers remember the last position
  slider.addEventListener("input", paint);
  paint();
}

/* ---------- Module 3: a note that says how you used AI ---------- */

function initUseNote(root) {
  if (!root) return;
  const tool = root.querySelector("#note-tool"), out = root.querySelector("#note-out"), copy = root.querySelector("#note-copy");
  const boxes = [...root.querySelectorAll("input[type=checkbox]")];
  const list = items => items.length < 3 ? items.join(" and ") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

  function paint() {
    const uses = boxes.filter(b => b.checked).map(b => b.value);
    const ready = tool.value.trim() && uses.length;
    out.textContent = ready
      ? `I used ${tool.value.trim()} to ${list(uses)}. I checked what it gave me, and the final work is my own.`
      : "Name the tool and tick at least one use. Your note appears here.";
    out.classList.toggle("is-empty", !ready);
    copy.disabled = !ready;
  }

  root.addEventListener("input", paint);
  copy.addEventListener("click", () => copyText(out, "Add it to your assignment if every word is true"));
  paint();
}
