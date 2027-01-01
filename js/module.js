/* The three module pages share this: one lesson at a time, the question that finishes each lesson,
   reading times, word meanings and the quiz. */

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-lesson]").forEach(initLesson);
  initQuiz(document.querySelector("form.quiz"), window.QUIZ);
  oneStepAtATime(document.querySelector(".lesson-nav"));
  initWords([...document.querySelectorAll("a.word")]);
});

// Dotted words open a small card with their meaning. The links lead to the glossary,
// so they still work without JavaScript or in an older browser.
function initWords(words) {
  const card = document.createElement("span");
  if (!card.showPopover) return;
  card.className = "word-card";
  card.popover = "auto"; // Escape or a click anywhere else closes it
  const meaning = document.createElement("span"), more = document.createElement("a");
  meaning.setAttribute("role", "status");
  more.textContent = "See it in the glossary";
  card.append(meaning, more);
  let current = null;

  const place = () => {
    const word = current.getClientRects()[0], box = card.getBoundingClientRect(), gap = 8;
    const below = word.bottom + gap + box.height < innerHeight;
    card.style.left = `${Math.max(gap * 2, Math.min(word.left, document.documentElement.clientWidth - box.width - gap * 2))}px`;
    card.style.top = `${below ? word.bottom + gap : Math.max(gap, word.top - gap - box.height)}px`;
  };

  const open = word => {
    current = word;
    word.after(card); // right after the word, so Tab goes into it
    const name = document.createElement("strong");
    name.textContent = word.dataset.word;
    more.href = word.href;
    card.showPopover();
    meaning.replaceChildren(name, ` ${word.dataset.meaning}`);
    place();
  };

  const isOpen = () => card.matches(":popover-open");
  card.addEventListener("beforetoggle", e => {
    if (e.newState === "closed" && card.contains(document.activeElement)) current.focus();
  });
  card.addEventListener("toggle", () => words.forEach(w => w.setAttribute("aria-expanded", w === current && isOpen())));
  const shut = () => { if (isOpen()) card.hidePopover(); };
  addEventListener("scroll", () => { if (isOpen()) place(); }, { passive: true });
  addEventListener("resize", shut);
  addEventListener("hashchange", shut);

  words.forEach(word => {
    word.setAttribute("role", "button");
    word.setAttribute("aria-expanded", "false");
    // The browser closes the card before the click arrives, so remember that this word had it open
    let pressedAgain = false;
    word.addEventListener("pointerdown", () => { pressedAgain = current === word && isOpen(); });
    word.addEventListener("click", e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // opens the glossary in a new tab
      e.preventDefault();
      const close = pressedAgain || (current === word && isOpen());
      pressedAgain = false;
      shut();
      if (!close) open(word);
    });
    word.addEventListener("keydown", e => { if (e.key === " ") { e.preventDefault(); word.click(); } });
  });
}

