const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const NOTES_SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const NOTES_FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
const NOTE_COLORS = ["#ed5c5c", "#ed8e48", "#f0c84b", "#99ca55", "#40c66c", "#3ac6a0", "#42c6d8", "#4d8fe8", "#6e67e8", "#a760df", "#d557b9", "#dc627f"];
const OPEN_MIDI = [64, 59, 55, 50, 45, 40]; // high E to low E
const STRING_NAMES = ["e", "B", "G", "D", "A", "E"];
const FRET_COUNT = 15;
const PX_PER_SECOND = 34;

const SONGS = {
  perfect: {
    title: "Perfect", artist: "Ed Sheeran · practice arrangement", bpm: 82, duration: 263,
    youtubeId: "2Vv-BfVoq4g", spotifyId: "0tgVpDi06FyKpA1z0VMD4v",
    events: [
      { t: 0, chord: "G", frets: [3,0,0,0,2,3] }, { t: 4, chord: "Em7", frets: [3,3,0,2,2,0] },
      { t: 8, chord: "Cadd9", frets: [3,3,0,2,3,-1] }, { t: 12, chord: "D", frets: [2,3,2,0,-1,-1] },
      { t: 16, chord: "G", frets: [3,0,0,0,2,3] }, { t: 20, chord: "Em7", frets: [3,3,0,2,2,0] },
      { t: 24, chord: "Cadd9", frets: [3,3,0,2,3,-1] }, { t: 28, chord: "D", frets: [2,3,2,0,-1,-1] }
    ],
    tab: [[3,null,3,null,3,null,2,null,3,null,3,null,2,null,0,null],[0,null,0,null,3,null,3,null,3,null,3,null,3,null,3,null],[0,null,0,null,0,null,2,null,0,null,0,null,2,null,2,null],[0,null,2,null,2,null,0,null,0,null,2,null,2,null,0,null],[2,null,2,null,3,null,null,null,2,null,2,null,3,null,null,null],[3,null,0,null,null,null,null,null,3,null,0,null,null,null,null,null]]
  },
  knockin: {
    title: "Knockin’ on Heaven’s Door", artist: "Bob Dylan · practice arrangement", bpm: 70, duration: 150,
    youtubeId: "rm9coqlk8fY", spotifyId: "6HSXNV0b4M4cLJ7ljgVVeh",
    events: [
      { t: 0, chord: "G", frets: [3,0,0,0,2,3] }, { t: 4, chord: "D", frets: [2,3,2,0,-1,-1] },
      { t: 8, chord: "Am", frets: [0,1,2,2,0,-1] }, { t: 16, chord: "G", frets: [3,0,0,0,2,3] },
      { t: 20, chord: "D", frets: [2,3,2,0,-1,-1] }, { t: 24, chord: "C", frets: [0,1,0,2,3,-1] }
    ],
    tab: [[3,null,3,null,2,null,2,null,0,null,0,null,0,null,0,null],[0,null,0,null,3,null,3,null,1,null,1,null,1,null,1,null],[0,null,0,null,2,null,2,null,2,null,2,null,0,null,0,null],[0,null,0,null,0,null,0,null,2,null,2,null,2,null,2,null],[2,null,2,null,null,null,null,null,0,null,0,null,3,null,3,null],[3,null,3,null,null,null,null,null,null,null,null,null,null,null,null,null]]
  },
  standbyme: {
    title: "Stand by Me", artist: "Ben E. King · practice arrangement", bpm: 118, duration: 180,
    youtubeId: "hwZNL7QVJjE", spotifyId: "3SdTKo2uVsxFblQjpScoHy",
    events: [
      { t: 0, chord: "G", frets: [3,0,0,0,2,3] }, { t: 8, chord: "Em", frets: [0,0,0,2,2,0] },
      { t: 16, chord: "C", frets: [0,1,0,2,3,-1] }, { t: 24, chord: "D", frets: [2,3,2,0,-1,-1] }
    ],
    tab: [[3,null,3,null,3,null,3,null,0,null,0,null,0,null,0,null],[0,null,0,null,0,null,0,null,0,null,0,null,0,null,0,null],[0,null,0,null,0,null,0,null,0,null,0,null,0,null,2,null,2,null],[0,null,0,null,0,null,0,null,2,null,2,null,2,null,0,null,0,null],[2,null,2,null,2,null,2,null,2,null,2,null,3,null,3,null,null,null],[3,null,3,null,3,null,3,null,0,null,0,null,null,null,null,null,null,null]]
  }
};

