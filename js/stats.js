// =====================================================
//  CALCULATRO – statistiky (používá je stránka stats.html)
//  Načte statistiky, které hra uložila v prohlížeči, a vypíše je.
// =====================================================


// ---------- Nastavení ----------

// Pod tímhle jménem hra ukládá statistiky (stejné jako v script.js)
const STATS_KEY = "calculatro.statistics.v1";

// Pořadí kláves v řádku "Key heat"
const HEAT_KEYS = ["7", "8", "9", "4", "5", "6", "+", "1", "2", "3", "-", "0", "*"];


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

// Načte statistiky z prohlížeče. Když tam ještě nic není, vrátí prázdné.
function loadStatistics() {
  const saved = localStorage.getItem(STATS_KEY);
  if (saved) return JSON.parse(saved);
  return { totalRuns: 0, totalWins: 0, bestRound: 0, bestScore: null, keyCounts: {}, recentRuns: [] };
}


const stats = loadStatistics();
const bestScore = stats.bestScore === null ? null : Number(stats.bestScore);


// ---------- Čtyři dlaždice nahoře ----------
setText("stat-best", bestScore === null ? "0" : formatNumber(bestScore));
setText("stat-runs", stats.totalRuns);
setText("stat-streak", stats.bestRound);

// Win rate = kolik procent her hráč vyhrál
const winRate = stats.totalRuns === 0 ? 0 : Math.round((stats.totalWins / stats.totalRuns) * 100);
setText("stat-win-rate", `${winRate} %`);
setText("stat-win-rate-note", `${stats.totalWins} wins from ${stats.totalRuns} completed runs`);


// ---------- Graf "Last ten runs" ----------
// Nejstarší hra vlevo, nejnovější vpravo. Rekord má oranžový sloupec.
const lastTen = stats.recentRuns.slice(0, 10).reverse();

if (lastTen.length > 0) {
  const chart = document.getElementById("runs-chart");
  chart.innerHTML = ""; // smaže text "No data yet."

  // Nejvyšší skóre z těchto her = sloupec na 100 % výšky
  const scores = lastTen.map((run) => Number(run.score)).filter(Number.isFinite);
  const maxScore = Math.max(0, ...scores);

  for (const run of lastTen) {
    const score = Number(run.score);

    // Výška sloupce v %, aspoň 3 %, aby byl vidět i malý výsledek
    let height = 0;
    if (maxScore > 0) {
      height = Math.min(100, Math.max(3, (score / maxScore) * 100));
    }
    const recordClass = score === bestScore ? " chart__bar--record" : "";

    const item = document.createElement("li");
    item.title = `Run ${run.run}: score ${formatNumber(score)}, round ${run.round}`;
    item.setAttribute("aria-label", item.title);
    item.innerHTML =
      `<div class="chart__track"><div class="chart__bar${recordClass}" style="height: ${height}%"></div></div>` +
      `<span class="chart__label">#${run.run}</span>`;
    chart.append(item);
  }
}

setText("record-value", bestScore === null ? "—" : formatNumber(bestScore));


// ---------- Řádek "Key heat" ----------
// Čím víc byla klávesa mačkaná, tím je políčko zelenější.
const heat = document.getElementById("key-heat");
heat.innerHTML = "";

let highestCount = 0;
for (const key of HEAT_KEYS) {
  highestCount = Math.max(highestCount, stats.keyCounts[key] || 0);
}

for (const key of HEAT_KEYS) {
  const count = stats.keyCounts[key] || 0;
  // průhlednost zelené: od 0.12 (nic) do 0.52 (nejvíc)
  const intensity = highestCount === 0 ? 0.12 : 0.12 + (count / highestCount) * 0.4;

  const item = document.createElement("li");
  item.innerHTML =
    `<span title="${key}: ${count} presses" aria-label="${key}: ${count} presses" ` +
    `style="--heat-intensity: ${intensity}">${key} ${formatNumber(count)}</span>`;
  heat.append(item);
}


// ---------- Tabulka "Recent runs" ----------
// Posledních 10 her: číslo hry, skóre, kolo a získané perky
const lastRuns = stats.recentRuns.slice(0, 10);

if (lastRuns.length > 0) {
  const table = document.getElementById("recent-runs");
  table.innerHTML = ""; // smaže řádek "No runs yet."

  for (const run of lastRuns) {
    const row = document.createElement("tr");
    row.innerHTML =
      `<td>#${run.run}${run.won ? " — Win" : ""}</td>` +
      `<td>${formatNumber(run.score)}</td>` +
      `<td>${run.round}</td>` +
      `<td>${run.perks.join(", ") || "—"}</td>`;
    table.append(row);
  }
}
