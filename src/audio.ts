// 程式合成音樂與音效（WebAudio），不載入外部音檔。
// 瀏覽器規定需使用者互動後才能出聲：unlockAudio() 在首次點擊/按鍵時呼叫。
export type MusicMode = "home" | "story" | "battle" | "map";
export type SfxName =
  | "click" | "slash" | "arrow" | "thrust" | "hit" | "skill"
  | "guard" | "crisis" | "victory" | "defeat" | "coin" | "recruit";

type AudioConfig = { musicOn: boolean; sfxOn: boolean; voiceOn: boolean; volume: number };

let ctx: AudioContext | null = null;
let musicGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let config: AudioConfig = { musicOn: true, sfxOn: true, voiceOn: true, volume: 0.8 };
let mode: MusicMode = "home";
let timer: number | null = null;
let step = 0;
let unlocked = false;

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    musicGain = ctx.createGain();
    sfxGain = ctx.createGain();
    musicGain.connect(ctx.destination);
    sfxGain.connect(ctx.destination);
    const len = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    applyVolume();
  }
  return ctx;
}

function applyVolume() {
  if (!ctx || !musicGain || !sfxGain) return;
  const t = ctx.currentTime;
  musicGain.gain.setTargetAtTime(config.musicOn ? config.volume * 0.5 : 0, t, 0.05);
  sfxGain.gain.setTargetAtTime(config.sfxOn ? config.volume : 0, t, 0.02);
}

export function setAudioConfig(next: AudioConfig) {
  config = { ...next, volume: Math.min(1, Math.max(0, next.volume)) };
  applyVolume();
  if (!config.voiceOn) stopVoice();
  if (unlocked) restartMusic();
}

export function unlockAudio() {
  // 首次點擊/按鍵同時解鎖語音，並預載系統語音清單（非同步載入）。
  try { window.speechSynthesis?.getVoices(); } catch { /* 不支援語音的瀏覽器略過 */ }
  const c = ensureCtx();
  if (!c) return;
  if (c.state === "suspended") void c.resume();
  if (!unlocked) {
    unlocked = true;
    restartMusic();
  }
}

export function setMusicMode(next: MusicMode) {
  if (mode === next) return;
  mode = next;
  step = 0;
  if (unlocked) restartMusic();
}

// ---- 合成樂器 ----
function pluck(freq: number, at: number, dur: number, vol: number, type: OscillatorType = "triangle") {
  if (!ctx || !musicGain) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(musicGain);
  o.start(at); o.stop(at + dur + 0.05);
}
function flute(freq: number, at: number, dur: number, vol: number) {
  if (!ctx || !musicGain) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), vib = ctx.createOscillator(), vibG = ctx.createGain();
  o.type = "sine"; o.frequency.value = freq;
  vib.frequency.value = 5.2; vibG.gain.value = freq * 0.006;
  vib.connect(vibG).connect(o.frequency);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.12);
  g.gain.setValueAtTime(vol, at + Math.max(0.12, dur - 0.15));
  g.gain.linearRampToValueAtTime(0, at + dur);
  o.connect(g).connect(musicGain);
  o.start(at); o.stop(at + dur + 0.05); vib.start(at); vib.stop(at + dur + 0.05);
}
function drum(at: number, vol: number, low = 95) {
  if (!ctx || !musicGain) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(low, at);
  o.frequency.exponentialRampToValueAtTime(low * 0.45, at + 0.22);
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.28);
  o.connect(g).connect(musicGain);
  o.start(at); o.stop(at + 0.32);
}

// 五聲音階（宮調）：C D E G A
const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
const MELODIES: Record<MusicMode, { notes: number[]; stepMs: number }> = {
  // 首頁/劇情：古箏撥弦慢板 + 簫長音
  home: { notes: [4, -1, 3, 4, 5, -1, 4, 3, 2, -1, 3, 2, 1, -1, 2, -1], stepMs: 520 },
  story: { notes: [2, -1, -1, 3, 2, -1, 1, -1, 0, -1, -1, 1, 2, -1, -1, -1], stepMs: 640 },
  // 戰鬥：低音鼓點 + 短促撥弦
  battle: { notes: [0, 0, 3, 0, 4, 0, 3, 2, 0, 0, 3, 0, 5, 4, 3, 2], stepMs: 300 },
  // 地圖：輕快經營
  map: { notes: [4, 5, 4, 3, 4, -1, 3, 2, 3, 4, 5, 4, 3, 2, 1, 2], stepMs: 380 },
};

