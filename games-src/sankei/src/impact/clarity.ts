import type { Enemy } from "../entities/enemy";
import type { Run } from "../core/run";

// O dano visual já passou por defesa e crítico. Avaliar antes de somar a sequência.
export function isOverkill(hit: number, remaining: number, max: number) {
  return remaining > 0 && hit >= 2 * remaining && hit * 4 >= max;
}

type FloatingHit = {
  target: number;
  x: number;
  y: number;
  amount: number;
  critical: boolean;
  overkill: boolean;
  priority: number;
  start: number;
  last: number;
};
export const labelLifetime = 0.56;
const capacity = 64;

// A fila é independente da lista de partículas e da simulação. Não retém inimigos.
export class DamageLabels {
  readonly active: FloatingHit[] = [];
  private readonly recent = new Map<number, FloatingHit>();
  private readonly free: FloatingHit[] = [];

  // Depois de uma busca sem sucesso, a menor prioridade só pode subir até uma remoção.
  private floor = 0;
  private remove(i: number) {
    this.floor = 0;
    const n = this.active[i];
    if (this.recent.get(n.target) === n) this.recent.delete(n.target);
    this.free.push(n);
    const tail = this.active.pop()!;
    if (i < this.active.length) this.active[i] = tail;
  }
  expire(now: number) {
    for (let i = this.active.length - 1; i >= 0; i--)
      if (now - this.active[i].last >= labelLifetime) this.remove(i);
  }
  hit(
    e: Enemy,
    amount: number,
    critical: boolean,
    overkill: boolean,
    now: number,
    pressure: number,
  ) {
    const priority =
      (e.boss ? 8 : e.elite ? 4 : 0) + (overkill ? 2 : 0) + Number(critical);
    let n = this.recent.get(e.id);
    if (n && now - n.last <= 0.145 + 0.18 * pressure && now - n.start < 0.85) {
      n.amount += amount;
      n.critical ||= critical;
      n.overkill ||= overkill;
      n.priority = Math.max(n.priority, priority);
    } else {
      if (this.active.length === capacity) {
        // Reservar atenção para baixas e chefes, sem percorrer a fila para cada pulso.
        if (priority <= this.floor) return;
        const i = this.active.findIndex((v) => v.priority < priority);
        if (i < 0) {
          this.floor = priority;
          return;
        }
        this.remove(i);
      }
      n = this.free.pop() ?? ({} as FloatingHit);
      n.target = e.id;
      n.start = now;
      n.amount = amount;
      n.critical = critical;
      n.overkill = overkill;
      n.priority = priority;
      this.active.push(n);
      this.recent.set(e.id, n);
    }
    n.last = now;
    n.x = e.x;
    n.y = e.y - e.size * 0.42;
  }
}

// Segue o relógio de apresentação, sem consumir aleatoriedade nem afetar colisões.
export class Clarity {
  readonly labels = new DamageLabels();
  pressure = 0;
  private sampledAt = -1;
  private desired = 0;
  advance(g: Run, dt: number) {
    const now = g.feedback.clock;
    this.labels.expire(now);
    if (now - this.sampledAt >= 0.08) {
      this.sampledAt = now;
      let load = 0;
      for (const e of g.mobs) {
        if (e.hp <= 0) continue;
        const dx = Math.abs(e.x - g.x),
          dy = Math.abs(e.y - g.y);
        if (dx < g.w / 2 && dy < g.h / 2)
          load += dx < 145 && dy < 130 ? 0.43 : 0.09;
      }
      for (const z of g.arc?.terrain.active ?? []) {
        const r = z.r + 95;
        if ((z.x - g.x) ** 2 + (z.y - g.y) ** 2 < r * r) load += 4;
      }
      for (const h of g.hazards)
        if (Math.abs(h.x - g.x) < h.r + 120 && Math.abs(h.y - g.y) < h.r + 120)
          load += 5;
      load +=
        g.feedback.sparks * 0.42 +
        g.fx.list.length * 0.11 +
        g.shots.list.length * 0.17 +
        (g.storm?.fx.length ?? 0) * 0.52 +
        (g.mo?.bursts.length ?? 0) * 0.46 +
        (g.arc?.marks.length ?? 0) * 0.38;
      this.desired = Math.min(1, Math.max(0, (load - 12) / 58));
    }
    this.pressure +=
      (this.desired - this.pressure) *
      (1 - Math.exp(-dt / (this.desired > this.pressure ? 0.16 : 0.65)));
    if (this.pressure < 0.001 && this.desired === 0) this.pressure = 0;
  }
  // Amortecer mais os preenchimentos extensos e os efeitos sobre o protagonista.
  opacity(x: number, y: number, size: number) {
    const near = Math.max(
      0,
      1 - Math.max(Math.abs(x), Math.abs(y)) / (100 + size * 0.55),
    );
    return (
      1 - this.pressure * (0.28 + 0.34 * Math.min(1, size / 240) + 0.29 * near)
    );
  }
}
