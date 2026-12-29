// Danh mục game (dữ liệu thuần): tên, nhóm, thiết lập mặc định, lựa chọn, luật tóm tắt.
// Component của từng game (biểu tượng, màn hình chơi) ở components/games/index.tsx.
// Thêm game: viết engine trong libs/engines/<id>/, component trong components/games/<id>/, rồi thêm
// một mục ở đây và một mục ở components/games/index.tsx.
import { CONFIGS } from '@/libs/engines/domin/engine';
import { CLUES } from '@/libs/engines/sudoku/generate';
import { formatNumber, formatTile, formatTime } from '@/libs/format';
import { tcLabel } from '@/libs/match/clock';
import type { GameId, GameInfo, GameSettings, SoloGameInfo } from '@/types';

const base = (firstSide: string, extra?: Partial<GameSettings>): GameSettings => ({
  opponent: 'ai',
  difficulty: 'medium',
  firstSide,
  clock: null,
  ...extra,
});

const DIFFICULTY_LABEL = { easy: 'Dễ', medium: 'Vừa', hard: 'Khó' } as const;

/** Các cột của màn hình thống kê. */
const wins: SoloGameInfo['stats'][number]['value'] = (s) => `${formatNumber(s.wins)} · ${Math.round((100 * s.wins) / s.games)}%`;
const GAMES_COLUMN: SoloGameInfo['stats'][number] = { label: 'Số ván', value: (s) => formatNumber(s.games) };
const TIME_COLUMNS: SoloGameInfo['stats'] = [
  { label: 'Nhanh nhất', value: (s) => (s.bestMs === null ? '–' : formatTime(s.bestMs)) },
  { label: 'Trung bình', value: (s) => (s.avgMs === null ? '–' : formatTime(s.avgMs)) },
];

const damSize = (s: GameSettings) => (s.mode === '8x8' ? 8 : 10);

