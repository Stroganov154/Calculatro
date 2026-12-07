// =====================================================
//  CALCULATRO – herní logika (používá ji stránka game.html)
// =====================================================


// ---------- Základní nastavení hry ----------

// Kolik zmáčknutí kláves má hráč v každém kole (bez perků)
const BASE_PRESSES = 3;

// Kdo vyhraje 12. kolo, vyhrál hru (může ale hrát dál v endless módu)
const FINISH_ROUND = 12;

// Pod tímhle jménem se statistiky ukládají v prohlížeči (localStorage)
const STATS_KEY = "calculatro.statistics.v1";


// ---------- Perky (bonusy, které si hráč vybírá po vyhraném kole) ----------
// id = interní název, name = nadpis karty, description = popis na kartě,
// repeatable = jestli jde perk vybrat víckrát
const PERKS = [
  { id: "plus_press", name: "+2 press", description: "adds 2 press, cen be picked multiple times.", repeatable: true },
  { id: "two_digits", name: "Two Digits", description: "unlocks two digit numbers.", repeatable: false },
  { id: "unlock_multiply", name: "Unlock ×", description: "unlocks multiplication.", repeatable: false },
  { id: "unlock_minus", name: "Unlock −", description: "unlocks subtraction.", repeatable: false },
  { id: "odd_todd", name: "Odd Todd", description: "odd numbers are worth double points (1, 3, 5).", repeatable: false },
  { id: "even_steven", name: "Even Steven", description: "even numbers are worth double points (2, 4, 6).", repeatable: false }
];


// ---------- Stav hry (proměnné, které se během hry mění) ----------
// Počáteční hodnoty jim nastavuje funkce resetGame() níže.
let round;         // číslo aktuálního kola
let target;        // cíl – výsledek musí být aspoň takhle velký
let expression;    // co hráč zatím naťukal, např. "3+5*2"
let score;         // výsledek posledního výpočtu
let bestThisRun;   // nejlepší výsledek v této hře (jde do statistik)
let extraPresses;  // zmáčknutí navíc z perku "+2 press"
let ownedPerks;    // id získaných perků, např. ["two_digits", "odd_todd"]
let keyCounts;     // kolikrát byla která klávesa zmáčknuta (pro statistiky)
let roundPending;  // true = kolo je vyhrané a čeká se na výběr perku
let gameOver;      // true = hra skončila
let runWon;        // true = hráč prošel 12. kolem


// ---------- Prvky stránky, se kterými se pracuje nejčastěji ----------
const keypad = document.getElementById("keypad");
const keyButtons = keypad.querySelectorAll("button[data-key]"); // čísla a operátory
const backspaceButton = keypad.querySelector('[data-action="backspace"]');
const submitButton = document.getElementById("submit-expression"); // tlačítko "="
const perkChoices = document.getElementById("perk-choices");       // místo pro karty perků
const roundClearDialog = document.getElementById("round-clear-dialog");
const gameOverDialog = document.getElementById("game-over-dialog");


// ---------- Pomocné funkce ----------

// Zapíše text do prvku s daným id
function setText(id, text) {
  document.getElementById(id).textContent = text;
}

// Převede číslo na text. Od milionu výš použije vědeckou notaci
// se 3 desetinnými místy, např. 1365123 → "1,365e6"
function formatNumber(value) {
  value = Number(value);
  if (Math.abs(value) < 1e6 || !Number.isFinite(value)) {
    return String(value);
  }
  return value.toExponential(3).replace(".", ",").replace("e+", "e");
}

// Je znak číslice 0–9?
function isDigit(key) {
  return "0123456789".includes(key);
}

// Má hráč daný perk?
function hasPerk(id) {
  return ownedPerks.includes(id);
}

// Kolik zmáčknutí má hráč v kole celkem (základ + perky)
function pressLimit() {
  return BASE_PRESSES + extraPresses;
}

// Názvy získaných perků ("+2 press" se počítá zvlášť přes extraPresses)
function ownedPerkNames() {
  return PERKS.filter((perk) => hasPerk(perk.id)).map((perk) => perk.name);
}


