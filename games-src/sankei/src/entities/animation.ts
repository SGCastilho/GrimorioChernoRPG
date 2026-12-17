import { poseStorm } from "../effects/storm";
import type { Run } from "../core/run";
import { hinako } from "./character";
const maskDuration = 0.64;
export function wearingMask(form: number) {
  return form > 0 && form <= hinako.special.time - (3 * maskDuration) / 8;
}
export function heroPose(g: Run, deathMs = 0) {
  if (g.storm) return poseStorm(g, deathMs);
  if (g.mo) {
    const m = g.mo,
      pose = (key: string, i: number, flip = g.left) => ({
        key: "mo-" + key,
        frame: Math.max(0, Math.min(3, Math.floor(i))),
        alpha: 1,
        flip,
      });
    if (deathMs > 0) return pose("death", deathMs / 155);
    if (g.awakening > 0) return pose("ultimate", (0.42 - g.awakening) * 7.15);
    if (m.pose === "ultimate" && m.remaining > 0) return pose("ultimate", 3);
    if (g.hurtPose > 0) return pose("hurt", (0.24 - g.hurtPose) / 0.06);
    if (m.remaining > 0)
      return pose(m.pose, (1 - m.remaining / m.duration) * 4, m.facing);
    const c = m.channel;
    if (c)
      return pose(
        "channel",
        c.elapsed < 0
          ? (c.elapsed + 0.16) * 12
          : c.end - c.elapsed < 0.14
            ? 1
            : 2 + (Math.floor(c.elapsed * 8) % 2),
        Math.cos(c.a) < 0,
      );
    return pose(g.moving ? "walk" : "idle", (g.time * (g.moving ? 10 : 4)) % 4);
  }
  if (g.arc) {
    const pose = (name: string, frame: number, flip = g.left) => ({
      key: "sage-" + name,
      frame,
      flip,
      alpha: 1,
    });
    if (deathMs > 0)
      return pose("death", Math.min(7, Math.floor(deathMs / 94)));
    if (g.awakening > 0)
      return pose(
        "ultimate",
        Math.min(7, Math.floor(((0.6 - g.awakening) * 8) / 0.6)),
      );
    if (g.hurtPose > 0)
      return pose("hurt", Math.floor((0.24 - g.hurtPose) / 0.06));
    if (g.cast > 0)
      return pose(
        g.casting ? "casting" : "attack",
        Math.min(7, Math.floor((0.4 - g.cast) * 20)),
        g.castLeft,
      );
    return pose(
      g.moving ? "walk" : "idle",
      Math.floor(g.time * (g.moving ? 10 : 6)) % 8,
    );
  }
  if (g.fox) {
    const pose = (key: string, frame: number, flip = g.left, alpha = 1) => ({
      key,
      frame,
      flip,
      alpha,
    });
    if (deathMs > 0) return pose("fall", Math.min(7, Math.floor(deathMs / 95)));
    if (g.awakening > 0)
      return pose(
        "rise",
        Math.min(7, Math.floor(((0.55 - g.awakening) * 8) / 0.55)),
      );
    if (g.hurtPose > 0)
      return pose(
        "hurt",
        Math.min(3, Math.floor((0.24 - g.hurtPose) / 0.06)),
        g.left,
        0.8,
      );
    if (g.cast > 0)
      return pose(
        g.casting ? "casting" : "attack",
        Math.min(7, Math.floor(((0.36 - g.cast) * 8) / 0.36)),
        g.castLeft,
      );
    return pose(
      g.moving ? "walk" : "idle",
      Math.floor(g.time * (g.moving ? 12 : 8)) % 8,
    );
  }
  const elapsed = hinako.special.time - g.form;
  const masked = g.form > 0,
    suffix = masked ? "Y" : "";
  const hurt = g.hurtPose > 0 && elapsed > maskDuration;
  if (deathMs > 0)
    return {
      key: "cast" + suffix,
      frame: 12 + Math.min(3, Math.floor(deathMs / 148)),
      flip: g.left,
      alpha: 1,
    };
  if (elapsed < maskDuration)
    return {
      key: "manifest",
      frame: Math.min(7, Math.floor((elapsed * 8) / maskDuration)),
      flip: g.left,
      alpha: 1,
    };
  if (hurt)
    return {
      key: "cast" + suffix,
      frame: 8 + Math.min(3, Math.floor((0.24 - g.hurtPose) / 0.06)),
      flip: g.left,
      alpha: 0.85,
    };
  // Keep the stride continuous while auto-casting. The paper projectile shows the cast in motion.
  if (g.moving && g.vertical) {
    const first = g.vertical < 0 ? 0 : masked ? 8 : 4;
    return {
      key: "directions",
      frame: first + (Math.floor(g.time * 9) % 4),
      flip: false,
      alpha: 1,
    };
  }
  if (g.moving)
    return {
      key: "hero" + suffix,
      frame: 8 + (Math.floor(g.time * 12) % 8),
      flip: g.left,
      alpha: 1,
    };
  if (g.cast > 0)
    return {
      key: "cast" + suffix,
      frame: Math.min(7, Math.floor((0.32 - g.cast) * 25)),
      flip: g.castLeft,
      alpha: 1,
    };
  return {
    key: "hero" + suffix,
    frame: Math.floor(g.time * 8) % 8,
    flip: g.left,
    alpha: 1,
  };
}
