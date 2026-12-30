/* The dashboard: level, totals, next step, badges, recent activity and the certificate. */

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const ofType = type => SL.STEPS.filter(s => s.type === type);
  const doneCount = type => ofType(type).filter(s => SL.stepStatus(s).done).length;
  const date = (time, options) => new Date(time).toLocaleDateString("en-US", { month: "short", day: "numeric", ...options });

  function paintLevel() {
    const lv = SL.levelInfo(), left = SL.maxXP() - SL.totalXP();
    $("level").textContent = `Level ${lv.level}, ${lv.title}`;
    $("ring-level").textContent = lv.level;
    $("ring").style.setProperty("--fill", Math.min(1, lv.into / lv.needed));
    $("level-note").textContent =
      lv.next ? `${lv.needed - lv.into} XP to level ${lv.level + 1}, ${lv.next}.`
      : left ? `This is the top level. ${left} XP left to earn in the course.`
      : "This is the top level, and you’ve earned every point in the course.";
  }

  function paintNext() {
    const labels = { lesson: "Read", activity: "Do the activity", quiz: "Take the quiz" };
    const step = SL.nextStep();
    const retake = SL.STEPS.find(s => s.type === "quiz" && SL.state.quizzes[s.id] < SL.QUESTIONS);
    const target = step || retake;
    $("next").hidden = !target;
    if (!target) return;
    $("next").textContent = step ? `${labels[step.type]}: ${step.title}` : `Retake the quiz: ${retake.title}`;
    $("next").href = target.href;
  }

  function paintTotals() {
    const totals = {
      xp: [SL.totalXP(), SL.maxXP()],
      lessons: [doneCount("lesson"), ofType("lesson").length],
      activities: [doneCount("activity"), ofType("activity").length],
      quizzes: [doneCount("quiz"), ofType("quiz").length],
      badges: [Object.keys(SL.state.badges).length, SL.BADGES.length],
    };
    for (const [name, [have, all]] of Object.entries(totals)) $(`total-${name}`).textContent = `${have} of ${all}`;
  }

  function paintBadges() {
    $("badges").replaceChildren(...SL.BADGES.map(badge => {
      const earned = SL.state.badges[badge.id];
      const li = document.createElement("li");
      li.classList.toggle("earned", Boolean(earned));
      li.innerHTML = `${SL.badgeSVG(badge)}<strong></strong><span class="small"></span>`;
      li.querySelector("strong").textContent = badge.name;
      li.querySelector(".small").textContent = earned ? `Earned ${date(earned, { year: "numeric" })}` : badge.desc;
      return li;
    }));
  }

  function paintLog() {
    const entries = SL.state.log.slice(0, 6);
    $("log-empty").hidden = entries.length > 0;
    $("log").replaceChildren(...entries.map(({ t, label, xp }) => {
      const li = document.createElement("li");
      const what = document.createElement("span"), when = document.createElement("span");
      what.textContent = label;
      when.textContent = `${date(t)}, +${xp} XP`;
      li.append(what, when);
      return li;
    }));
  }

  function paintCertificate() {
    const left = SL.STEPS.filter(s => !SL.stepStatus(s).done).length;
    $("certificate-form").hidden = left > 0;
    $("certificate-note").textContent = left
      ? `Finish the course to print a certificate with your name on it. ${left} ${left === 1 ? "step" : "steps"} to go.`
      : "You finished the course. Your name goes on the page you print, and this site doesn’t save it.";
  }

  function paint() {
    paintLevel();
    paintNext();
    paintTotals();
    paintBadges();
    paintLog();
    paintCertificate();
    $("reset").setAttribute("aria-disabled", !SL.totalXP()); // unlike disabled, this keeps the keyboard focus
  }

  $("reset").addEventListener("click", async () => {
    if (!SL.totalXP()) return;
    const sure = await SL.ask({
      question: "Clear your progress?",
      detail: "Your XP, badges and quiz scores go back to zero. This can’t be undone.",
      yes: "Clear my progress",
      no: "Keep my progress",
    });
    if (!sure) return;
    SL.reset();
    SL.toast("Cleared", "Your progress is back to zero");
  });

  $("certificate-form").addEventListener("submit", e => {
    e.preventDefault();
    const name = $("certificate-name").value.trim();
    $("certificate-missing").hidden = Boolean(name);
    if (!name) return $("certificate-name").focus();

    $("print-name").textContent = name;
    $("print-date").textContent = date(SL.state.badges["ai-literate"], { month: "long", year: "numeric" });
    const page = document.documentElement;
    let opened = false;
    addEventListener("beforeprint", () => { opened = true; }, { once: true });
    addEventListener("afterprint", () => page.classList.remove("printing-certificate"), { once: true });
    page.classList.add("printing-certificate");
    print();
    // A site shown inside another page may not be allowed to print
    if (!opened) SL.toast("Can’t print here", "Open the site in its own tab and try again");
  });

  $("no-save").hidden = SL.canSave;
  paint();
  document.addEventListener("sl:update", paint);
});
