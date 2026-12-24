// Matching Dignam homes in the lead panel, as the current app shows them (index.html mcard): a photo, the address, the
// listing line, New on homes they haven't been shown, and three buttons: open the listing, text it to them, they don't
// like it (hidden for them from then on, with Undo). The best five show; the rest, and other areas, behind Show more.
import { flow } from './motion';
import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Bin } from './parts';
import { listingLine, type Match } from '../matches';

const s = stylex.create({
  list: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  card: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '56px', paddingRight: space.s1, backgroundColor: color.surface },
  ph: { width: '56px', height: '56px', flexShrink: 0, objectFit: 'cover', display: 'block', backgroundColor: color.raised },
  noPh: { width: '56px', height: '56px', flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.raised, color: color.text3 },
  txt: { flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px', paddingBlock: space.s2 },
  addr: { fontSize: size.md, fontWeight: 600, color: color.text1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  line: { fontSize: size.xs, color: color.text3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  nw: { display: 'inline-block', marginRight: space.s2, paddingInline: space.s2, backgroundColor: color.win, color: color.onColour, fontSize: size.xs, fontWeight: 600, verticalAlign: '1px' },
  act: { width: { default: '36px', '@media (max-width: 700px)': '44px' }, height: { default: '36px', '@media (max-width: 700px)': '44px' }, flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, cursor: 'pointer', textDecoration: 'none' },
  more: { gridColumn: '1 / -1', height: { default: '32px', '@media (max-width: 700px)': '44px' }, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  sub: { gridColumn: '1 / -1', fontSize: size.xs, fontWeight: 600, color: color.text3, paddingTop: space.s2 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '2px' },
  gc: { position: 'relative', display: 'flex', flexDirection: 'column', backgroundColor: color.surface, minWidth: 0 },
  gph: { width: '100%', height: '120px', objectFit: 'cover', display: 'block', backgroundColor: color.raised },
  gno: { display: 'grid', placeItems: 'center', color: color.text3 },
  gnw: { position: 'absolute', top: space.s2, left: space.s2, marginRight: 0 },
  gtx: { display: 'flex', flexDirection: 'column', gap: '2px', paddingInline: space.s4, paddingBlock: space.s3, minWidth: 0 },
  gacts: { display: 'flex', justifyContent: 'flex-end', gap: '2px', padding: space.s2 },
  gact: { width: '32px', height: '32px' },
  gover: { position: 'absolute', top: '84px', right: 0, padding: 0 },   // over the photo's corner, so the card is one line shorter
  empty: { fontSize: size.sm, color: color.text3 },
});

// grid: the person page shows them as cards across the page, one row of three, the rest behind Show more (17 Dec)
export function Matches({ list, fresh, sms, onNo, loaded, grid }: { list: Match[]; fresh: number[]; sms?: (m: Match) => string; onNo: (m: Match) => void; loaded: boolean; grid?: boolean }) {
  const [all, setAll] = useState(false);
  if (!loaded) return <span {...stylex.props(s.empty)}>None loaded yet</span>;
  const m1 = list.filter(x => x.tier === 1), m2 = list.filter(x => x.tier === 2);
  if (!list.length) return <span {...stylex.props(s.empty)}>Nothing matches yet</span>;
  const card = (x: Match) => { const t = x.t;
    if (grid) return <div key={t.id} {...stylex.props(s.gc)}>
      {t.photo ? <img {...stylex.props(s.gph)} src={t.photo} alt="" loading="lazy" /> : <span {...stylex.props(s.gph, s.gno)}><Icon name="house" /></span>}
      {fresh.includes(+t.id) && <span {...stylex.props(s.nw, s.gnw)}>New</span>}
      <span {...stylex.props(s.gtx)}><span {...stylex.props(s.addr)}>{t.address}</span><span {...stylex.props(s.line)}>{[t.suburb, listingLine(t)].filter(Boolean).join(' · ')}</span></span>
      <span {...stylex.props(s.gacts, s.gover)}><Bin onClick={() => onNo(x)} label="They don't like this home" />
        {t.url && <a {...stylex.props(s.act, s.gact)} href={t.url} target="_blank" rel="noopener noreferrer" aria-label="Open listing" data-tip="Open listing"><Icon name="eye" /></a>}
        {sms && <a {...stylex.props(s.act, s.gact)} href={sms(x)} aria-label="Text them this home" data-tip="Text them this home"><Icon name="msg" /></a>}</span>
    </div>;
    return <div key={t.id} {...stylex.props(s.card)}>
      {t.photo ? <img {...stylex.props(s.ph)} src={t.photo} alt="" loading="lazy" /> : <span {...stylex.props(s.noPh)}><Icon name="house" /></span>}
      <span {...stylex.props(s.txt)}><span {...stylex.props(s.addr)}>{fresh.includes(+t.id) && <span {...stylex.props(s.nw)}>New</span>}{t.address}{t.suburb ? `, ${t.suburb}` : ''}</span>
        <span {...stylex.props(s.line)}>{x.tier === 2 ? 'Other area · ' : ''}{listingLine(t)}{x.unknown.length ? ` · check ${x.unknown.join(', ')}` : ''}</span></span>
      <Bin onClick={() => onNo(x)} label="They don't like this home" />
      {t.url && <a {...stylex.props(s.act)} href={t.url} target="_blank" rel="noopener noreferrer" aria-label="Open listing" data-tip="Open listing"><Icon name="eye" /></a>}
      {sms && <a {...stylex.props(s.act)} href={sms(x)} aria-label="Text them this home" data-tip="Text them this home"><Icon name="msg" /></a>}
    </div>; };
  const n = grid ? 3 : 5, first = m1.length ? m1.slice(0, n) : [], rest = m1.slice(n);
  return <div ref={flow} {...stylex.props(s.list, grid && s.grid)}>
    {m1.length ? first.map(card) : <span {...stylex.props(s.empty)}>Nothing in their suburbs yet</span>}
    {(rest.length > 0 || m2.length > 0) && (all ? <>{rest.map(card)}{m2.length > 0 && <span {...stylex.props(s.sub)}>Other areas</span>}{m2.map(card)}</>
      : <button {...stylex.props(s.more)} onClick={() => setAll(true)}>Show {rest.length + m2.length} more</button>)}
  </div>;
}
