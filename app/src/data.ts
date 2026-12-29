// Demo people for the rebuild concept: the same made up people as the current demo (no real data, nothing is saved).
export type Deal = {
  id: number; name: string; role: 'Seller' | 'Buyer' | 'Buying and selling' | 'Investor' | 'Past client' | 'Other'; address: string; suburb: string; phone: string;
  stage: 'appraisal' | 'listed' | 'sold'; status: string; spoke: string; note?: string; noteAt?: string;
  booked?: string; late?: boolean; estimate?: string; ourPrice?: string; gap?: string; gapBad?: boolean; rivals?: string; decideBy?: string;
  next: string; nextWhen?: string; group: 'Overdue' | 'Today' | 'Next 7 days' | 'Later' | 'No date';
  onMarket?: string; lastSpoke?: string; lastSpokeLate?: boolean; soldOn?: string;
  timeframe?: string; motivation?: string; theirPrice?: string; wants?: string; followUp?: string;
};

export const DEALS: Deal[] = [
  { id: 103, name: 'Helen Marsh', role: 'Seller', address: '22 Demo Cres', suburb: 'Bulli', phone: '0491 574 632', stage: 'appraisal', status: 'Appraisal booked',
    spoke: 'Spoke 1 week ago', note: 'Wants a figure before Christmas.', noteAt: '2 Dec', booked: 'Wed 9 Dec, 5:15pm', late: true, next: 'Add the result', group: 'Overdue' },
  { id: 104, name: 'Rita Cole', role: 'Seller', address: '3 Sample Ln', suburb: 'Woonona', phone: '0491 575 254', stage: 'appraisal', status: 'Appraisal booked',
    spoke: 'Spoke yesterday', note: 'Downsizing after the kids moved out.', noteAt: '10 Dec', booked: 'Sun 13 Dec, 10:00am', estimate: '$1.15m', next: 'Appraisal', nextWhen: 'Sun 13 Dec, 10am', group: 'Next 7 days',
    timeframe: '3 to 6 months', motivation: 'Downsizing' },
  { id: 101, name: 'Graham Hughes', role: 'Seller', address: '14 Moore St', suburb: 'Austinmer', phone: '0491 573 087', stage: 'appraisal', status: 'Appraisal done',
    spoke: 'Spoke today', note: 'Wants a price before deciding on an auction.', noteAt: '11 Dec', ourPrice: '$1.2m to $1.3m', gap: '+$150k (12%)', gapBad: true, rivals: 'Ray White, McGrath', decideBy: '20 Dec',
    next: 'Deciding by', nextWhen: '20 Dec', group: 'Later', theirPrice: '$1.45m' },
  { id: 102, name: 'Wendy Park', role: 'Seller', address: '7 Surfers Pde', suburb: 'Thirroul', phone: '0491 574 118', stage: 'listed', status: 'Listed',
    spoke: 'Spoke 6 days ago', onMarket: '12 days', lastSpoke: '6 days ago', next: 'Weekly update', nextWhen: 'Tomorrow', group: 'Next 7 days' },
  { id: 105, name: 'Ken Adams', role: 'Seller', address: '18 Example Pl', suburb: 'Austinmer', phone: '0491 570 737', stage: 'listed', status: 'Listed',
    spoke: 'Spoke 9 days ago', onMarket: '30 days', lastSpoke: '9 days ago', lastSpokeLate: true, next: 'Weekly update', nextWhen: '2 days late', group: 'Overdue' },
  { id: 106, name: 'Joan Webb', role: 'Seller', address: '40 Demo St', suburb: 'Thirroul', phone: '0491 576 398', stage: 'sold', status: 'Sold',
    spoke: 'Spoke 5 days ago', note: 'Sold above the reserve.', noteAt: '6 Dec', soldOn: '6 Dec', onMarket: '35 days', next: 'Sold', nextWhen: '6 Dec', group: 'Later' },
];

