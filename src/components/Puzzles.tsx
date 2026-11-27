import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PuzzleSpec } from '../data/types';
import { CITY } from '../data/cities';
import { DICTIONARY, pickWord, scoreGuess, Mark, landmarkQuestion, clueQuestion, orderQuestion, timetableQuestion, trackPuzzle, traceTrack, rot, TrackPuzzle, N, E, S, Wd } from '../data/puzzles';
import { landmarkCanvas } from '../art/landmarks';
import { PxImg, Btn, Icon } from './ui';
import { audio } from '../audio/audio';
import { store } from '../state/store';

export interface PuzzleResult { success: boolean; hints: number; tries: number; perfect: boolean; label: string; word?: string; reveal?: string }
interface Props { spec: PuzzleSpec; cityId: string; onDone: (r: PuzzleResult) => void; onQuit: () => void }

export function PuzzleView(props: Props) {
  const { spec } = props;
  const [round, setRound] = useState(0);
  const retry = () => setRound((r) => r + 1);
  const common = { ...props, retry, key: round };
  switch (spec.type) {
    case 'wordle': return <Wordle {...common} />;
    case 'landmark': return <LandmarkQuiz {...common} />;
    case 'clues': return <CityClues {...common} />;
    case 'rail': return spec.variant === 'tracks' ? <Tracks {...common} /> : spec.variant === 'order' ? <Order {...common} /> : <Timetable {...common} />;
  }
}
type Inner = Props & { retry: () => void };

function Fail({ text, reveal, retry, onQuit }: { text: string; reveal?: string; retry: () => void; onQuit: () => void }) {
  return (
    <div className="col center fade-in" style={{ marginTop: 10 }}>
      <div style={{ fontSize: 22 }}>{text}</div>
      {reveal && <div className="muted">{reveal}</div>}
      <div className="row"><Btn variant="primary" onClick={retry}>Try another</Btn><Btn onClick={onQuit}>Wave goodbye</Btn></div>
    </div>
  );
}

// ---------------------------------------------------------------- WORDLE
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
function Wordle({ spec, onDone, onQuit, retry }: Inner) {
  const cat = spec.type === 'wordle' ? spec.category : 'railway';
  const entry = useMemo(() => pickWord(cat, store.get().save.usedWords), [cat]);
  const answer = entry.word;
  const [guesses, setGuesses] = useState<string[]>([]);
  const [cur, setCurState] = useState('');
  const curRef = useRef('');
  const guessRef = useRef<string[]>([]);
  const doneRef = useRef(false);
  const setCur = (f: (c: string) => string) => { curRef.current = f(curRef.current); setCurState(curRef.current); };
  const [shake, setShake] = useState(false);
  const [msg, setMsg] = useState('');
  const [hints, setHints] = useState(0);
  const [state, setState] = useState<'play' | 'won' | 'lost'>('play');
  const marks = guesses.map((g) => scoreGuess(g, answer));
  const keyState: Record<string, Mark> = {};
  guesses.forEach((g, i) => [...g].forEach((ch, j) => {
    const m = marks[i][j];
    const prev = keyState[ch];
    if (prev === 'hit') return;
    if (m === 'hit' || m === 'near' || !prev) keyState[ch] = m;
  }));
  const submit = useCallback(() => {
    const cur = curRef.current, guesses = guessRef.current;
    if (doneRef.current) return;
    if (cur.length < 5) { setShake(true); setMsg('Five letters, please.'); audio.bad(); setTimeout(() => setShake(false), 320); return; }
    if (!DICTIONARY.has(cur)) { setShake(true); setMsg('Not in the travel dictionary.'); audio.bad(); setTimeout(() => setShake(false), 320); return; }
    const next = [...guesses, cur];
    guessRef.current = next; setGuesses(next); setCur(() => ''); setMsg('');
    if (cur === answer) { doneRef.current = true; setState('won'); audio.win(); setTimeout(() => onDone({ success: true, hints, tries: next.length, perfect: next.length <= 3, label: 'word puzzle', word: answer }), 1300); }
    else if (next.length >= 6) { doneRef.current = true; setState('lost'); audio.bad(); }
    else audio.good();
  }, [answer, hints, onDone]);
  const press = useCallback((k: string) => {
    if (doneRef.current) return;
    if (k === 'ENTER') return submit();
    if (k === 'BACK') { setCur((c) => c.slice(0, -1)); return; }
    if (/^[A-Z]$/.test(k)) { audio.key(); setCur((c) => (c.length < 5 ? c + k : c)); }
  }, [submit]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') press('ENTER');
      else if (e.key === 'Backspace') press('BACK');
      else if (/^[a-zA-Z]$/.test(e.key)) press(e.key.toUpperCase());
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [press]);
  const hintText = hints >= 1 ? entry.hint : null;
  const letterHint = hints >= 2 ? `It starts with "${answer[0]}" and ends with "${answer[4]}".` : null;
  return (
    <div className="col" style={{ alignItems: 'center' }}>
      <div className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
        <span className="muted">Category: <b style={{ color: 'var(--ink)' }}>{cat}</b></span>
        <span className="muted">Attempts {guesses.length}/6</span>
      </div>
      <div className="wordle-grid">
        {Array.from({ length: 6 }).map((_, r) => {
          const g = r < guesses.length ? guesses[r] : r === guesses.length ? cur : '';
          return (
            <div key={r} className={`wordle-row ${r === guesses.length && shake ? 'shake' : ''}`}>
              {Array.from({ length: 5 }).map((__, c) => {
                const m = r < guesses.length ? marks[r][c] : '';
                return <div key={c} className={`tile ${g[c] ? 'filled' : ''} ${m}`} style={m ? { animationDelay: `${c * 0.1}s` } : undefined}>{g[c] ?? ''}</div>;
              })}
            </div>
          );
        })}
      </div>
      <div style={{ minHeight: 24, fontSize: 19 }}>{msg || hintText}{letterHint ? ' ' + letterHint : ''}</div>
      {state === 'play' && (
        <>
          <div className="keyboard">
            {ROWS.map((row, i) => (
              <div className="krow" key={row}>
                {i === 2 && <button className="key" onClick={() => press('ENTER')}>ENTER</button>}
                {[...row].map((k) => <button key={k} className={`key ${keyState[k] ?? ''}`} onClick={() => press(k)}>{k}</button>)}
                {i === 2 && <button className="key" onClick={() => press('BACK')}>⌫</button>}
              </div>
            ))}
          </div>
          <div className="row" style={{ marginTop: 6 }}>
            <Btn variant="small" disabled={hints >= 2} onClick={() => setHints((h) => h + 1)}>{hints === 0 ? 'Ask for a hint' : hints === 1 ? 'Another hint' : 'No more hints'}</Btn>
            <span className="muted" style={{ fontSize: 16 }}>Hints cost the no-hint bonus.</span>
          </div>
        </>
      )}
      {state === 'won' && <div className="pop-in title" style={{ fontSize: 30, color: 'var(--hit)' }}>Shabash! {answer}</div>}
      {state === 'lost' && <Fail text="Out of attempts." reveal={`The word was ${answer}: ${entry.hint}`} retry={retry} onQuit={onQuit} />}
    </div>
  );
}

