import { useCallback, useRef } from "react";
import { getGameState } from "./useGameStore";
/* Backsound bebas copyright yang halus: "First Light
   Particles" oleh Yoiyami — piano lembut + pad ambient,
   tanpa perkusi — lisensi CC0 1.0 Universal, dari
   OpenGameArt. Kredit tampil di Pengaturan. File diunduh
   dan dimiliki artifact (di-encode ulang 112 kbps),
   bukan streaming eksternal. */
import bgmUrl from "../assets/audio/first-light-particles-yoiyami.mp3";

export type Beep = (
  freq: number, dur?: number, delay?: number,
  type?: OscillatorType, vol?: number,
) => void;

/* Suara game (Giliran 9): semua disintesis Web Audio, tanpa
   file. Lempar (desis naik), cipratan (noise terfilter),
   reel (klik ratchet), tangkap (arpeggio per rarity) berbeda
   jelas; tiap bunyi divariasi nadanya acak ±4% supaya tidak
   membosankan. Volume efek dan ambience air terpisah;
   sound=false = mute utama. AudioContext baru dibuat saat
   bunyi pertama diminta (selalu sesudah interaksi user:
   auto-cast/pet/Offline tidak pernah membunyikan apa pun),
   dan suara dibatasi: maks 10 suara bersamaan + jeda minimum
   antar bunyi sejenis, jadi lemparan cepat tidak meledak. */

export type Sfx = {
  cast: () => void;
  splash: (big?: boolean) => void;
  /* Giliran E: isyarat tahap lemparan. Nada naik mengikuti
     rarity supaya hasil bisa ditebak sebelum kartu tampil. */
  nibble: (rarityIdx: number) => void;
  bite: (rarityIdx: number, pitchHz: number) => void;
  reelIn: (rarityIdx: number) => void;
  reelClick: () => void;
  catchJingle: (rarityIdx: number, crit?: boolean) => void;
  coin: () => void;
  golden: () => void;
  reveal: () => void;
  travel: () => void;
  fail: () => void;
  startAmbience: () => void;
  stopAmbience: () => void;
  syncAmbience: () => void;
};

const MAX_VOICES = 10;
const vary = (freq: number) => freq * (0.96 + Math.random() * 0.08);

