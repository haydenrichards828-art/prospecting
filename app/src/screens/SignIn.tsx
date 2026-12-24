// Sign in (index.html renderLogin, login): one password. The first time, choose one of at least 10 characters.
import { toBox } from '../ui/missed';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Logo } from '../ui/parts';
import { send } from '../live';

export const needsSignIn = () => { const q = new URLSearchParams(location.search); let tok = ''; try { tok = localStorage.getItem('dp_token') || ''; } catch { /* private */ }
  return !tok && !q.has('demo') && location.hash !== '#demo'; };

export function SignIn() {
  const [has, setHas] = useState(true), [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { send('has_password', {}).then(r => setHas(!!r.has)).catch(() => {}); }, []);
  const go = async (e: React.FormEvent) => { e.preventDefault(); if (!pw) { toBox('Password'); return setErr('Enter your password'); } if (!has && pw2 !== pw) { toBox('Confirm password'); return setErr("Passwords don't match"); }
    setBusy(true); try { const r = await send('login', { password: pw }); localStorage.setItem('dp_token', r.token); location.reload(); } catch (x) { setBusy(false); setErr((x as Error).message); toBox('Password'); } };
  const demo = () => { const u = new URL(location.href); u.searchParams.set('demo', '1'); location.href = u.toString(); };
  return <div {...stylex.props(s.wrap)}><form {...stylex.props(s.box)} onSubmit={go}>
    <div {...stylex.props(s.brand)}><Logo px={26} />Prospect</div>
    <input {...stylex.props(s.in)} type="text" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete={has ? 'current-password' : 'new-password'} autoFocus placeholder={has ? 'Password' : 'New password, 10 or more characters'} aria-label="Password" value={pw} onChange={e => { setErr(''); setPw(e.target.value); }} />
    {!has && <input {...stylex.props(s.in)} type="text" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="new-password" placeholder="Confirm password" aria-label="Confirm password" value={pw2} onChange={e => { setErr(''); setPw2(e.target.value); }} />}
    {err && <div {...stylex.props(s.err)} role="alert"><Icon name="warn" />{err}</div>}
    <button {...stylex.props(s.btn)} disabled={busy}>{has ? 'Sign in' : 'Set password'}</button>
    <button type="button" {...stylex.props(s.link)} onClick={demo}>Preview with sample data</button></form></div>;
}
const s = stylex.create({
  wrap: { position: 'fixed', top: 0, left: 0, right: 0, height: { default: '100%', '@media (max-width: 700px)': 'var(--app, 100dvh)' }, display: 'grid', placeItems: 'center', backgroundColor: color.bg, padding: space.s5 },
  box: { width: '100%', maxWidth: '380px', display: 'flex', flexDirection: 'column', gap: '2px', padding: { default: space.s6, '@media (max-width: 700px)': 0 }, backgroundColor: { default: color.side, '@media (max-width: 700px)': 'transparent' } },
  brand: { display: 'flex', alignItems: 'center', gap: space.s3, fontSize: size.xl, fontWeight: 600, marginBottom: space.s5, color: color.text1 },
  logo: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', backgroundColor: color.accent, color: color.onColour },
  in: { height: '48px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', WebkitTextSecurity: 'disc' },
  err: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '40px', paddingInline: space.s4, backgroundColor: color.bad, color: color.onColour, fontSize: size.sm, fontWeight: 600 },
  btn: { height: '48px', borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.md, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  link: { marginTop: space.s4, alignSelf: 'center', paddingInline: 0, height: { default: null, '@media (max-width: 700px)': '44px' }, borderWidth: 0, backgroundColor: 'transparent', color: color.text3, fontSize: size.sm, cursor: 'pointer', fontFamily: 'inherit' },
});
