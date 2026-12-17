import { enemies, waves } from "../data/enemies";
export type Point = { x: number; y: number };
export const dist = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export const tau = 2 * Math.PI;
export class Enemy {
  affixes: number[] = [];
  guard = 0;
  cold = 0;
  coldUntil = 0;
  thaw = 0;
  chill = 0;
  unbound = 0;
  vulnerability = 0;
  sealed = 0;
  lastElement = "";
  elementUntil = 0;
  resonance = 0;
  resonated = false;
  trailUntil = 0;
  sealTick = 0;
  poise = 0;
  ability = 4;
  regen = 0;
  combo = 0;
  boss: boolean;
  hp: number;
  max: number;
  r: number;
  speed: number;
  damage: number;
  size: number;
  reaction?: { at: number; power: number; a: number };
  flash = 0;
  slow = 0;
  freeze = 0;
  orb = 0;
  delay = 0;
  ax = 0;
  ay = 0;
  dash = 0;
  next = 0;
  turn = 0;
  phase = 1;
  action = "";
  dead = 0;
  constructor(
    public id: number,
    public k: number,
    public x: number,
    public y: number,
    public elite = false,
    m = 0,
  ) {
    const [, , life, velocity, power, r, , size] = enemies[k];
    this.boss = k >= 8;
    this.hp = this.max = Math.round(
      life * (this.boss ? 1 : waves.hp(m)) * (elite ? 8 : 1),
    );
    this.r = r * (elite ? 1.5 : 1);
    this.size = size * (elite ? 1.55 : 1);
    this.speed =
      velocity * (this.boss ? 1 : waves.speed(m)) * (elite ? 1.16 : 1);
    this.damage = power * (this.boss ? 1 : waves.damage(m)) * (elite ? 1.4 : 1);
    this.next = 1.5 + (id % 15) / 10;
  }
}
