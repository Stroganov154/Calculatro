// =====================================================
//  CALCULATRO – hudba v menu a v nastavení + posuvník hlasitosti
//  Načítá se na stránkách index.html a settings.html.
// =====================================================


// ---------- Nastavení ----------

// Cesta k hudbě (složka music vedle index.html). Jiný soubor = změň jen tenhle řádek.
const MUSIC_FILE = "music/menu.wav";

// Pod těmito jmény se v prohlížeči ukládá hlasitost a místo, kde hudba skončila
const VOLUME_KEY = "calculatro.volume";
const MUSIC_TIME_KEY = "calculatro.music-time";


// ---------- Hudba ----------

// Přehrávač hudby (není vidět, jen hraje). loop = po skončení hraje znovu od začátku.
const music = new Audio(MUSIC_FILE);
music.loop = true;

// Hlasitost 0–100 (když ještě není uložená, použije se 62 jako v HTML).
// Přehrávač chce hlasitost 0 až 1, proto se dělí stem.
let volume = Number(localStorage.getItem(VOLUME_KEY) ?? 62);
music.volume = volume / 100;

// Hudba pokračuje tam, kde přestala hrát na minulé stránce
music.currentTime = Number(sessionStorage.getItem(MUSIC_TIME_KEY)) || 0;

// Spustí hudbu. Prohlížeče ale často nedovolí pustit zvuk sám od sebe,
// dokud na stránku neklikneš – proto ji zkusí spustit i první kliknutí nebo klávesa.
function startMusic() {
  music.play().catch(() => {
    // prohlížeč přehrání zatím nepovolil (nebo soubor chybí) – nic se neděje
  });
}

startMusic();
document.addEventListener("click", startMusic, { once: true });
document.addEventListener("keydown", startMusic, { once: true });

// Před odchodem ze stránky si zapamatuje, kde hudba zrovna je
window.addEventListener("pagehide", () => {
  sessionStorage.setItem(MUSIC_TIME_KEY, music.currentTime);
});


// ---------- Posuvník Volume (jen na stránce Settings) ----------
const volumeSlider = document.getElementById("volume");
const volumeNumber = document.getElementById("volume-value");

if (volumeSlider) {
  // Po načtení stránky nastaví posuvník a číslo podle uložené hlasitosti
  volumeSlider.value = volume;
  volumeNumber.textContent = volume;

  // Při posouvání: změní hlasitost, přepíše číslo vedle posuvníku a uloží ji
  volumeSlider.addEventListener("input", () => {
    volume = Number(volumeSlider.value);
    music.volume = volume / 100;
    volumeNumber.textContent = volume;
    localStorage.setItem(VOLUME_KEY, volume);
  });

  // Po puštění posuvníku ukáže zprávu „Settings saved.“
  volumeSlider.addEventListener("change", () => {
    document.getElementById("settings-status").textContent = "Settings saved.";
  });
}
