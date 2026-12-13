import type { Point } from "../entities/enemy";
export type Effect = Point & {
  kind: string;
  r: number;
  life: number;
  total: number;
  color: number;
  text: string;
};
export class Effects {
  list: Effect[] = [];
  pool: Effect[] = [];
  add(
    p: Point,
    kind: string,
    r: number,
    life: number,
    color = 0xffda86,
    text = "",
  ) {
    if (this.list.length >= 360) return;
    const fx = this.pool.pop() || ({} as Effect);
    Object.assign(fx, {
      kind,
      r,
      life,
      total: life,
      color,
      text,
      x: p.x,
      y: p.y,
    });
    this.list.push(fx);
  }
  step(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--)
      if ((this.list[i].life -= dt) <= 0) {
        this.pool.push(this.list[i]);
        this.list[i] = this.list[this.list.length - 1];
        this.list.pop();
      }
  }
}
