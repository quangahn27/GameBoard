// Chọn nước bằng cách chạm (docs/luat-co-dam.md mục 5): chạm quân, rồi chạm lần lượt từng ô đáp của
// chuỗi ăn. Khi chỉ còn một đường đi hợp lệ thì tự đi hết. Code thuần, để test được.
import type { Move } from './engine';

/** Quân đang chọn (ô xuất phát) và các ô đáp đã chạm. */
export interface Selection {
  from: number;
  path: number[];
}

/** Các nước hợp lệ khớp với lựa chọn hiện tại (cùng ô xuất phát, bắt đầu bằng các ô đáp đã chạm). */
export function candidatesOf(legal: Move[], sel: Selection | null): Move[] {
  if (!sel) return [];
  return legal.filter((m) => m.from === sel.from && sel.path.every((s, i) => m.path[i] === s));
}

/** Các ô chạm tiếp được: ô đáp kế tiếp của các nước còn khớp. */
export function nextTargets(legal: Move[], sel: Selection | null): number[] {
  if (!sel) return [];
  const out = new Set<number>();
  for (const m of candidatesOf(legal, sel)) if (m.path.length > sel.path.length) out.add(m.path[sel.path.length]);
  return [...out];
}

/** Ô quân đang chọn đang đứng (ô đáp chạm sau cùng), hoặc null. */
export function currentSquare(sel: Selection | null): number | null {
  if (!sel) return null;
  return sel.path.length ? sel.path[sel.path.length - 1] : sel.from;
}

/** Các quân đã bị nhảy qua theo các ô đáp đã chạm (vẽ mờ, chưa nhấc khỏi bàn). */
export function jumpedSoFar(legal: Move[], sel: Selection | null): number[] {
  const c = candidatesOf(legal, sel);
  return sel && c.length ? c[0].caps.slice(0, sel.path.length) : [];
}

/**
 * Xử lý một lần chạm ô `s`. Trả về lựa chọn mới, và nước đi nếu lần chạm này hoàn tất một nước
 * (chỉ còn một đường đi khớp).
 */
export function tapSquare(legal: Move[], sel: Selection | null, s: number): { sel: Selection | null; move: Move | null } {
  if (sel && nextTargets(legal, sel).includes(s)) {
    const path = [...sel.path, s];
    const rest = candidatesOf(legal, { from: sel.from, path });
    if (rest.length === 1) return { sel: null, move: rest[0] };
    return { sel: { from: sel.from, path }, move: null };
  }
  const movable = legal.some((m) => m.from === s);
  // Chạm lại quân đang chọn (chưa chạm ô đáp nào) thì bỏ chọn.
  if (movable && !(sel && sel.from === s && sel.path.length === 0)) return { sel: { from: s, path: [] }, move: null };
  return { sel: null, move: null };
}