const state = {
  source: "youtube", playing: false, time: 42, mediaTime: 42, speed: .75, view: "playing",
  loop: false, preferFlats: false, showNames: true, leftHanded: false, pinned: null,
  youtube: null, pendingYouTubeId: null, timer: null, audio: null, songKey: "perfect", mediaMatchesTab: true,
  analysis: null, localUrl: null
};

const activeSong = () => SONGS[state.songKey];

function formatTime(seconds) {
  const value = Math.max(0, Math.round(seconds));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

function getNoteName(midi) {
  return (state.preferFlats ? NOTES_FLAT : NOTES_SHARP)[((midi % 12) + 12) % 12];
}

function currentEvent() {
  const local = state.time % 32;
  return [...activeSong().events].reverse().find(event => local >= event.t) || activeSong().events[0];
}

function currentMediaDuration() {
  if (state.source === "local" && state.analysis) return state.analysis.duration;
  return activeSong().duration;
}

function breakAt(mediaTime) {
  return state.analysis?.breaks.find(gap => mediaTime >= gap.start && mediaTime < gap.end) || null;
}

function mediaToScoreTime(mediaTime) {
  if (state.source !== "local" || !state.analysis) return mediaTime;
  const { start, end, breaks, activeDuration } = state.analysis;
  if (mediaTime <= start) return 0;
  let activeTime = Math.min(mediaTime, end) - start;
  for (const gap of breaks) {
    if (mediaTime >= gap.end) activeTime -= gap.end - gap.start;
    else if (mediaTime > gap.start) activeTime -= mediaTime - gap.start;
  }
  return Math.max(0, Math.min(activeSong().duration, activeTime * activeSong().duration / activeDuration));
}

function scoreToMediaTime(scoreTime) {
  if (state.source !== "local" || !state.analysis) return scoreTime;
  let low = 0;
  let high = state.analysis.duration;
  for (let i = 0; i < 28; i++) {
    const mid = (low + high) / 2;
    if (mediaToScoreTime(mid) < scoreTime) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

function percentile(values, amount) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * amount)))] || 0;
}

function estimateTempo(envelope, hopSeconds) {
  const onset = new Float32Array(envelope.length);
  for (let i = 1; i < envelope.length; i++) onset[i] = Math.max(0, envelope[i] - envelope[i - 1]);
  const onsetFloor = percentile(onset, .7);
  for (let i = 0; i < onset.length; i++) onset[i] = Math.max(0, onset[i] - onsetFloor);
  let bestBpm = activeSong().bpm;
  let bestScore = 0;
  for (let bpm = 60; bpm <= 180; bpm++) {
    const lag = Math.round(60 / bpm / hopSeconds);
    let score = 0;
    for (let i = lag; i < onset.length; i++) score += onset[i] * onset[i - lag];
    if (score > bestScore) { bestScore = score; bestBpm = bpm; }
  }
  return bestScore > 1e-7 ? bestBpm : activeSong().bpm;
}

