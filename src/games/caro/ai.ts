'worklet';
// AI cờ caro: xem docs/luat-co-caro.md mục 6.
// - 3×3: minimax duyệt hết cây nước đi.
// - 15×15: chấm điểm theo thế cờ (tuân theo luật chặn hai đầu) + tìm kiếm alpha-beta nông.
// File chạy trong worklet (luồng AI): hàm/hằng phải được khai báo TRƯỚC hàm dùng nó (xem shared/aiWorker.ts).

import { type CaroConfig, type CaroState, type Player, DIRECTIONS, other } from './engine.ts';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type Rng = () => number;

function pick<T>(items: T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

// ───────────────────────────── 3×3: minimax ─────────────────────────────

const SMALL_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function smallWins(cells: string[], i: number): boolean {
  return SMALL_LINES.some((l) => l.includes(i) && l.every((j) => cells[j] === cells[i]));
}

/** Bảng 3×3 dạng chuỗi 9 ký tự ('.', 'X', 'O'). */
const smallMemo = new Map<string, number>();

/**
 * Điểm của thế cờ theo góc nhìn bên tới lượt `turn`: +1 thắng, 0 hòa, -1 thua
 * (khi cả hai chơi hoàn hảo). Thắng sớm/thua muộn được ưu tiên qua hệ số độ sâu.
 */
export function smallValue(cells: string[], turn: Player): number {
  const key = cells.join('') + turn;
  const cached = smallMemo.get(key);
  if (cached !== undefined) return cached;

  let best = -Infinity;
  let anyMove = false;
  for (let i = 0; i < 9; i++) {
    if (cells[i] !== '.') continue;
    anyMove = true;
    cells[i] = turn;
    let v: number;
    if (smallWins(cells, i)) v = 10;
    else if (cells.every((c) => c !== '.')) v = 0;
    else v = -smallValue(cells, other(turn)) * 0.9;
    cells[i] = '.';
    if (v > best) best = v;
  }
  const result = anyMove ? best : 0;
  smallMemo.set(key, result);
  return result;
}

function chooseSmall(state: CaroState, difficulty: Difficulty, rng: Rng): number {
  const empty = state.board.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
  // Mức Dễ và Trung bình thỉnh thoảng đi ngẫu nhiên.
  const randomRate = difficulty === 'easy' ? 0.55 : difficulty === 'medium' ? 0.2 : 0;
  if (rng() < randomRate) return pick(empty, rng);

  const cells = state.board.map((c) => c ?? '.');
  const scored = empty.map((i) => {
    cells[i] = state.turn;
    let v: number;
    if (smallWins(cells, i)) v = 10;
    else if (cells.every((c) => c !== '.')) v = 0;
    else v = -smallValue(cells, other(state.turn)) * 0.9;
    cells[i] = '.';
    return { i, v };
  });
  const best = Math.max(...scored.map((s) => s.v));
  return pick(
    scored.filter((s) => s.v >= best - 1e-9).map((s) => s.i),
    rng,
  );
}

// ───────────────────────────── 15×15: chấm điểm ─────────────────────────────

const EMPTY = 0;
const OWN = 1;
const OPP = 2;
const OUT = 3;

/** Mỗi hướng xét 5 ô về mỗi phía của ô đang xét (đủ cho dãy 5 quân và 2 ô sát đầu). */
const R = 5;
const W = 2 * R + 1;

const SCORE_FIVE = 10_000_000;
const SCORE_OPEN_FOUR = 200_000;
const SCORE_FOUR = 12_000;
const SCORE_OPEN_THREE = 5_000;
const SCORE_THREE = 600;
const SCORE_TWO = [0, 40, 150, 300, 300];

/** Kiểu thế cờ trên một hướng, sau khi đặt quân vào ô ở giữa. */
const T_NONE = 0;
const T_THREE = 1;
const T_OPEN_THREE = 2;
const T_FOUR = 3;
const T_OPEN_FOUR = 4;
const T_FIVE = 5;

interface LineInfo {
  type: number;
  score: number;
}

/**
 * Ô `i` (đang là OWN) có nằm trong một dãy đủ điều kiện thắng không.
 * Nếu `through` >= 0 thì dãy đó còn phải đi qua ô `through`.
 */
function runWins(a: Uint8Array, i: number, k: number, rule: boolean, through: number): boolean {
  let l = i;
  while (l - 1 >= 0 && a[l - 1] === OWN) l--;
  let r = i;
  while (r + 1 < W && a[r + 1] === OWN) r++;
  if (r - l + 1 < k) return false;
  if (through >= 0 && (through < l || through > r)) return false;
  // Ngoài cửa sổ xét: coi như không bị chặn. OUT là mép bàn: không tính là bị chặn.
  const blockedL = l - 1 >= 0 && a[l - 1] === OPP;
  const blockedR = r + 1 < W && a[r + 1] === OPP;
  return !(rule && blockedL && blockedR);
}

/** Số ô trống mà đặt thêm 1 quân vào là thành dãy thắng đi qua ô giữa. */
function completions(a: Uint8Array, k: number, rule: boolean): number {
  let n = 0;
  for (let e = R - (k - 1); e <= R + (k - 1); e++) {
    if (e < 0 || e >= W || a[e] !== EMPTY) continue;
    a[e] = OWN;
    if (runWins(a, e, k, rule, R)) n++;
    a[e] = EMPTY;
  }
  return n;
}

function analyzeLine(a: Uint8Array, k: number, rule: boolean): LineInfo {
  if (runWins(a, R, k, rule, -1)) return { type: T_FIVE, score: SCORE_FIVE };
  const c = completions(a, k, rule);
  if (c >= 2) return { type: T_OPEN_FOUR, score: SCORE_OPEN_FOUR };
  if (c === 1) return { type: T_FOUR, score: SCORE_FOUR };

  // Ba: đi thêm 1 nước nữa là thành bốn (mở hoặc bị chặn).
  let best = 0;
  for (let e = R - (k - 1); e <= R + (k - 1) && best < 2; e++) {
    if (e < 0 || e >= W || a[e] !== EMPTY) continue;
    a[e] = OWN;
    const c2 = completions(a, k, rule);
    a[e] = EMPTY;
    if (c2 > best) best = c2;
  }
  if (best >= 2) return { type: T_OPEN_THREE, score: SCORE_OPEN_THREE };
  if (best === 1) return { type: T_THREE, score: SCORE_THREE };

  // Còn lại: đếm quân mình trong khoảng trống chứa ô giữa, nếu khoảng đó còn đủ chỗ để thắng.
  let l = R;
  while (l - 1 >= 0 && a[l - 1] !== OPP && a[l - 1] !== OUT) l--;
  let r = R;
  while (r + 1 < W && a[r + 1] !== OPP && a[r + 1] !== OUT) r++;
  const span = r - l + 1;
  const bothOpp = l - 1 >= 0 && a[l - 1] === OPP && r + 1 < W && a[r + 1] === OPP;
  if (span < k || (span === k && rule && bothOpp)) return { type: T_NONE, score: 0 };
  let own = 0;
  for (let i = Math.max(l, R - (k - 1)); i <= Math.min(r, R + (k - 1)); i++) {
    if (i !== R && a[i] === OWN) own++;
  }
  return { type: T_NONE, score: SCORE_TWO[Math.min(own, 4)] };
}

/** Bộ nhớ kết quả theo mẫu của một hướng (mẫu cờ lặp lại rất nhiều). */
const lineMemo = new Map<string, Map<number, LineInfo>>();

/** Bàn cờ dạng số cho AI: 0 trống, 1 X, 2 O. */
type Grid = Int8Array;

function toGrid(state: CaroState): Grid {
  const g = new Int8Array(state.board.length);
  state.board.forEach((c, i) => {
    g[i] = c === 'X' ? 1 : c === 'O' ? 2 : 0;
  });
  return g;
}

const pv = (p: Player) => (p === 'X' ? 1 : 2);

interface CellEval {
  score: number;
  /** Đặt vào đây là thắng ngay. */
  five: boolean;
  /** Số hướng thành bốn (đi thêm 1 nước nữa là thắng). */
  fours: number;
}

/** Điểm khi bên `p` (1 hoặc 2) đặt quân vào ô trống `idx`. */
function evalCell(g: Grid, cfg: CaroConfig, idx: number, p: number): CellEval {
  const { size, winLength: k, blockedEndsRule: rule } = cfg;
  const memoKey = `${k}${rule ? 1 : 0}`;
  let memo = lineMemo.get(memoKey);
  if (!memo) {
    memo = new Map();
    lineMemo.set(memoKey, memo);
  }
  const a = new Uint8Array(W);
  const r0 = Math.floor(idx / size);
  const c0 = idx % size;
  let score = 0;
  let fours = 0;
  let openThrees = 0;
  let five = false;
  for (const [dr, dc] of DIRECTIONS) {
    let key = 0;
    for (let t = -R; t <= R; t++) {
      const r = r0 + t * dr;
      const c = c0 + t * dc;
      let v: number;
      if (t === 0) v = OWN;
      else if (r < 0 || r >= size || c < 0 || c >= size) v = OUT;
      else {
        const cell = g[r * size + c];
        v = cell === 0 ? EMPTY : cell === p ? OWN : OPP;
      }
      a[t + R] = v;
      key = key * 4 + v;
    }
    let info = memo.get(key);
    if (!info) {
      info = analyzeLine(a, k, rule);
      memo.set(key, info);
    }
    score += info.score;
    if (info.type === T_FIVE) five = true;
    else if (info.type >= T_FOUR) fours++;
    else if (info.type === T_OPEN_THREE) openThrees++;
  }
  // Thế kép: hai đường bốn, hoặc bốn + ba mở, gần như chắc thắng. Hai đường ba mở cũng rất mạnh.
  if (fours >= 2 || (fours >= 1 && openThrees >= 1)) score += 150_000;
  else if (openThrees >= 2) score += 40_000;
  return { score, five, fours };
}

/** Các ô trống cách quân đã có tối đa 2 ô. */
function candidates(g: Grid, size: number): number[] {
  const mark = new Uint8Array(g.length);
  const out: number[] = [];
  for (let i = 0; i < g.length; i++) {
    if (g[i] === 0) continue;
    const r0 = Math.floor(i / size);
    const c0 = i % size;
    for (let r = Math.max(0, r0 - 2); r <= Math.min(size - 1, r0 + 2); r++) {
      for (let c = Math.max(0, c0 - 2); c <= Math.min(size - 1, c0 + 2); c++) {
        const j = r * size + c;
        if (g[j] === 0 && !mark[j]) {
          mark[j] = 1;
          out.push(j);
        }
      }
    }
  }
  return out;
}

interface Scored {
  idx: number;
  attack: CellEval;
  defense: CellEval;
  total: number;
}

const DEFENSE_WEIGHT = 0.85;

function scoreMoves(g: Grid, cfg: CaroConfig, p: number): Scored[] {
  const q = 3 - p;
  return candidates(g, cfg.size)
    .map((idx) => {
      const attack = evalCell(g, cfg, idx, p);
      const defense = evalCell(g, cfg, idx, q);
      return { idx, attack, defense, total: attack.score + defense.score * DEFENSE_WEIGHT };
    })
    .sort((x, y) => y.total - x.total);
}

/** Các ô mà bên `p` đặt vào là thắng ngay. */
function fiveCells(g: Grid, cfg: CaroConfig, p: number): number[] {
  return candidates(g, cfg.size).filter((i) => evalCell(g, cfg, i, p).five);
}

/** Đặt quân `p` ở `idx` có tạo ra ô thắng mới cho `p` trên 4 đường đi qua `idx` không. */
function makesFiveThreat(g: Grid, cfg: CaroConfig, idx: number, p: number): boolean {
  const { size, winLength: k } = cfg;
  const r0 = Math.floor(idx / size);
  const c0 = idx % size;
  for (const [dr, dc] of DIRECTIONS) {
    for (let t = -(k - 1); t <= k - 1; t++) {
      if (t === 0) continue;
      const r = r0 + t * dr;
      const c = c0 + t * dc;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const j = r * size + c;
      if (g[j] === 0 && evalCell(g, cfg, j, p).five) return true;
    }
  }
  return false;
}

/**
 * Các nước phòng thủ của đối phương khi `p` đang dọa thắng ở các ô `threats`.
 * Theo luật chặn hai đầu, ngoài việc đặt vào ô thắng còn có thể chặn ở đầu dãy để dãy bị chặn cả hai đầu.
 */
function defenses(g: Grid, cfg: CaroConfig, p: number, threats: number[]): number[] {
  const { size, winLength: k } = cfg;
  const q = 3 - p;
  const tried = new Set<number>();
  const out: number[] = [];
  for (const f of threats) {
    const r0 = Math.floor(f / size);
    const c0 = f % size;
    for (const [dr, dc] of DIRECTIONS) {
      for (let t = -k; t <= k; t++) {
        const r = r0 + t * dr;
        const c = c0 + t * dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const d = r * size + c;
        if (g[d] !== 0 || tried.has(d)) continue;
        tried.add(d);
        g[d] = q;
        const stopsAll = threats.every((x) => x === d || !evalCell(g, cfg, x, p).five);
        g[d] = 0;
        if (stopsAll) out.push(d);
      }
    }
  }
  return out;
}

/** Số nút còn được duyệt trong một lần tìm VCF, để máy không nghĩ quá lâu. Truyền qua tham số
 * (không dùng biến module) vì code này chạy trong worklet, nơi biến module được sao chép riêng cho từng hàm. */
interface Budget {
  n: number;
}

/**
 * Tìm chuỗi đánh bốn liên tục dẫn tới thắng (VCF) cho bên `p` (đang tới lượt).
 * Giả định đối phương không có ô thắng ngay. Trả về nước đầu tiên của chuỗi, hoặc -1.
 */
function vcf(g: Grid, cfg: CaroConfig, p: number, depth: number, budget: Budget): number {
  if (depth <= 0 || budget.n-- <= 0) return -1;
  const q = 3 - p;
  const fours: number[] = [];
  for (const c of candidates(g, cfg.size)) {
    const e = evalCell(g, cfg, c, p);
    if (e.five) return c;
    if (e.fours > 0) fours.push(c);
  }
  for (const c of fours) {
    g[c] = p;
    const threats = fiveCells(g, cfg, p);
    let wins = threats.length > 0;
    if (wins) {
      for (const d of defenses(g, cfg, p, threats)) {
        g[d] = q;
        // Đối phương vừa chặn vừa tạo được ô thắng của mình: chuỗi bị phá.
        const ok = !makesFiveThreat(g, cfg, d, q) && vcf(g, cfg, p, depth - 1, budget) >= 0;
        g[d] = 0;
        if (!ok) {
          wins = false;
          break;
        }
      }
    }
    g[c] = 0;
    if (wins) return c;
  }
  return -1;
}

function findVcf(g: Grid, cfg: CaroConfig, p: number, depth: number, budget: number): number {
  return vcf(g, cfg, p, depth, { n: budget });
}

function chooseLarge(state: CaroState, difficulty: Difficulty, rng: Rng): number {
  const cfg = state.config;
  const g = toGrid(state);
  const center = Math.floor(cfg.size / 2) * cfg.size + Math.floor(cfg.size / 2);
  if (state.moves.length === 0) return center;

  const p = pv(state.turn);
  const q = 3 - p;
  const moves = scoreMoves(g, cfg, p);

  if (difficulty === 'easy') {
    // Dễ: chọn ngẫu nhiên trong vài nước khá, coi nhẹ phòng thủ, đôi khi bỏ sót nước chặn.
    const win = moves.find((m) => m.attack.five);
    if (win) return win.idx;
    if (rng() < 0.75) {
      const block = moves.find((m) => m.defense.five);
      if (block) return block.idx;
    }
    const pool = moves
      .map((m) => ({ ...m, total: m.attack.score + m.defense.score * 0.5 }))
      .sort((x, y) => y.total - x.total)
      .slice(0, 4);
    return pick(pool.map((m) => m.idx), rng);
  }

  // Thứ tự ưu tiên: thắng ngay → chặn đối phương sắp thắng → còn lại.
  const win = moves.find((m) => m.attack.five);
  if (win) return win.idx;
  const block = moves.find((m) => m.defense.five);
  if (block) return block.idx;

  const best = moves[0].total;
  const good = moves.filter((m) => m.total >= best * 0.97);

  if (difficulty === 'medium') return pick(good.map((m) => m.idx), rng);

  // Khó: có chuỗi đánh bốn liên tục để thắng thì đi.
  const attack = findVcf(g, cfg, p, 10, 4000);
  if (attack >= 0) return attack;

  // Xét các nước theo thứ tự điểm: bỏ nước để đối phương có chuỗi đánh bốn thắng, và ưu tiên nước
  // để lại cho đối phương ít đe dọa nhất (thế kép: bốn + ba mở, hai đường ba mở; bốn mở).
  let bestIdx = moves[0].idx;
  let bestKey = Infinity;
  for (const m of moves.slice(0, 10)) {
    g[m.idx] = p;
    const lost = findVcf(g, cfg, q, 8, 1500) >= 0;
    let threat = 0;
    if (!lost) {
      for (const c of candidates(g, cfg.size)) threat = Math.max(threat, evalCell(g, cfg, c, q).score);
    }
    g[m.idx] = 0;
    if (lost) continue;
    // Nước tạo bốn của mình buộc đối phương phải chặn, nên đe dọa của họ tạm thời chưa đáng lo.
    if (m.attack.fours > 0 || threat < 40_000) return m.idx;
    // Gom đe dọa theo bậc, cùng bậc thì giữ thứ tự điểm.
    const key = threat >= SCORE_OPEN_FOUR ? 2 : 1;
    if (key < bestKey) {
      bestKey = key;
      bestIdx = m.idx;
    }
  }
  return bestIdx;
}

/** Chọn nước đi cho bên đang tới lượt. Trả về -1 nếu ván đã kết thúc. */
export function chooseMove(state: CaroState, difficulty: Difficulty, rng: Rng = Math.random): number {
  if (state.result) return -1;
  const { size, winLength } = state.config;
  if (size === 3 && winLength === 3) return chooseSmall(state, difficulty, rng);
  return chooseLarge(state, difficulty, rng);
}

/** Chỉ dùng cho test. */
export const __test = { evalCell, toGrid, pv, findVcf };
