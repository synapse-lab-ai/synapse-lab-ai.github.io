/* Synapse Lab progress engine. Every page loads this file.
   All progress lives in this browser's localStorage: no accounts, no server.
   It also runs the menu, the header, the badges and every list of course steps. */

const SL = (() => {
  const KEY = "synapseLab.v1";
  const XP = { lesson: 20, activity: 15, perCorrect: 10 };
  const QUESTIONS = 5;  // in every quiz
  const PASS_SCORE = 4; // correct answers needed to pass

  const MODULES = [
    {
      id: "fundamentals", title: "How AI works", href: "fundamentals.html",
      lessons: [
        { id: "f1", title: "What AI is" },
        { id: "f2", title: "How machines learn" },
        { id: "f3", title: "Neural networks and chatbots" },
      ],
      activity: { id: "act-bigram", title: "Train a tiny language model", anchor: "bigram", lesson: "f3" },
      quiz: "q-fundamentals",
    },
    {
      id: "tools", title: "Using AI tools well", href: "tools.html",
      lessons: [
        { id: "t1", title: "The AI toolbox" },
        { id: "t2", title: "Writing prompts that work" },
        { id: "t3", title: "Studying with AI" },
      ],
      activity: { id: "act-prompt", title: "Build a prompt in five parts", anchor: "prompt-builder", lesson: "t2" },
      quiz: "q-tools",
    },
    {
      id: "ethics", title: "Using AI responsibly", href: "ethics.html",
      lessons: [
        { id: "e1", title: "Honesty and schoolwork" },
        { id: "e2", title: "Bias and fairness" },
        { id: "e3", title: "Privacy, accuracy and impact" },
      ],
      activity: { id: "act-scenarios", title: "Make the call: six scenarios", anchor: "scenarios", lesson: "e1" },
      quiz: "q-ethics",
    },
  ];

  // The 15 steps in the order they appear on the pages. Each activity follows the lesson it belongs to.
  const STEPS = MODULES.flatMap((m, i) => {
    const step = (type, id, title, anchor) => ({ type, id, title, href: `${m.href}#${anchor}`, moduleId: m.id, module: i + 1 });
    const activity = step("activity", m.activity.id, m.activity.title, m.activity.anchor);
    return [
      ...m.lessons.flatMap(l => {
        const lesson = step("lesson", l.id, l.title, l.id);
        return l.id === m.activity.lesson ? [lesson, activity] : [lesson];
      }),
      step("quiz", m.quiz, m.title, "quiz"),
    ];
  });

  // Five levels of 75 XP make 375, exactly what the whole course is worth
  const LEVELS = ["Curious", "Explorer", "Builder", "Practitioner", "AI-literate"];
  const XP_PER_LEVEL = 75;

  /* A badge is a colored shape with a small drawing inside.
     Hexagon: finish an activity. Shield: complete a module. The rest are milestones. */
  const bars = (...list) => list.map(([x, y, w, h]) => `<path d="M${x} ${y}h${w}v${h}h-${w}z"/>`).join("");
  const SHAPES = {
    circle: `<circle cx="32" cy="32" r="28"/>`,
    hex: `<path d="M32 2.5 57.5 17.2v29.6L32 61.5 6.5 46.8V17.2z"/>`,
    shield: `<path d="M32 2.5 57 11v19c0 17-11 26.5-25 31.5C18 56.5 7 47 7 30V11z"/>`,
    star: `<path d="m32 2 8.2 7.7 11.1-1.7 2 11 9.9 5.3L58.3 34l4.9 10-9.9 5.2-2 11-11.1-1.6L32 66l-8.2-7.4-11.1 1.6-2-11L.8 44l4.9-10L.8 24.3 10.7 19l2-11 11.1 1.7z" transform="translate(1.3 1) scale(.96 .91)"/>`,
  };
  const BLUE = "#2A4BD7", GREEN = "#1F7448", RED = "#B92F27", INK = "#1A2747";
  const BADGES = [
    { id: "first-step", name: "First step", desc: "Finish any lesson", shape: "circle", color: BLUE, art: `<path d="M8 40V28h11V18h11V8h10v32z"/>` },
    { id: "model-trainer", name: "Model trainer", desc: "Train the tiny language model", shape: "hex", color: BLUE, art: bars([5, 6, 38, 8], [5, 20, 26, 8], [5, 34, 14, 8]) },
    { id: "pattern-spotter", name: "Pattern spotter", desc: "Complete How AI works", shape: "shield", color: GREEN, art: bars([5, 5, 11, 11], [32, 5, 11, 11], [18.5, 18.5, 11, 11], [5, 32, 11, 11], [32, 32, 11, 11]) },
    { id: "prompt-engineer", name: "Prompt engineer", desc: "Build a prompt with all five parts", shape: "hex", color: BLUE, art: `<path d="M4 6h40v28H24L13 44V34H4z"/>` },
    { id: "tool-smith", name: "Tool smith", desc: "Complete Using AI tools well", shape: "shield", color: GREEN, art: `<path d="M4 15h12V7h16v8h12v11H4zM20 11v4h8v-4zM4 30h40v11H4z" fill-rule="evenodd"/>` },
    { id: "judgment-call", name: "Judgment call", desc: "Decide all six scenarios", shape: "hex", color: BLUE, art: `<path d="M22 4h4v6h15l6 17a8.5 8.5 0 0 1-17 0l5-13h-9v24h9v5H13v-5h9V14h-9l5 13a8.5 8.5 0 0 1-17 0L7 10h15z"/>` },
    { id: "ethics-guardian", name: "Ethics guardian", desc: "Complete Using AI responsibly", shape: "shield", color: GREEN, art: `<circle cx="24" cy="13" r="9"/><path d="M6 43c0-11 8-17 18-17s18 6 18 17z"/>` },
    { id: "perfect-score", name: "Perfect score", desc: "Get 5 out of 5 on any quiz", shape: "star", color: RED, art: `<path d="m24 3 6.4 13.7 15 1.9-11 10.3 2.8 14.9L24 36.5 10.8 43.8l2.8-14.9-11-10.3 15-1.9z"/>` },
    { id: "ai-literate", name: "AI-literate", desc: "Complete all three modules", shape: "star", color: INK, art: `<path d="M4 25l7-7 9 9L38 8l7 7-25 26z"/>` },
  ];

  /* ---------- Saving ---------- */

  const blank = () => ({ lessons: {}, activities: {}, quizzes: {}, badges: {}, log: [] });

  // Some browsers block storage. The dashboard says so when that happens.
  const canSave = (() => {
    try {
      localStorage.setItem(`${KEY}.test`, "1");
      localStorage.removeItem(`${KEY}.test`);
      return true;
    } catch { return false; }
  })();

  function load() {
    const fresh = blank();
    try {
      const saved = JSON.parse(localStorage.getItem(KEY)) || {};
      for (const part in fresh) if (saved[part] && typeof saved[part] === "object") fresh[part] = saved[part];
    } catch { /* blocked or damaged storage: start fresh and keep the page working */ }
    return fresh;
  }

  let state = load();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* canSave already told the visitor */ }
  }

  /* ---------- Reading progress ---------- */

  function totalXP() {
    const correct = Object.values(state.quizzes).reduce((sum, n) => sum + n, 0);
    return Object.keys(state.lessons).length * XP.lesson
      + Object.keys(state.activities).length * XP.activity
      + correct * XP.perCorrect;
  }

  const maxXP = () => LEVELS.length * XP_PER_LEVEL;

  function levelInfo(xp = totalXP()) {
    const i = Math.min(Math.floor(xp / XP_PER_LEVEL), LEVELS.length - 1);
    return { level: i + 1, title: LEVELS[i], next: LEVELS[i + 1], into: xp - i * XP_PER_LEVEL, needed: XP_PER_LEVEL };
  }

  // fill is how much of the step's bar to color in, from 0 to 1
  function stepStatus({ type, id }) {
    if (type === "quiz") {
      const score = state.quizzes[id];
      if (score === undefined) return { done: false, fill: 0, note: `${QUESTIONS * XP.perCorrect} XP` };
      return { done: score >= PASS_SCORE, fill: score / QUESTIONS, note: `${score} of ${QUESTIONS}` };
    }
    const done = Boolean((type === "lesson" ? state.lessons : state.activities)[id]);
    return { done, fill: done ? 1 : 0, note: done ? "Done" : `${XP[type]} XP` };
  }

  const nextStep = () => STEPS.find(s => !stepStatus(s).done);
  // How much of a module is finished, from 0 to 1
  function moduleProgress(id) {
    const steps = STEPS.filter(s => s.moduleId === id);
    return steps.filter(s => stepStatus(s).done).length / steps.length;
  }
  const moduleDone = id => moduleProgress(id) === 1;

  function earnedBadgeIds() {
    const has = {
      "first-step": Object.keys(state.lessons).length > 0,
      "model-trainer": state.activities["act-bigram"],
      "prompt-engineer": state.activities["act-prompt"],
      "judgment-call": state.activities["act-scenarios"],
      "pattern-spotter": moduleDone("fundamentals"),
      "tool-smith": moduleDone("tools"),
      "ethics-guardian": moduleDone("ethics"),
      "perfect-score": Object.values(state.quizzes).includes(QUESTIONS),
      "ai-literate": !nextStep(),
    };
    return BADGES.map(b => b.id).filter(id => has[id]);
  }

  /* ---------- Changing progress ---------- */

  // Every gain goes through here: apply it, award badges, save, then repaint the page
  function gain(label, apply) {
    const before = totalXP();
    apply();
    const earned = totalXP() - before;
    if (earned > 0) {
      state.log = [{ t: Date.now(), label, xp: earned }, ...state.log].slice(0, 30);
      toast(`+${earned} XP`, label);
    }
    for (const id of earnedBadgeIds().filter(id => !state.badges[id])) {
      state.badges[id] = Date.now();
      toast("New badge", BADGES.find(b => b.id === id).name);
    }
    const now = levelInfo();
    if (now.level > levelInfo(before).level) toast(`Level ${now.level}`, now.title);
    save();
    repaint();
  }

  function completeLesson(id, title) {
    if (!state.lessons[id]) gain(title, () => { state.lessons[id] = Date.now(); });
  }

  function completeActivity(id) {
    if (!state.activities[id]) gain(STEPS.find(s => s.id === id).title, () => { state.activities[id] = Date.now(); });
  }

  // The best score counts, so a retake earns XP only for the improvement
  function recordQuiz(id, score, title) {
    if (score <= state.quizzes[id]) return;
    gain(`${title} quiz, ${score} of ${QUESTIONS}`, () => { state.quizzes[id] = score; });
  }

  function reset() {
    state = blank();
    save();
    repaint();
  }

  /* ---------- Painting ---------- */

  function repaint() {
    const lv = levelInfo();
    const chip = document.querySelector(".xp-chip");
    chip.querySelector(".lvl").textContent = lv.level;
    chip.querySelector(".xp-num").textContent = `${totalXP()} XP`;
    chip.querySelector(".bar > span").style.setProperty("--fill", lv.into / lv.needed);
    chip.setAttribute("aria-label", `Level ${lv.level}, ${totalXP()} XP. Open your dashboard.`);

    // Links to a step get a tick and a note, wherever they are
    document.querySelectorAll("[data-step]").forEach(link => {
      const { done, note } = stepStatus(STEPS.find(s => s.id === link.dataset.step));
      link.classList.toggle("done", done);
      link.querySelector(".row-note").textContent = note;
    });

    document.querySelectorAll("[data-module]").forEach(el => {
      const part = moduleProgress(el.dataset.module);
      el.querySelector(".bar > span").style.setProperty("--fill", part);
      el.querySelector(".pct").textContent = part === 1 ? "Complete" : part ? `${Math.round(part * 100)}% done` : "Not started";
    });

    document.querySelectorAll(".levels").forEach(paintLevels);

    document.dispatchEvent(new CustomEvent("sl:update"));
  }

  // The five levels as a line, with the ones you have reached filled in
  function paintLevels(list) {
    const { level } = levelInfo();
    list.replaceChildren(...LEVELS.map((title, i) => {
      const li = document.createElement("li");
      li.classList.toggle("reached", i < level);
      if (i + 1 === level) li.setAttribute("aria-current", "step");
      li.innerHTML = `<span class="dot">${i + 1}</span><strong>${title}</strong><span class="small">${i * XP_PER_LEVEL} XP</span>`;
      return li;
    }));
  }

  // Where messages appear. It is on the page from the start, because screen readers
  // often skip the first message in an area they haven't seen before.
  const messages = document.createElement("div");
  messages.className = "toasts";
  messages.setAttribute("role", "status");
  messages.setAttribute("aria-atomic", "false"); // read out each new message on its own

  function toast(big, small) {
    const el = document.createElement("p");
    el.className = "toast";
    const strong = document.createElement("strong");
    strong.textContent = big;
    el.append(strong, " ", small);
    messages.append(el);
    while (messages.children.length > 3) messages.firstElementChild.remove();
    setTimeout(() => el.remove(), 4000);
  }

  // Asks before something is wiped. The answer is true only if the visitor chooses `yes`.
  // The question is part of the page because browsers block their own pop-ups when a site
  // is shown inside another page, and then the button would seem to do nothing.
  function ask({ question, detail, yes, no }) {
    const box = document.createElement("dialog");
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-labelledby", "ask-title");
    box.setAttribute("aria-describedby", "ask-detail");
    box.innerHTML = `
      <h2 id="ask-title">${question}</h2>
      <p id="ask-detail">${detail}</p>
      <div class="actions">
        <button class="btn" type="button" value="yes">${yes}</button>
        <button class="btn secondary" type="button" value="no" autofocus>${no}</button>
      </div>`;
    box.addEventListener("click", e => { if (e.target.value) box.close(e.target.value); });
    document.body.append(box);
    box.showModal();
    return new Promise(answer => box.addEventListener("close", () => { // also when Esc closes it
      box.remove();
      answer(box.returnValue === "yes");
    }));
  }

  // Writing the same words again would make a screen reader repeat them
  const write = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  const badgeSVG = b => `<svg viewBox="0 0 64 64" aria-hidden="true">
    <g fill="${b.color}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round">${SHAPES[b.shape]}</g>
    <g fill="#F5E04F" transform="translate(19.5 19) scale(.52)">${b.art}</g></svg>`;

  // Another tab changed the progress, or the Back button restored an old copy of the page
  const sync = () => { state = load(); repaint(); };
  addEventListener("storage", e => { if (e.key === KEY || e.key === null) sync(); });
  addEventListener("pageshow", e => { if (e.persisted) sync(); });

  document.addEventListener("DOMContentLoaded", () => {
    document.body.append(messages);
    const btn = document.querySelector(".menu-btn");
    const links = document.querySelector(".nav-links");
    const setMenu = open => {
      links.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open);
    };
    btn.addEventListener("click", () => setMenu(!links.classList.contains("open")));
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape" || !links.classList.contains("open")) return;
      setMenu(false);
      btn.focus();
    });
    document.querySelector("[data-year]").textContent = new Date().getFullYear();
    repaint();
  });

  return {
    MODULES, STEPS, BADGES, XP, QUESTIONS, PASS_SCORE, canSave,
    get state() { return state; },
    totalXP, maxXP, levelInfo, stepStatus, nextStep, moduleProgress,
    completeLesson, completeActivity, recordQuiz, reset, toast, ask, write, badgeSVG,
  };
})();
