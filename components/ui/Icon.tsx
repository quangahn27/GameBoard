// Bộ biểu tượng nét (24×24) vẽ bằng SVG, không cần thư viện font biểu tượng.
import Svg, { Circle, Line, Path, Polygon, Rect } from 'react-native-svg';

export type IconName =
  | 'back'
  | 'chevron'
  | 'undo'
  | 'hint'
  | 'draw'
  | 'flag'
  | 'pause'
  | 'play'
  | 'replay'
  | 'cpu'
  | 'users'
  | 'clock'
  | 'book'
  | 'trophy'
  | 'settings'
  | 'expand'
  | 'tap'
  | 'erase'
  | 'pencil'
  | 'chart'
  | 'flame'
  | 'check'
  | 'home';

export function Icon({ name, size = 22, color, strokeWidth = 2 }: { name: IconName; size?: number; color: string; strokeWidth?: number }) {
  const p = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'back' && <Path d="M15 18l-6-6 6-6" {...p} />}
      {name === 'chevron' && <Path d="M9 6l6 6-6 6" {...p} />}
      {name === 'undo' && (
        <>
          <Path d="M9 14L4 9l5-5" {...p} />
          <Path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" {...p} />
        </>
      )}
      {name === 'hint' && (
        <>
          <Path d="M9 18h6M10 21.5h4" {...p} />
          <Path d="M15 14.5c.2-1 .7-1.8 1.5-2.6A5.5 5.5 0 1 0 7.5 11.9c.8.8 1.3 1.6 1.5 2.6" {...p} />
        </>
      )}
      {name === 'draw' && (
        <>
          <Circle cx={12} cy={12} r={9} {...p} />
          <Line x1={8} y1={10} x2={16} y2={10} {...p} />
          <Line x1={8} y1={14} x2={16} y2={14} {...p} />
        </>
      )}
      {name === 'flag' && (
        <>
          <Path d="M5 21V4" {...p} />
          <Path d="M5 4.5s1.5-1 4-1 4 2 6.5 2 3.5-.8 3.5-.8v9s-1 .8-3.5.8-4-2-6.5-2-4 1-4 1" {...p} />
        </>
      )}
      {name === 'pause' && (
        <>
          <Rect x={6.5} y={5} width={3.5} height={14} rx={1} fill={color} />
          <Rect x={14} y={5} width={3.5} height={14} rx={1} fill={color} />
        </>
      )}
      {name === 'play' && <Polygon points="7,4.5 19.5,12 7,19.5" fill={color} />}
      {name === 'replay' && (
        <>
          <Path d="M20.5 12a8.5 8.5 0 1 1-2.5-6" {...p} />
          <Path d="M20.5 3.5V8H16" {...p} />
        </>
      )}
      {name === 'cpu' && (
        <>
          <Rect x={5} y={5} width={14} height={14} rx={3} {...p} />
          <Rect x={9} y={9} width={6} height={6} rx={1} {...p} />
          <Path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" {...p} />
        </>
      )}
      {name === 'users' && (
        <>
          <Circle cx={9} cy={8} r={3.5} {...p} />
          <Path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1" {...p} />
          <Path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.2a5 5 0 0 1 3 4.8v1" {...p} />
        </>
      )}
      {name === 'clock' && (
        <>
          <Circle cx={12} cy={12} r={9} {...p} />
          <Path d="M12 7v5l3.5 2" {...p} />
        </>
      )}
      {name === 'book' && (
        <>
          <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" {...p} />
          <Path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" {...p} />
        </>
      )}
      {name === 'trophy' && (
        <>
          <Path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" {...p} />
          <Path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" {...p} />
        </>
      )}
      {name === 'settings' && (
        <>
          <Path d="M4 7h9M17 7h3M4 17h3M11 17h9" {...p} />
          <Circle cx={15} cy={7} r={2} {...p} />
          <Circle cx={9} cy={17} r={2} {...p} />
        </>
      )}
      {name === 'tap' && (
        <>
          <Circle cx={12} cy={12} r={3.5} fill={color} />
          <Circle cx={12} cy={12} r={8.5} {...p} />
        </>
      )}
      {name === 'erase' && (
        <>
          <Path d="M9 19.5h11M4.2 14.6l9.4-9.4a2 2 0 0 1 2.8 0l3.4 3.4a2 2 0 0 1 0 2.8l-8.1 8.1H8.3l-4.1-4.1a.6.6 0 0 1 0-.8z" {...p} />
          <Path d="M9 9.8l6 6" {...p} />
        </>
      )}
      {name === 'pencil' && (
        <>
          <Path d="M4 20l1-4.2L16.2 4.6a1.8 1.8 0 0 1 2.6 0l.6.6a1.8 1.8 0 0 1 0 2.6L8.2 19z" {...p} />
          <Path d="M14 6.8l3.2 3.2" {...p} />
        </>
      )}
      {name === 'chart' && <Path d="M4 20h16M7 16v-5M12 16V5M17 16V9" {...p} />}
      {name === 'flame' && (
        <Path d="M12 21a6.5 6.5 0 0 0 6.5-6.5c0-4.5-4-6-4.5-11-3 1.5-4.5 4.5-4.2 7.2-1-.5-1.7-1.5-1.8-2.7-1.6 1.7-2.5 4-2.5 6.5A6.5 6.5 0 0 0 12 21z" {...p} />
      )}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} />}
      {name === 'home' && <Path d="M4 11l8-7 8 7v8.5a1 1 0 0 1-1 1h-4.5V15h-5v5.5H5a1 1 0 0 1-1-1z" {...p} />}
      {name === 'expand' && <Path d="M6 9l6 6 6-6" {...p} />}
    </Svg>
  );
}
