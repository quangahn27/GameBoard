'worklet';
// Luật cờ caro: xem docs/luat-co-caro.md.
// Code thuần (không phụ thuộc React), dùng chung cho giao diện, AI và test.
// File chạy trong worklet (luồng AI): hàm/hằng phải được khai báo TRƯỚC hàm dùng nó (xem shared/aiWorker.ts).

export type Player = 'X' | 'O';
export type Cell = Player | null;

export interface CaroConfig {
  /** Kích thước bàn (size × size ô). */
  size: number;
  /** Số quân liên tiếp để thắng. */
  winLength: number;
  /** Luật chặn hai đầu: dãy bị quân đối phương chặn cả hai đầu thì không thắng. */
  blockedEndsRule: boolean;
}

export type CaroModeId = '15x15' | '3x3';

export const CARO_MODES: Record<CaroModeId, CaroConfig> = {
  '15x15': { size: 15, winLength: 5, blockedEndsRule: true },
  '3x3': { size: 3, winLength: 3, blockedEndsRule: false },
};

export type CaroResult =
  | { kind: 'win'; winner: Player; line: number[] }
  | { kind: 'draw'; reason: 'full' | 'agreed' }
  | { kind: 'resign'; winner: Player };

export interface CaroState {
  config: CaroConfig;
  /** Ô thứ i nằm ở hàng floor(i / size), cột i % size. */
  board: Cell[];
  /** Các ô đã đánh, theo thứ tự. X luôn đi nước đầu tiên. */
  moves: number[];
  turn: Player;
  result: CaroResult | null;
}

/** 4 hướng: ngang, dọc, chéo xuôi, chéo ngược (dạng [dòng, cột]). */
export const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function other(p: Player): Player {
  return p === 'X' ? 'O' : 'X';
}

export function createGame(config: CaroConfig): CaroState {
  return {
    config,
    board: new Array<Cell>(config.size * config.size).fill(null),
    moves: [],
    turn: 'X',
    result: null,
  };
}

export function isLegal(state: CaroState, index: number): boolean {
  return (
    state.result === null &&
    Number.isInteger(index) &&
    index >= 0 &&
    index < state.board.length &&
    state.board[index] === null
  );
}

/**
 * Kiểm tra quân vừa đặt ở `index` có tạo thành dãy thắng không (mục 3 của luật).
 * Trả về các ô của dãy thắng, hoặc null.
 */
export function findWinningLine(board: Cell[], config: CaroConfig, index: number): number[] | null {
  const { size, winLength, blockedEndsRule } = config;
  const p = board[index];
  if (!p) return null;
  const r0 = Math.floor(index / size);
  const c0 = index % size;
  const inside = (r: number, c: number) => r >= 0 && r < size && c >= 0 && c < size;

  for (const [dr, dc] of DIRECTIONS) {
    const line = [index];
    let r = r0 - dr;
    let c = c0 - dc;
    while (inside(r, c) && board[r * size + c] === p) {
      line.unshift(r * size + c);
      r -= dr;
      c -= dc;
    }
    // Ô sát đầu thứ nhất. Mép bàn không tính là bị chặn.
    const blockedA = inside(r, c) && board[r * size + c] === other(p);

    r = r0 + dr;
    c = c0 + dc;
    while (inside(r, c) && board[r * size + c] === p) {
      line.push(r * size + c);
      r += dr;
      c += dc;
    }
    const blockedB = inside(r, c) && board[r * size + c] === other(p);

    if (line.length < winLength) continue;
    if (blockedEndsRule && blockedA && blockedB) continue;
    return line;
  }
  return null;
}

/** Đi một nước. Trả về ván mới; nước không hợp lệ thì trả về chính ván cũ. */
export function play(state: CaroState, index: number): CaroState {
  if (!isLegal(state, index)) return state;
  const board = state.board.slice();
  const mover = state.turn;
  board[index] = mover;
  const moves = [...state.moves, index];

  let result: CaroResult | null = null;
  const line = findWinningLine(board, state.config, index);
  if (line) result = { kind: 'win', winner: mover, line };
  else if (moves.length === board.length) result = { kind: 'draw', reason: 'full' };

  return { config: state.config, board, moves, turn: other(mover), result };
}

/** Tạo ván từ danh sách nước đi (tiện cho test và cho chức năng đi lại). */
export function replay(config: CaroConfig, moves: number[]): CaroState {
  let state = createGame(config);
  for (const m of moves) state = play(state, m);
  return state;
}

function isFullBoardDraw(r: CaroResult): boolean {
  return r.kind === 'draw' && r.reason === 'full';
}

/** Lùi `count` nước. Không lùi được ván đã kết thúc vì xin thua hay thỏa thuận hòa. */
export function undo(state: CaroState, count = 1): CaroState {
  if (state.result && state.result.kind !== 'win' && !isFullBoardDraw(state.result)) {
    return state;
  }
  const n = Math.max(0, state.moves.length - count);
  return replay(state.config, state.moves.slice(0, n));
}

export function resign(state: CaroState, loser: Player): CaroState {
  if (state.result) return state;
  return { ...state, result: { kind: 'resign', winner: other(loser) } };
}

export function agreeDraw(state: CaroState): CaroState {
  if (state.result) return state;
  return { ...state, result: { kind: 'draw', reason: 'agreed' } };
}