// ---------- Nastaví všechno na začátek nové hry ----------
function resetGame() {
  round = 1;
  target = 2;
  expression = "";
  score = 0;
  bestThisRun = null;
  extraPresses = 0;
  ownedPerks = [];
  keyCounts = {};
  roundPending = false;
  gameOver = false;
  runWon = false;
}


// ---------- Které klávesy jsou odemčené ----------
// Číslo N se odemkne v N-tém kole, nula až v 10. kole.
// Plus funguje vždy, mínus a krát až s perkem.
// Klávesy ( ) ÷ , zůstávají zamčené pořád.
function isKeyUnlocked(key) {
  if (key === "0") return round >= 10;
  if (isDigit(key)) return Number(key) <= round;
  if (key === "+") return true;
  if (key === "-") return hasPerk("unlock_minus");
  if (key === "*") return hasPerk("unlock_multiply");
  return false;
}


// ---------- Vykreslování na obrazovku ----------

// Horní lišta (Round, Target) a cíl vedle velkého skóre
function showRoundInfo() {
  setText("round", round);
  setText("target", formatNumber(target));
  setText("score-target", formatNumber(target));
}

// Velký displej s naťukaným výrazem
function showExpression() {
  setText("expression", expression || "Press a key to start.");
}

// Zelený ukazatel, jak blízko je výsledek k cíli (0 až 100 %)
function showProgress(value) {
  const ratio = Math.min(Math.max(value / target, 0), 1);
  document.getElementById("progress").value = ratio;
  setText("progress-label", `${Math.round(ratio * 100)} % of target`);
}

// Panel "Presses": počty, čtverečky a zamykání tlačítek
function showPresses() {
  const limit = pressLimit();
  const used = expression.length;
  const left = Math.max(limit - used, 0);

  setText("presses-used", used);
  setText("presses-left", left);
  setText("presses-left-meter", left);

  // Čtverečky: zelený (is-on) = ještě zbývá, šedý (is-used) = použitý
  const dots = document.getElementById("presses-dots");
  dots.innerHTML = "";
  for (let i = 0; i < limit; i++) {
    const dot = document.createElement("span");
    dot.className = gameOver || roundPending || i < used ? "is-used" : "is-on";
    dots.append(dot);
  }

  // Tlačítko se vypne, když je zamčené, došla zmáčknutí,
  // nebo zrovna neběží kolo (výběr perku / konec hry)
  for (const button of keyButtons) {
    button.disabled = !isKeyUnlocked(button.dataset.key) || left === 0 || roundPending || gameOver;
  }
}

// Panel "Perks": seznam získaných perků
function showPerkList() {
  const list = document.getElementById("perk-list");
  list.innerHTML = "";

  if (extraPresses > 0) {
    list.innerHTML += `<li>+2 press (x${extraPresses})</li>`;
  }
  for (const name of ownedPerkNames()) {
    list.innerHTML += `<li>${name}</li>`;
  }

  // Text "No perks yet." je vidět, jen když je seznam prázdný
  document.getElementById("perk-empty").hidden = list.children.length > 0;
}

// Připraví obrazovku na nové kolo: prázdný výraz, skóre 0 a obnovené panely
function startRound() {
  expression = "";
  score = 0;
  setText("score", "0");
  showExpression();
  showRoundInfo();
  showPresses();
  showProgress(0);
  showPerkList();
}


// ---------- Výpočet výrazu ----------

// Perky Odd Todd a Even Steven zdvojnásobí některá čísla
function perkBonus(number) {
  if (hasPerk("odd_todd") && [1, 3, 5].includes(number)) return number * 2;
  if (hasPerk("even_steven") && [2, 4, 6].includes(number)) return number * 2;
  return number;
}