function analyzeAudioBuffer(buffer) {
  const hopSeconds = .05;
  const hop = Math.max(1, Math.floor(buffer.sampleRate * hopSeconds));
  const frameCount = Math.ceil(buffer.length / hop);
  const envelope = new Float32Array(frameCount);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
  for (let frame = 0; frame < frameCount; frame++) {
    const from = frame * hop;
    const to = Math.min(buffer.length, from + hop);
    let sum = 0;
    let count = 0;
    for (let sample = from; sample < to; sample += 4) {
      let mixed = 0;
      for (const channel of channels) mixed += channel[sample] || 0;
      mixed /= channels.length;
      sum += mixed * mixed;
      count++;
    }
    envelope[frame] = Math.sqrt(sum / Math.max(1, count));
  }
  const smoothed = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    let sum = 0;
    let count = 0;
    for (let j = Math.max(0, i - 2); j <= Math.min(frameCount - 1, i + 2); j++) { sum += envelope[j]; count++; }
    smoothed[i] = sum / count;
  }
  const floor = percentile(smoothed, .18);
  const peak = percentile(smoothed, .95);
  const threshold = floor + Math.max(.0008, (peak - floor) * .14);
  const active = [...smoothed].map(value => value > threshold);
  const densityWindow = Math.max(4, Math.round(1 / hopSeconds));
  const minimumActivity = Math.max(2, Math.round(densityWindow * .14));
  const prefix = new Uint32Array(active.length + 1);
  for (let i = 0; i < active.length; i++) prefix[i + 1] = prefix[i] + (active[i] ? 1 : 0);
  let first = 0;
  for (let i = 0; i <= active.length - densityWindow; i++) {
    if (prefix[i + densityWindow] - prefix[i] >= minimumActivity) {
      first = active.findIndex((value, index) => index >= i && index < i + densityWindow && value);
      break;
    }
  }
  let last = active.length - 1;
  for (let i = active.length - densityWindow; i >= 0; i--) {
    if (prefix[i + densityWindow] - prefix[i] >= minimumActivity) {
      for (let j = i + densityWindow - 1; j >= i; j--) { if (active[j]) { last = j; break; } }
      break;
    }
  }
  const start = first * hopSeconds;
  const end = Math.min(buffer.duration, (last + 1) * hopSeconds);
  const breaks = [];
  const minBreakFrames = Math.round(1.2 / hopSeconds);
  let gapStart = null;
  for (let i = first; i <= last + 1; i++) {
    const quiet = i <= last && smoothed[i] < threshold * .72;
    if (quiet && gapStart === null) gapStart = i;
    if (!quiet && gapStart !== null) {
      if (i - gapStart >= minBreakFrames) breaks.push({ start: gapStart * hopSeconds, end: i * hopSeconds });
      gapStart = null;
    }
  }
  const breakDuration = breaks.reduce((sum, gap) => sum + gap.end - gap.start, 0);
  const activeDuration = Math.max(1, end - start - breakDuration);
  const dynamicRange = peak > 0 ? Math.min(1, (peak - floor) / peak) : 0;
  const confidence = Math.round(Math.max(35, Math.min(96, 50 + dynamicRange * 36 - breaks.length * 2)));
  return { duration: buffer.duration, hopSeconds, envelope: smoothed, start, end, breaks, activeDuration, tempo: estimateTempo(smoothed, hopSeconds), confidence, threshold };
}

function drawWaveform() {
  if (!state.analysis) return;
  const canvas = $("#waveformCanvas");
  const ratio = window.devicePixelRatio || 1;
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext("2d");
  context.scale(ratio, ratio);
  context.clearRect(0, 0, width, height);
  const { envelope, duration, breaks, start } = state.analysis;
  context.fillStyle = "rgba(232,169,77,.07)";
  context.fillRect(0, 0, start / duration * width, height);
  context.fillStyle = "rgba(119,62,54,.27)";
  breaks.forEach(gap => context.fillRect(gap.start / duration * width, 0, (gap.end - gap.start) / duration * width, height));
  const max = percentile(envelope, .98) || 1;
  context.strokeStyle = "#5ba8b2";
  context.lineWidth = 1;
  context.beginPath();
  for (let x = 0; x < width; x++) {
    const index = Math.min(envelope.length - 1, Math.floor(x / width * envelope.length));
    const amplitude = Math.min(1, envelope[index] / max) * height * .31;
    context.moveTo(x + .5, height / 2 - amplitude);
    context.lineTo(x + .5, height / 2 + amplitude);
  }
  context.stroke();
}

