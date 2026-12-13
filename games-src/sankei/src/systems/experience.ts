export const requirement = (level: number) =>
  Math.round(
    7 + 3.3 * level + 0.32 * level ** 2 + 1.25 * Math.max(0, level - 26) ** 2,
  );
export class Experience {
  level = 1;
  current = 0;
  total = 0;
  queue = 0;
  get next() {
    return requirement(this.level);
  }
  add(x: number) {
    this.current += x;
    this.total += x;
    while (this.current >= this.next) {
      this.current -= this.next;
      this.level++;
      this.queue++;
    }
  }
}
