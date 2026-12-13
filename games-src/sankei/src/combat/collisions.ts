import { Enemy } from "../entities/enemy";
export class Grid {
  cells = new Map<number, Enemy[]>();
  build(list: Enemy[]) {
    if (this.cells.size > 750) this.cells.clear();
    for (const bucket of this.cells.values()) bucket.length = 0;
    for (const e of list) {
      const key = Math.floor(e.x / 80) + Math.floor(e.y / 80) * 1024;
      let b = this.cells.get(key);
      if (!b) this.cells.set(key, (b = []));
      b.push(e);
    }
  }
  visit(x: number, y: number, r: number, fn: (e: Enemy) => void) {
    for (
      let a = Math.floor((x - r - 54) / 80);
      a <= Math.floor((x + r + 54) / 80);
      a++
    )
      for (
        let b = Math.floor((y - r - 54) / 80);
        b <= Math.floor((y + r + 54) / 80);
        b++
      ) {
        const cell = this.cells.get(a + 1024 * b);
        if (cell)
          for (const e of cell)
            if (e.hp > 0 && (x - e.x) ** 2 + (y - e.y) ** 2 < (r + e.r) ** 2)
              fn(e);
      }
  }
}
