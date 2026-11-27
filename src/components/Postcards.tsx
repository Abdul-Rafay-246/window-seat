import { useMemo, useState } from 'react';
import { ACTIVE_CITIES as CITIES, CITY, REGIONS, TOTAL } from '../data/cities';
import { postcardArt } from '../art/postcard';
import { landmarkCanvas } from '../art/landmarks';
import { PxImg, Modal } from './ui';
import { useGame, ownsPostcard } from '../state/store';
import { audio } from '../audio/audio';

export function PostcardCard({ cityId, owned, date, flipped: flippedProp }: { cityId: string; owned: boolean; date?: string; flipped?: boolean }) {
  const c = CITY[cityId];
  const [flipped, setFlipped] = useState(!!flippedProp);
  const art = useMemo(() => postcardArt(cityId, !owned), [cityId, owned]);
  const lmId = c.scene.landmarks[0]?.id;
  return (
    <div className={`postcard ${flipped ? 'flipped' : ''} ${owned ? '' : 'locked'}`} onClick={() => { if (owned) { setFlipped(!flipped); audio.postcard(); } }} title={owned ? 'Click to flip' : 'Not yet collected'}>
      <div className="inner">
        <div className="face">
          <PxImg canvas={art} className="art" style={{ width: '100%' }} />
          <div className="cap">
            <span className="n">{owned ? c.name : '? ? ?'}</span>
            {owned ? <span className="urdu" style={{ fontSize: 16 }}>{c.urdu}</span> : <span style={{ fontSize: 14 }}>{c.region}</span>}
          </div>
        </div>
        <div className="face back">
          <div className="col" style={{ gap: 3 }}>
            <b style={{ fontSize: 17 }}>{c.name.toUpperCase()}</b>
            <i>"{c.caption}"</i>
            <span style={{ fontSize: 13 }}>{c.description.slice(0, 120)}{c.description.length > 120 ? '…' : ''}</span>
            <span style={{ fontSize: 13 }} className="muted">{c.quote.slice(0, 90)}</span>
            <span className="row" style={{ gap: 4, marginTop: 'auto' }}><span className={`rarity ${c.rarity}`}>{c.rarity}</span><span style={{ fontSize: 12 }}>{date ? new Date(date).toLocaleDateString() : ''}</span></span>
          </div>
          <div style={{ background: 'rgba(90,60,40,.3)' }} />
          <div className="col" style={{ alignItems: 'center', gap: 4 }}>
            <div className="stamp">
              {lmId && <PxImg canvas={landmarkCanvas(lmId)} style={{ width: 56, height: 40, objectFit: 'contain' }} />}
              <span>PAK RAIL</span><span>{c.name.slice(0, 10).toUpperCase()}</span>
            </div>
            <div style={{ fontSize: 12, textAlign: 'center' }}>Window Seat<br />Line</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PostcardCollection({ onClose }: { onClose: () => void }) {
  const save = useGame((s) => s.save);
  const [region, setRegion] = useState<string>('All');
  const list = CITIES.filter((c) => region === 'All' || c.region === region);
  const got = CITIES.filter((c) => ownsPostcard(c.id, save)).length;
  const dateOf = (id: string) => save.owned.find((o) => o.kind === 'postcard' && o.ref === id)?.acquiredAt;
  return (
    <Modal onClose={onClose} wide>
      <h2>Postcard Collection</h2>
      <div className="row" style={{ marginBottom: 8 }}>
        <div className="progress grow"><i style={{ width: `${(got / TOTAL) * 100}%` }} /></div>
        <b>{got} / {TOTAL}</b>
      </div>
      <div className="tabs">
        {['All', ...REGIONS.filter((r) => CITIES.some((c) => c.region === r))].map((r) => <button key={r} className={`tab ${region === r ? 'on' : ''}`} onClick={() => { audio.click(); setRegion(r); }}>{r} ({CITIES.filter((c) => (r === 'All' || c.region === r) && ownsPostcard(c.id, save)).length}/{CITIES.filter((c) => r === 'All' || c.region === r).length})</button>)}
      </div>
      <div className="card-grid">
        {list.map((c) => <PostcardCard key={c.id} cityId={c.id} owned={ownsPostcard(c.id, save)} date={dateOf(c.id)} />)}
      </div>
    </Modal>
  );
}
