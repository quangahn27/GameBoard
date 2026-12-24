import { useCallback, useState } from 'react';
import Svg from 'react-native-svg';

import { type Difficulty, chooseMove } from './ai';
import { CaroBoard } from './CaroBoard';
import { CARO_MODES, type CaroModeId, type CaroState, type Player, createGame, other, play, undo } from './engine';
import { OMark, XMark } from './pieces';
import type { GameProps } from '../registry';
import { runInBackground } from '../shared/aiWorker';
import { GameFlow, GameSetup } from '../shared/GameSetup';
import { PlayLayout } from '../shared/PlayLayout';
import type { MatchSettings } from '../shared/session';
import { useMatch } from '../shared/useMatch';
import { Segmented } from '../../ui/components';
import { useTheme } from '../../ui/theme';

interface Settings extends MatchSettings<Player> {
  mode: CaroModeId;
}

const DEFAULT_SETTINGS: Settings = {
  mode: '15x15',
  opponent: 'ai',
  difficulty: 'medium',
  firstSide: 'X',
  clock: null,
};

const RULES: Record<CaroModeId, string> = {
  '15x15':
    '5 quân liên tiếp trở lên là thắng. Dãy bị quân đối phương chặn cả hai đầu thì không tính. Mép bàn không tính là bị chặn. X đi trước, hai bên đổi quân sau mỗi ván.',
  '3x3': '3 quân liên tiếp (ngang, dọc, chéo) là thắng. Kín bàn thì hòa. X đi trước, hai bên đổi quân sau mỗi ván.',
};

// Chạy ở luồng AI (xem shared/aiWorker.ts). Gợi ý dùng mức Khó (docs/goi-y.md); AI caro nghĩ rất
// nhanh nên không cần giới hạn thời gian.
function aiChooseWorklet(state: CaroState, difficulty: Difficulty) {
  'worklet';
  return chooseMove(state, difficulty);
}

/** Toàn bộ game caro: màn hình thiết lập → màn hình chơi. */
export function CaroGame({ onExit }: GameProps) {
  return (
    <GameFlow
      defaults={DEFAULT_SETTINGS}
      onExit={onExit}
      setup={(p) => (
        <GameSetup
          {...p}
          title="Cờ caro"
          leading={
            <Segmented
              label="Bàn cờ"
              value={p.settings.mode}
              onChange={(mode) => p.onChange({ ...p.settings, mode })}
              options={[
                { value: '15x15', label: '15×15 · 5 quân' },
                { value: '3x3', label: 'X O 3×3' },
              ]}
            />
          }
          sideOptions={[
            { value: 'X', label: 'X (đi trước)' },
            { value: 'O', label: 'O (đi sau)' },
          ]}
          rules={RULES[p.settings.mode]}
        />
      )}
      play={(settings, onBack) => <CaroPlay settings={settings} onBack={onBack} />}
    />
  );
}

function CaroPlay({ settings, onBack }: { settings: Settings; onBack: () => void }) {
  const t = useTheme();
  const config = CARO_MODES[settings.mode];
  const [state, setState] = useState<CaroState>(() => createGame(config));

  const m = useMatch({
    settings,
    firstMover: 'X' as Player,
    other,
    sideName: (p) => p,
    turn: state.turn,
    moveCount: state.moves.length,
    moverOf: (i) => (i % 2 === 0 ? 'X' : 'O'),
    boardResult: state.result,
    undo: (n) => setState((s) => undo(s, n)),
    reset: () => setState(createGame(config)),
    aiMove: async (isCancelled) => {
      const mv = await runInBackground(aiChooseWorklet, state, settings.difficulty);
      if (!isCancelled()) setState((s) => (s === state ? play(s, mv) : s));
    },
    aiDelayMs: config.size === 3 ? 450 : 250,
    minMovesForDraw: 1,
    aiHint: async () => {
      const i = await runInBackground(aiChooseWorklet, state, 'hard');
      return i >= 0 ? i : null;
    },
    onBack,
  });

  // Bàn lớn (ô nhỏ, dễ chạm nhầm): chạm lần 1 chọn ô, chạm lần 2 vào cùng ô mới đặt quân.
  // Ô chọn gắn với đúng trạng thái ván lúc chọn, nên tự mất khi ván thay đổi (máy đi, đi lại, ván mới).
  const confirmTap = config.size > 3;
  const [pick, setPick] = useState<{ index: number; on: CaroState } | null>(null);
  const pending = pick && pick.on === state && !m.thinking && !m.result ? pick.index : null;

  const onPressCell = useCallback(
    (i: number) => {
      if (state.board[i] || state.result) return;
      if (confirmTap && pending !== i) {
        setPick({ index: i, on: state });
        return;
      }
      setPick(null);
      setState((s) => (s === state ? play(s, i) : s));
    },
    [state, confirmTap, pending],
  );

  let status: string;
  const r = m.result;
  if (r?.kind === 'win' || r?.kind === 'resign' || r?.kind === 'timeout') {
    const how = r.kind === 'resign' ? ' (đối phương xin thua)' : r.kind === 'timeout' ? ' (đối phương hết giờ)' : '';
    if (m.vsAI) status = r.winner === m.sideOfA ? `Bạn thắng!${how}` : `Máy thắng${how}`;
    else status = `${m.who(r.winner)} thắng!${how}`;
  } else if (r?.kind === 'draw') {
    status = r.reason === 'full' ? 'Hòa: kín bàn' : 'Hòa';
  } else if (m.thinking) {
    status = 'Máy đang nghĩ…';
  } else {
    status = m.vsAI ? `Lượt của bạn (${state.turn})` : `Lượt ${m.who(state.turn)}`;
  }

  return (
    <PlayLayout
      title={settings.mode === '15x15' ? 'Caro 15×15' : 'X O 3×3'}
      match={m}
      renderIcon={(side) => <CaroIcon side={side} />}
      accent={(side) => (side === 'X' ? t.x : t.o)}
      status={status}
      // Luôn giữ dòng phụ (kể cả rỗng) ở bàn lớn để bàn cờ không co giãn khi gợi ý hiện/ẩn.
      statusSub={confirmTap ? (pending !== null ? 'Chạm lần nữa vào ô đó để đặt quân' : ' ') : null}
      renderBoard={(width) => (
        <CaroBoard
          state={state}
          width={width}
          disabled={m.thinking || !!r}
          pending={pending}
          hint={m.hint}
          onPressCell={onPressCell}
        />
      )}
    />
  );
}

function CaroIcon({ side }: { side: Player }) {
  const t = useTheme();
  return (
    <Svg width={28} height={28}>
      {side === 'X' ? <XMark x={0} y={0} size={28} color={t.x} /> : <OMark x={0} y={0} size={28} color={t.o} />}
    </Svg>
  );
}
