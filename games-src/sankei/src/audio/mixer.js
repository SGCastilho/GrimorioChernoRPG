import {
  catalog,
  groups,
  choose,
  pathFor,
  mapped,
  musicKey,
  resolve,
  priority,
  slug,
  ultimate,
  fallbacks,
} from "./catalog";
import { profiles } from "../impact/profiles";
export const mixDefault = {
  ui: 90,
  skills: 85,
  hits: 75,
  enemies: 70,
  ambient: 55,
  ultimates: 95,
  events: 95,
  muteBlur: true,
};
const voiceCaps = {
  ui: 5,
  skills: 13,
  hits: 6,
  enemies: 4,
  ambient: 3,
  ultimates: 9,
  events: 9,
  music: 16,
};
const url = "./assets/audio/audio-manifest.json";
// Um PRNG exclusivo evita alterar sorteios de combate.
export function audioRandom(seed = Date.now() >>> 0) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const channel = (id) =>
  /^(ok|tap|cancel|confirm|tier)/.test(id)
    ? "ui"
    : /^(forbidden|moRise|moRoar|form|gatherStorm|awaken|foxen|eruption)/.test(
          id,
        )
      ? "ultimates"
      : /^(hit|steelHit|arcHit|moSteel|moCrystal|parry)/.test(id)
        ? "hits"
        : /^(kill|boss|boom)/.test(id)
          ? "enemies"
          : /^(s\d|o\d|v\d|mo|ki|ak|thunder|quake|finisher)/.test(id)
            ? "skills"
            : "events";
