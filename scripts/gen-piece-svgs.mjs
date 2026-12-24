// Sinh file TS chứa chuỗi SVG của một bộ quân, để vẽ bằng <SvgXml> (react-native-svg).
// Chạy: node scripts/gen-piece-svgs.mjs <thư mục svg> <file ts> <tên biến> "<dòng nguồn>"
// Ví dụ: node scripts/gen-piece-svgs.mjs assets/pieces/co-ganh src/games/coganh/pieceSvgs.ts GANH_SVGS "Tự vẽ cho GameBoard"
// Mỗi file <tên>.svg thành một mục <tên>. Bỏ khai báo XML, <title>, chú thích, width/height ở thẻ gốc
// và gộp khoảng trắng; giữ viewBox.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const [dir, out, name, source = 'tự vẽ cho GameBoard'] = process.argv.slice(2);
if (!dir || !out || !name) {
  console.error('Cách dùng: node scripts/gen-piece-svgs.mjs <thư mục svg> <file ts> <tên biến> "<nguồn>"');
  process.exit(1);
}

const clean = (svg) =>
  svg
    .replace(/<\?xml[^>]*\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<title>[\s\S]*?<\/title>/g, '')
    .replace(/<svg([^>]*)>/, (_, attrs) => `<svg${attrs.replace(/\s(width|height)="[^"]*"/g, '')}>`)
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();

const files = readdirSync(dir)
  .filter((f) => f.endsWith('.svg'))
  .sort();
const entries = files.map((f) => {
  const svg = clean(readFileSync(join(dir, f), 'utf8'));
  if (!svg.includes('viewBox')) throw new Error(`${f}: thiếu viewBox`);
  return `  ${JSON.stringify(basename(f, '.svg'))}: ${JSON.stringify(svg)},`;
});

writeFileSync(
  out,
  `// Tự sinh từ ${dir}/*.svg (${source}, xem assets/pieces/CREDITS.md) bằng scripts/gen-piece-svgs.mjs.
// Không sửa tay: sửa file SVG rồi chạy lại script.

export const ${name}: Record<string, string> = {
${entries.join('\n')}
};
`,
);
console.log(`Đã ghi ${out}: ${files.length} quân`);