export function useSound(): { beep: Beep; sfx: Sfx } {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const noiseRef = useRef<AudioBuffer | null>(null);
  const voicesRef = useRef(0);
  const lastAtRef = useRef<Record<string, number>>({});
  const ambienceRef = useRef<{
    gain: GainNode; comp: DynamicsCompressorNode;
    timer: number; sources: Set<AudioBufferSourceNode>;
  } | null>(null);
  const bgmBufferRef = useRef<AudioBuffer | null>(null);
  const bgmLoadingRef = useRef<Promise<AudioBuffer | null> | null>(null);

  const ensure = useCallback((): AudioContext | null => {
    const s = getGameState();
    if (!s?.sound) return null;
    try {
      if (!ctxRef.current) {
        const ctx = new AudioContext();
        ctxRef.current = ctx;
        const master = ctx.createGain();
        master.gain.value = Math.max(0, Math.min(1, s.sfxVolume));
        master.connect(ctx.destination);
        masterRef.current = master;
        const len = ctx.sampleRate;
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        noiseRef.current = buffer;
      }
      const ctx = ctxRef.current;
      if (masterRef.current) {
        masterRef.current.gain.setTargetAtTime(
          Math.max(0, Math.min(1, s.sfxVolume)), ctx.currentTime, 0.03);
      }
      if (ctx.state === "suspended") void ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }, []);

  /* Gerbang anti-ledak: jeda minimum per jenis bunyi. */
  const gate = useCallback((kind: string, minGapMs: number): boolean => {
    const now = performance.now();
    if (now - (lastAtRef.current[kind] ?? 0) < minGapMs) return false;
    if (voicesRef.current >= MAX_VOICES) return false;
    lastAtRef.current[kind] = now;
    return true;
  }, []);

  const tone = useCallback((
    freq: number, dur: number, delay: number,
    type: OscillatorType, vol: number, glideTo?: number,
  ) => {
    const ctx = ensure();
    if (!ctx || !masterRef.current) return;
    voicesRef.current += 1;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(vary(freq), t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(vary(glideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(masterRef.current);
    osc.onended = () => { voicesRef.current = Math.max(0, voicesRef.current - 1); };
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }, [ensure]);

  const noise = useCallback((
    dur: number, delay: number, vol: number,
    filterFrom: number, filterTo: number, type: BiquadFilterType = "bandpass",
  ) => {
    const ctx = ensure();
    if (!ctx || !masterRef.current || !noiseRef.current) return;
    voicesRef.current += 1;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseRef.current;
    src.loop = true;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(vary(filterFrom), t0);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(40, vary(filterTo)), t0 + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), t0 + dur * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(masterRef.current);
    src.onended = () => { voicesRef.current = Math.max(0, voicesRef.current - 1); };
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }, [ensure]);

  const beep = useCallback<Beep>((freq, dur = 0.12, delay = 0, type = "sine", vol = 0.12) => {
    if (!gate(`beep${Math.round(freq / 100)}`, 40)) return;
    tone(freq, dur, delay, type, vol);
  }, [gate, tone]);


  /* Muat + decode trek backsound sekali, lalu cache. */
  const loadBgm = useCallback((ctx: AudioContext) => {
    if (bgmBufferRef.current) return Promise.resolve(bgmBufferRef.current);
    if (!bgmLoadingRef.current) {
      bgmLoadingRef.current = fetch(bgmUrl)
        .then((r) => r.arrayBuffer())
        .then((bytes) => ctx.decodeAudioData(bytes))
        .then((buffer) => { bgmBufferRef.current = buffer; return buffer; })
        .catch(() => null);
    }
    return bgmLoadingRef.current;
  }, []);

  const sfxRef = useRef<Sfx | null>(null);
  if (!sfxRef.current) sfxRef.current = {
    /* Desis joran mengayun: noise menyapu naik. */
    cast: () => {
      if (!gate("cast", 180)) return;
      noise(0.32, 0, 0.16, 500, 2400);
      tone(420, 0.18, 0.02, "triangle", 0.05, 760);
    },
    /* Cipratan umpan/ikan: noise bandpass jatuh + blup. */
    splash: (big = false) => {
      if (!gate("splash", 150)) return;
      noise(big ? 0.55 : 0.3, 0, big ? 0.3 : 0.18, big ? 1600 : 1200, 300);
      tone(big ? 180 : 260, 0.16, 0.03, "sine", 0.1, 90);
      if (big) noise(0.4, 0.12, 0.18, 900, 250);
    },
    /* Sentuhan kecil pelampung saat ikan mendekat: blup
       pendek, makin tinggi untuk rarity lebih tinggi. */
    nibble: (rarityIdx) => {
      if (!gate("nibble", 160)) return;
      const base = 330 + Math.max(0, Math.min(6, rarityIdx)) * 55;
      tone(base, 0.09, 0, "sine", 0.07, base * 0.72);
      noise(0.08, 0, 0.05, 900, 500);
    },
    /* Sambaran: kerplunk tegas + nada rarity. Beda jelas
       dari nibble (lebih keras, ada hentakan noise). */
    bite: (rarityIdx, pitchHz) => {
      if (!gate("bite", 180)) return;
      const big = rarityIdx >= 2;
      noise(big ? 0.42 : 0.24, 0, big ? 0.26 : 0.16, big ? 1500 : 1100, 280);
      tone(pitchHz, big ? 0.3 : 0.18, 0.02, "triangle", big ? 0.16 : 0.11,
        pitchHz * 1.25);
      if (rarityIdx >= 4) tone(pitchHz * 1.5, 0.34, 0.12, "triangle", 0.12);
      if (rarityIdx >= 5) tone(pitchHz * 2, 0.4, 0.22, "triangle", 0.1);
    },
    /* Menarik ikan kecil naik: ratchet cepat + desis senar. */
    reelIn: (rarityIdx) => {
      if (!gate("reel-in", 160)) return;
      noise(0.22, 0, 0.09, 2400, 1400, "highpass");
      tone(660 + Math.max(0, Math.min(6, rarityIdx)) * 80, 0.16, 0.03,
        "triangle", 0.06, 990);
    },
    /* Klik ratchet reel saat menahan tarikan. */
    reelClick: () => {
      if (!gate("reel", 70)) return;
      noise(0.035, 0, 0.07, 3200, 2400, "highpass");
      tone(1900, 0.03, 0, "square", 0.025);
    },
    catchJingle: (rarityIdx, crit = false) => {
      if (!gate("catch", 200)) return;
      const notes = [523, 587, 659, 784, 1047, 1175, 1319];
      const base = notes[Math.min(notes.length - 1, Math.max(0, rarityIdx))] ?? 523;
      tone(base, 0.16, 0, "triangle", 0.14);
      if (rarityIdx >= 2) tone(base * 1.5, 0.2, 0.1, "triangle", 0.12);
      if (rarityIdx >= 4) tone(base * 2, 0.26, 0.2, "triangle", 0.1);
      if (crit) tone(1319, 0.22, 0.16, "square", 0.07);
    },
    coin: () => {
      if (!gate("coin", 120)) return;
      tone(1568, 0.09, 0, "triangle", 0.08);
      tone(2093, 0.14, 0.06, "triangle", 0.07);
    },
    golden: () => {
      if (!gate("golden", 250)) return;
      [1047, 1319, 1568].forEach((f, i) => tone(f, 0.18, i * 0.09, "triangle", 0.12));
    },
    reveal: () => {
      if (!gate("reveal", 400)) return;
      noise(0.7, 0, 0.12, 800, 3600);
      [659, 880, 1175, 1568, 2093].forEach((f, i) =>
        tone(f, 0.34, 0.08 + i * 0.11, "triangle", 0.12));
    },
    travel: () => {
      if (!gate("travel", 250)) return;
      noise(0.45, 0, 0.1, 400, 1400);
      tone(587, 0.2, 0.05, "triangle", 0.09, 880);
    },
    fail: () => {
      if (!gate("fail", 250)) return;
      tone(392, 0.18, 0, "triangle", 0.1, 262);
      noise(0.3, 0.05, 0.1, 700, 250);
    },
    /* Backsound trek CC0 "First Light Particles"
       (Yoiyami): piano/pad halus tanpa perkusi, loop
       mulus lewat crossfade 3 detik antar putaran (tidak
       ada klik/kresek di sambungan), volume rendah
       mengikuti slider Suara Latar, kompresor ringan
       supaya tidak pecah. */
    startAmbience: () => {
      const s = getGameState();
      if (!s?.sound || s.musicVolume <= 0 || ambienceRef.current) return;
      const ctx = ensure();
      if (!ctx) return;
      try {
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -20;
        comp.ratio.value = 4;
        comp.connect(ctx.destination);
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.gain.setTargetAtTime(s.musicVolume * 0.28, ctx.currentTime, 0.8);
        gain.connect(comp);
        const sources = new Set<AudioBufferSourceNode>();
        const amb = { gain, comp, timer: 0, sources };
        ambienceRef.current = amb;
        let nextStart: number | null = null;
        let first = true;
        const schedule = () => {
          const buffer = bgmBufferRef.current;
          if (!buffer || ambienceRef.current !== amb) return;
          if (nextStart === null) nextStart = ctx.currentTime + 0.1;
          const dur = buffer.duration;
          const fade = 3;
          while (nextStart < ctx.currentTime + 4) {
            const at: number = nextStart;
            const src = ctx.createBufferSource();
            src.buffer = buffer;
            const g = ctx.createGain();
            const fadeIn = first ? 1.2 : fade;
            g.gain.setValueAtTime(0.0001, at);
            g.gain.exponentialRampToValueAtTime(1, at + fadeIn);
            g.gain.setValueAtTime(1, at + dur - fade);
            g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
            src.connect(g).connect(gain);
            src.onended = () => sources.delete(src);
            sources.add(src);
            src.start(at);
            src.stop(at + dur + 0.1);
            first = false;
            nextStart = at + dur - fade;
          }
        };
        void loadBgm(ctx).then(schedule);
        amb.timer = window.setInterval(schedule, 500);
      } catch { /* ambience opsional */ }
    },
    stopAmbience: () => {
      const amb = ambienceRef.current;
      const ctx = ctxRef.current;
      if (!amb || !ctx) return;
      ambienceRef.current = null;
      window.clearInterval(amb.timer);
      try {
        amb.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
        window.setTimeout(() => {
          amb.sources.forEach((src) => {
            try { src.stop(); } catch { /* sudah berhenti */ }
          });
          amb.sources.clear();
          amb.gain.disconnect();
          amb.comp.disconnect();
        }, 900);
      } catch { /* abaikan */ }
    },
    syncAmbience: () => {
      const s = getGameState();
      if (!s?.sound || s.musicVolume <= 0) {
        sfxRef.current?.stopAmbience();
        return;
      }
      if (!ambienceRef.current) {
        sfxRef.current?.startAmbience();
        return;
      }
      const ctx = ctxRef.current;
      if (ctx) {
        ambienceRef.current.gain.gain.setTargetAtTime(
          s.musicVolume * 0.28, ctx.currentTime, 0.2);
      }
    },
  };

  return { beep, sfx: sfxRef.current };
}
