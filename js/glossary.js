/* The glossary: show only the words that match what was typed. */

document.addEventListener("DOMContentLoaded", () => {
  const find = document.getElementById("find"), count = document.getElementById("find-count");
  const empty = document.getElementById("find-empty"), clear = document.getElementById("find-clear");
  const terms = [...document.querySelectorAll(".glossary > div")];

  function filter() {
    const wanted = find.value.trim().toLowerCase();
    terms.forEach(term => {
      // Look in the word and its meaning, and leave out the link under it
      term.hidden = ![...term.querySelectorAll("dt, .meaning")].some(el => el.textContent.toLowerCase().includes(wanted));
    });
    const shown = terms.filter(term => !term.hidden).length;
    SL.write(count, wanted ? `${shown} of ${terms.length} words` : `${terms.length} words`);
    empty.hidden = shown > 0;
  }

  find.addEventListener("input", filter);
  clear.addEventListener("click", () => {
    find.value = "";
    filter();
    find.focus();
  });
  filter();
});