// Spočítá výraz, např. "2+3*4" → 14 (násobí se dřív než sčítá, jako v matice).
// Když výraz není celý (třeba končí na "+"), vrátí null.
function calculate(text) {
  // Rozseká text na čísla a znaménka: "12+3*-4" → ["12", "+", "3", "*", "-", "4"]
  const parts = text.match(/\d+|[+\-*]/g);
  const numbers = [];
  const operators = [];
  let sign = 1;

  // 1) Roztřídí části na čísla a operátory.
  //    Mínus na místě, kde má být číslo, udělá z čísla záporné.
  for (const part of parts) {
    const waitingForNumber = numbers.length === operators.length;

    if (!waitingForNumber) {
      operators.push(part);
    } else if (part === "-") {
      sign = -sign;
    } else if (isDigit(part[0])) {
      numbers.push(sign * perkBonus(Number(part)));
      sign = 1;
    } else {
      return null; // operátor tam, kde má být číslo (např. "+5")
    }
  }

  // Výraz musí končit číslem
  if (numbers.length === 0 || numbers.length === operators.length) {
    return null;
  }

  // 2) Spočítá výsledek. Násobení se počítá v "product",
  //    a když přijde + nebo −, hotová část se přičte do "total".
  let total = 0;
  let product = numbers[0];

  for (let i = 0; i < operators.length; i++) {
    const next = numbers[i + 1];
    if (operators[i] === "*") {
      product = product * next;
    } else {
      total = total + product;
      product = operators[i] === "+" ? next : -next;
    }
  }

  return total + product;
}


// ---------- Klávesy na kalkulačce ----------

// Číslo nebo operátor: přidá znak na konec výrazu
function pressKey(key) {
  // Dvě číslice za sebou jdou jen s perkem "Two Digits" (a nejvýš dvě)
  const lastNumber = expression.match(/\d+$/); // číslice na konci výrazu
  if (isDigit(key) && lastNumber) {
    if (!hasPerk("two_digits")) {
      setText("game-status", "Use an operator between digits.");
      return;
    }
    if (lastNumber[0].length >= 2) {
      setText("game-status", "Numbers can have at most two digits.");
      return;
    }
  }

  expression += key;
  keyCounts[key] = (keyCounts[key] || 0) + 1;
  setText("game-status", "");
  showExpression();
  showPresses();
}

// Backspace: smaže poslední znak (zmáčknutí se tím vrátí)
function deleteLastKey() {
  expression = expression.slice(0, -1);
  setText("game-status", "");
  showExpression();
  showPresses();
}

// "=": spočítá výraz a rozhodne, jestli hráč kolo vyhrál
function submitExpression() {
  if (expression === "") {
    setText("game-status", "Enter an expression first.");
    return;
  }

  const result = calculate(expression);
  if (result === null) {
    setText("game-status", "The expression is incomplete.");
    return;
  }

  // Zapamatuje si výsledek a nejlepší výsledek v této hře
  score = result;
  if (bestThisRun === null || result > bestThisRun) {
    bestThisRun = result;
  }

  setText("score", formatNumber(result));
  showProgress(result);

  // Pod cílem (nebo obří číslo Infinity) = konec hry, jinak je kolo vyhrané
  if (result < target || !Number.isFinite(result)) {
    endGame();
  } else {
    showRoundClear(result);
  }
}


// ---------- Okno "Round cleared" (výběr perku) ----------

// Přepíná v okně mezi kartami perků a tlačítky Finish / Continue
function showPerkPicker(show) {
  perkChoices.hidden = !show;
  document.getElementById("perk-choice-label").hidden = !show;
  document.getElementById("round-clear-actions").hidden = show;
}

// Otevře okno po vyhraném kole
function showRoundClear(result) {
  roundPending = true;
  const isFinal = round === FINISH_ROUND;

  setText("round-clear-round", round);
  setText("round-clear-title", isFinal ? `You reached round ${FINISH_ROUND}!` : "Pick a perk.");
  setText("round-clear-prompt", isFinal ? "Finish the run now or continue in endless mode." : "Pick a perk to continue.");
  setText("round-clear-diff", formatNumber(result - target));
  setText("round-clear-score", formatNumber(result));
  setText("round-clear-target", formatNumber(target));

  // Ve 12. kole se místo perků ukážou tlačítka Finish run / Continue endless
  showPerkPicker(!isFinal);
  if (isFinal) {
    runWon = true;
    setText("game-status", `You beat round ${FINISH_ROUND}. Finish the run or continue in endless mode.`);
  } else {
    showPerkChoices();
    setText("game-status", "Round cleared. Pick a perk.");
  }

  showPresses();
  roundClearDialog.showModal();
}