// Show one lesson at a time. The address decides which: tools.html#t2 opens lesson 2,
// so links, bookmarks and the Back button all work. Without JavaScript every lesson shows.
function oneStepAtATime(nav) {
  const sheets = [...document.querySelectorAll(".sheets > .sheet")];
  const modules = document.querySelector(".next-module");
  const links = [...nav.querySelectorAll("a")];
  const parts = links.map(a => document.querySelector(a.hash));
  let open = null;

  // Darken the pill of the part you are reading
  const mark = () => {
    const line = innerHeight * 0.4;
    let now = -1;
    parts.forEach((part, i) => {
      if (!open.contains(part)) return;
      if (now === -1 || part.getBoundingClientRect().top <= line) now = i;
    });
    links.forEach((a, i) => { i === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
  };

  const show = sheet => {
    open = sheet;
    sheets.forEach(s => { s.hidden = s !== sheet; });
    modules.hidden = sheet !== sheets.at(-1);
    mark();
  };

  // Bring the chosen part into view and move the keyboard there, so Tab carries on from it
  const go = target => {
    const sheet = target.closest(".sheet");
    show(sheet);
    const pinned = getComputedStyle(nav).position === "sticky";
    (target === sheet && !pinned ? nav : target).scrollIntoView({ behavior: "instant" });
    const heading = target.querySelector("h2, h3");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };

  const wanted = () => {
    const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    return el && el.closest(".sheet") ? el : null;
  };

  addEventListener("hashchange", () => {
    const target = wanted();
    if (target) go(target);
    else if (!location.hash) show(sheets[0]);
  });
  addEventListener("scroll", mark, { passive: true });

  const first = wanted();
  first ? go(first) : show(sheets[0]);
  document.querySelector(".one-lesson").classList.add("ready");
}

function initLesson(section) {
  const id = section.dataset.lesson;
  const { title } = SL.STEPS.find(s => s.id === id);
  const btn = section.querySelector(".complete-btn");
  const status = section.querySelector(".status");
  const stamp = section.querySelector(".stamp");
  const check = section.querySelector(".check");
  const choices = [...check.querySelectorAll("input")];
  const right = Number(check.dataset.answer);

  // Reading time at 200 words a minute, without the activity, the question and the buttons
  const words = [...section.querySelectorAll("p, li, dt, dd, th, td, h3, h4")]
    .filter(el => !el.closest(".activity, .check, .finish"))
    .reduce((sum, el) => sum + el.textContent.trim().split(/\s+/).length, 0);
  const minutes = Math.ceil(words / 200);
  section.querySelector("[data-minutes]").textContent = `About ${minutes} minute${minutes === 1 ? "" : "s"}`;

  // aria-disabled keeps the keyboard focus on the button after it is pressed
  btn.addEventListener("click", () => {
    if (SL.state.lessons[id]) return;
    const picked = choices.findIndex(input => input.checked);
    if (picked === right) return SL.completeLesson(id, title);
    status.classList.add("wrong");
    SL.write(status, picked === -1 ? "Choose an answer first." : `Not quite. ${check.dataset.hint}`);
  });

  // A new choice clears the last message, so the same message is read out again next time
  const clear = () => { status.classList.remove("wrong"); SL.write(status, ""); };
  check.addEventListener("change", clear);

  const paint = () => {
    const done = Boolean(SL.state.lessons[id]);
    btn.setAttribute("aria-disabled", done);
    btn.classList.toggle("is-done", done);
    stamp.hidden = !done;
    btn.textContent = done ? "Lesson complete" : `Check my answer, +${SL.XP.lesson} XP`;

    // A finished lesson shows the right answer. The choices lock, and open again if progress is cleared.
    if (check.classList.contains("graded") !== done) {
      check.classList.toggle("graded", done);
      choices.forEach((input, i) => {
        const label = input.closest(".opt");
        input.checked = done && i === right;
        input.disabled = done;
        label.classList.toggle("correct", done && i === right);
        label.querySelector(".tag").textContent = done && i === right ? "Correct" : "";
      });
      clear();
    }
    if (done) SL.write(status, SL.canSave ? "Saved in this browser." : "Your browser blocks storage, so this won’t be saved.");
  };
  paint();
  document.addEventListener("sl:update", paint);
}

function initQuiz(form, questions) {
  const list = form.querySelector(".questions");
  const result = form.querySelector(".quiz-result");
  const submit = form.querySelector(".submit-btn");
  const retry = form.querySelector(".retry-btn");

  const make = (tag, className, text = "") => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = text;
    return el;
  };

  questions.forEach((q, i) => {
    const set = make("fieldset");
    const legend = make("legend", "", `${i + 1}. ${q.q}`);
    const missing = make("span", "missing", "Choose an answer.");
    missing.hidden = true;
    legend.append(missing);
    set.append(legend);
    q.options.forEach((text, j) => {
      const input = make("input");
      Object.assign(input, { type: "radio", name: `q${i}`, value: j });
      const label = make("label", "opt");
      label.append(input, make("span", "", text), make("span", "tag"));
      set.append(label);
    });
    set.append(make("p", "explain", q.why));
    list.append(set);
  });

  form.addEventListener("change", e => {
    e.target.closest("fieldset").querySelector(".missing").hidden = true;
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    const answers = questions.map((_, i) => form.querySelector(`input[name="q${i}"]:checked`));
    answers.forEach((answer, i) => { list.children[i].querySelector(".missing").hidden = Boolean(answer); });
    const skipped = answers.findIndex(answer => !answer);
    if (skipped !== -1) {
      form.querySelector(`input[name="q${skipped}"]`).focus();
      return;
    }

    let score = 0;
    questions.forEach((q, i) => {
      const chosen = Number(answers[i].value);
      if (chosen === q.answer) score++;
      list.children[i].querySelectorAll(".opt").forEach((label, j) => {
        const right = j === q.answer, picked = j === chosen;
        label.classList.toggle("correct", right);
        label.classList.toggle("incorrect", picked && !right);
        label.querySelector(".tag").textContent = right ? (picked ? "Your answer, correct" : "Correct answer") : picked ? "Your answer" : "";
        label.querySelector("input").disabled = true;
      });
    });
    form.classList.add("graded");

    SL.recordQuiz(form.dataset.quiz, score, form.dataset.title);
    const best = SL.state.quizzes[form.dataset.quiz];
    result.textContent = [
      `${score} of ${questions.length} correct.`,
      score >= SL.PASS_SCORE ? "You passed." : `You need ${SL.PASS_SCORE} to pass. Read the notes under each question, then try again.`,
      score < best ? `Your best score is still ${best} of ${questions.length}.` : "",
    ].join(" ").trim();
    submit.hidden = true;
    retry.hidden = false;
    result.focus();
  });

  retry.addEventListener("click", () => {
    form.reset();
    form.classList.remove("graded");
    form.querySelectorAll(".opt").forEach(label => {
      label.classList.remove("correct", "incorrect");
      label.querySelector(".tag").textContent = "";
      label.querySelector("input").disabled = false;
    });
    result.textContent = "";
    submit.hidden = false;
    retry.hidden = true;
    form.querySelector("input").focus();
  });
}