// ---------------------------------------------------------------- LANDMARK
function LandmarkQuiz({ spec, onDone, onQuit, retry }: Inner) {
  const q = useMemo(() => landmarkQuestion(spec.type === 'landmark' ? spec.id : undefined), [spec]);
  const [picked, setPicked] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const pick = (o: string) => {
    if (won || picked.includes(o)) return;
    const next = [...picked, o];
    setPicked(next);
    if (o === q.answer) { setWon(true); audio.win(); setTimeout(() => onDone({ success: true, hints: 0, tries: next.length, perfect: next.length === 1, label: 'landmark puzzle' }), 1600); }
    else audio.bad();
  };
  const lost = !won && picked.length >= 2;
  return (
    <div className="col">
      <div className="lm-frame"><PxImg canvas={landmarkCanvas(q.id)} style={{ height: 170, width: 'auto' }} /></div>
      <div style={{ fontSize: 22 }}>Which landmark is this? <span className="muted">(two chances)</span></div>
      <div className="options">
        {q.options.map((o) => (
          <button key={o} className={`btn option ${picked.includes(o) ? (o === q.answer ? 'right' : 'wrong') : ''} ${won && o === q.answer ? 'right' : ''}`} onClick={() => pick(o)} disabled={lost}>{o}</button>
        ))}
      </div>
      {won && <div className="pop-in" style={{ fontSize: 19 }}>{q.fact}</div>}
      {lost && <Fail text="Not this time." reveal={`It was ${q.answer}. ${q.fact}`} retry={retry} onQuit={onQuit} />}
    </div>
  );
}