async function loadLocalAudio(file) {
  if (!file) return;
  setPlaying(false);
  setSource("local");
  $("#analysisPanel").hidden = false;
  $(".analysis-head").classList.remove("ready");
  $("#analysisStatus").textContent = "Analyzing audio";
  $("#analysisConfidence").textContent = "Working…";
  $("#detectedStart").textContent = "—";
  $("#detectedBreaks").textContent = "—";
  $("#detectedTempo").textContent = "—";
  try {
    state.audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const bytes = await file.arrayBuffer();
    const buffer = await state.audio.decodeAudioData(bytes.slice(0));
    state.analysis = analyzeAudioBuffer(buffer);
    if (state.localUrl) URL.revokeObjectURL(state.localUrl);
    state.localUrl = URL.createObjectURL(file);
    $("#localAudio").src = state.localUrl;
    $("#localAudio").playbackRate = state.speed;
    state.mediaTime = 0;
    state.time = 0;
    $("#scrubber").max = state.analysis.duration;
    $("#duration").textContent = formatTime(state.analysis.duration);
    $("#trackTitle").textContent = file.name.replace(/\.[^.]+$/, "");
    $("#trackArtist").textContent = `Local audio · aligned to ${activeSong().title}`;
    $("#localFileName").textContent = file.name;
    $("#playerArt").style.opacity = "0";
    $("#playerArt").style.pointerEvents = "none";
    $("#youtubePlayer").style.display = "none";
    $("#spotifyPlayer").style.display = "none";
    $("#localPlayer").style.display = "block";
    $("#tabSourceLabel").textContent = "CONTENT-ALIGNED EXPERIMENT";
    $(".analysis-head").classList.add("ready");
    $("#analysisStatus").textContent = "Content map ready";
    $("#analysisConfidence").textContent = `${state.analysis.confidence}% confidence`;
    $("#detectedStart").textContent = formatTime(state.analysis.start);
    $("#detectedBreaks").textContent = state.analysis.breaks.length;
    $("#detectedTempo").textContent = `${state.analysis.tempo} BPM`;
    drawWaveform();
    updateSyncBadge();
    updateTimeline();
    showToast(`Mapped ${formatTime(state.analysis.start)} intro and ${state.analysis.breaks.length} break${state.analysis.breaks.length === 1 ? "" : "s"}`);
  } catch (error) {
    $("#analysisStatus").textContent = "Could not analyze this file";
    $("#analysisConfidence").textContent = "Try WAV, MP3 or M4A";
    showToast("Audio analysis failed for this format");
  }
}

function buildTab() {
  const scroll = $("#tabScroll");
  scroll.innerHTML = "";
  activeSong().tab.forEach((pattern, stringIndex) => {
    const line = document.createElement("div");
    line.className = "tab-string";
    line.innerHTML = `<span class="string-name">${STRING_NAMES[stringIndex]}</span>`;
    for (let repeat = 0; repeat < 4; repeat++) {
      pattern.forEach((fret, index) => {
        const position = repeat * 32 + index * 2;
        if (fret !== null) {
          const note = document.createElement("span");
          note.className = "tab-note";
          note.dataset.time = position;
          note.dataset.string = stringIndex;
          note.style.left = `${position * PX_PER_SECOND}px`;
          note.textContent = fret;
          line.appendChild(note);
        }
        if (index % 8 === 0) {
          const bar = document.createElement("i");
          bar.className = "bar-line";
          bar.style.left = `${position * PX_PER_SECOND}px`;
          line.appendChild(bar);
        }
      });
    }
    scroll.appendChild(line);
  });
  const chordRow = $("#chordRow");
  chordRow.innerHTML = "";
  for (let repeat = 0; repeat < 4; repeat++) {
    activeSong().events.forEach(event => {
      const label = document.createElement("span");
      label.className = "chord-label";
      label.dataset.time = repeat * 32 + event.t;
      label.style.left = `calc(50% + ${(repeat * 32 + event.t) * PX_PER_SECOND}px)`;
      label.textContent = event.chord;
      chordRow.appendChild(label);
    });
  }
  const beatCount = $("#beatCount");
  beatCount.innerHTML = "";
  for (let beat = 0; beat < 128; beat += 2) {
    const el = document.createElement("span");
    el.className = "beat-number";
    el.style.left = `${beat * PX_PER_SECOND}px`;
    el.textContent = (beat / 2) % 4 + 1;
    beatCount.appendChild(el);
  }
}

