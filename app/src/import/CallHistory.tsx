// Call history from the Mac (16 Dec 2026). An iPhone's call log copies to a Mac signed in to the same Apple ID (with
// "Calls on Other Devices" on). A small helper on the Mac sends new calls to Prospect every 5 minutes (supabase/functions/
// calllog). Prospect matches each number to a lead or a home on the list; a real conversation with a lead (20 seconds or
// more) moves their "Spoke" date forward. Numbers Prospect doesn't know are listed so they can be added in one tap.
import * as stylex from '@stylexjs/stylex';
import { B, Bit, Foot } from '../next/pop';
import { useEffect, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet } from '../ui/parts';
import { isDemo, send, toast, type Raw } from '../live';
import { fmtPh as spacedPhone } from '../phone';

const FN = { fn: 'calllog' }, PER = 6;
const URL0 = 'https://hywtghpfhhvbygunokca.supabase.co/functions/v1/calllog';
// the whole setup as one paste into Terminal on her Mac: the helper, a timer that runs it every 5 minutes, and a first run
function setup(key: string) {
  const sh = [
    '#!/bin/zsh',
    `KEY='${key}'`,
    'DB="$HOME/Library/Application Support/CallHistoryDB/CallHistory.storedata"',
    'S="$HOME/.prospect/last"; L=$(cat "$S" 2>/dev/null || echo 0)',
    'Q="select ZADDRESS a, ZDATE d, ZDURATION s, ZORIGINATED o, ZANSWERED n from ZCALLRECORD where ZDATE > $L order by ZDATE limit 500"',
    'J=$(/usr/bin/sqlite3 -readonly -json "$DB" "$Q" 2>&1) || { echo "Prospect: can\'t read the call log. Give Full Disk Access to Terminal and /bin/zsh. ($J)"; exit 1; }',
    '[ -z "$J" ] && { echo "Prospect: no new calls"; exit 0; }',
    'M=$(/usr/bin/sqlite3 -readonly "$DB" "select max(d) from ($Q)")',
    `R=$(/usr/bin/curl -s -m 30 -X POST -H 'content-type: application/json' -H "x-device-key: $KEY" --data-binary "{\\"calls\\":$J}" ${URL0})`,
    'if echo "$R" | grep -q \'"ok":true\'; then echo "$M" > "$S"; echo "Prospect: sent $R"; else echo "Prospect: not sent $R"; fi',
  ].join('\n');
  const plist = `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>Label</key><string>au.prospect.calls</string><key>ProgramArguments</key><array><string>/bin/zsh</string><string>${'$'}{HOME}/.prospect/calls.sh</string></array><key>StartInterval</key><integer>300</integer><key>RunAtLoad</key><true/></dict></plist>`;
  return [
    'mkdir -p ~/.prospect ~/Library/LaunchAgents',
    `cat > ~/.prospect/calls.sh <<'PROSPECT'\n${sh}\nPROSPECT`,
    'chmod +x ~/.prospect/calls.sh',
    `cat > ~/Library/LaunchAgents/au.prospect.calls.plist <<PROSPECT\n${plist.replace('${HOME}', '$HOME')}\nPROSPECT`,
    'launchctl unload ~/Library/LaunchAgents/au.prospect.calls.plist 2>/dev/null; launchctl load ~/Library/LaunchAgents/au.prospect.calls.plist',
    '~/.prospect/calls.sh',
  ].join('\n');
}
const ago = (iso: string | null) => { if (!iso) return 'never'; const m = Math.round((Date.now() - +new Date(iso)) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : `${Math.round(m / 1440)} days ago`; };
const when = (iso: string) => new Date(iso).toLocaleString('en-AU', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Sydney' });
const long = (s: number, ans: boolean | null) => ans === false || s === 0 ? 'Missed' : s < 60 ? `${s}s` : `${Math.round(s / 60)} min`;

export function useCallHistory() {
  const [st, setSt] = useState<{ connected: boolean; last_seen: string | null } | null>(null);
  useEffect(() => { if (isDemo()) { setSt({ connected: false, last_seen: null }); return; } send('status', {}, FN).then(setSt).catch(() => {}); }, []);
  return st; }

export function CallHistorySheet({ onClose }: { onClose: () => void }) {
  const st = useCallHistory(), [key, setKey] = useState(''), [calls, setCalls] = useState<Raw[] | null>(null), [pg, setPg] = useState(0), [added, setAdded] = useState<Set<string>>(new Set());
  useEffect(() => { if (st?.connected && !isDemo()) send('recent', { days: 7 }, FN).then(r => setCalls(r.calls || [])).catch(e => toast((e as Error).message)); }, [st?.connected]);
  async function connect() { if (isDemo()) return toast('Not in the demo'); try { const r = await send('key', {}, FN); setKey(r.key); } catch (e) { toast((e as Error).message); } }
  async function copy() { try { await navigator.clipboard.writeText(setup(key)); toast('Copied. Paste it into Terminal on her Mac'); } catch { toast("Couldn't copy"); } }
  async function add(c: Raw) { try { await send('add_person', { name: '', phone: c.phone }); setAdded(a => new Set(a).add(c.phone)); toast('Added as a lead'); } catch (e) { toast((e as Error).message); } }

  if (key || !st?.connected) return <Sheet title="Call history" onClose={onClose}>
    {!key ? <B k="row" {...stylex.props(s.big)} onClick={connect}><Icon name="phone" /><span>Connect her Mac</span></B> : <>
      <Bit as="ol" c="np-ul" {...stylex.props(s.steps)}>
        <li>On her iPhone: Settings, Apps, Phone, Calls on Other Devices, turn on her Mac.</li>
        <li>On her Mac: System Settings, Privacy and Security, Full Disk Access, add Terminal and /bin/zsh.</li>
        <li>Open Terminal on her Mac, paste, press Return.</li></Bit>
      <B k="row" {...stylex.props(s.big, s.blue)} onClick={copy}><Icon name="copy" /><span>Copy setup for her Mac</span></B></>}
  </Sheet>;
  const list = calls || [], pages = Math.max(1, Math.ceil(list.length / PER)), page = list.slice(pg * PER, pg * PER + PER);
  return <Sheet title="Call history" onClose={onClose}>
    <Bit c="np-n" {...stylex.props(s.sub)}>Her Mac last sent {ago(st.last_seen)}</Bit>
    <div {...stylex.props(s.list)}>{calls === null ? <div {...stylex.props(s.row)} /> : !list.length ? <div {...stylex.props(s.row)}>No calls in the last week</div> : page.map(c => {
      const [owner, home] = String(c.home || '|').split('|'), who = c.lead_name || owner || '', known = !!(c.lead_id || c.property_id);
      return <div key={c.at + c.phone} {...stylex.props(s.row)}>
        <span {...stylex.props(s.ic, c.direction === 'in' && s.icIn)}><Icon name={c.direction === 'in' ? 'down' : 'phone'} px={14} /></span>
        <span {...stylex.props(s.words)}><b>{who || spacedPhone(c.phone)}</b><span {...stylex.props(s.sub)}>{[known && who ? spacedPhone(c.phone) : '', home, when(c.at), long(c.seconds, c.answered)].filter(Boolean).join('  ·  ')}</span></span>
        {!known && (added.has(c.phone) ? <span {...stylex.props(s.sub)}>Added</span> : <B k="no" {...stylex.props(s.add)} onClick={() => add(c)}>Add</B>)}</div>; })}</div>
    <Foot {...stylex.props(s.foot)}>
      <B k="no" {...stylex.props(s.nav)} disabled={pg === 0} aria-label="Previous" onClick={() => setPg(p => p - 1)}><Icon name="left" /></B>
      <span {...stylex.props(s.sub)}>{pg + 1} / {pages}</span>
      <B k="no" {...stylex.props(s.nav)} disabled={pg >= pages - 1} aria-label="Next" onClick={() => setPg(p => p + 1)}><Icon name="right" /></B>
      <B k="no" {...stylex.props(s.ghost)} onClick={connect}>New setup</B></Foot>
  </Sheet>;
}

const s = stylex.create({
  big: { display: 'flex', alignItems: 'center', gap: space.s3, height: '48px', paddingInline: space.s4, backgroundColor: color.raised, color: color.text1, borderWidth: 0, fontSize: size.md, fontWeight: 600, cursor: 'pointer' },
  blue: { backgroundColor: color.accent, color: color.onColour, marginTop: space.s3 },
  steps: { margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: space.s2, color: color.text2, fontSize: size.sm, lineHeight: 1.4 },
  list: { display: 'flex', flexDirection: 'column', gap: '2px', marginTop: space.s3 },
  row: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '52px', paddingInline: space.s3, backgroundColor: color.surface, color: color.text2, fontSize: size.sm },
  ic: { width: '24px', height: '24px', flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.lead, color: color.onColour },
  icIn: { backgroundColor: color.win },
  words: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flex: '1 1 auto', color: color.text1 },
  sub: { color: color.text3, fontSize: size.xs, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  add: { height: '32px', paddingInline: space.s3, backgroundColor: color.raised, color: color.text1, borderWidth: 0, fontWeight: 600, cursor: 'pointer' },
  foot: { display: 'flex', alignItems: 'center', gap: space.s2, marginTop: space.s3 },
  nav: { width: '40px', height: '40px', display: 'grid', placeItems: 'center', backgroundColor: color.raised, color: color.text1, borderWidth: 0, cursor: 'pointer', ':disabled': { opacity: 0.4, cursor: 'default' } },
  ghost: { marginLeft: 'auto', height: '40px', paddingInline: space.s3, backgroundColor: color.raised, color: color.text2, borderWidth: 0, cursor: 'pointer' },
});