function playStep() {
  if (!ctx || !config.musicOn) return;
  const { notes } = MELODIES[mode];
  const idx = notes[step % notes.length];
  const at = ctx.currentTime + 0.03;
  if (mode === "battle") {
    if (step % 2 === 0) drum(at, 0.5, step % 8 === 0 ? 75 : 95);
    if (step % 4 === 2) drum(at, 0.28, 140);
    if (idx >= 0) pluck(PENTA[idx] / 2, at, 0.32, 0.16, "sawtooth");
  } else {
    if (idx >= 0) pluck(PENTA[idx], at, mode === "map" ? 0.5 : 0.9, 0.14);
    if (step % 8 === 0) pluck(PENTA[0] / 2, at, 1.6, 0.1, "sine");
    if ((mode === "home" || mode === "story") && step % 16 === 8) flute(PENTA[5], at, 1.8, 0.05);
    if (mode === "map" && step % 4 === 0) drum(at, 0.12, 110);
  }
  step++;
}

function restartMusic() {
  if (timer !== null) { window.clearInterval(timer); timer = null; }
  if (!unlocked || !config.musicOn || !ensureCtx()) return;
  playStep();
  timer = window.setInterval(playStep, MELODIES[mode].stepMs);
}

// ---- 音效 ----
function noise(at: number, dur: number, vol: number, filterType: BiquadFilterType, f0: number, f1: number, q = 1) {
  if (!ctx || !sfxGain || !noiseBuf) return;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const flt = ctx.createBiquadFilter(); flt.type = filterType; flt.Q.value = q;
  flt.frequency.setValueAtTime(f0, at);
  flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), at + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(flt).connect(g).connect(sfxGain);
  src.start(at); src.stop(at + dur + 0.05);
}
function tone(freq: number, at: number, dur: number, vol: number, type: OscillatorType = "triangle", slideTo?: number) {
  if (!ctx || !sfxGain) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, at);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(sfxGain);
  o.start(at); o.stop(at + dur + 0.05);
}

export function playSfx(name: SfxName) {
  if (!config.sfxOn) return;
  const c = ensureCtx();
  if (!c || !unlocked) return;
  if (c.state === "suspended") void c.resume();
  const t = c.currentTime + 0.01;
  switch (name) {
    case "click": tone(880, t, 0.07, 0.08, "sine"); break;
    case "slash": noise(t, 0.18, 0.32, "bandpass", 3200, 700, 1.4); tone(220, t + 0.05, 0.12, 0.12, "sawtooth", 90); break;
    case "arrow": noise(t, 0.22, 0.2, "highpass", 2400, 5200); tone(1560, t, 0.18, 0.05, "sine", 2340); break;
    case "thrust": noise(t, 0.14, 0.26, "bandpass", 1800, 500, 1.2); tone(160, t + 0.03, 0.14, 0.16, "triangle", 70); break;
    case "hit": tone(120, t, 0.18, 0.3, "sine", 55); noise(t, 0.1, 0.16, "lowpass", 900, 300); break;
    case "skill":
      [523.25, 659.25, 783.99].forEach((f, i) => tone(f, t + i * 0.07, 0.5, 0.14));
      noise(t, 0.4, 0.12, "bandpass", 600, 3600, 2); break;
    case "guard": tone(196, t, 0.3, 0.18, "triangle"); tone(294, t + 0.05, 0.3, 0.12, "triangle"); break;
    case "crisis": [0, 0.22, 0.44].forEach(d => { tone(392, t + d, 0.2, 0.16, "sawtooth"); tone(311, t + d, 0.2, 0.12, "sawtooth"); }); break;
    case "victory": [392, 523.25, 659.25, 783.99].forEach((f, i) => { tone(f, t + i * 0.16, 0.7, 0.16, "triangle"); tone(f / 2, t + i * 0.16, 0.7, 0.08, "sine"); }); break;
    case "defeat": [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, t + i * 0.24, 0.6, 0.14, "triangle")); break;
    case "coin": tone(1318.5, t, 0.12, 0.1, "sine"); tone(1760, t + 0.08, 0.22, 0.1, "sine"); break;
    case "recruit": tone(329.63, t, 0.16, 0.14, "triangle"); tone(440, t + 0.12, 0.16, 0.14, "triangle"); tone(523.25, t + 0.24, 0.3, 0.14, "triangle"); break;
  }
}

