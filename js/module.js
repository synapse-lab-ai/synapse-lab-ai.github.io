/* The three module pages share this: finishing lessons, reading times and the quiz. */

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-lesson]").forEach(initLesson);
  initQuiz(document.querySelector("form.quiz"), window.QUIZ);
  followReading(document.querySelector(".lesson-nav"));
});

// Darken the pill of the part you are reading
function followReading(nav) {
  const links = [...nav.querySelectorAll("a")];
  const parts = links.map(a => document.querySelector(a.hash));
  const mark = () => {
    const line = innerHeight * 0.4;
    let now = -1;
    parts.forEach((part, i) => { if (part.getBoundingClientRect().top <= line) now = i; });
    links.forEach((a, i) => { i === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
  };
  addEventListener("scroll", mark, { passive: true });
  mark();
}

function initLesson(section) {
  const id = section.dataset.lesson;
  const { title } = SL.STEPS.find(s => s.id === id);
  const btn = section.querySelector(".complete-btn");
  const status = section.querySelector(".status");
  const stamp = section.querySelector(".stamp");

  // Reading time at 200 words a minute, without the activity and the buttons
  const words = [...section.querySelectorAll("p, li, dt, dd, th, td, h3, h4")]
    .filter(el => !el.closest(".activity, .finish"))
    .reduce((sum, el) => sum + el.textContent.trim().split(/\s+/).length, 0);
  const minutes = Math.ceil(words / 200);
  section.querySelector("[data-minutes]").textContent = `About ${minutes} minute${minutes === 1 ? "" : "s"}`;

  // aria-disabled keeps the keyboard focus on the button after it is pressed
  btn.addEventListener("click", () => SL.completeLesson(id, title));

  const paint = () => {
    const done = Boolean(SL.state.lessons[id]);
    btn.setAttribute("aria-disabled", done);
    btn.classList.toggle("is-done", done);
    stamp.hidden = !done;
    btn.textContent = done ? "Lesson complete" : `Mark lesson complete, +${SL.XP.lesson} XP`;
    SL.write(status, !done ? "" : SL.canSave ? "Saved in this browser." : "Your browser blocks storage, so this won’t be saved.");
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
