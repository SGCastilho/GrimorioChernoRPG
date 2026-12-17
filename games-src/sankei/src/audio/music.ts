import { Mixer, channel } from "./mixer";
import type { Save } from "../storage/save";
type Options = Save["options"];
const scores = [
  [0, 7, 12, 14, 15, 14, 7, 5, 0, 3, 7, 10, 7, 3, 2, 7],
  [0, 7, 10, 12, 15, 12, 7, 3, 5, 10, 12, 17, 15, 12, 10, 7],
  [0, 3, 7, 12, 10, 7, 15, 14, 0, 5, 7, 10, 17, 15, 12, 7],
  [0, 1, 7, 8, 12, 10, 7, 1, 0, 1, 5, 7, 13, 12, 8, 7],
  [0, 7, 13, 12, 15, 13, 7, 5, 1, 8, 12, 13, 19, 15, 8, 7],
  [0, 4, 7, 12, 14, 16, 19, 24, 16, 14, 12, 7, 4, 2, 7, 12],
  [12, 10, 7, 5, 3, 2, 0, -5, 7, 5, 3, 0, 2, 0, -5, 0],
];
const sounds: Record<string, number[]> = {
  ascUnlock: [147, 294, 440],
  ascPaths: [587, 740, 880, 1175],
  ascPick: [660, 990],
  ascAuto: [784, 988],
  ascRare: [659, 988, 1319],
  v0: [310, 137],
  v1: [112, 62],
  v2: [1450, 1940, 2450],
  v3: [98, 147, 194],
  v4: [233, 466, 932],
  v5: [388, 138],
  vEvo: [220, 330, 659, 990],
  essence: [784, 1175],
  pages: [330, 494, 740],
  learn: [392, 588, 784, 1176],
  forbidden: [110, 165, 330, 493, 988],
  rupture: [65, 130, 392],
  potion: [554, 831, 1108],
  o0: [990, 659],
  o1: [370, 554],
  o2: [196, 784, 1175],
  o3: [659, 988, 1318],
  o4: [293, 147, 83],
  o5: [220, 330, 660],
  foxen: [220, 330, 440, 659, 880, 1320],
  eruption: [110, 55, 165, 660, 990],
  unlock: [392, 493, 587, 784, 987, 1174, 1568],
  corrupt: [98, 103, 49, 65],
  tier0: [784, 988],
  tier1: [659, 880],
  tier2: [440, 659],
  tier3: [277, 392],
  tier4: [146, 73],
  tap: [520],
  ok: [392, 587],
  xp: [987, 1318],
  s0: [740, 440],
  s1: [850],
  s2: [196, 392, 784],
  s3: [830, 990],
  s4: [523, 1047, 1569],
  s5: [100, 49],
  hurt: [115, 66],
  kill: [245, 124],
  hit: [149],
  level: [440, 659, 880, 1175],
  chest: [294, 440, 587, 880],
  evo: [440, 554, 659, 880, 1108],
  boss: [98, 73, 49],
  boom: [85, 40],
  form: [147, 294, 440, 587, 880],
};
export class Music {
  mix = new Mixer(this);
  run?: import("../core/run").Run;
  ctx?: AudioContext;
  track = 0;
  beat = 0;
  muted = false;
  duckUntil = 0;
  last: Record<string, number> = {};
  next = 0;
  constructor(public opt: Options) {}
  start() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.mix.init(this.ctx);
      setInterval(() => this.tick(), 40);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }
  tone(
    hz: number,
    duration: number,
    vol: number,
    offset = 0,
    bus = false,
    drum = false,
  ) {
    const c = this.ctx;
    if (!c || this.muted) return;
    const v = vol * (bus && performance.now() < this.duckUntil ? 0.25 : 1);
    if (!v) return;
    const o = c.createOscillator(),
      amp = c.createGain(),
      t = c.currentTime + offset;
    o.type = drum || duration > 1 ? "sine" : "triangle";
    o.frequency.value = hz;
    if (drum) o.frequency.exponentialRampToValueAtTime(hz * 0.28, t + 0.13);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(v, t + (duration > 1 ? 0.18 : 0.008));
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    if (!this.mix.connect(o, amp, bus ? "music" : this.mix.group)) return;
    o.connect(amp);
    o.start(t);
    o.stop(t + duration + 0.02);
  }
  noise?: AudioBuffer;
  wind(duration: number, hz: number, vol: number, delay = 0) {
    const c = this.ctx;
    if (!c || this.muted || !this.opt.sound || !this.opt.master) return;
    if (!this.noise) {
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = this.mix.random() * 2 - 1;
    }
    const src = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      amp = c.createGain(),
      t = c.currentTime + delay;
    src.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(hz, t);
    filter.frequency.exponentialRampToValueAtTime(hz * 0.18, t + duration);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(vol, t + 0.025);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    if (!this.mix.connect(src, amp, this.mix.group)) return;
    src.connect(filter).connect(amp);
    src.start(t);
    src.stop(t + duration);
  }
  play = (id: string) => {
    const now = performance.now();
    if (id.startsWith("asc") && now - this.last[id] < 240) return;
    if (now - this.last[id] < (id === "xp" ? 75 : 55)) return;
    if (id.startsWith("v") && now - this.last.arc < 95) return;
    if (id.startsWith("v")) this.last.arc = now;
    this.last[id] = now;
    if (id === "gatherStorm") this.duckUntil = now + 840;
    if (!this.mix.event(this.run, id)) this.synth(id);
  };
  synth(id: string) {
    const now = performance.now();
    this.mix.group = channel(id);
    const storm = /^(ki|ak)([0-5])(E?)$/.exec(id);
    if (storm) {
      if (now - this.last.storm < 70) return;
      this.last.storm = now;
      const red = storm[1] === "ak",
        i = +storm[2],
        d = [0.12, 0.19, 0.35, 0.24, 0.38, 0.46][i],
        hz = (
          red
            ? [442, 660, 109, 784, 330, 208]
            : [1396, 988, 220, 1174, 880, 392]
        )[i];
      this.wind(d, red ? 3200 : 6500, 0.13);
      this.tone(hz, d, 0.085, 0, false, red);
      this.tone(hz * 1.5, d, 0.055, 0.065);
      if (storm[3]) this.tone(hz * 2, d, 0.055, 0.12);
      return;
    }
    const special: Record<string, number[]> = {
      pair: [659, 988],
      fallen: [293, 196],
      returnLife: [392, 587, 784, 1175],
      gatherStorm: [440, 659, 880, 1320],
      awakenRed: [98, 196, 784],
      awakenBlue: [1318, 988, 659],
      arcHit: [1540],
      steelHit: [770],
      parry: [880, 220],
      thunder: [145, 82],
      quake: [116, 73],
      finisher: [131, 1046],
    };
    if (special[id]) {
      const hit = id.endsWith("Hit");
      if (hit && now - this.last.impact < 108) return;
      if (hit) this.last.impact = now;
      const big = id.startsWith("awaken") || id === "gatherStorm";
      this.wind(
        hit ? 0.065 : big ? 0.5 : 0.24,
        hit ? 5900 : big ? 980 : 1700,
        hit ? 0.055 : 0.16,
      );
      special[id].forEach((n, j) =>
        this.tone(
          n,
          hit ? 0.07 : big ? 0.32 : 0.23,
          hit ? 0.035 : 0.11,
          j * 0.102,
          false,
          n < 200,
        ),
      );
      return;
    }
    if (id.startsWith("mo")) {
      const notes: Record<string, number[]> = {
        moSlash: [4800, 0.18, 830],
        moSteel: [7500, 0.11, 1661],
        moSpell: [3500, 0.32, 622],
        moFire: [590, 0.95, 130],
        moDart: [4100, 0.16, 990],
        moCrystal: [6150, 0.16, 1244],
        moBounce: [2800, 0.12, 1480],
        moRise: [1150, 0.46, 220],
        moRoar: [390, 1.18, 92],
      };
      const [hz, d, n] = notes[id];
      this.wind(d, hz, 0.23);
      this.tone(n, d, 0.075);
      if (id === "moRoar" || id === "moFire") {
        this.wind(d * 0.75, hz * 1.6, 0.23, 0.15);
        this.tone(n * 0.72, d, 0.28, 0.04, false, true);
      } else this.tone(n * 1.5, 0.19, 0.04, 0.064);
      return;
    }
    if (/^v[0-5]$/.test(id)) {
      const i = Number(id[1]);
      this.wind(
        [0.19, 0.4, 0.55, 0.8, 0.24, 0.37][i],
        [5100, 440, 7900, 260, 2150, 3500][i],
        0.35,
      );
      if (i === 0 || i === 1) this.wind(0.07, 3400, 0.3, 0.09);
    }
    if (["pages", "learn", "forbidden", "vEvo"].includes(id)) {
      this.wind(0.23, 6100, 0.22);
      this.wind(0.2, 5200, 0.18, 0.12);
    }
    if (id === "rupture") this.wind(1.05, 650, 0.62);
    if (/^o[0-5]$/.test(id)) {
      const i = Number(id[1]);
      this.wind(
        [0.24, 0.46, 0.66, 0.83, 0.9, 0.64][i],
        [4300, 2700, 6500, 1800, 780, 1200][i],
        0.39,
      );
      if (i === 1) this.wind(0.08, 7000, 0.54);
    }
    if (["foxen", "unlock", "evo", "corrupt", "eruption"].includes(id)) {
      this.wind(1.4, id === "corrupt" ? 480 : 3200, 0.65);
      if (id === "unlock")
        for (let j = 0; j < 9; j++)
          this.tone([587, 784, 880, 1174][j % 4], 1.5, 0.15, 0.8 + j * 0.27);
      if (id === "eruption") {
        this.tone(80, 1.4, 0.5, 0, false, true);
        this.wind(1.5, 580, 0.8);
      }
    }
    const notes = sounds[id] || sounds.ok,
      short = notes.length <= 2;
    notes.forEach((n, i) =>
      this.tone(
        n,
        short ? 0.125 : 0.7,
        short ? 0.056 : 0.15,
        i * (short ? 0.035 : 0.09),
        false,
        n < 155,
      ),
    );
  }
  tick() {
    if (
      !this.ctx ||
      this.mix.playing ||
      document.hidden ||
      this.next > this.ctx.currentTime
    )
      return;
    const t = this.track,
      b = this.beat++,
      d = [0.41, 0.31, 0.23, 0.205, 0.185, 0.35, 0.52][t],
      n = scores[t][b % 16],
      root = t === 4 ? 130.81 : 146.83;
    this.next = this.ctx.currentTime + d;
    if (b % 4 === 0)
      this.tone(
        (root * 2 ** (scores[t][b % 16] / 12)) / 2,
        d * 7,
        0.24,
        0,
        true,
      );
    if (b % 2 === 0 || (t > 0 && t < 5)) {
      const hz = root * 2 ** (n / 12);
      this.tone(hz, 0.88, 0.13, 0, true);
      this.tone(hz * 2, 0.47, 0.047, 0.025, true);
      this.tone(hz, 0.76, 0.032, 0.32, true);
    }
    if (t >= 1 && t <= 4 && (b % 4 === 0 || (t > 1 && b % 8 === 3)))
      this.tone(166, 0.44, 0.44, 0, true, true);
    if (b % 8 === 5) this.tone(root * 2 ** (n / 12) * 2, 1.8, 0.13, 0, true);
  }
}