// ---------------------------------------------------------------- CITY CLUES
function CityClues({ cityId, onDone, onQuit, retry }: Inner) {
  const q = useMemo(() => clueQuestion(cityId), [cityId]);
  const [shown, setShown] = useState(1);
  const [picked, setPicked] = useState<string[]>([]);
  const [won, setWon] = useState(false);
  const pick = (o: string) => {
    if (won || picked.includes(o)) return;
    const next = [...picked, o];
    setPicked(next);
    if (o === q.city) { setWon(true); audio.win(); setTimeout(() => onDone({ success: true, hints: shown - 1, tries: next.length, perfect: shown === 1 && next.length === 1, label: 'city-clue puzzle' }), 1500); }
    else { audio.bad(); if (shown < 3) setShown(shown + 1); }
  };
  const lost = !won && picked.length >= 3;
  return (
    <div className="col">
      <div style={{ fontSize: 22 }}>Which city am I?</div>
      {q.clues.map((c, i) => (
        <div key={i} className={`clue ${i < shown ? 'fade-in' : 'locked'}`}>{i < shown ? `${i + 1}. ${c}` : `Clue ${i + 1} is hidden`}</div>
      ))}
      <div className="row"><Btn variant="small" disabled={shown >= 3 || won} onClick={() => setShown(shown + 1)}>Reveal next clue</Btn><span className="muted" style={{ fontSize: 16 }}>Fewer clues, bigger bonus.</span></div>
      <div className="options">
        {q.options.map((o) => (
          <button key={o} className={`btn option ${picked.includes(o) ? (o === q.city ? 'right' : 'wrong') : ''}`} onClick={() => pick(o)} disabled={lost}>{CITY[o].name} <span className="urdu muted" style={{ fontSize: 16 }}>{CITY[o].urdu}</span></button>
        ))}
      </div>
      {won && <div className="pop-in">{CITY[q.city].caption}</div>}
      {lost && <Fail text="The mystery city slipped away." reveal={`It was ${CITY[q.city].name}.`} retry={retry} onQuit={onQuit} />}
    </div>
  );
}

// ---------------------------------------------------------------- ORDER STATIONS
function Order({ onDone, onQuit, retry }: Inner) {
  const q = useMemo(() => orderQuestion(), []);
  const [list, setList] = useState(q.shuffled);
  const [tries, setTries] = useState(0);
  const [result, setResult] = useState<'play' | 'won' | 'lost'>('play');
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= list.length || result !== 'play') return;
    const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; setList(n); audio.key();
  };
  const check = () => {
    const t = tries + 1; setTries(t);
    if (list.join() === q.answer.join()) { setResult('won'); audio.win(); setTimeout(() => onDone({ success: true, hints: 0, tries: t, perfect: t === 1, label: 'station-order puzzle' }), 1400); }
    else { audio.bad(); if (t >= 3) setResult('lost'); }
  };
  const correctAt = (i: number) => tries > 0 && list[i] === q.answer[i];
  return (
    <div className="col">
      <div style={{ fontSize: 22 }}>Arrange these stops in order, from <b>{CITY[q.answer[0]].name}</b> to <b>{CITY[q.answer[q.answer.length - 1]].name}</b>.</div>
      <div className="muted">{q.line}. The first and last are given as a hint; three checks allowed.</div>
      <div className="order-list">
        {list.map((c, i) => (
          <div key={c} className="order-item" style={correctAt(i) ? { background: '#d8f0c8' } : undefined}>
            <span className="num">{i + 1}</span>
            <span className="grow">{CITY[c].name}</span>
            <Btn variant="small" onClick={() => move(i, -1)} disabled={i === 0}>▲</Btn>
            <Btn variant="small" onClick={() => move(i, 1)} disabled={i === list.length - 1}>▼</Btn>
          </div>
        ))}
      </div>
      {result === 'play' && <div className="row"><Btn variant="primary" onClick={check}>Check order ({3 - tries} left)</Btn></div>}
      {result === 'won' && <div className="pop-in title" style={{ color: 'var(--hit)', fontSize: 26 }}>Line clear!</div>}
      {result === 'lost' && <Fail text="Wrong siding!" reveal={q.answer.map((c) => CITY[c].name).join(' → ')} retry={retry} onQuit={onQuit} />}
    </div>
  );
}

// ---------------------------------------------------------------- TIMETABLE
function Timetable({ onDone, onQuit, retry }: Inner) {
  const q = useMemo(() => timetableQuestion(), []);
  const [picked, setPicked] = useState<string | null>(null);
  const pick = (o: string) => {
    if (picked) return;
    setPicked(o);
    if (o === q.answer) { audio.win(); setTimeout(() => onDone({ success: true, hints: 0, tries: 1, perfect: true, label: 'timetable puzzle' }), 1500); }
    else audio.bad();
  };
  return (
    <div className="col">
      <div className="panel dark" style={{ padding: '10px 14px', fontSize: 21 }}>{q.text}</div>
      <div className="options">
        {q.options.map((o) => <button key={o} className={`btn option ${picked === o ? (o === q.answer ? 'right' : 'wrong') : ''} ${picked && o === q.answer ? 'right' : ''}`} onClick={() => pick(o)}>{o}</button>)}
      </div>
      {picked && <div className="fade-in muted">{q.explain}</div>}
      {picked && picked !== q.answer && <Fail text="Missed that train!" retry={retry} onQuit={onQuit} />}
    </div>
  );
}