function buildFretboard() {
  const board = $("#fretboard");
  board.innerHTML = "";
  const width = board.clientWidth || 800;
  for (let fret = 1; fret <= FRET_COUNT; fret++) {
    const wire = document.createElement("i");
    wire.className = "fret-wire";
    wire.style.left = `${fret / FRET_COUNT * 100}%`;
    board.appendChild(wire);
  }
  for (let string = 0; string < 6; string++) {
    const y = (string + .5) / 6 * 100;
    const line = document.createElement("i");
    line.className = "string-line";
    line.style.top = `${y}%`;
    line.style.height = `${1 + (string * .28)}px`;
    board.appendChild(line);
  }
  [3,5,7,9,12,15].forEach(fret => {
    const x = (fret - .5) / FRET_COUNT * 100;
    const ys = fret === 12 ? [35,65] : [50];
    ys.forEach(y => {
      const dot = document.createElement("i");
      dot.className = "fret-dot";
      dot.style.left = `${x}%`; dot.style.top = `${y}%`;
      board.appendChild(dot);
    });
  });
  for (let string = 0; string < 6; string++) {
    for (let fret = 0; fret <= FRET_COUNT; fret++) {
      const note = document.createElement("button");
      note.className = "neck-note";
      note.dataset.string = string; note.dataset.fret = fret;
      note.dataset.midi = OPEN_MIDI[string] + fret;
      note.style.left = fret === 0 ? "1px" : `${(fret - .5) / FRET_COUNT * 100}%`;
      const displayString = state.leftHanded ? 5 - string : string;
      note.style.top = `${(displayString + .5) / 6 * 100}%`;
      note.setAttribute("aria-label", `${getNoteName(OPEN_MIDI[string] + fret)}, string ${string + 1}, fret ${fret}`);
      note.addEventListener("click", () => pinAndPlayNote(note));
      board.appendChild(note);
    }
  }
  const numbers = $("#fretNumbers");
  numbers.innerHTML = "";
  for (let fret = 1; fret <= FRET_COUNT; fret++) {
    const el = document.createElement("span");
    el.className = "fret-number"; el.textContent = fret;
    el.style.left = `${(fret - .5) / FRET_COUNT * 100}%`;
    numbers.appendChild(el);
  }
  updateFretboard();
}

function updateFretboard() {
  const event = currentEvent();
  const activeString = Math.floor((state.time * 2) % 6);
  const chordPitches = new Set(event.frets.map((fret, i) => fret >= 0 ? (OPEN_MIDI[i] + fret) % 12 : null));
  $$(".neck-note").forEach(note => {
    const string = +note.dataset.string;
    const fret = +note.dataset.fret;
    const midi = +note.dataset.midi;
    const isChordPosition = event.frets[string] === fret;
    const isChordPitch = chordPitches.has(midi % 12);
    const isPlaying = isChordPosition && (state.view !== "playing" || string === activeString);
    note.className = "neck-note";
    note.textContent = state.showNames ? getNoteName(midi) : "";
    if (state.view === "all") {
      note.classList.add("visible", "chromatic");
      note.style.background = NOTE_COLORS[midi % 12];
      if (isChordPitch) note.classList.add("chord-tone");
    } else if ((state.view === "chord" && isChordPitch) || (state.view === "playing" && isChordPosition)) {
      note.classList.add("visible", "chord");
      note.style.background = "";
      if (isPlaying) note.classList.add("playing");
    }
    if (state.pinned === `${string}-${fret}`) note.classList.add("visible", "pinned");
  });
  $("#legendChordLabel").textContent = state.view === "all" ? `Ringed notes · ${event.chord}` : `In current chord · ${event.chord}`;
  $("#currentChordName").textContent = event.chord;
}

function updateTimeline() {
  const local = state.time % 128;
  const offset = -local * PX_PER_SECOND;
  $("#tabScroll").style.transform = `translateX(${offset}px)`;
  $("#beatCount").style.transform = `translateX(calc(-50% + ${offset}px))`;
  $("#chordRow").style.transform = `translateX(${offset}px)`;
  $$(".tab-note").forEach(note => note.classList.toggle("active", Math.abs(+note.dataset.time - local) < .55));
  $$(".chord-label").forEach(label => {
    const t = +label.dataset.time;
    label.classList.toggle("active", local >= t && local < t + 4);
  });
  $("#currentTime").textContent = formatTime(state.mediaTime);
  $("#scrubber").value = state.mediaTime;
  if (state.source === "local" && state.analysis) {
    $("#waveformCursor").style.left = `${Math.min(100, state.mediaTime / state.analysis.duration * 100)}%`;
    const gap = breakAt(state.mediaTime);
    $("#syncBadge").classList.toggle("holding", Boolean(gap));
    $("#syncLabel").textContent = gap ? "Holding through break" : state.mediaTime < state.analysis.start ? "Waiting for music" : "Content aligned";
  }
  const section = state.time < 32 ? "Verse 1" : state.time < 64 ? "Pre-chorus" : state.time < 128 ? "Chorus" : "Verse 2";
  $("#sectionName").textContent = section;
  updateFretboard();
}

