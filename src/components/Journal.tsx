import { useMemo, useState } from 'react';
import { CITY, CITIES, TOTAL, isActive } from '../data/cities';
import { useGame, formatGameTime, postcardCount, ownedItems } from '../state/store';
import { ITEM } from '../data/items';
import { itemIcon } from '../art/items';
import { portrait } from '../art/characters';
import { PostcardCard } from './Postcards';
import { PxImg, Btn } from './ui';
import { cityXY } from './RailwayMap';
import { audio } from '../audio/audio';

export function Journal({ onClose }: { onClose: () => void }) {
  const save = useGame((s) => s.save);
  const entries = save.journal;
  const [idx, setIdx] = useState<number | 'stats'>(entries.length ? entries.length - 1 : 'stats');
  const e = typeof idx === 'number' ? entries[idx] : null;
  const c = e ? CITY[e.cityId] : null;
  const stats = {
    cities: Object.keys(save.visited).length,
    solved: Object.keys(save.solved).length,
    postcards: postcardCount(save),
    items: ownedItems(save).length,
    km: save.tickets.reduce((s, t) => s + t.km, 0),
    tickets: save.tickets.length,
  };
  return (
    <div className="modal-back" onMouseDown={(ev) => { if (ev.target === ev.currentTarget) onClose(); }}>
      <div className="journal pop-in">
        <Btn variant="small" className="close-x" onClick={onClose} style={{ zIndex: 3 }}>✕</Btn>
        <div className="page left">
          <div className="title" style={{ fontSize: 30 }}>Travel Journal</div>
          <div className="muted handwrite" style={{ lineHeight: '22px' }}>Begun {new Date(save.startedAt).toLocaleDateString()} · {formatGameTime(save.gameMinutes)}</div>
          <MiniMap visited={Object.keys(save.visited)} current={save.currentCity} />
          <div className={`entry-link ${idx === 'stats' ? 'on' : ''}`} onClick={() => { audio.click(); setIdx('stats'); }}><b>Memories & statistics</b><span>★</span></div>
          {entries.length === 0 && <div className="handwrite muted">The pages are still empty. Every station you reach will be written here.</div>}
          {entries.map((en, i) => (
            <div key={en.cityId} className={`entry-link ${idx === i ? 'on' : ''}`} onClick={() => { audio.click(); setIdx(i); }}>
              <span>{i + 1}. {CITY[en.cityId].name}</span>
              <span className="muted">{en.result === 'solved' ? '✓ postcard' : en.result === 'waved' ? 'waved goodbye' : 'visited'}</span>
            </div>
          ))}
        </div>
        <div className="page right">
          {e && c ? (
            <div className="col fade-in" key={e.cityId}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <div className="title" style={{ fontSize: 30 }}>{c.name} <span className="urdu" style={{ fontSize: 22 }}>{c.urdu}</span></div>
                  <div className="muted">{formatGameTime(e.gameMinutes)} · {new Date(e.firstArrival).toLocaleDateString()} · {c.region}</div>
                </div>
                {e.result === 'solved' && <div className="city-stamp">{c.name.toUpperCase()}<br />✦<br />STAMPED</div>}
              </div>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <div className="portrait" style={{ width: 72, height: 78 }}><PxImg canvas={portrait(c.id, c.character.look, 3)} style={{ width: 72, height: 78 }} /></div>
                <div className="handwrite grow">{e.note}</div>
              </div>
              <div className="handwrite"><b>Met:</b> {e.character}<br /><b>Discovered:</b> {e.landmark}{e.puzzle ? <><br /><b>Puzzle:</b> {e.puzzle}</> : null}</div>
              {e.souvenirs.length > 0 && (
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  {e.souvenirs.map((id) => ITEM[id] && <div key={id} className="inv-item" style={{ width: 92 }}><PxImg canvas={itemIcon(id, 32)} w={48} h={48} /><div>{ITEM[id].name}</div></div>)}
                </div>
              )}
              {e.postcard && <PostcardCard cityId={c.id} owned date={e.firstArrival} />}
              {save.tickets.filter((t) => t.to === c.id).slice(-2).map((t) => (
                <span key={t.uid} className="ticket">TICKET · {CITY[t.from].name} → {CITY[t.to].name} · {t.train} · {t.km} km</span>
              ))}
            </div>
          ) : (
            <div className="col fade-in">
              <div className="title" style={{ fontSize: 28 }}>Memories</div>
              <div className="handwrite">
                Cities discovered: <b>{stats.cities} / {TOTAL}</b><br />
                Travellers befriended: <b>{stats.solved}</b><br />
                Postcards collected: <b>{stats.postcards} / {TOTAL}</b><br />
                Souvenirs & cabin items: <b>{stats.items}</b><br />
                Distance travelled: <b>{stats.km.toLocaleString()} km</b> on <b>{stats.tickets}</b> tickets<br />
                Travel points: <b>{save.points}</b>
              </div>
              <div className="progress"><i style={{ width: `${(stats.cities / TOTAL) * 100}%` }} /></div>
              <div className="title" style={{ fontSize: 22, marginTop: 6 }}>City stamps</div>
              <div>{CITIES.filter((x) => save.solved[x.id]).map((x) => <span key={x.id} className="city-stamp">{x.name.toUpperCase()}</span>)}{stats.solved === 0 && <span className="muted handwrite">No stamps yet.</span>}</div>
              <div className="title" style={{ fontSize: 22 }}>Ticket stubs</div>
              <div>{save.tickets.slice(-12).reverse().map((t) => <span key={t.uid} className="ticket">{CITY[t.from].name} → {CITY[t.to].name} · {t.km} km</span>)}{save.tickets.length === 0 && <span className="muted handwrite">Your first ticket is waiting.</span>}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MiniMap({ visited, current }: { visited: string[]; current: string }) {
  const pts = useMemo(() => CITIES.filter((c) => isActive(c.id)).map((c) => ({ id: c.id, xy: cityXY(c.id) })), []);
  return (
    <svg viewBox="0 0 1000 860" style={{ width: '100%', height: 170, background: 'rgba(233,220,188,0.6)', border: '2px solid #8a6a4a', margin: '6px 0' }}>
      {pts.map(({ id, xy }) => (
        <circle key={id} cx={xy[0]} cy={xy[1]} r={id === current ? 16 : visited.includes(id) ? 11 : 6} fill={id === current ? '#b8453a' : visited.includes(id) ? '#2f6b4f' : '#c9b99a'} stroke="#2b1f33" strokeWidth="2" />
      ))}
    </svg>
  );
}
