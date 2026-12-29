// Các file có chỉ thị 'worklet' ở đầu file (engine/AI chạy ở luồng AI, xem libs/aiWorker.ts)
// bị plugin react-native-worklets biến mỗi hàm/class cấp module thành worklet. Worklet chụp các biến nó
// dùng ngay lúc được tạo, theo thứ tự trong file, nên hàm khai báo bằng `function` không còn "hoisting":
// dùng một hàm/hằng cấp module khai báo PHÍA DƯỚI sẽ thành `undefined` (lỗi "undefined is not a function"
// trên điện thoại, kể cả ở luồng giao diện), dù chạy bằng Node vẫn đúng.
// Test này quét các file đó và báo mọi chỗ dùng trước khi khai báo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';

const ROOT = join(import.meta.dirname, '..');

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return listFiles(p);
    return /\.tsx?$/.test(name) ? [p] : [];
  });
}

function isWorkletFile(sf: ts.SourceFile): boolean {
  const first = sf.statements[0];
  return (
    !!first &&
    ts.isExpressionStatement(first) &&
    ts.isStringLiteral(first.expression) &&
    first.expression.text === 'worklet'
  );
}

/** Tên được khai báo bởi một câu lệnh cấp module (hàm, class, biến). */
function declaredNames(st: ts.Statement): string[] {
  if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) && st.name) return [st.name.text];
  if (ts.isVariableStatement(st)) {
    return st.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) ? [d.name.text] : []));
  }
  return [];
}

/** Các định danh được dùng (đọc) bên trong một nút, bỏ qua kiểu TypeScript và tên thuộc tính. */
function usedNames(node: ts.Node): Set<string> {
  const out = new Set<string>();
  const visit = (n: ts.Node) => {
    if (ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return;
    if (ts.isIdentifier(n)) {
      const p = n.parent;
      const isPropName =
        (ts.isPropertyAccessExpression(p) && p.name === n) ||
        (ts.isPropertyAssignment(p) && p.name === n) ||
        ((ts.isMethodDeclaration(p) || ts.isPropertyDeclaration(p)) && p.name === n);
      if (!isPropName) out.add(n.text);
    }
    if (ts.isShorthandPropertyAssignment(n)) out.add(n.name.text);
    ts.forEachChild(n, visit);
  };
  visit(node);
  return out;
}

const files = listFiles(join(ROOT, 'libs'))
  .map((p) => ts.createSourceFile(p, readFileSync(p, 'utf8'), ts.ScriptTarget.Latest, true))
  .filter(isWorkletFile);

test('có các file engine/AI được đánh dấu worklet', () => {
  const names = files.map((f) => relative(ROOT, f.fileName)).sort();
  assert.deepEqual(names, [
    'libs/engines/caro/ai.ts',
    'libs/engines/caro/engine.ts',
    'libs/engines/chess/search.ts',
    'libs/engines/codam/engine.ts',
    'libs/engines/coganh/engine.ts',
    'libs/engines/colat/engine.ts',
    'libs/engines/g2048/ai.ts',
    'libs/engines/oanquan/engine.ts',
    'libs/engines/sudoku/generate.ts',
    'libs/engines/sudoku/logic.ts',
    'libs/engines/xiangqi/engine.ts',
    'libs/rng.ts',
  ]);
});

for (const sf of files) {
  test(`worklet: ${relative(ROOT, sf.fileName)} không dùng hàm/hằng cấp module trước khi khai báo`, () => {
    const statements = sf.statements;
    const declaredAt = new Map<string, number>();
    statements.forEach((st, i) => declaredNames(st).forEach((n) => declaredAt.set(n, i)));
    const problems: string[] = [];
    statements.forEach((st, i) => {
      const own = new Set(declaredNames(st));
      for (const name of usedNames(st)) {
        const at = declaredAt.get(name);
        // Tự gọi chính mình (đệ quy, class tự tạo đối tượng) thì không sao.
        if (at === undefined || at < i || own.has(name)) continue;
        const line = sf.getLineAndCharacterOfPosition(st.getStart()).line + 1;
        const declLine = sf.getLineAndCharacterOfPosition(statements[at].getStart()).line + 1;
        problems.push(`dòng ${line}: dùng "${name}" (khai báo ở dòng ${declLine})`);
      }
    });
    assert.deepEqual(problems, []);
  });
}