// Vybere až 3 náhodné perky a ukáže je jako karty.
// Perk, který hráč už má a nejde opakovat, se nenabízí.
function showPerkChoices() {
  const pool = PERKS.filter((perk) => perk.repeatable || !hasPerk(perk.id));
  perkChoices.innerHTML = "";

  for (let i = 0; i < 3 && pool.length > 0; i++) {
    // vytáhne z nabídky náhodný perk (aby se neopakoval)
    const randomIndex = Math.floor(Math.random() * pool.length);
    const perk = pool.splice(randomIndex, 1)[0];

    // karta perku = tlačítko s názvem a popisem
    const card = document.createElement("button");
    card.type = "button";
    card.className = "perk-card";
    card.innerHTML = `<strong>${perk.name}</strong><span>${perk.description}</span>`;
    card.addEventListener("click", () => choosePerk(perk));
    perkChoices.append(card);
  }
}

// Kliknutí na kartu: hráč dostane perk a začne další kolo
function choosePerk(perk) {
  if (perk.id === "plus_press") {
    extraPresses += 2;
  } else {
    ownedPerks.push(perk.id);
  }

  roundClearDialog.close();
  roundPending = false;

  // Další kolo: cíl se vynásobí číslem nového kola (2 → 4 → 12 → 48 → ...)
  round += 1;
  target = target * round;
  startRound();

  // V kolech 2–9 se odemkne nové číslo, v 10. kole nula
  let unlocked = "";
  if (round <= 9) unlocked = ` Number ${round} unlocked.`;
  if (round === 10) unlocked = " Number 0 unlocked.";
  setText("game-status", `${perk.name} acquired. Round ${round}, target ${formatNumber(target)}.${unlocked}`);
}

// Tlačítko "Finish run" (po 12. kole): ukončí hru jako výhru
function finishRun() {
  roundClearDialog.close();
  roundPending = false;
  endGame();
}

// Tlačítko "Continue endless" (po 12. kole): místo tlačítek ukáže perky
function continueEndless() {
  setText("round-clear-title", "Pick a perk for endless mode.");
  setText("round-clear-prompt", "Choose a perk to advance to the next round.");
  showPerkPicker(true);
  showPerkChoices();
  setText("game-status", "Pick a perk to continue in endless mode.");
}


// ---------- Konec hry a statistiky ----------

// Ukončí hru, uloží statistiky a otevře okno "Game over" (účtenku)
function endGame() {
  gameOver = true;
  const best = saveStatistics();

  setText("final-run", round);
  setText("game-over-title", runWon ? "You won!" : "Game over");
  setText("final-score", formatNumber(score));
  setText("final-summary", runWon
    ? `Reached round ${round} after clearing round ${FINISH_ROUND}.`
    : `Target: ${formatNumber(target)}`);
  setText("final-best", best === null ? "—" : formatNumber(best));
  setText("game-status", best === null
    ? "Run ended, but statistics could not be saved in this browser."
    : "Game over.");

  showPresses();
  gameOverDialog.showModal();
}

// Načte statistiky z prohlížeče. Když tam ještě nic není, vrátí prázdné.
function loadStatistics() {
  const saved = localStorage.getItem(STATS_KEY);
  if (saved) return JSON.parse(saved);
  return { totalRuns: 0, totalWins: 0, bestRound: 0, bestScore: null, keyCounts: {}, recentRuns: [] };
}

