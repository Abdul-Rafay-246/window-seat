import { ReactNode, useEffect, useMemo } from 'react';
import { P } from '../art/pixel';
import { audio } from '../audio/audio';

/** Render a pixel canvas as a crisp <img>. */
export function PxImg({ canvas, alt = '', className, style, w, h }: { canvas: HTMLCanvasElement; alt?: string; className?: string; style?: React.CSSProperties; w?: number; h?: number }) {
  const url = useMemo(() => canvas.toDataURL(), [canvas]);
  return <img src={url} alt={alt} className={'px ' + (className ?? '')} style={{ width: w, height: h, ...style }} draggable={false} />;
}

// 9x9 hand-pixelled icons
const ICONS: Record<string, { c: string; rows: string[] }> = {
  map: { c: '#2f6b4f', rows: ['.........', '.XX.XX.X.', '.X.XX.XX.', '.X..X..X.', '.XX.X.XX.', '.X.XX..X.', '.X..X.XX.', '.XX.XX.X.', '.........'] },
  cabin: { c: '#b8453a', rows: ['....X....', '...XXX...', '..XXXXX..', '.XXXXXXX.', '.X.X.X.X.', '.XXXXXXX.', '.X.X.X.X.', '.XXXXXXX.', '.........'] },
  journal: { c: '#6b4329', rows: ['.XXXXXX..', '.X....XX.', '.X.XX.XX.', '.X....XX.', '.X.XXXXX.', '.X....XX.', '.X.XX.XX.', '.XXXXXXX.', '.........'] },
  postcard: { c: '#2c6fb0', rows: ['.........', 'XXXXXXXXX', 'X...X.XXX', 'X.X.X.XXX', 'X...X...X', 'X.X.X.X.X', 'X...X...X', 'XXXXXXXXX', '.........'] },
  bag: { c: '#8a5a36', rows: ['...XXX...', '..X...X..', '.XXXXXXX.', '.X.....X.', '.X.XXX.X.', '.X.....X.', '.X.....X.', '.XXXXXXX.', '.........'] },
  gear: { c: '#5a4a5e', rows: ['....X....', '.X.XXX.X.', '..XXXXX..', '.XXX.XXX.', 'XXX...XXX', '.XXX.XXX.', '..XXXXX..', '.X.XXX.X.', '....X....'] },
  train: { c: '#2f6b4f', rows: ['.........', '.XXXXXXX.', '.X.X.X.X.', '.XXXXXXX.', '.XXXXXXX.', '.X.....X.', 'XXXXXXXXX', '.X.X.X.X.', '.........'] },
  sound: { c: '#2b1f33', rows: ['.........', '....X..X.', '...XX...X', 'XXXXX.X.X', 'XXXXX.X.X', 'XXXXX.X.X', '...XX...X', '....X..X.', '.........'] },
  mute: { c: '#2b1f33', rows: ['.........', '....X....', '...XX.X.X', 'XXXXX..X.', 'XXXXX.X.X', 'XXXXX....', '...XX....', '....X....', '.........'] },
  star: { c: '#e8c25a', rows: ['....X....', '....X....', '...XXX...', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '..XX.XX..', '.XX...XX.', '.........'] },
  coin: { c: '#d9a43a', rows: ['...XXX...', '.XXXXXXX.', '.XX...XX.', 'XX.XXX.XX', 'XX.X...XX', 'XX.XXX.XX', '.XX...XX.', '.XXXXXXX.', '...XXX...'] },
  back: { c: '#2b1f33', rows: ['.........', '...X.....', '..XX.....', '.XXXXXXX.', 'XXXXXXXX.', '.XXXXXXX.', '..XX.....', '...X.....', '.........'] },
};
const iconCache = new Map<string, string>();
export function Icon({ name, size = 27, color }: { name: string; size?: number; color?: string }) {
  const key = name + (color ?? '');
  let url = iconCache.get(key);
  if (!url) {
    const def = ICONS[name];
    const p = new P(9, 9);
    def.rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'X') p.px(x, y, color ?? def.c); }));
    url = p.toDataURL();
    iconCache.set(key, url);
  }
  return <img src={url} className="px" width={size} height={size} alt="" draggable={false} />;
}

export function Modal({ children, onClose, className = '', wide }: { children: ReactNode; onClose?: () => void; className?: string; wide?: boolean }) {
  useEffect(() => {
    if (!onClose) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div className={`panel modal pop-in ${className}`} style={wide ? { width: 'min(980px, 96%)' } : undefined}>
        {onClose && <button className="btn small close-x" onClick={() => { audio.click(); onClose(); }} aria-label="Close">✕</button>}
        {children}
      </div>
    </div>
  );
}

export function Btn(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'gold' | 'ghost' | 'small' }) {
  const { variant, className, onClick, ...rest } = props;
  return <button {...rest} className={`btn ${variant ?? ''} ${className ?? ''}`} onClick={(e) => { audio.click(); onClick?.(e); }} />;
}
