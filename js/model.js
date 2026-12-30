/* A tiny next-word model. The home page demo and the Module 1 activity both run on it.

   How it learns:  read some text and count which word follows which.
   How it guesses: turn those counts into percentages. */

const TinyModel = (() => {
  const END = "."; // one token that means "the sentence stops here"

  // Split text into words. Periods inside numbers (34.7) stay put.
  function tokenize(text) {
    return text
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[.!?]+(?=\s|$|["\u201D)])/g, ` ${END} `)
      .replace(/[^\p{L}\p{N}'.\s-]/gu, " ")
      .split(/\s+/)
      .map(t => (t === END ? t : t.replace(/^['.-]+|['.-]+$/g, "")))
      .filter(Boolean);
  }

  function bump(table, key, value) {
    if (!table.has(key)) table.set(key, new Map());
    const row = table.get(key);
    row.set(value, (row.get(value) || 0) + 1);
  }

  function train(text) {
    const tokens = tokenize(text);
    const follows = new Map();   // word -> { next word -> times seen }
    const spellings = new Map(); // word -> { spelling -> times seen }, so "AI" keeps its capitals
    let words = 0;

    tokens.forEach((token, i) => {
      const key = token.toLowerCase();
      const next = tokens[i + 1];

      if (token !== END) {
        words++;
        // A capital at the start of a sentence says nothing about the word itself
        const opensSentence = i === 0 || tokens[i - 1] === END;
        const isAcronym = /\p{Lu}.*\p{Lu}/u.test(token);
        bump(spellings, key, opensSentence && !isAcronym ? key : token);
      }
      if (next !== undefined && !(token === END && next === END)) {
        bump(follows, key, next.toLowerCase());
      }
    });

    return { follows, spellings, words, vocabulary: spellings.size };
  }

  function spell(model, key) {
    const row = model.spellings.get(key);
    return row ? [...row].sort((a, b) => b[1] - a[1])[0][0] : key;
  }

  // Every word seen after `word`, most likely first
  function guesses(model, word) {
    const row = model.follows.get(word.toLowerCase());
    if (!row) return [];
    const total = [...row.values()].reduce((sum, n) => sum + n, 0);
    return [...row]
      .map(([key, n]) => ({ key, word: spell(model, key), times: n, p: n / total }))
      .sort((a, b) => b.times - a.times);
  }

  // Pick one guess at random, so a word with a 20% chance is picked about 1 time in 5
  function sample(list) {
    let r = Math.random();
    for (const guess of list) if ((r -= guess.p) <= 0) return guess;
    return list[list.length - 1];
  }

  /* ---------- Drawing it ---------- */

  // Likelihood as type: 200 (almost never) to 800 (certain)
  const weight = p => Math.round(200 + 600 * Math.sqrt(p));

  // Show the top guesses in a fixed set of rows: the word, its odds and a bar.
  // Without a list (nothing trained yet) every row is left as a blank line.
  function paintGuesses(rows, list) {
    rows.forEach((row, i) => {
      const guess = list?.[i];
      const ends = guess?.word === END;
      const name = row.querySelector(".row-name");
      name.textContent = ends ? "end the sentence" : guess?.word ?? "";
      name.classList.toggle("ends", ends);
      name.style.fontWeight = guess ? weight(guess.p) : "";
      row.querySelector(".row-note").textContent = guess ? `${Math.max(1, Math.round(guess.p * 100))}%` : "";
      row.querySelector(".bar > span").style.setProperty("--fill", guess ? guess.p : 0);
      row.parentElement.hidden = Boolean(list) && !guess;
    });
  }

  // Write a sentence where each word is as heavy as it was likely
  function paintSentence(line, words) {
    line.textContent = "";
    words.forEach(({ word, p }, i) => {
      const span = document.createElement("span");
      span.className = "w";
      span.textContent = i === 0 ? word[0].toUpperCase() + word.slice(1) : word;
      if (p) span.style.fontWeight = weight(p);
      if (i > 0 && word !== END) line.append(" ");
      line.append(span);
    });
  }

  return { END, tokenize, train, guesses, sample, weight, paintGuesses, paintSentence };
})();
