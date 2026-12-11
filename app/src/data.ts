// Demo people for the rebuild concept: the same made up people as the current demo (no real data, nothing is saved).
export type Deal = {
  id: number; name: string; role: 'Seller' | 'Buyer' | 'Buying and selling'; address: string; suburb: string; phone: string;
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
