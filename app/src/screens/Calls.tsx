// The call screen, to the polish doc's standard: the same regions in the same order for every person, so the eye learns
// one map. Left: name, phone, why call, a small note box that grows, results, skip and more. Right: photo slot, facts,
// History, Sales, Their street, always in that order; an empty section keeps its heading and shows a dash.
import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { color, size, space, radius } from '../tokens.stylex';
import { Icon, Results } from '../ui/parts';

type Person = { name: string; address: string; phone: string; reasons: { icon: string; text: string; strength: number }[];
  facts: { icon: string; value: string }[]; history: { what: string; when: string; note: string }[]; sales: { when: string; price: string }[]; street: { address: string; when: string; price: string }[] };
const PEOPLE: Person[] = [
  { name: 'Tony Marino', address: '22 Hill St, Bulli', phone: '0491 570 159', reasons: [{ icon: 'cal', text: 'You booked a call back', strength: 3 }],
    facts: [{ icon: 'bed', value: '3 beds' }, { icon: 'bath', value: '1 bath' }, { icon: 'car', value: '1 car' }, { icon: 'trend', value: 'Value: add' }],
    history: [{ what: 'Call back', when: '11 Dec', note: 'Wants a price guide first' }], sales: [],
    street: [{ address: '14 Example St', when: 'Aug 2026', price: '$1.25m' }, { address: '3 Example St', when: 'Mar 2026', price: '$1.08m' }] },
  { name: 'Margaret Collins', address: '1 Lawrence Hargrave Dr, Austinmer', phone: '0491 570 156', reasons: [{ icon: 'clock', text: 'Owned 27 years', strength: 3 }, { icon: 'fire', text: 'Big home, held long', strength: 2 }],
    facts: [{ icon: 'bed', value: '4 beds' }, { icon: 'bath', value: '2 baths' }, { icon: 'car', value: '2 cars' }, { icon: 'land', value: '620 m²' }, { icon: 'trend', value: '$1.4m' }],
    history: [], sales: [{ when: 'Jun 1999', price: '$410k' }], street: [{ address: '9 Lawrence Hargrave Dr', when: 'Oct 2026', price: '$1.62m' }] },
];
const RESULTS = [{ label: 'No answer', kind: 'nothing', icon: 'na' }, { label: 'Not selling', kind: 'bad', icon: 'x' }, { label: 'Call back', kind: 'later', icon: 'clock' }, { label: 'Lead', kind: 'lead', icon: 'lead' }, { label: 'Appraisal', kind: 'win', icon: 'appr' }] as const;