// Leads (12 Dec): the current demo's people, plus enough made up ones to stress test a real sized list.
export type Note = { id?: number; at: string; iso?: string; body: string; files?: import('./notefiles').NoteFile[] };
export type Lead = {
  id: number; name: string; role: 'Seller' | 'Buyer' | 'Buying and selling' | 'Investor' | 'Past client' | 'Other'; address: string; suburb: string; phone: string;
  about: string; next: string; when?: string; group: 'Overdue' | 'Today' | 'Next 7 days' | 'Later' | 'With other agents' | 'No date'; with?: string;
  noteAt?: string; noteIso?: string; note?: string; spoke: string; spokeAt?: string; tags?: string[]; photo?: string; temperature?: string; buy?: import('./ui/parts').Buy; status?: string; stage?: string; home?: boolean; send?: number; notes?: Note[]; sortKey?: string; followUp?: string; timeframe?: string; motivation?: string; theirPrice?: string; wants?: string;
};
const BASE: Lead[] = [
  { id: 1, name: 'Grace Holloway', role: 'Seller', address: '9 Cliff Pde', suburb: 'Thirroul', phone: '0491 572 101', about: 'Consolidating assets, moving in with her partner in Sydney', next: 'Book appraisal', when: '3 days late', group: 'Overdue',
    noteAt: '10 Sept', note: 'Has two properties. Selling the one in Thirroul first, tenanted until March.', spoke: 'Spoke 3 months ago', followUp: 'Wed 9 Dec', timeframe: 'Now', motivation: 'Consolidating' },
  { id: 2, name: 'Owen Fraser', role: 'Seller', address: '46 Example Rd', suburb: 'Thirroul', phone: '0491 572 455', about: 'Wants to downsize', next: 'Confirm appraisal', when: '2 days late', group: 'Overdue',
    noteAt: '29 Nov', note: 'No answer, sent a text message.', spoke: 'Spoke 2 weeks ago', followUp: 'Thu 10 Dec', timeframe: '0 to 1 month', motivation: 'Downsizing' },
  { id: 3, name: 'Nina Patel', role: 'Seller', address: '5 Demo Ave', suburb: 'Austinmer', phone: '0491 572 983', about: 'Subdivided the block, selling with the DA approved', tags: ['Subdivide'], next: 'Follow up', when: '1 day late', group: 'Overdue',
    noteAt: '22 Nov', note: 'The block is being subdivided and she is looking for a builder.', spoke: 'Spoke 3 weeks ago', followUp: 'Fri 11 Dec', timeframe: '1 to 3 months', motivation: 'Has subdivided the block' },
  { id: 4, name: 'Sam Carter', role: 'Buying and selling', address: '12 Example St', suburb: 'Fairy Meadow', phone: '0491 571 266', about: '$1.2m to $1.5m, 3 bed, Balgownie, Tarrawanna', tags: ['Investor'], next: 'Call', when: '1 day late', group: 'Overdue',
    noteAt: '12 Dec', note: 'Wants 3 bed with double garage. Budget $1.5m.', spoke: 'Not spoken to yet', followUp: 'Thu 10 Dec', motivation: 'Upsizing', wants: '$1.2m to $1.5m',
    buy: { price: '$1.2m to $1.5m', beds: 3, baths: 2, cars: 2, type: 'House', land: 550, suburbs: ['Balgownie', 'Tarrawanna'], musts: ['Garage', 'Yard'] } },
  { id: 5, name: 'Pat Nguyen', role: 'Seller', address: '5 Sample Ave', suburb: 'Thirroul', phone: '0491 573 310', about: 'Partner keen to sell before winter', next: 'Confirm appraisal', when: 'Today', group: 'Today',
    noteAt: '9 Dec', note: 'Partner keen to sell before winter. Wants a price first.', spoke: 'Not spoken to yet', followUp: 'Today' },
  { id: 6, name: 'Alex Morgan', role: 'Buying and selling', address: '8 Demo Rd', suburb: 'Woonona', phone: '0491 574 020', about: 'Selling to buy closer to school', next: 'Send homes', when: 'Tue 15 Dec', group: 'Next 7 days',
    noteAt: '4 Dec', note: 'Two kids starting at Woonona East next year.', spoke: 'Spoke 1 week ago', followUp: 'Tue 15 Dec' },
  { id: 7, name: 'Jo Smith', role: 'Seller', address: '2 Hill St', suburb: 'Corrimal', phone: '0491 575 880', about: 'Thinking about selling next year', next: 'Check in', when: 'Feb 2027', group: 'Later',
    noteAt: '1 Dec', note: 'Not ready yet, call back in February.', spoke: 'Spoke 2 weeks ago', followUp: 'Mon 1 Feb' },
];
const FIRST = ['Mark', 'Leah', 'Tom', 'Priya', 'Dan', 'Ruth', 'Chris', 'Mei', 'Paul', 'Erin', 'Luke', 'Tess', 'Omar', 'Kate', 'Ben', 'Ivy'];
const LAST = ['Bennett', 'Coyle', 'Diaz', 'Ellis', 'Ford', 'Grant', 'Hale', 'Irwin', 'Joyce', 'Kerr', 'Lam', 'Moss'];
const SUB = ['Thirroul', 'Austinmer', 'Bulli', 'Woonona', 'Corrimal', 'Fairy Meadow'];
const extra: Lead[] = Array.from({ length: 34 }, (_, i) => {
  const g: Lead['group'] = i < 22 ? 'Overdue' : i < 24 ? 'Today' : i < 30 ? 'Next 7 days' : 'Later';
  const role: Lead['role'] = i % 5 === 0 ? 'Buyer' : i % 7 === 0 ? 'Buying and selling' : 'Seller';
  return { id: 100 + i, name: `${FIRST[i % FIRST.length]} ${LAST[(i * 5) % LAST.length]}`, role, address: `${(i * 7) % 90 + 1} Demo St`, suburb: SUB[i % SUB.length], phone: `0491 57${i % 10} ${100 + i}`,
    about: ['Retiring next year', 'Estate sale, three siblings', 'Wants a price first', 'Moving for work', 'Renovated, testing the market'][i % 5],
    next: ['Follow up', 'Call', 'Book appraisal', 'Send homes'][i % 4], when: g === 'Overdue' ? (i % 9 ? `${(i % 9) + 1} days late` : '1 day late') : g === 'Today' ? 'Today' : g === 'Next 7 days' ? `${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i % 5]} ${14 + (i % 5)} Dec` : 'Mar 2027',
    group: g, noteAt: `${(i % 27) + 1} Nov`, note: ['No answer, left a message.', 'Keen, waiting on the bank.', 'Asked for recent sales nearby.', 'Will decide after Christmas.'][i % 4], spoke: 'Spoke 2 weeks ago' };
});
// each made up lead's last note as a real note with an id, so the demo shows the same note buttons as real leads
export const DEAL_LEADS: Lead[] = DEALS.map(d => ({ id: 500 + d.id, name: d.name, role: d.role, address: d.address, suburb: d.suburb, phone: d.phone, about: '', next: d.next, when: d.nextWhen, group: d.group,
  spoke: d.spoke, spokeAt: spokeDay(d.spoke), status: d.status, stage: ({ 'Appraisal booked': 'Appraisal Booked', 'Appraisal done': 'Appraisal', Listed: 'Listed', Sold: 'Sold' } as Record<string, string>)[d.status] || 'Lead', timeframe: d.timeframe, motivation: d.motivation, theirPrice: d.theirPrice, notes: d.note ? [{ id: d.id * 100, at: d.noteAt || '', body: d.note }] : [] }));
// "Spoke 3 months ago" as a day, so the demo's dates and colours work the way real ones do
function spokeDay(s: string) { const m = s.match(/(\d+) (day|week|month)/), n = /today/.test(s) ? 0 : /yesterday/.test(s) ? 1 : m ? +m[1] * ({ day: 1, week: 7, month: 30.4 } as Record<string, number>)[m[2]] : NaN; return isNaN(n) ? undefined : new Date(Date.now() - n * 864e5).toISOString().slice(0, 10); }
export const LEADS: Lead[] = [...BASE, ...extra].map(l => ({ ...l, spokeAt: spokeDay(l.spoke), notes: l.notes ?? (l.note ? [{ id: l.id * 100, at: l.noteAt || '', body: l.note }] : []) }));