// Přidá dohranou hru do statistik a uloží je.
// Vrátí nejlepší skóre všech dob, nebo null, když se uložení nepovede.
function saveStatistics() {
  try {
    const stats = loadStatistics();

    stats.totalRuns += 1;
    if (runWon) stats.totalWins += 1;
    stats.bestRound = Math.max(stats.bestRound, round);
    if (stats.bestScore === null || bestThisRun > Number(stats.bestScore)) {
      stats.bestScore = bestThisRun;
    }

    // přičte klávesy zmáčknuté v této hře
    for (const key in keyCounts) {
      stats.keyCounts[key] = (stats.keyCounts[key] || 0) + keyCounts[key];
    }

    // perky pro tabulku "Recent runs"
    const perks = ownedPerkNames();
    if (extraPresses > 0) perks.unshift(`+2 press x${extraPresses}`);

    // nejnovější hra jde na začátek seznamu, pamatuje se max. 100 her
    stats.recentRuns.unshift({
      run: stats.totalRuns,
      score: bestThisRun,
      round: round,
      won: runWon,
      perks: perks,
      finishedAt: Date.now()
    });
    stats.recentRuns = stats.recentRuns.slice(0, 100);

    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    return Number(stats.bestScore);
  } catch (error) {
    console.error("Could not save CALCULATRO statistics.", error);
    return null;
  }
}

// Tlačítko "New run": zavře okna a začne úplně od začátku
function startNewRun() {
  roundClearDialog.close();
  gameOverDialog.close();
  resetGame();
  setText("game-status", "");
  startRound();
}


// ---------- Propojení tlačítek s funkcemi ----------

// Čísla a operátory
for (const button of keyButtons) {
  button.addEventListener("click", () => pressKey(button.dataset.key));
}

backspaceButton.addEventListener("click", deleteLastKey);
submitButton.addEventListener("click", submitExpression);
document.getElementById("play-again").addEventListener("click", startNewRun);
document.getElementById("finish-run").addEventListener("click", finishRun);
document.getElementById("continue-endless").addEventListener("click", continueEndless);

// Klávesa Esc nesmí okna zavřít (hráč musí vybrat perk / novou hru)
roundClearDialog.addEventListener("cancel", (event) => event.preventDefault());
gameOverDialog.addEventListener("cancel", (event) => event.preventDefault());


// ---------- Psaní na klávesnici ----------
// Čísla a + − * píšou do výrazu (krát jde napsat i písmenem x),
// Enter nebo = výraz odešle a Backspace smaže poslední znak.
document.addEventListener("keydown", (event) => {
  // Když je otevřené okno (výběr perku, konec hry), klávesnice nepíše
  if (roundPending || gameOver) return;

  // Zkratky s Ctrl nebo Cmd (např. Ctrl + plus = přiblížení) nepíšou.
  // Pozor: pravý Alt (AltGr) se na Windows hlásí jako Ctrl+Alt – ten necháme,
  // protože přes něj se na české klávesnici píše hvězdička.
  if ((event.ctrlKey && !event.altKey) || event.metaKey) return;

  // Na odkazu vybraném klávesou Tab má Enter normálně otevřít odkaz
  if (event.target.tagName === "A") return;

  let key = event.key;
  if (key === "x" || key === "X") key = "*"; // písmeno x = krát

  if (key === "Enter" || key === "=") {
    event.preventDefault(); // aby Enter zároveň „nezmáčkl“ tlačítko, na kterém zůstal kurzor
    submitExpression();
  } else if (key === "Backspace") {
    deleteLastKey();
  } else {
    // Najde na kalkulačce tlačítko se stejným znakem.
    // Zamčené tlačítko (nebo znak, který na kalkulačce není) se ignoruje.
    const button = [...keyButtons].find((b) => b.dataset.key === key);
    if (button && !button.disabled) pressKey(key);
  }
});


// ---------- Spuštění hry po načtení stránky ----------
// (displej s výrazem se tady schválně nepřepisuje, aby zůstal
//  malý šedý text "Press a key to start." z HTML)
resetGame();
showRoundInfo();
showPresses();
showProgress(0);
showPerkList();