function setPlaying(playing) {
  state.playing = playing;
  $("#playButton").classList.toggle("is-playing", playing);
  $("#bigPlay").style.opacity = playing ? "0" : "1";
  $("#bigPlay").style.pointerEvents = playing ? "none" : "auto";
  if (state.youtube?.playVideo && state.source === "youtube") playing ? state.youtube.playVideo() : state.youtube.pauseVideo();
  if (state.source === "local" && state.analysis) {
    const audio = $("#localAudio");
    if (playing) audio.play().catch(() => showToast("Press play again to allow audio"));
    else audio.pause();
  }
  clearInterval(state.timer);
  if (playing) {
    state.timer = setInterval(() => {
      if (state.source === "local" && state.analysis) {
        state.mediaTime = $("#localAudio").currentTime;
        state.time = mediaToScoreTime(state.mediaTime);
      } else if (state.youtube?.getCurrentTime && state.source === "youtube" && state.youtube.getPlayerState() === 1) {
        state.mediaTime = state.youtube.getCurrentTime();
        state.time = state.mediaTime;
      } else {
        state.mediaTime += .1 * state.speed;
        state.time = state.mediaTime;
      }
      if (state.loop && state.time % 32 > 31.8) {
        const loopStart = Math.floor(state.time / 32) * 32;
        seekTo(state.source === "local" ? scoreToMediaTime(loopStart) : loopStart);
      }
      if (state.mediaTime >= currentMediaDuration()) setPlaying(false);
      updateTimeline();
    }, 100);
  }
}

function seekTo(mediaTime) {
  state.mediaTime = Math.max(0, Math.min(currentMediaDuration(), mediaTime));
  state.time = mediaToScoreTime(state.mediaTime);
  if (state.youtube?.seekTo && state.source === "youtube") state.youtube.seekTo(state.mediaTime, true);
  if (state.source === "local" && state.analysis) $("#localAudio").currentTime = state.mediaTime;
  updateTimeline();
}

function parseMediaUrl(value) {
  try {
    const url = new URL(value);
    if (url.hostname.includes("youtu.be")) return { type: "youtube", id: url.pathname.slice(1) };
    if (url.hostname.includes("youtube.com")) return { type: "youtube", id: url.searchParams.get("v") || url.pathname.split("/").pop() };
    if (url.hostname.includes("spotify.com")) {
      const parts = url.pathname.split("/").filter(Boolean);
      return { type: "spotify", kind: parts.at(-2), id: parts.at(-1) };
    }
  } catch (_) {}
  return null;
}

function matchingSongKey(id) {
  return Object.keys(SONGS).find(key => SONGS[key].youtubeId === id || SONGS[key].spotifyId === id) || null;
}

function updateSyncBadge() {
  const badge = $("#syncBadge");
  const label = $("#syncLabel");
  const manual = state.source === "spotify" || (!state.mediaMatchesTab && state.source !== "local");
  badge.classList.toggle("manual", manual);
  label.textContent = state.source === "local" ? (state.analysis ? "Content aligned" : "Choose an audio file") : !state.mediaMatchesTab ? "Tab not matched" : state.source === "spotify" ? "Manual tab clock" : "Tab synced";
}

