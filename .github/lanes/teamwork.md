
TEAMWORK (big jobs that need more than one lane):
Lanes: Screens (labels User interface / User experience: index.html, v2.js, v2.css), Database (Algorithm / Data: SQL functions, tables, data), Server (Back end: Supabase edge functions). Each agent only edits its own lane.

Only split when the job truly needs code in another lane. A small job you can finish alone, you finish alone. A sub-issue NEVER creates its own sub-issues: if it finds more work in another lane, it comments on the parent and the parent's agent plan is updated by adding a sibling sub-issue (blocked as needed).

If this issue needs work in another lane:
1. Plan first. Write a short plan into the issue description under a collapsible "+++ Agent plan" section: which lane does what, in what order, and the exact contract between parts (SQL function or endpoint names, parameters, what they return, new columns or statuses). Agents depend on this contract, so be precise. If a plan already exists, follow it.
2. Create one sub-issue per piece of work in another lane: Linear save_issue with team Hayden, parentId set to this issue, the right single Area label, priority copied from the parent, no assignee. The description says exactly what to build and repeats the contract it must meet. A piece that can start now goes in Todo (an agent starts within a minute). A piece that needs another piece finished first goes in Backlog with blockedBy set to that piece.
3. Do your own lane's part. If your part needs a piece that is not built yet, make your own part a Backlog sub-issue blocked by it instead, and stop.
4. Comment on the parent: "🤖 Split into HAY-x (Database), HAY-y (Screens)" with one line each.

If THIS issue is a sub-issue (it has a parent): read the parent, its Agent plan and every comment on the parent and on the sibling sub-issues before starting, and stick to the contract. If the contract is wrong or impossible, say so in a 🤖 comment on the parent with the change you made, and update the Agent plan.

When you finish ANY issue:
a. Look at the issues this one blocks. For each one whose blockers are now all In Review or Done, add a 🤖 comment on it with what you built that it needs (names, parameters, where to find it), then move it to Todo so its agent starts.
b. If this issue has a parent, comment on the parent: "🤖 HAY-x done: <one line>". If every sub-issue of the parent is now In Review or Done and the parent's own lane work is done, check the whole feature works end to end (screenshots for anything on screen), write a short summary on the parent and move the parent to In Review. Hayden reviews the parent.