const s = stylex.create({
  page: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', height: '100%', minHeight: 0 },
  left: { display: 'flex', flexDirection: 'column', gap: space.s5, padding: space.s6, minHeight: 0, borderRightWidth: 1, borderRightStyle: 'solid', borderRightColor: color.line },
  name: { fontSize: size.xxl, fontWeight: 700, letterSpacing: '-0.02em', margin: 0, lineHeight: 1.1 },
  addr: { display: 'flex', alignItems: 'center', gap: space.s3, color: color.text2, fontSize: size.lg, marginTop: space.s2 },
  copy: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, cursor: 'pointer' },
  callRow: { display: 'grid', gridTemplateColumns: '1fr 56px', gap: '2px' },
  call: { height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s4, borderWidth: 0, borderRadius: '8px 0 0 8px', backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: '28px', fontWeight: 700, fontVariantNumeric: 'tabular-nums', cursor: 'pointer' },
  look: { height: '56px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: '0 8px 8px 0', backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, cursor: 'pointer' },
  strip: { display: 'grid', gap: '1px', backgroundColor: color.line, borderRadius: radius.box, overflow: 'hidden' },
  reason: { display: 'flex', alignItems: 'center', gap: space.s4, height: '44px', paddingInline: space.s4, backgroundColor: color.surface, fontSize: size.md, fontWeight: 600 },
  tile: { width: '24px', height: '24px', borderRadius: radius.control, display: 'grid', placeItems: 'center', backgroundColor: color.raised, color: color.warnText, flexShrink: 0 },
  grow: { flexGrow: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  blocks: { display: 'flex', gap: '2px' },
  block: { width: '10px', height: '6px', borderRadius: '1px', backgroundColor: color.raised2 },
  blockOn: { backgroundColor: color.doneText },
  note: { minHeight: '72px', maxHeight: '220px', fieldSizing: 'content', resize: 'none', width: '100%', borderWidth: 0, borderRadius: radius.box, backgroundColor: color.surface, color: color.text1, padding: space.s4, fontSize: size.md, fontFamily: 'inherit', lineHeight: 1.45, outline: { default: 'none', ':focus-visible': `2px solid var(--p-accent)` } },
  spacer: { flexGrow: 1 },
  tail: { display: 'grid', gridTemplateColumns: '1fr 56px', gap: '2px' },
  skip: { height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, borderWidth: 0, borderRadius: '8px 0 0 8px', backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontSize: size.md, fontWeight: 600, cursor: 'pointer' },
  more: { height: '44px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: '0 8px 8px 0', backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, cursor: 'pointer' },
  right: { overflow: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column' },
  photo: { aspectRatio: '16 / 7', backgroundColor: color.surface, flexShrink: 0 },
  facts: { display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(0,1fr)', gap: '1px', backgroundColor: color.line, borderBottomWidth: 1, borderBottomStyle: 'solid', borderBottomColor: color.line },
  fact: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, height: '44px', backgroundColor: color.bg, fontSize: size.md, fontWeight: 600, whiteSpace: 'nowrap', color: color.text1 },
  factIc: { color: color.text3, display: 'flex' },
  sec: { paddingInline: space.s6, paddingBlock: space.s5, borderBottomWidth: 1, borderBottomStyle: 'solid', borderBottomColor: color.line, display: 'flex', flexDirection: 'column', gap: space.s2 },
  secHead: { fontSize: size.sm, fontWeight: 600, color: color.text2, height: '24px', display: 'flex', alignItems: 'center' },
  line: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto', columnGap: space.s5, alignItems: 'center', height: '36px', fontSize: size.md, borderRadius: radius.control },
  lineMain: { fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  lineDim: { color: color.text3, fontSize: size.sm, fontVariantNumeric: 'tabular-nums' },
  price: { fontWeight: 700, fontVariantNumeric: 'tabular-nums', minWidth: '64px', textAlign: 'right' },
  dash: { color: color.text4, height: '36px', display: 'flex', alignItems: 'center' },
  amber: { color: color.warnText },
});

const Sec = ({ title, children, empty }: { title: string; children: React.ReactNode; empty: boolean }) =>
  <section {...stylex.props(s.sec)}><span {...stylex.props(s.secHead)}>{title}</span>{empty ? <span {...stylex.props(s.dash)}>None</span> : children}</section>;

export function CallScreen() {
  const [i, setI] = useState(0); const p = PEOPLE[i % PEOPLE.length], next = () => setI(i + 1);
  return <div {...stylex.props(s.page)}>
    <div {...stylex.props(s.left)}>
      <div><h1 {...stylex.props(s.name)}>{p.name}</h1><div {...stylex.props(s.addr)}><Icon name="pin" />{p.address}<button {...stylex.props(s.copy)} aria-label="Copy address"><Icon name="tag" px={14} /></button></div></div>
      <div {...stylex.props(s.callRow)}><button {...stylex.props(s.call)}><Icon name="phone" px={22} />{p.phone}</button><button {...stylex.props(s.look)} aria-label="Look up"><Icon name="search" /></button></div>
      <div {...stylex.props(s.strip)}>{p.reasons.map(r => <div key={r.text} {...stylex.props(s.reason)}><span {...stylex.props(s.tile)}><Icon name={r.icon} px={14} /></span><span {...stylex.props(s.grow)}>{r.text}</span>
        <span {...stylex.props(s.blocks)}>{[0, 1, 2].map(k => <i key={k} {...stylex.props(s.block, k < r.strength && s.blockOn)} />)}</span></div>)}</div>
      <textarea {...stylex.props(s.note)} placeholder="Notes" aria-label="Notes" />
      <div {...stylex.props(s.spacer)} />
      <div onClick={next}><Results alone tall items={[...RESULTS]} /></div>
      <div {...stylex.props(s.tail)}><button {...stylex.props(s.skip)} onClick={next}><Icon name="skip" />Skip</button><button {...stylex.props(s.more)} aria-label="More"><Icon name="more" /></button></div>
    </div>
    <div {...stylex.props(s.right)}>
      <div {...stylex.props(s.photo)} />
      <div {...stylex.props(s.facts)}>{p.facts.map(f => <span key={f.value} {...stylex.props(s.fact)}><span {...stylex.props(s.factIc)}><Icon name={f.icon} /></span>{f.value}</span>)}</div>
      <Sec title="History" empty={!p.history.length}>{p.history.map(h => <div key={h.when + h.note} {...stylex.props(s.line)}><span {...stylex.props(s.lineMain)}><span {...stylex.props(s.amber)}>{h.what}</span> {h.note}</span><span {...stylex.props(s.lineDim)}>{h.when}</span><span /></div>)}</Sec>
      <Sec title="Sales" empty={!p.sales.length}>{p.sales.map(x => <div key={x.when} {...stylex.props(s.line)}><span {...stylex.props(s.lineMain)}>Bought</span><span {...stylex.props(s.lineDim)}>{x.when}</span><span {...stylex.props(s.price)}>{x.price}</span></div>)}</Sec>
      <Sec title="Their street" empty={!p.street.length}>{p.street.map(x => <div key={x.address} {...stylex.props(s.line)}><span {...stylex.props(s.lineMain)}>{x.address}</span><span {...stylex.props(s.lineDim)}>{x.when}</span><span {...stylex.props(s.price)}>{x.price}</span></div>)}</Sec>
    </div>
  </div>;
}
