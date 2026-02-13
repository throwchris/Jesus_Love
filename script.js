const flipCard = document.getElementById("flipCard");
const referenceFront = document.getElementById("referenceTextFront");
const verseFront = document.getElementById("verseTextFront");
const referenceBack = document.getElementById("referenceTextBack");
const verseBack = document.getElementById("verseTextBack");
const playPauseBtn = document.getElementById("playPauseBtn");
const statusText = document.getElementById("statusText");
const bgSong = document.getElementById("bgSong");
const songSlider = document.getElementById("progressSlider");

const songs = ["Fulfill.mp3", "overture.mp3"];

let verses = [];
let currentSongIndex = 0;
let isPlaying = false;

let totalDuration = 0;
let songDurations = [];

// ============================
// LOAD VERSES
// ============================

fetch("identity-who-god-says-we-are.json")
  .then(res => res.json())
  .then(data => {
    verses = data;
    loadVerse(0, true);
    statusText.innerText = "Ready";
  });

// ============================
// BUILD VERSE (RED LETTER)
// ============================

function buildVerseText(verse) {
  if (!verse.segments) return "";

  return verse.segments.map(seg =>
    seg.red
      ? `<span class="red-letter">${seg.text}</span>`
      : seg.text
  ).join(" ");
}

// ============================
// LOAD VERSE
// ============================

function loadVerse(index, isFront) {
  const verse = verses[index];
  if (!verse) return;

  const content = buildVerseText(verse);

  if (isFront) {
    referenceFront.innerText = verse.ref;
    verseFront.innerHTML = content;
  } else {
    referenceBack.innerText = verse.ref;
    verseBack.innerHTML = content;
  }
}

// ============================
// CALCULATE TOTAL SONG TIME
// ============================

async function calculateDurations() {
  const promises = songs.map(song => {
    return new Promise(resolve => {
      const audio = new Audio(song);
      audio.addEventListener("loadedmetadata", () => {
        resolve(audio.duration);
      });
    });
  });

  songDurations = await Promise.all(promises);
  totalDuration = songDurations.reduce((a, b) => a + b, 0);

  songSlider.max = totalDuration;
}

// ============================
// TIMELINE → SONG POSITION
// ============================

function getTotalElapsedTime() {
  const timeBefore = songDurations
    .slice(0, currentSongIndex)
    .reduce((a, b) => a + b, 0);

  return timeBefore + bgSong.currentTime;
}

// ============================
// TIMELINE → VERSE INDEX
// ============================

function updateVerseFromTimeline() {
  const elapsed = getTotalElapsedTime();

  const verseIndex = Math.min(
    Math.floor((elapsed / totalDuration) * verses.length),
    verses.length - 1
  );

  const isFront = !flipCard.classList.contains("flipped");

  loadVerse(verseIndex, isFront);
}

// ============================
// LOAD SONG
// ============================

function loadSong(index) {
  bgSong.src = songs[index];
  bgSong.load();
}

// ============================
// SONG EVENTS
// ============================

bgSong.addEventListener("ended", () => {
  currentSongIndex++;

  if (currentSongIndex < songs.length) {
    loadSong(currentSongIndex);
    bgSong.play();
  }
});

// ============================
// SLIDER SYNC
// ============================

bgSong.addEventListener("timeupdate", () => {
  const totalElapsed = getTotalElapsedTime();
  songSlider.value = totalElapsed;

  updateVerseFromTimeline();
});

// Manual scrubbing
songSlider.addEventListener("input", () => {
  let seekTime = parseFloat(songSlider.value);

  let accumulated = 0;

  for (let i = 0; i < songDurations.length; i++) {
    if (seekTime <= accumulated + songDurations[i]) {
      currentSongIndex = i;
      loadSong(i);
      bgSong.currentTime = seekTime - accumulated;

      if (isPlaying) bgSong.play();

      break;
    }
    accumulated += songDurations[i];
  }

  updateVerseFromTimeline();
});

// ============================
// PLAY / PAUSE
// ============================

async function togglePlayPause() {
  if (!isPlaying) {
    isPlaying = true;
    playPauseBtn.innerText = "❚❚ Pause";

    // Calculate durations once
    if (!totalDuration) {
      await calculateDurations();
    }

    // ONLY load the song if nothing has been loaded yet
    if (!bgSong.src) {
      loadSong(currentSongIndex);
    }

    bgSong.play();

  } else {
    isPlaying = false;
    playPauseBtn.innerText = "▶ Play";
    bgSong.pause();
  }
}