function selectSong(key, loadMatchingMedia = false) {
  if (!SONGS[key]) return;
  setPlaying(false);
  state.songKey = key;
  state.time = 0;
  state.mediaTime = 0;
  state.mediaMatchesTab = true;
  const song = activeSong();
  $("#songSelect").value = key;
  $("#trackTitle").textContent = song.title;
  $("#trackArtist").textContent = song.artist;
  $("#bpmLabel").textContent = song.bpm;
  if (state.source !== "local" || !state.analysis) {
    $("#duration").textContent = formatTime(song.duration);
    $("#scrubber").max = song.duration;
  }
  $("#tabSourceLabel").textContent = "PRACTICE ARRANGEMENT";
  buildTab();
  buildFretboard();
  updateTimeline();
  updateSyncBadge();
  if (loadMatchingMedia) {
    if (state.source === "local") {
      $("#trackArtist").textContent = state.analysis ? `Local audio · aligned to ${song.title}` : song.artist;
      if (state.analysis) { drawWaveform(); updateTimeline(); }
      return;
    }
    $("#mediaUrl").value = state.source === "spotify"
      ? `https://open.spotify.com/track/${song.spotifyId}`
      : `https://www.youtube.com/watch?v=${song.youtubeId}`;
    loadMedia();
  }
}

function createOrCueYouTube(id) {
  state.pendingYouTubeId = id;
  if (!window.YT?.Player) return;
  if (state.youtube?.cueVideoById) {
    state.youtube.cueVideoById(id);
    state.pendingYouTubeId = null;
    return;
  }
  state.youtube = new YT.Player("youtubePlayer", {
    videoId: id,
    playerVars: { playsinline: 1, rel: 0 },
    events: {
      onReady: () => { state.pendingYouTubeId = null; showToast("YouTube video ready"); },
      onStateChange: event => {
        if (event.data === YT.PlayerState.PLAYING && !state.playing) setPlaying(true);
        if (event.data === YT.PlayerState.PAUSED && state.playing) setPlaying(false);
      },
      onError: () => showToast("This video cannot be embedded. Try another link.")
    }
  });
}

function loadMedia() {
  const parsed = parseMediaUrl($("#mediaUrl").value.trim());
  if (!parsed?.id) return showToast("Paste a valid YouTube or Spotify link");
  setSource(parsed.type);
  const match = matchingSongKey(parsed.id);
  if (match && match !== state.songKey) selectSong(match, false);
  state.mediaMatchesTab = Boolean(match && match === state.songKey);
  $("#tabSourceLabel").textContent = state.mediaMatchesTab ? "MATCHED PRACTICE ARRANGEMENT" : `USING ${activeSong().title.toUpperCase()} TAB`;
  updateSyncBadge();
  if (parsed.type === "youtube") {
    $("#playerArt").style.opacity = "0";
    $("#playerArt").style.pointerEvents = "none";
    $("#youtubePlayer").style.display = "block";
    $("#spotifyPlayer").style.display = "none";
    $("#localPlayer").style.display = "none";
    createOrCueYouTube(parsed.id);
    if (!state.mediaMatchesTab) showToast(`Video loaded · still using the ${activeSong().title} practice tab`);
  } else {
    $("#playerArt").style.opacity = "0"; $("#playerArt").style.pointerEvents = "none";
    $("#youtubePlayer").style.display = "none"; $("#spotifyPlayer").style.display = "block";
    $("#localPlayer").style.display = "none";
    $("#spotifyPlayer").src = `https://open.spotify.com/embed/${parsed.kind || "track"}/${parsed.id}?utm_source=generator&theme=0`;
    showToast("Spotify loaded · press play there, then start the tab clock");
  }
}

function setSource(source) {
  if (source !== state.source) setPlaying(false);
  state.source = source;
  $$(".source-option").forEach(button => {
    const active = button.dataset.source === source;
    button.classList.toggle("active", active); button.setAttribute("aria-pressed", active);
  });
  if (source === "spotify" && !$("#mediaUrl").value.includes("spotify")) $("#mediaUrl").value = `https://open.spotify.com/track/${activeSong().spotifyId}`;
  if (source === "youtube" && !$("#mediaUrl").value.includes("youtu")) $("#mediaUrl").value = `https://www.youtube.com/watch?v=${activeSong().youtubeId}`;
  if (source !== "local") {
    $("#localPlayer").style.display = "none";
    $("#analysisPanel").hidden = true;
  }
  updateSyncBadge();
}

