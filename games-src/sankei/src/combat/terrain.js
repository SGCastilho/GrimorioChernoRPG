// Os donos e as âncoras são referências a entidades da partida. Somente pulsos consultam a grade.
export class Terrain {
  active = [];
  serial = 0;
  add(profile) {
    const { kind, owner, limit, renew } = profile;
    const same = this.active.filter(
      (z) => z.owner === owner && z.kind === kind,
    );
    if (renew && same.length) {
      const z = same[0];
      // Renovar não antecipa o próximo pulso.
      Object.assign(z, profile, { life: profile.duration });
      return z;
    }
    if (same.length >= limit) this.remove(same[0]);
    const z = {
      ...profile,
      id: ++this.serial,
      life: profile.duration,
      tick: 0,
    };
    this.active.push(z);
    z.onEnter?.(z);
    return z;
  }
  remove(z) {
    const i = this.active.indexOf(z);
    if (i === -1) return;
    this.active.splice(i, 1);
    z.onExit?.(z);
  }
  clear() {
    while (this.active.length) this.remove(this.active.at(-1));
  }
  buffsAt(p) {
    return this.active.find(
      (z) => z.buff && (p.x - z.x) ** 2 + (p.y - z.y) ** 2 <= z.r * z.r,
    )?.buff;
  }
  step(dt, pulse) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const z = this.active[i];
      if (z.anchor) {
        z.x = z.anchor.x;
        z.y = z.anchor.y;
      }
      if (z.tick <= 1e-8) {
        pulse(z);
        z.tick += z.interval;
      }
      z.tick -= dt;
      z.life -= dt;
      if (z.life < 1e-8) this.remove(z);
    }
  }
}