export const GAMES: GameInfo[] = [
  {
    id: 'chess',
    title: 'Cờ vua',
    subtitle: 'Luật FIDE',
    kind: 'match',
    group: 'intl',
    defaults: base('w'),
    sides: [
      { value: 'w', label: 'Trắng (đi trước)' },
      { value: 'b', label: 'Đen' },
    ],
    rules: () =>
      'Luật FIDE. Tự động xử hòa khi hết nước đi (pat), không đủ quân để chiếu hết, lặp lại thế cờ 3 lần, hoặc 50 nước không ăn quân và không đi Tốt. Hai bên đổi màu quân sau mỗi ván.',
  },
  {
    id: 'xiangqi',
    title: 'Cờ tướng',
    subtitle: 'Tướng, Sĩ, Tượng, Xe, Pháo, Mã, Tốt',
    kind: 'match',
    group: 'intl',
    defaults: base('r'),
    sides: [
      { value: 'r', label: 'Đỏ (đi trước)' },
      { value: 'b', label: 'Đen' },
    ],
    rules: () =>
      'Hết nước đi là thua, kể cả khi không bị chiếu. Chiếu mãi bị xử thua; các kiểu lặp nước khác xử hòa. Tự động hòa khi cả hai bên hết Xe, Mã, Pháo, Tốt, hoặc 50 nước mỗi bên không ăn quân. Hai bên đổi màu quân sau mỗi ván.',
  },
  {
    id: 'caro',
    title: 'Cờ caro',
    subtitle: '15×15 hoặc X O 3×3',
    kind: 'match',
    group: 'intl',
    defaults: base('X', { mode: '15x15' }),
    sides: [
      { value: 'X', label: 'X (đi trước)' },
      { value: 'O', label: 'O (đi sau)' },
    ],
    modes: {
      label: 'Bàn cờ',
      options: [
        { value: '15x15', label: '15×15 · 5 quân' },
        { value: '3x3', label: 'X O 3×3' },
      ],
    },
    rules: (s) =>
      s.mode === '3x3'
        ? '3 quân liên tiếp (ngang, dọc, chéo) là thắng. Kín bàn thì hòa. X đi trước, hai bên đổi quân sau mỗi ván.'
        : '5 quân liên tiếp trở lên là thắng. Dãy bị quân đối phương chặn cả hai đầu thì không tính. Mép bàn không tính là bị chặn. X đi trước, hai bên đổi quân sau mỗi ván.',
  },
  {
    id: 'codam',
    title: 'Cờ đam',
    subtitle: 'Quốc tế 10×10 hoặc 8×8',
    kind: 'match',
    group: 'intl',
    defaults: base('white', { mode: '10x10' }),
    sides: [
      { value: 'white', label: 'Trắng (đi trước)' },
      { value: 'black', label: 'Đen (đi sau)' },
    ],
    modes: {
      label: 'Bàn cờ',
      options: [
        { value: '10x10', label: '10×10 · quốc tế' },
        { value: '8x8', label: '8×8' },
      ],
    },
    rules: (s) => {
      const n = damSize(s);
      return `Bàn ${n}×${n}, mỗi bên ${n === 10 ? 20 : 12} quân trên các ô tối. Quân thường đi chéo 1 ô về phía trước; ăn bằng cách nhảy qua quân đối phương kề bên, được ăn cả về phía sau, ăn liên tiếp trong cùng một nước. Có thể ăn thì bắt buộc ăn, và phải chọn cách ăn được nhiều quân nhất. Quân dừng ở hàng cuối thì phong Vua: Vua đi chéo xa nhiều ô. Hết quân hoặc hết nước đi là thua. Trắng đi trước; hai bên đổi màu sau mỗi ván.`;
    },
  },
  {
    id: 'colat',
    title: 'Cờ lật',
    subtitle: 'Kẹp và lật quân, 8×8 đến 12×12',
    kind: 'match',
    group: 'intl',
    defaults: base('black', { mode: '8x8', variant: 'standard', showMoves: 'on' }),
    sides: [
      { value: 'black', label: 'Đen (đi trước)' },
      { value: 'white', label: 'Trắng (đi sau)' },
    ],
    modes: {
      label: 'Bàn cờ',
      options: [
        { value: '8x8', label: '8×8' },
        { value: '10x10', label: '10×10' },
        { value: '12x12', label: '12×12' },
      ],
    },
    choices: [
      {
        key: 'variant',
        label: 'Cách đặt quân',
        options: [
          { value: 'standard', label: 'Luật chuẩn', note: 'Chỉ đặt được vào ô kẹp được quân đối phương.' },
          {
            value: 'free',
            label: 'Đặt tự do',
            tag: 'tự do',
            note: 'Đặt được vào mọi ô trống cạnh một quân bất kỳ. Kẹp được thì lật, không thì chỉ thêm quân.',
          },
        ],
      },
      {
        key: 'showMoves',
        label: 'Ô đặt được',
        options: [
          { value: 'on', label: 'Hiện chấm' },
          { value: 'off', label: 'Ẩn chấm', note: 'Bạn tự tìm ô. Chạm ô không đặt được thì app báo lý do.' },
        ],
      },
    ],
    rules: (s) => {
      const place =
        s.variant === 'free'
          ? `Luật riêng của app: mỗi lượt đặt 1 quân vào một ô trống bất kỳ nằm cạnh (ngang, dọc hoặc chéo) một quân đã có trên bàn. Dãy quân đối phương bị kẹp giữa quân vừa đặt và một quân của mình, ở mọi hướng, đều bị lật sang màu mình; không kẹp được thì chỉ thêm 1 quân.${s.showMoves === 'off' ? '' : ' Chấm là ô lật được quân, vòng nhỏ là ô chỉ thêm quân.'} Không có bỏ lượt. Khi kín bàn, bên nhiều quân hơn thắng.`
          : 'Mỗi lượt đặt 1 quân vào ô trống sao cho kẹp được ít nhất một dãy quân đối phương (ngang, dọc hoặc chéo) giữa quân vừa đặt và một quân của mình. Mọi quân bị kẹp ở mọi hướng đều bị lật sang màu mình. Không có ô nào đặt được thì bỏ lượt. Khi cả hai bên đều hết nước, bên nhiều quân hơn thắng.';
      return `Bàn ${(s.mode ?? '8x8').replace('x', '×')}. ${place} Đen đi trước; hai bên đổi màu sau mỗi ván.`;
    },
  },
  {
    id: 'oanquan',
    title: 'Ô ăn quan',
    subtitle: 'Rải quân, ăn quan',
    kind: 'match',
    group: 'folk',
    defaults: base('r'),
    sides: [
      { value: 'r', label: 'Đỏ (đi trước)' },
      { value: 'b', label: 'Xanh (đi sau)' },
    ],
    rules: () =>
      'Mỗi bên 5 ô dân (5 dân mỗi ô), hai đầu là 2 ô quan. Chọn một ô của mình và hướng rải, rải mỗi ô 1 viên. Ô kế tiếp còn dân thì bốc rải tiếp; gặp một ô trống thì ăn ô sau nó, ăn dây được. Hết dân thì lấy 5 dân trong kho rải lại (thiếu thì vay). Hết hai ô quan thì thu quân tính điểm: quan 10, dân 1. Hai bên đổi lượt đi trước sau mỗi ván.',
  },
  {
    id: 'coganh',
    title: 'Cờ gánh',
    subtitle: 'Gánh và vây quân',
    kind: 'match',
    group: 'folk',
    defaults: base('a'),
    sides: [
      { value: 'a', label: 'Đỏ (đi trước)' },
      { value: 'b', label: 'Xanh (đi sau)' },
    ],
    rules: () =>
      'Mỗi lượt đi 1 quân 1 bước theo đường kẻ tới điểm trống kề bên. Đi vào giữa hai quân đối phương trên cùng một đường thẳng thì gánh: hai quân đó đổi sang màu mình. Làm đối phương hết nước đi (vây) thì toàn bộ quân đối phương đổi màu. Bên nào hết quân thì thua. Lặp thế cờ 3 lần hoặc 60 nước liền không có quân đổi màu thì hòa. Hai bên đổi lượt đi trước sau mỗi ván.',
  },
  {
    id: 'coup',
    title: 'Cờ úp',
    subtitle: 'Cờ tướng úp quân, lật khi đi',
    kind: 'match',
    group: 'folk',
    defaults: base('r'),
    sides: [
      { value: 'r', label: 'Đỏ (đi trước)' },
      { value: 'b', label: 'Đen' },
    ],
    rules: () =>
      'Hai Tướng đặt ngửa, 15 quân còn lại của mỗi bên được xáo trộn rồi úp ở các vị trí xuất phát. Quân úp đi theo quân cờ tướng ở vị trí đó, đi xong thì lật ngửa và từ nước sau đi theo quân thật. Sĩ, Tượng đã lật đi khắp bàn. Còn lại giống cờ tướng: hết nước đi là thua, chiếu mãi bị xử thua. Đi lại rồi đi lại nước cũ thì vẫn lật ra quân cũ.',
  },
  {
    id: 'g2048',
    title: '2048',
    subtitle: 'Vuốt để ghép các ô cùng số',
    kind: 'solo',
    group: 'puzzle',
    defaults: base('', { mode: '4x4' }),
    saveVersion: 1,
    record: { by: 'score', label: (b) => `${formatNumber(b.score)} điểm · ô lớn nhất ${formatTile(b.bestTile)}` },
    boardKey: (s) => s.mode ?? '4x4',
    stats: [
      GAMES_COLUMN,
      { label: 'Tới 2048', value: wins },
      { label: 'Cao nhất', value: (s) => formatNumber(s.bestScore) },
      { label: 'Trung bình', value: (s) => formatNumber(s.avgScore) },
    ],
    modes: {
      label: 'Bàn',
      options: [
        { value: '4x4', label: '4×4' },
        { value: '5x5', label: '5×5 · dễ hơn' },
      ],
    },
    rules: () =>
      'Vuốt lên, xuống, trái hoặc phải để trượt mọi ô về phía đó. Hai ô cùng số chạm nhau thì ghép thành một ô gấp đôi, và cộng số đó vào điểm; mỗi ô chỉ ghép một lần trong một nước. Sau mỗi nước có thêm một ô mới: ở cấp 1 là 2 hoặc 4. Khi ô lớn nhất đạt 1024, 2048, 4096… thì lên một cấp: ô mới lớn gấp đôi, và các ô nhỏ hơn được nâng lên cho bằng. Ghép được ô 2048 là thắng, rồi có thể chơi tiếp để lên cấp cao hơn. Kín bàn mà không còn hai ô cạnh nhau cùng số thì hết ván. Mỗi ván được đi lại 3 lần và xem gợi ý 3 lần.',
  },
  {
    id: 'domin',
    title: 'Dò mìn',
    subtitle: 'Đọc số để tránh mìn',
    kind: 'solo',
    group: 'puzzle',
    defaults: base('', { difficulty: 'easy', variant: 'safe' }),
    saveVersion: 1,
    record: { by: 'time' },
    boardKey: (s) => `${s.difficulty}:${s.variant}`,
    stats: [GAMES_COLUMN, { label: 'Thắng', value: wins }, ...TIME_COLUMNS],
    difficulties: (['easy', 'medium', 'hard'] as const).map((value) => {
      const { cols, rows, mines } = CONFIGS[value];
      return { value, label: DIFFICULTY_LABEL[value], note: `Bàn ${cols}×${rows}, ${mines} mìn.` };
    }),
    choices: [
      {
        key: 'variant',
        label: 'Kiểu bàn',
        options: [
          { value: 'safe', label: 'Không cần đoán', note: 'Từ lần chạm đầu luôn suy luận được tới hết bàn.' },
          { value: 'random', label: 'Ngẫu nhiên', tag: 'ngẫu nhiên', note: 'Có lúc phải đoán, như dò mìn trên máy tính.' },
        ],
      },
    ],
    rules: () =>
      'Mở hết các ô không có mìn là thắng, mở trúng mìn là thua. Số trên ô là số mìn trong 8 ô quanh nó; ô trống thì quanh nó không có mìn và các ô đó tự mở. Lần chạm đầu luôn an toàn. Chạm để mở; giữ 0,3 giây để cắm hoặc bỏ cờ ở ô bạn nghi có mìn (nút dưới bàn đổi hai thao tác này cho nhau). Chạm vào số đã đủ cờ quanh nó thì mở luôn các ô còn lại, cắm cờ sai thì có thể trúng mìn. Kỷ lục là thời gian thắng nhanh nhất, không tính ván có dùng gợi ý.',
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    subtitle: 'Điền số 1 đến 9 bằng suy luận',
    kind: 'solo',
    group: 'puzzle',
    defaults: base('', { difficulty: 'easy', variant: 'conflict' }),
    saveVersion: 1,
    record: { by: 'time' },
    boardKey: (s) => s.difficulty,
    // Sudoku không có thua, chỉ ghi ván đã giải xong nên không có tỉ lệ thắng.
    stats: [{ label: 'Đã giải', value: (s) => formatNumber(s.wins) }, ...TIME_COLUMNS],
    difficulties: [
      { value: 'easy', label: DIFFICULTY_LABEL.easy, note: `${CLUES.easy[0]} đến ${CLUES.easy[1]} ô cho sẵn, luôn có ô điền được ngay.` },
      { value: 'medium', label: DIFFICULTY_LABEL.medium, note: `${CLUES.medium[0]} đến ${CLUES.medium[1]} ô cho sẵn, phải tìm lâu hơn.` },
      { value: 'hard', label: DIFFICULTY_LABEL.hard, note: `${CLUES.hard[0]} đến ${CLUES.hard[1]} ô cho sẵn, có lúc phải loại trừ mới điền được.` },
    ],
    choices: [
      {
        key: 'variant',
        label: 'Báo sai',
        options: [
          { value: 'conflict', label: 'Chỉ báo số trùng', note: 'Số trùng trong hàng, cột hoặc khối thì tô đỏ.' },
          { value: 'instant', label: 'Báo sai ngay', tag: 'báo sai ngay', note: 'Số khác lời giải cũng tô đỏ ngay. Ván kiểu này không tính kỷ lục.' },
        ],
      },
    ],
    rules: () =>
      'Điền số 1 đến 9 vào các ô trống sao cho mỗi hàng, mỗi cột và mỗi khối 3×3 có đủ 9 số, không số nào lặp lại. Mỗi đề có đúng một lời giải và luôn suy luận được, không cần đoán. Chạm ô rồi chạm số để điền; chạm lại số đó để xóa. Bật Ghi chú để ghi các số nhỏ còn phân vân. Điền sai không bị thua, chỉ cần sửa lại; Đi lại không giới hạn. Gợi ý chỉ ra ô điền được và nói lý do. Kỷ lục là thời gian thắng nhanh nhất của từng mức, không tính ván có bấm Gợi ý, Xem ô sai hoặc chơi kiểu Báo sai ngay.',
  },
];