function pinAndPlayNote(note) {
  const key = `${note.dataset.string}-${note.dataset.fret}`;
  state.pinned = state.pinned === key ? null : key;
  updateFretboard();
  if (!state.pinned) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  state.audio ||= new AudioContext();
  const osc = state.audio.createOscillator();
  const gain = state.audio.createGain();
  osc.frequency.value = 440 * Math.pow(2, (+note.dataset.midi - 69) / 12);
  osc.type = "triangle"; gain.gain.setValueAtTime(.12, state.audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001, state.audio.currentTime + .8);
  osc.connect(gain).connect(state.audio.destination); osc.start(); osc.stop(state.audio.currentTime + .8);
}

function showToast(message) {
  const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
  clearTimeout(showToast.timeout); showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2400);
}

function toggleSettings(open) {
  $("#settingsDrawer").classList.toggle("open", open);
  $("#settingsDrawer").setAttribute("aria-hidden", !open);
  $("#drawerBackdrop").classList.toggle("visible", open);
}

function bindEvents() {
  $$(".source-option").forEach(button => button.addEventListener("click", () => {
    if (button.dataset.source === "local") $("#audioFileInput").click();
    else setSource(button.dataset.source);
  }));
  $("#audioFileInput").addEventListener("change", event => loadLocalAudio(event.target.files?.[0]));
  $("#songSelect").addEventListener("change", event => selectSong(event.target.value, true));
  $("#loadButton").addEventListener("click", loadMedia);
  $("#mediaUrl").addEventListener("keydown", event => { if (event.key === "Enter") loadMedia(); });
  $("#playButton").addEventListener("click", () => setPlaying(!state.playing));
  $("#bigPlay").addEventListener("click", () => { loadMedia(); setPlaying(true); });
  $("#rewindButton").addEventListener("click", () => seekTo(state.mediaTime - 10));
  $("#forwardButton").addEventListener("click", () => seekTo(state.mediaTime + 10));
  $("#scrubber").addEventListener("input", event => seekTo(+event.target.value));
  $$(".speed").forEach(button => button.addEventListener("click", () => {
    state.speed = +button.dataset.speed; $$(".speed").forEach(b => b.classList.toggle("active", b === button));
    if (state.youtube?.setPlaybackRate) state.youtube.setPlaybackRate(state.speed);
    $("#localAudio").playbackRate = state.speed;
  }));
  $$(".view-mode").forEach(button => button.addEventListener("click", () => {
    state.view = button.dataset.view; $$(".view-mode").forEach(b => b.classList.toggle("active", b === button)); updateFretboard();
  }));
  $("#loopButton").addEventListener("click", event => { state.loop = !state.loop; event.currentTarget.classList.toggle("active", state.loop); showToast(state.loop ? "Section loop on" : "Section loop off"); });
  $("#expandTab").addEventListener("click", () => $("#tabStage").classList.toggle("expanded"));
  $("#favoriteButton").addEventListener("click", event => event.currentTarget.classList.toggle("favorite-active"));
  $("#settingsButton").addEventListener("click", () => toggleSettings(true));
  $("#closeSettings").addEventListener("click", () => toggleSettings(false));
  $("#drawerBackdrop").addEventListener("click", () => toggleSettings(false));
  $("#showNames").addEventListener("change", event => { state.showNames = event.target.checked; updateFretboard(); });
  $("#preferFlats").addEventListener("change", event => { state.preferFlats = event.target.checked; updateFretboard(); });
  $("#leftHanded").addEventListener("change", event => { state.leftHanded = event.target.checked; buildFretboard(); });
  $("#localAudio").addEventListener("ended", () => setPlaying(false));
  window.addEventListener("resize", () => { clearTimeout(window.resizeTimer); window.resizeTimer = setTimeout(() => { buildFretboard(); drawWaveform(); }, 100); });
  document.addEventListener("keydown", event => {
    if (event.code === "Space" && !["INPUT", "BUTTON"].includes(document.activeElement.tagName)) { event.preventDefault(); setPlaying(!state.playing); }
    if (event.key === "Escape") { toggleSettings(false); $("#tabStage").classList.remove("expanded"); }
  });
}

window.onYouTubeIframeAPIReady = () => { if (state.pendingYouTubeId) createOrCueYouTube(state.pendingYouTubeId); };
buildTab(); buildFretboard(); bindEvents(); selectSong("perfect", false);
