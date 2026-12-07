// =====================================================
//  CALCULATRO – CRT efekt (pruhy a tmavé okraje jako na staré obrazovce)
//  Soubor se načítá na všech stránkách, aby efekt fungoval všude.
//  Zaškrtávátko pro zapnutí je jen na stránce settings.html.
// =====================================================

// Pod tímhle jménem se volba ukládá v prohlížeči
const CRT_KEY = "calculatro.crt-mode";

// Zaškrtávátko "CRT mode" a stavový text (na ostatních stránkách nejsou → null)
const crtCheckbox = document.getElementById("crt-mode");
const settingsStatus = document.getElementById("settings-status");

// Zapne nebo vypne efekt: přidá/odebere třídu "crt-mode" na <body>
// (samotný vzhled pruhů je v style.css u body.crt-mode)
function setCrtMode(on) {
  document.body.classList.toggle("crt-mode", on);
  if (crtCheckbox) crtCheckbox.checked = on;
}

// Po načtení stránky: zapne efekt, pokud byl uložený jako zapnutý
setCrtMode(localStorage.getItem(CRT_KEY) === "true");

// Kliknutí na zaškrtávátko: přepne efekt a uloží volbu
if (crtCheckbox) {
  crtCheckbox.addEventListener("change", () => {
    setCrtMode(crtCheckbox.checked);
    localStorage.setItem(CRT_KEY, crtCheckbox.checked);
    settingsStatus.textContent = "Settings saved.";
  });
}