export const GROUPS: Array<{ id: GameInfo['group']; title: string; subtitle: string }> = [
  { id: 'intl', title: 'Cờ quốc tế', subtitle: 'Cờ vua, cờ tướng và các loại cờ phổ biến' },
  { id: 'folk', title: 'Trò chơi dân gian', subtitle: 'Trò chơi truyền thống Việt Nam' },
  { id: 'puzzle', title: 'Giải đố', subtitle: 'Chơi một mình, tự lưu ván dở và kỷ lục' },
];

export function gameInfo(id: string): GameInfo | undefined {
  return GAMES.find((g) => g.id === (id as GameId));
}

/**
 * Tóm tắt thiết lập thành vài nhãn ngắn (thẻ "Chơi nhanh"): kiểu bàn và luật; game hai bên thêm đối thủ, độ khó, bấm
 * giờ; game một người có nhiều mức thì thêm độ khó ở đầu.
 */
export function settingsSummary(info: GameInfo, s: GameSettings): string[] {
  const parts: string[] = info.kind === 'solo' && info.difficulties ? [DIFFICULTY_LABEL[s.difficulty]] : [];
  const mode = info.modes?.options.find((o) => o.value === (s.mode ?? info.modes!.options[0].value));
  const tags = (info.choices ?? []).flatMap((c) => c.options.find((o) => o.value === s[c.key])?.tag ?? []);
  const board = [...(mode ? [mode.label] : []), ...tags].join(' · ');
  if (board) parts.push(board);
  if (info.kind === 'solo') return parts;
  parts.push(s.opponent === 'ai' ? `Máy · ${DIFFICULTY_LABEL[s.difficulty]}` : '2 người');
  parts.push(s.clock ? tcLabel(s.clock) : 'Không bấm giờ');
  return parts;
}

/** Mọi kiểu bàn có kỷ lục riêng của một game một người, theo thứ tự ở màn hình thiết lập, kèm tên để hiện ở thống kê. */
export function soloBoards(info: SoloGameInfo): Array<{ key: string; label: string }> {
  const levels = info.difficulties?.map((d) => ({ ...info.defaults, difficulty: d.value })) ?? [info.defaults];
  let all: GameSettings[] = info.modes ? levels.flatMap((s) => info.modes!.options.map((o) => ({ ...s, mode: o.value }))) : levels;
  for (const c of info.choices ?? []) all = all.flatMap((s) => c.options.map((o) => ({ ...s, [c.key]: o.value })));
  // Lựa chọn không ảnh hưởng kỷ lục (Sudoku: kiểu báo sai) thì nhiều thiết lập có chung một khóa: lấy cái đầu.
  const out = new Map<string, string>();
  for (const s of all) if (!out.has(info.boardKey(s))) out.set(info.boardKey(s), settingsSummary(info, s).join(' · '));
  return [...out].map(([key, label]) => ({ key, label }));
}
