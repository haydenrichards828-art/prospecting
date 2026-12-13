-- Starter templates (13 Dec): the audit's agency workflows plus the campaign jobs Hayden named (open homes, photos,
-- signs). needs_doc: the step can only be done once a file is on it. due_days: due that many days after it becomes ready.
update public.workflow_templates set sort = 10, steps = '[
  {"id":"a","name":"Book the photographer","who":"Associate","waits":[],"due_days":2},
  {"id":"b","name":"Send the vendor the styling list","who":"Agent","waits":[],"due_days":2},
  {"id":"c","name":"Photo day","who":"Agent","waits":["a","b"]},
  {"id":"d","name":"Floor plan drawn","who":"Associate","waits":["c"],"needs_doc":true,"due_days":3},
  {"id":"e","name":"Vendor approves the photos","who":"Agent","waits":["c"],"due_days":2},
  {"id":"f","name":"Upload to the portals","who":"Associate","waits":["d","e"],"due_days":1}]' where key = 'photos';
update public.workflow_templates set sort = 20, steps = '[
  {"id":"a","name":"Order the signboard","who":"Associate","waits":[],"due_days":1},
  {"id":"b","name":"Vendor approves the board proof","who":"Agent","waits":["a"],"needs_doc":true,"due_days":2},
  {"id":"c","name":"Board installed","who":"Associate","waits":["b"],"due_days":5},
  {"id":"d","name":"Sold sticker on the board","who":"Associate","waits":["c"]}]' where key = 'signboard';
update public.workflow_templates set sort = 30, steps = '[
  {"id":"a","name":"Agree the open home time with the vendor","who":"Agent","waits":[],"due_days":1},
  {"id":"b","name":"List the time on the portals","who":"Associate","waits":["a"],"due_days":1},
  {"id":"c","name":"Print brochures and the sign in sheet","who":"Associate","waits":["a"]},
  {"id":"d","name":"Put out the A frame signs","who":"Associate","waits":["a"]},
  {"id":"e","name":"Run the open home","who":"Agent","waits":["b","c","d"]},
  {"id":"f","name":"Follow up everyone who came","who":"Agent","waits":["e"],"due_days":1},
  {"id":"g","name":"Send the vendor feedback","who":"Agent","waits":["e"],"due_days":1}]' where key = 'openhome';
update public.workflow_templates set sort = 90 where key = 'task';
insert into public.workflow_templates (key, name, icon, sort, steps) values
('listing', 'New listing to campaign live', 'star', 1, '[
  {"id":"a","name":"Agency agreement signed","who":"Agent","waits":[],"needs_doc":true},
  {"id":"b","name":"Request the contract from the solicitor","who":"Associate","waits":["a"],"due_days":1},
  {"id":"c","name":"Book photos and floor plan","who":"Associate","waits":["a"],"due_days":2},
  {"id":"d","name":"Order the signboard","who":"Associate","waits":["a"],"due_days":2},
  {"id":"e","name":"Contract of sale on file","who":"Associate","waits":["b"],"needs_doc":true,"note":"NSW: the contract must be ready before the home is advertised"},
  {"id":"f","name":"Write the ad copy","who":"Agent","waits":["c"],"due_days":2},
  {"id":"g","name":"Vendor approves the ad and price","who":"Agent","waits":["f"],"due_days":2},
  {"id":"h","name":"Campaign live on the portals","who":"Associate","waits":["e","g","d"],"due_days":1},
  {"id":"i","name":"Email the buyer database","who":"Agent","waits":["h"],"due_days":1},
  {"id":"j","name":"Book the first open home","who":"Agent","waits":["h"],"due_days":2}]'),
('appraisal', 'Appraisal follow up', 'appr', 2, '[
  {"id":"a","name":"Pull RP Data sales and owner history","who":"Associate","waits":[],"due_days":1},
  {"id":"b","name":"Prepare the appraisal pack","who":"Associate","waits":[],"needs_doc":true,"due_days":1},
  {"id":"c","name":"Appraisal","who":"Agent","waits":["a","b"]},
  {"id":"d","name":"Send the price opinion","who":"Agent","waits":["c"],"needs_doc":true,"due_days":2},
  {"id":"e","name":"Follow up call","who":"Agent","waits":["d"],"due_days":5}]'),
('offer', 'Under offer to exchange', 'trend', 3, '[
  {"id":"a","name":"Get both solicitors'' details","who":"Associate","waits":[],"due_days":1},
  {"id":"b","name":"Record the offer","who":"Agent","waits":[],"due_days":1},
  {"id":"c","name":"Contract out to the buyer","who":"Associate","waits":["a","b"],"due_days":1},
  {"id":"d","name":"Deposit and exchange","who":"Agent","waits":["c"],"needs_doc":true},
  {"id":"e","name":"Send signed copies to both sides","who":"Associate","waits":["d"],"due_days":2,"note":"NSW: within 2 business days of exchange"},
  {"id":"f","name":"Tell the other buyers","who":"Agent","waits":["d"],"due_days":1}]'),
('settle', 'Exchange to settlement', 'key', 4, '[
  {"id":"a","name":"Cooling off ends","who":"Agent","waits":[],"note":"Usually 5 working days"},
  {"id":"b","name":"Sold sticker on the board","who":"Associate","waits":["a"],"due_days":2},
  {"id":"c","name":"Portals updated to sold","who":"Associate","waits":["a"],"due_days":1},
  {"id":"d","name":"Book the pre settlement inspection","who":"Agent","waits":["a"]},
  {"id":"e","name":"Settlement and keys","who":"Agent","waits":["b","c","d"],"needs_doc":true},
  {"id":"f","name":"Thank you and review request","who":"Agent","waits":["e"],"due_days":3}]')
on conflict (key) do nothing;
