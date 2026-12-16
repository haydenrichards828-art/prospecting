// The iD4me add on's matching rules (tools/id4me-addon/check.js), on made up people shaped like real cases. Run: node tools/id4me_rules_test.js
const src = require('fs').readFileSync('tools/id4me-addon/check.js', 'utf8');
const rules = src.split('// ---- the rules ----')[1].split('// ---- results file ----')[0];
const decide = new Function(rules + '; return decide;')();
const R = (name, addr, mobile, collected, extra = {}) => ({ name, addr, mobile, landline: '', email: '', collected, ...extra });
const cases = [
  ['Same', { id: 1, rank: 1, address: '6/69 Sample Parade', suburb: 'Testville', owner: 'Alan Example', phone: '0400000001', contact_as_of: '2021-04-12' },
    [R('Alan Example', 'Unit 6 69 Sample Parade\nTestville NSW 2518', '0400 000 001', '30 Jun 2021')]],
  ['New number', { id: 2, rank: 18, address: '4/10 Demo Road', suburb: 'Sampleton', owner: 'Joe Demo', phone: '0400000002', owner_email: 'pat@example.com', email: 'pat@example.com', contact_as_of: '2020-01-01', last_sale_date: '2020-08-21' },
    [R('Pat Other', 'Unit 4 10 Demo Road\nSampleton NSW 2518', '0400 000 003', '30 Jun 2021', { email: 'pat@example.com' })]],
  ['New number', { id: 3, rank: 25, address: '33 Mock Circuit', suburb: 'Faketown', owner: 'Nora Fake', phone: '0240000004', contact_as_of: '2017-01-01' },
    [R('Nora Fake', '33 Mock Circuit,\nFaketown NSW 2516', '0400 000 005', '29 Mar 2018')]],
  ['Different person', { id: 4, rank: 2, address: '2/10 Model Street', suburb: 'Dummy Flat', owner: 'Tom Placeholder', phone: '0400000006', contact_as_of: '2019-12-04', last_sale_date: '2011-08-30' },
    [R('Chris Newcomer', 'Unit 2 10 Model Street\nDummy Flat NSW 2519', '0400 000 007 / Last called 25 Feb 2026', '07 Oct 2022')]],
  ['Keep Prospect', { id: 5, rank: 8, address: '51 Trial Street', suburb: 'Faketown', owner: 'Emma Buyer', phone: '0400000008', contact_as_of: '2025-08-28', last_sale_date: '2024-03-05' },
    [R('Evan Older', '51 Trial Street,\nFaketown NSW 2516', '0400 000 009', '18 Feb 2019')]],
  ['Not found', { id: 6, rank: 9, address: '79 Example Street', suburb: 'Mockford', owner: 'X', phone: '1' },
    [R('Dan Nobody', '79B Example Street\nMOCKFORD NSW 2517', '', '', { landline: '02 4000 0010' })]],
  ['Same', { id: 7, rank: 5, address: '19 Pretend Street', suburb: 'Faketown', owner: 'Mr & Ms. Lisa Sampleton', phone: '0400000011', phone2: '0400000012' },
    [R('Lisa Married', '19 Pretend Street,\nFaketown NSW 2516', '0400 000 011 / Last called 25 Feb 2026', '10 Jan 2020')]],
  ['New number', { id: 8, rank: 35, address: '21 Fiction Avenue', suburb: 'Imaginary Vale', owner: 'Peter & Rosa Testcase', phone: '0400000013', contact_as_of: '2019-12-04' },
    [R('Rosa Testcase', '21 Fiction Avenue,\nImaginary Vale NSW 2517', '0400 000 014 / Last called 25 Feb 2026', '13 Apr 2022')]],
];
let bad = 0; for (const [want, item, found] of cases) { const v = decide(item, found).verdict; const ok = v === want; if (!ok) bad++; console.log((ok ? 'ok   ' : 'X    ') + item.address + ': ' + v + (ok ? '' : ' (wanted ' + want + ')')); }
process.exit(bad ? 1 : 0);
