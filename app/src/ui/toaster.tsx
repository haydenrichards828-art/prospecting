// The short messages at the bottom ("Moved to Listings", with Undo). 24 Dec, as Linear does them: each slides up its own
// height, up to three stack so an earlier Undo isn't lost under a later message, the clock stops while you point at them,
// and you can push one away. Base UI does the behaviour (and reads them out to a screen reader); the look and the timing
// are .toast in base.css. Anywhere in the app: toast('words', { label: 'Undo', run }) from live.ts.
import { Toast } from '@base-ui/react/toast';
import { onToast, type Act } from '../live';

const box = Toast.createToastManager(); let n = 0;
onToast((m: string, a?: Act) => { const id = a ? 'a' + ++n : 'm' + m;   // the same words again just stay up longer
  if (a) a.close = () => box.close(id);
  box.add({ id, title: m, timeout: a ? 6000 : 3000, actionProps: a && { children: a.label, onClick: () => { a.run(); box.close(id); } } }); });
const List = () => <>{Toast.useToastManager().toasts.map(t => <Toast.Root key={t.id} toast={t} swipeDirection={['down', 'left', 'right']} data-sheet="toast" className={'toast' + (t.actionProps ? ' toast-act' : '')}>
  <Toast.Title render={<span />} />{t.actionProps && <Toast.Action />}</Toast.Root>)}</>;
export const Toaster = () => <Toast.Provider toastManager={box} limit={3}><Toast.Portal><Toast.Viewport className="toasts"><List /></Toast.Viewport></Toast.Portal></Toast.Provider>;