// ---- 劇本語音（speechSynthesis）----
// 旁白女聲；陳翔/陳騰/李寒鋒/王三男聲，各自音調與語速不同。
// 系統沒有對應性別的中文語音時，退回中文語音並以音調區分。
type VoiceProfile = { gender: "female" | "male"; pitch: number; rate: number };
const VOICE_PROFILES: Record<string, VoiceProfile> = {
  "旁白": { gender: "female", pitch: 1.12, rate: 0.98 },
  "陳翔": { gender: "male", pitch: 0.92, rate: 0.96 },
  "陳騰": { gender: "male", pitch: 1.06, rate: 1.1 },
  "李寒鋒": { gender: "male", pitch: 0.8, rate: 0.9 },
  "王三": { gender: "male", pitch: 0.64, rate: 0.94 },
  "村民": { gender: "male", pitch: 0.98, rate: 1.06 },
};
const FEMALE_HINTS = ["female", "woman", "女", "hsiaochen", "hsiaoyu", "mei-jia", "meijia", "ting-ting", "tingting", "yaoyao", "huihui", "xiaoxiao", "xiaoyi", "sin-ji"];
const MALE_HINTS = ["male", "man", "男", "yunjhe", "yunxi", "yunyang", "kangkang", "li-mu", "limu"];

function pickVoice(gender: "female" | "male"): SpeechSynthesisVoice | null {
  try {
    const voices = window.speechSynthesis?.getVoices() || [];
    const zh = voices.filter(v => /^zh/i.test(v.lang));
    const pool = zh.length ? zh : voices;
    const hints = gender === "female" ? FEMALE_HINTS : MALE_HINTS;
    const other = gender === "female" ? MALE_HINTS : FEMALE_HINTS;
    const score = (v: SpeechSynthesisVoice) => {
      const name = v.name.toLowerCase();
      let sc = 0;
      if (/^zh[-_]tw/i.test(v.lang)) sc += 4;
      else if (/^zh[-_]hk/i.test(v.lang)) sc += 2;
      else if (/^zh/i.test(v.lang)) sc += 3;
      if (hints.some(h => name.includes(h))) sc += 6;
      if (other.some(h => name.includes(h))) sc -= 6;
      return sc;
    };
    return [...pool].sort((a, b) => score(b) - score(a))[0] || null;
  } catch { return null; }
}

export function stopVoice() {
  try { window.speechSynthesis?.cancel(); } catch { /* 略過 */ }
}

// 朗讀一句劇本台詞；未首次點擊解鎖、語音關閉或瀏覽器不支援時不發聲。
// 預設先取消上一句（跳過/換句立即停止）；queue=true 時排隊接續（世界觀旁白）。
export function speakLine(speaker: string, text: string, opts?: { queue?: boolean; rateScale?: number }) {
  if (!config.voiceOn || !unlocked || !text.trim()) return;
  try {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") return;
    if (!opts?.queue) synth.cancel();
    const profile = VOICE_PROFILES[speaker] || VOICE_PROFILES["旁白"];
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(profile.gender);
    if (voice) { try { u.voice = voice; } catch { /* 語音物件不相容時用預設語音 */ } }
    u.lang = voice?.lang || "zh-TW";
    u.pitch = profile.pitch;
    u.rate = Math.min(2, Math.max(0.5, profile.rate * (opts?.rateScale || 1)));
    u.volume = config.volume;
    synth.speak(u);
  } catch { /* 語音失敗不影響遊戲 */ }
}
