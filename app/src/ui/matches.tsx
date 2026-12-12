// Matching Dignam homes in the lead panel, as the current app shows them (index.html mcard): a photo, the address, the
// listing line, New on homes they haven't been shown, and three buttons: open the listing, text it to them, they don't
// like it (hidden for them from then on, with Undo). The best five show; the rest, and other areas, behind Show more.
import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from './parts';
import { listingLine, type Match } from '../matches';

const s = stylex.create({
  list: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  card: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '56px', paddingRight: space.s1, backgroundColor: color.surface },
  ph: { width: '56px', height: '56px', flexShrink: 0, objectFit: 'cover', display: 'block', backgroundColor: color.raised },
  noPh: { width: '56px', height: '56px', flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.raised, color: color.text3 },
  txt: { flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px', paddingBlock: space.s2 },
  addr: { fontSize: size.md, fontWeight: 600, color: color.text1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  line: { fontSize: size.xs, color: color.text3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  nw: { display: 'inline-block', marginRight: space.s2, paddingInline: space.s2, backgroundColor: color.win, color: color.onColour, fontSize: size.xs, fontWeight: 700, verticalAlign: '1px' },
  act: { width: '36px', height: '36px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, cursor: 'pointer', textDecoration: 'none' },
  bad: { color: { default: color.text2, ':hover': color.badText } },
  more: { height: '32px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  sub: { fontSize: size.xs, fontWeight: 600, color: color.text3, paddingTop: space.s2 },
  empty: { fontSize: size.sm, color: color.text3 },
});

export function Matches({ list, fresh, sms, onNo, loaded }: { list: Match[]; fresh: number[]; sms?: (m: Match) => string; onNo: (m: Match) => void; loaded: boolean }) {
  const [all, setAll] = useState(false);
  if (!loaded) return <span {...stylex.props(s.empty)}>None loaded yet</span>;
  const m1 = list.filter(x => x.tier === 1), m2 = list.filter(x => x.tier === 2);
  if (!list.length) return <span {...stylex.props(s.empty)}>Nothing matches yet</span>;
  const card = (x: Match) => { const t = x.t;
    return <div key={t.id} {...stylex.props(s.card)}>
      {t.photo ? <img {...stylex.props(s.ph)} src={t.photo} alt="" loading="lazy" /> : <span {...stylex.props(s.noPh)}><Icon name="house" /></span>}
      <span {...stylex.props(s.txt)}><span {...stylex.props(s.addr)}>{fresh.includes(+t.id) && <span {...stylex.props(s.nw)}>New</span>}{t.address}{t.suburb ? `, ${t.suburb}` : ''}</span>
        <span {...stylex.props(s.line)}>{x.tier === 2 ? 'Other area · ' : ''}{listingLine(t)}{x.unknown.length ? ` · check ${x.unknown.join(', ')}` : ''}</span></span>
      {t.url && <a {...stylex.props(s.act)} href={t.url} target="_blank" rel="noopener noreferrer" aria-label="Open listing" title="Open listing"><Icon name="eye" /></a>}
      {sms && <a {...stylex.props(s.act)} href={sms(x)} aria-label="Text them this home" title="Text them this home"><Icon name="msg" /></a>}
      <button {...stylex.props(s.act, s.bad)} aria-label="They don't like this home" title="They don't like this home" onClick={() => onNo(x)}><Icon name="bin" /></button>
    </div>; };
  const first = m1.length ? m1.slice(0, 5) : [], rest = m1.slice(5);
  return <div {...stylex.props(s.list)}>
    {m1.length ? first.map(card) : <span {...stylex.props(s.empty)}>Nothing in their suburbs yet</span>}
    {(rest.length > 0 || m2.length > 0) && (all ? <>{rest.map(card)}{m2.length > 0 && <span {...stylex.props(s.sub)}>Other areas</span>}{m2.map(card)}</>
      : <button {...stylex.props(s.more)} onClick={() => setAll(true)}>Show {rest.length + m2.length} more</button>)}
  </div>;
}
