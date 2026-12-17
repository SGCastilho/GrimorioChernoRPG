import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
// Tom senoidal com envelope, usado somente pelas suítes locais.
export function sample(root, name, hz = 450, seconds = 0.8) {
  const file = join(root, name),
    rate = 22050,
    n = Math.floor(rate * seconds),
    b = Buffer.alloc(44 + n * 2);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(2 * rate, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 2, 40);
  for (let j = 0; j < n; j++)
    b.writeInt16LE(
      Math.round(
        8250 *
          Math.sin((j * hz * 2 * Math.PI) / rate) *
          Math.sin((Math.PI * j) / n),
      ),
      44 + j * 2,
    );
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, b, { flag: "wx" });
  return file;
}
