# Architecture decision records

One short file per decision that is architectural: wide impact, global effect, or hard to change later. Examples: how state is stored, the API's shape, what runs where (server, browser, offline), security and abuse limits, data that is deleted or kept, dependencies on a hosting plan.

**UI and design decisions never go here**, however wide their effect: the table's look, layout, colours, controls and copy are logged in [ui-decisions/](../ui-decisions/README.md). Other decisions that aren't architectural stay in their own docs too: Modo Fiesta's in [party-mode.md](../party-mode.md) §9, and game rules in the reglamentos.

## How to add one

- Copy [template.md](template.md) to `YYYY-MM-DD-short-title.md`, with today's date. The first 21 records have a number instead, and keep it: code cites them (`docs/adr/0018`). Don't take a new number: two branches working at once would take the same one.
- Write it in the pull request that makes the decision. There is no list to add it to: the file names are the index (`ls docs/adr`), and each record says its status at the top (`grep -m1 Status docs/adr/*.md`).
- Never rewrite an accepted record. When a decision changes, write a new one and mark the old one `Superseded by [its title](its-file.md)`.
