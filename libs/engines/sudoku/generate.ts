'worklet';
// Tạo đề Sudoku (docs/luat-sudoku.md mục 3). Chạy ở luồng riêng (libs/aiWorker.ts) vì mức Khó có thể mất vài giây trên
// điện thoại chậm.
import { nextRng, rngValue } from '../../rng.ts';
import { countSolutions, gradeOf, search } from './logic.ts';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Puzzle {
  /** Đề: 0 là ô trống. */
  given: number[];
  solution: number[];
}

/** Khoảng số ô cho sẵn của từng mức. */
export const CLUES: Record<Difficulty, readonly [min: number, max: number]> = {
  easy: [38, 42],
  medium: [31, 33],
  hard: [25, 31],
};

/** Đo được nhiều nhất vài chục lần, nên thực tế không bao giờ chạm tới. */
const MAX_TRIES = 500;

/**
 * Tạo một đề đúng mức, có đúng một lời giải. Cùng hạt thì ra cùng đề. Hết `maxTries` lần thử (mặc định MAX_TRIES) mà chưa có đề đúng mức
 * thì trả về đề cuối cùng giải được bằng suy luận.
 */
export function generate(difficulty: Difficulty, seed: number, maxTries?: number): Puzzle {
  const limit = maxTries ?? MAX_TRIES;
  let state = seed | 0;
  const pick = (n: number) => {
    state = nextRng(state);
    return Math.floor(rngValue(state) * n);
  };
  const [min, max] = CLUES[difficulty];
  let spare: Puzzle | null = null;
  for (let tries = 1; ; tries++) {
    const solution = search(new Array<number>(81).fill(0), 1, pick).solution!;
    const given = solution.slice();
    const target = difficulty === 'hard' ? min : min + pick(max - min + 1);
    // Ô 0 đến 39 mỗi ô có một ô đối xứng qua tâm; ô 40 ở giữa đứng riêng.
    const order = Array.from({ length: 41 }, (_, i) => i);
    for (let k = 40; k > 0; k--) {
      const j = pick(k + 1);
      const tmp = order[k];
      order[k] = order[j];
      order[j] = tmp;
    }
    let clues = 81;
    for (const i of order) {
      if (clues <= target) break;
      given[i] = 0;
      given[80 - i] = 0;
      if (countSolutions(given) === 1) {
        clues -= i === 40 ? 1 : 2;
      } else {
        given[i] = solution[i];
        given[80 - i] = solution[80 - i];
      }
    }
    const grade = gradeOf(given);
    const puzzle = { given, solution };
    if (clues >= min && clues <= max && grade === (difficulty === 'hard' ? 2 : 1)) return puzzle;
    if (grade > 0 || !spare) spare = puzzle;
    if (tries >= limit) return spare;
  }
}