// ---------------------------------------------------------------- TRACKS
function TrackSvg({ m, lit }: { m: number; lit: boolean }) {
  const c = lit ? '#fff4c0' : '#5a4a3a';
  const sl = lit ? '#e8c25a' : '#8a6a4a';
  const ends: [number, number][] = [];
  if (m & N) ends.push([29, 0]); if (m & E) ends.push([58, 29]); if (m & S) ends.push([29, 58]); if (m & Wd) ends.push([0, 29]);
  const [a, b] = ends;
  const straight = (m === (N | S)) || (m === (E | Wd));
  const d = straight ? `M${a[0]},${a[1]} L${b[0]},${b[1]}` : `M${a[0]},${a[1]} Q29,29 ${b[0]},${b[1]}`;
  return (
    <svg viewBox="0 0 58 58" shapeRendering="crispEdges">
      <path d={d} stroke={sl} strokeWidth="18" fill="none" strokeDasharray="4 6" />
      <path d={d} stroke={c} strokeWidth="12" fill="none" opacity="0" />
      <path d={d} stroke={c} strokeWidth="3" fill="none" transform="translate(-4,-4)" />
      <path d={d} stroke={c} strokeWidth="3" fill="none" transform="translate(4,4)" />
    </svg>
  );
}
function Tracks({ onDone, onQuit }: Inner) {
  const [p, setP] = useState<TrackPuzzle>(() => trackPuzzle(5, 4));
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const [hints, setHints] = useState(0);
  const trace = traceTrack(p);
  const check = (np: TrackPuzzle, m: number, h: number) => {
    if (traceTrack(np).ok) { setWon(true); audio.whistle(); setTimeout(() => onDone({ success: true, hints: h, tries: 1, perfect: h === 0 && m <= p.path.length * 2, label: 'track-laying puzzle' }), 1700); }
  };
  const turn = (i: number) => {
    if (won) return;
    const tiles = [...p.tiles]; tiles[i] = rot(tiles[i]);
    const np = { ...p, tiles }; setP(np); setMoves(moves + 1); audio.key();
    check(np, moves + 1, hints);
  };
  /** Set the next wrong tile along the solution path to its correct rotation. */
  const hint = () => {
    if (won) return;
    const i = p.path.find((c) => p.tiles[c] !== p.solution[c]);
    if (i === undefined) return;
    const tiles = [...p.tiles]; tiles[i] = p.solution[i];
    const np = { ...p, tiles }; setP(np); setHints(hints + 1); audio.good();
    check(np, moves, hints + 1);
  };
  return (
    <div className="col" style={{ alignItems: 'center' }}>
      <div style={{ fontSize: 22 }}>Click the tiles to rotate them and connect the line from the left station to the right one.</div>
      <div className="row" style={{ gap: 0, alignItems: 'stretch' }}>
        <div className="col" style={{ justifyContent: 'space-around', gap: 0 }}>{Array.from({ length: p.h }).map((_, y) => <div key={y} style={{ height: 58, display: 'flex', alignItems: 'center', fontSize: 26 }}>{y === p.entry ? <Icon name="train" size={30} /> : ''}</div>)}</div>
        <div className="track-grid" style={{ gridTemplateColumns: `repeat(${p.w}, 58px)` }}>
          {p.tiles.map((m, i) => <div key={i} className={`track-cell ${trace.cells.includes(i) ? 'lit' : ''}`} onClick={() => turn(i)}><TrackSvg m={m} lit={trace.cells.includes(i)} /></div>)}
        </div>
        <div className="col" style={{ justifyContent: 'space-around', gap: 0 }}>{Array.from({ length: p.h }).map((_, y) => <div key={y} style={{ height: 58, display: 'flex', alignItems: 'center', fontSize: 26 }}>{y === p.exit ? <Icon name="star" size={30} /> : ''}</div>)}</div>
      </div>
      <div className="row"><span className="muted">Rotations: {moves}</span>{!won && <><Btn variant="small" onClick={hint}>Fix one tile (hint)</Btn><Btn variant="small" onClick={onQuit}>Wave goodbye</Btn></>}</div>
      {won && <div className="pop-in title" style={{ color: 'var(--hit)', fontSize: 26 }}>The line is complete!</div>}
    </div>
  );
}
