const MUSIC_FILE = "music/menu.wav";

// Pod těmito jmény se v prohlížeči ukládá hlasitost a místo, kde hudba skončila
const VOLUME_KEY = "calculatro.volume";
const MUSIC_TIME_KEY = "calculatro.music-time";


// ---------- Hudba ----------

// Přehrávač hudby (není vidět, jen hraje). loop = po skončení hraje znovu od začátku.
const music = new Audio(MUSIC_FILE);
music.loop = true;

// Hlasitost 0–100
// Přehrávač chce hlasitost 0 až 1, proto se dělí stem.
let volume = Number(localStorage.getItem(VOLUME_KEY) ?? 62);
music.volume = volume / 100;

// Spustí hudbu po kliknutí
function startMusic() {
  music.play().catch(() => {
  });
}

startMusic();
document.addEventListener("click", startMusic, { once: true });
document.addEventListener("keydown", startMusic, { once: true });

//  Posuvník Volume 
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
