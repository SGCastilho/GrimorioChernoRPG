export const season = { rules: "sankei-1", version: "0.8.0", map: "santuario" };
export const score = (d) =>
  Math.floor((d.ms * 2 + d.damage) / 1000) +
  d.kills +
  25 * d.elites +
  500 * d.bosses +
  50000 * Number(d.victory);
export function summary(g) {
  const items = {};
  g.hero.ids.forEach((id, i) => {
    if (id && g.l[i])
      items[id] = {
        base: g.l[i],
        evolved: !!g.evolved[i],
        mods: { ...g.asc.mods.get(i) },
      };
  });
  return {
    ms: Math.floor(g.time * 1000),
    damage: g.damage.reduce((a, b) => a + b, 0),
    kills: g.kills,
    level: g.xp.level,
    elites: g.elites,
    bosses: g.bosses,
    victory: g.state === "win",
    revivals: g.revivals,
    jade: g.jade,
    ascended: g.asc.total > 0 || !!g.asc.used,
    build: {
      items,
      banned: [...g.banned].map((i) => g.hero.ids[i]),
      forms: g.forms,
      redKills: g.storm?.kills ?? 0,
      knowledge: g.arc?.stacks.slice() ?? [],
    },
  };
}
export function nickname(raw) {
  const n = raw.normalize("NFC").replace(/ +/g, " ").replace(/^ | $/g, "");
  return /^[a-zA-ZÀ-ÖØ-öø-ÿ0-9 ._-]{3,24}$/.test(n) &&
    /[a-zA-ZÀ-ÖØ-öø-ÿ0-9]/.test(n) &&
    !/admin|moderador|nazista|porra|caralho|merda|puta/i.test(
      n.replace(/[ ._-]/g, ""),
    )
    ? n
    : "";
}
const url = import.meta.env?.VITE_HALL_URL,
  key = import.meta.env?.VITE_HALL_PUBLISHABLE_KEY;
export const configured = !!(url && key?.startsWith("sb_publishable_"));
let auth;
async function connect() {
  if (!configured || !navigator.onLine) throw Error("offline");
  const { createClient } = await import("@supabase/supabase-js");
  const client = createClient(url, key, {
    auth: {
      detectSessionInUrl: false,
      storageKey: "cherno-hall-" + new URL(url).host,
    },
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, signal: AbortSignal.timeout(10000) }),
    },
  });
  const current = await client.auth.getSession();
  if (current.error) throw current.error;
  if (!current.data.session) {
    const result = await client.auth.signInAnonymously();
    if (result.error) throw result.error;
  }
  return client;
}
export async function rpc(action, body = {}) {
  auth ??= connect().catch((e) => {
    auth = null;
    throw e;
  });
  const client = await auth;
  const { data, error } = await client.rpc("survivors", { action, body });
  if (error || !data || data.error) throw Error(data?.error || "offline");
  return data;
}
const entries = new WeakMap();
export function begin(g, competitive, transport = rpc) {
  if (g.debug || g.god || entries.has(g)) return;
  const config = {
    ...season,
    hero: g.hero.id,
    tier: g.tier.id,
    mode: g.turbo ? "turbo" : "normal",
    category: competitive ? "competitive" : "free",
    blessed: g.b.some(Boolean),
    debug: false,
  };
  if (competitive && config.blessed) return;
  const state = {
    config,
    local: false,
    session: "",
    previous: 0,
    receipt: null,
  };
  entries.set(g, state);
  state.ready = transport("start", config)
    .then((r) => {
      state.session = r.id;
      state.local = state.local || !r.id;
    })
    .catch(() => {
      state.local = true;
    });
}
export function record(g) {
  return entries.get(g);
}
export function complete(g, previous) {
  const state = entries.get(g);
  if (!state || !g.settled || g.god || g.debug || !g.finished)
    return entries.delete(g);
  state.previous = previous;
  state.summary = summary(g);
  if (!Number.isSafeInteger(state.summary.damage)) state.local = true;
}
export async function submit(g, transport = rpc) {
  const state = entries.get(g);
  if (
    !state ||
    !state.summary ||
    state.local ||
    !state.session ||
    g.debug ||
    g.god
  )
    throw Error("offline");
  if (state.receipt) return state.receipt;
  return (state.receipt = await transport("finish", {
    config: state.config,
    session: state.session,
    summary: state.summary,
  }));
}
