/* "Make the call": six decisions about using AI. Module 3 shows all of them, the home page shows one. */

const Scenarios = (() => {
  const CHOICES = { ok: "Fine to do", ask: "Check the rules first", no: "Crosses the line" };

  const ITEMS = [
    {
      text: "You paste your finished history essay into an AI tool and ask it to list grammar mistakes. You fix them yourself.",
      answer: "ok",
      why: "This is like using a spell checker. The ideas and the writing are still yours. If your teacher has banned all AI, skip this too.",
    },
    {
      text: "Your take-home quiz says “no outside help.” You ask a chatbot to solve question 4.",
      answer: "no",
      why: "The rules for this task were already stated. Asking AI is the same as asking another person for the answer.",
    },
    {
      text: "You ask an AI to write your college application essay, then change a few words so it sounds like you.",
      answer: "no",
      why: "The essay is meant to show who you are. Presenting AI writing as your own story is dishonest, even with edits. Read each college’s AI rules before you apply.",
    },
    {
      text: "You use an AI image generator to make a poster image for a class project and don’t mention it.",
      answer: "ask",
      why: "Some teachers allow AI images and some don’t. Either way, say that the image was AI-generated, the same way you would credit a photo you found.",
    },
    {
      text: "Before a chemistry test, you ask an AI to quiz you with practice questions on balancing equations.",
      answer: "ok",
      why: "Studying this way builds your own understanding. Double-check any answer key it gives you, because AI can make arithmetic mistakes.",
    },
    {
      text: "To get better feedback, you paste a group chat with your friends’ names and messages into an AI tool.",
      answer: "no",
      why: "Those messages belong to your friends too. Don’t share other people’s personal information with an AI service unless they agree.",
    },
  ];

  // Wire up one scenario. `root` holds three .choice buttons and a .feedback paragraph.
  function bind(root, item, onAnswer = () => {}) {
    const buttons = [...root.querySelectorAll(".choice")];
    const feedback = root.querySelector(".feedback");
    buttons.forEach(btn => btn.addEventListener("click", () => {
      buttons.forEach(b => b.setAttribute("aria-pressed", b === btn));
      const same = btn.dataset.choice === item.answer;
      const verdict = document.createElement("strong");
      verdict.className = same ? "verdict same" : "verdict";
      verdict.textContent = same
        ? "Good call."
        : `Our answer is “${CHOICES[item.answer]}.”`;
      feedback.replaceChildren(verdict, " ", item.why);
      onAnswer(same);
    }));
  }

  // Build a scenario from scratch and add it to a list
  function build(list, item, onAnswer) {
    const li = document.createElement("li");
    const text = document.createElement("p");
    text.textContent = item.text;
    text.id = `scenario-${ITEMS.indexOf(item) + 1}`;
    const group = document.createElement("div");
    group.className = "choices";
    group.setAttribute("role", "group");
    group.setAttribute("aria-labelledby", text.id);
    for (const [key, label] of Object.entries(CHOICES)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.dataset.choice = key;
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = label;
      group.append(btn);
    }
    const feedback = document.createElement("p");
    feedback.className = "feedback";
    feedback.setAttribute("aria-live", "polite");
    li.append(text, group, feedback);
    list.append(li);
    bind(li, item, onAnswer);
  }

  return { ITEMS, bind, build };
})();