export class Mixer {
  resolved = new Map();
  files = {};
  buffers = new Map();
  bad = new Set();
  prev = new Map();
  last = new Map();
  voices = new Set();
  buses = {};
  random = audioRandom();
  group = "ui";
  epoch = 0;
  context = "main-menu";
  playing = false;
  active = "";
  paused = false;
  generation = 0;
  /** @type {any} */ track = null;
  constructor(host) {
    this.host = host;
  }
  init(c) {
    this.ctx = c;
    const limit = c.createDynamicsCompressor();
    limit.threshold.value = -9;
    limit.ratio.value = 10;
    limit.attack.value = 0.004;
    this.master = c.createGain();
    this.master.connect(limit).connect(c.destination);
    for (const k of Object.keys(groups)) {
      const bus = c.createGain();
      bus.connect(this.master);
      this.buses[k] = bus;
    }
    this.sync();
    for (const event of ["blur", "focus", "visibilitychange"])
      window.addEventListener(event, () => this.sync());
    this.ready = fetch(url, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        this.files = data?.files ?? {};
        this.resolved.clear();
        this.switchTrack();
      })
      .catch(() => {});
  }
  sync() {
    if (!this.ctx) return;
    const { opt, muted } = this.host,
      t = this.ctx.currentTime;
    const quiet =
      muted || (opt.muteBlur && (document.hidden || !document.hasFocus()));
    this.master.gain.setTargetAtTime(quiet ? 0 : opt.master / 100, t, 0.025);
    for (const [k, b] of Object.entries(this.buses))
      b.gain.setTargetAtTime(
        (opt[k] / 100) * (k === "music" ? 1 : opt.sound / 100),
        t,
        0.02,
      );
  }
  connect(node, amp, group, id = "", loop = false, rank = priority[group]) {
    const voices = [...this.voices],
      peers = voices.filter((v) => v.group === group);
    const target =
      peers.length >= voiceCaps[group]
        ? peers
        : voices.length >= 48
          ? voices
          : null;
    if (target) {
      const old = target
        .filter((v) => !v.loop)
        .sort((a, b) => a.rank - b.rank)[0];
      if (!old || old.rank > rank) return false;
      this.stop(old);
    }
    const v = { node, amp, group, id, loop, rank };
    this.voices.add(v);
    node.onended = () => {
      this.voices.delete(v);
      node.disconnect();
      amp.disconnect();
    };
    amp.connect(this.buses[group]);
    return true;
  }
  stop(v) {
    const t = this.ctx.currentTime;
    this.voices.delete(v);
    v.amp.gain.cancelScheduledValues(t);
    v.amp.gain.setTargetAtTime(0.0001, t, 0.018);
    try {
      v.node.stop(t + 0.065);
    } catch {}
  }
  reset() {
    this.epoch++;
    this.active = "";
    this.stepAt = -1;
    for (const v of this.voices)
      if (v.group !== "music" && v.group !== "ui") this.stop(v);
  }
  async load(file) {
    if (!this.buffers.has(file.url)) {
      const p = fetch(file.url)
        .then((r) => {
          if (!r.ok) throw Error();
          return r.arrayBuffer();
        })
        .then((b) => this.ctx.decodeAudioData(b))
        .catch(() => {
          this.bad.add(file.url);
          this.resolved.clear();
          return null;
        });
      this.buffers.set(file.url, p);
      if (this.buffers.size > 96)
        this.buffers.delete(this.buffers.keys().next().value);
    }
    return this.buffers.get(file.url);
  }
  lookup(id) {
    if (!this.resolved.has(id))
      this.resolved.set(
        id,
        fallbacks(id).find((key) =>
          this.files[key]?.some((f) => !this.bad.has(f.url)),
        ),
      );
    return this.resolved.get(id);
  }
  play(
    id,
    {
      distance = 0,
      volume = 1,
      pitch = 1,
      loop = false,
      rank = 0,
      group = "",
      fallback = () => {},
    } = {},
  ) {
    const key = this.lookup(id) || null;
    if (!key || !this.ctx) return false;
    const row = catalog.get(id),
      bus = group || row.group,
      t = this.ctx.currentTime,
      epoch = this.epoch;
    if (t - (this.last.get(id) ?? -1) < (bus === "hits" ? 0.067 : 0.04))
      return true;
    const pool = this.files[key].filter((f) => !this.bad.has(f.url));
    if (!pool.length) return false;
    this.last.set(id, t);
    const file = choose(pool, this.prev.get(id), this.random);
    this.prev.set(id, file.url);
    this.load(file).then((buffer) => {
      if (epoch !== this.epoch || !this.ctx) return;
      if (!buffer) {
        if (this.lookup(id))
          this.play(id, {
            distance,
            volume,
            pitch,
            loop,
            rank,
            group,
            fallback,
          });
        else fallback();
        return;
      }
      if (
        loop &&
        ((id !== this.active && bus !== "ambient") ||
          this.paused ||
          [...this.voices].some((v) => v.id === id))
      )
        return;
      if (!loop && this.ctx.currentTime - t > 0.42) return;
      const source = this.ctx.createBufferSource(),
        amp = this.ctx.createGain();
      source.buffer = buffer;
      source.loop = loop;
      source.playbackRate.value =
        pitch * (loop ? 1 : 0.963 + this.random() * 0.074);
      amp.gain.value =
        (volume * (0.83 + this.random() * 0.1)) / (1 + distance / 490);
      if (
        [...this.voices].filter(
          (v) =>
            v.id === id ||
            (row.hero &&
              v.id &&
              catalog.get(v.id)?.hero === row.hero &&
              catalog.get(v.id)?.index === row.index),
        ).length >= (loop ? 6 : 4)
      )
        return;
      if (this.connect(source, amp, bus, id, loop, rank || priority[bus])) {
        source.connect(amp);
        source.start();
      }
    });
    return true;
  }
  scene(context, paused) {
    this.paused = paused;
    if (paused) for (const v of this.voices) if (v.loop) this.stop(v);
    if (this.context === context) return;
    this.context = context;
    this.switchTrack();
  }
  switchTrack(next = false) {
    if (!this.ctx) return;
    const id = musicKey(this.context),
      pool = (this.files[id] || []).filter((f) => !this.bad.has(f.url));
    const seq = ++this.generation;
    const retire = () => {
      if (!this.track) return;
      const { el, amp } = this.track;
      el.onended = null;
      el.onerror = null;
      amp.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.22);
      setTimeout(() => {
        el.pause();
        el.removeAttribute("src");
        amp.disconnect();
      }, 1100);
      this.track = null;
      this.playing = false;
    };
    if (!pool.length) {
      retire();
      return;
    }
    const file = choose(pool, this.prev.get(id), this.random);
    this.prev.set(id, file.url);
    const el = new Audio(file.url),
      amp = this.ctx.createGain();
    amp.gain.value = 0;
    this.ctx
      .createMediaElementSource(el)
      .connect(amp)
      .connect(this.buses.music);
    el.loop = pool.length === 1;
    el.onended = () => {
      if (seq === this.generation) this.switchTrack(true);
    };
    const failed = () => {
      if (seq === this.generation) {
        this.bad.add(file.url);
        this.switchTrack();
      }
    };
    el.onerror = failed;
    el.play()
      .then(() => {
        if (seq !== this.generation) {
          el.pause();
          amp.disconnect();
          return;
        }
        retire();
        this.playing = true;
        this.track = { el, amp };
        amp.gain.setTargetAtTime(0.75, this.ctx.currentTime, 0.23);
      })
      .catch(failed);
  }
  stage(g) {
    if (this.paused) return;
    const h = g.hero.id,
      i =
        g.mo?.channel?.elapsed >= 0
          ? 2
          : g.arc?.terrain.active.some((z) => z.kind === "lava")
            ? 3
            : -1;
    const id = i < 0 ? "" : pathFor(h, i, g.evolved[i], "loop");
    if (id !== this.active) {
      const old = this.active;
      this.active = id;
      if (old) {
        for (const v of this.voices) if (v.id === old) this.stop(v);
        this.play(old.replace(/loop$/, "end"));
      }
      if (id) this.play(id.replace(/loop$/, "start"));
    }
    for (const key of [id, "sfx/ambient/loop"]) {
      if (
        key &&
        this.lookup(key) &&
        ![...this.voices].some((v) => v.id === key)
      )
        this.play(key, { loop: true, volume: 0.42 });
    }
    if (g.moving && g.time - (this.stepAt ?? -1) > 0.32) {
      this.stepAt = g.time;
      this.play(
        "characters/" +
          slug(g.aspect === g.hero ? h : "akane") +
          "/movement/step",
      );
    }
  }
  event(g, id) {
    const hero = g?.hero.id,
      h = g?.storm && g.form ? "akane" : hero;
    const cast = /^(?:s|o|v|ki|ak)([0-5])E?$/.exec(id);
    const i = cast
      ? +cast[1]
      : ["moSlash", "moSpell", "moFire", "moDart"].indexOf(id);
    if (i >= 0 && h) {
      const ev = g.evolved[i];
      const own = pathFor(h, i, ev, "cast");
      const played = this.play(own, { fallback: () => this.host.synth(id) });
      if (!g.mo && !g.arc && !(g.storm && i <= 2))
        this.cue(g, { h, i, ev, event: profiles[h][i].event });
      return played || !!this.lookup(pathFor(h, i, ev, profiles[h][i].event));
    }
    let key = mapped[id];
    if (id === "hurt" && h) key = "characters/" + slug(h) + "/damage/damage";
    if (
      ["moRise", "forbidden", "form", "gatherStorm", "foxen"].includes(id) &&
      hero
    )
      key = ultimate[hero] + "/activation";
    if (id.startsWith("asc")) key = "sfx/events/ascension/activation";
    if (id === "moBounce") key = pathFor(h, 3, g.evolved[3], "bounce");
    if (id === "boss" && g?.boss?.k !== 10)
      key = "sfx/enemies/miniboss/activation";
    if (
      [
        "hit",
        "kill",
        "boom",
        "steelHit",
        "arcHit",
        "moCrystal",
        "moSteel",
      ].includes(id) &&
      g?.feedback?.last
    ) {
      const ev = g.feedback.last;
      if (id === "kill" || id === "boom")
        return !!this.lookup("sfx/enemies/" + ev.profile + "/death");
      return !!this.lookup(
        pathFor(
          ev.attacker,
          ev.index,
          ev.evolved,
          ev.critical ? "critical" : "hit",
        ),
      );
    }
    return (
      key &&
      this.play(key, {
        rank: id === "boss" ? 5 : 0,
        fallback: () => this.host.synth(id),
      })
    );
  }
  cue(g, e) {
    if (e.event)
      return this.play(pathFor(e.h, e.i, e.ev, e.event), {
        fallback: () => this.host.synth("hit"),
      });
    if (e.kind === "immune") return this.play("sfx/combat/shield/immune");
    if (e.kind === "block") return this.play("sfx/combat/shield/shield-hit");
    const { attacker: h, index: i, evolved: ev } = e,
      dist = Math.hypot(e.x - g.x, e.y - g.y);
    const id = pathFor(h, i, ev, e.critical ? "critical" : "hit");
    this.play(id, {
      group: i === 6 ? "ultimates" : "hits",
      distance: dist,
      volume: 0.43 + e.power * 0.095,
      rank: e.critical ? 5 : 3,
      fallback: () => this.host.synth("hit"),
    });
    const impact = pathFor(h, i, ev, "impact");
    if (this.files[impact.replace("/evolution/", "/")] || this.files[impact])
      this.play(impact, { group: "hits", distance: dist, volume: 0.5 });
    if (e.fatal)
      this.play("sfx/enemies/" + e.profile + "/death", {
        distance: dist,
        rank: e.profile.endsWith("boss") ? 6 : 2,
      });
  }
}
