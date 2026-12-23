# UI decision log

The decisions behind the UI: the table's look, layout, colours and controls, the setup pages and the in-game dialogs. The rules they produced are in the [table design guide](../table-design.md). Read both before changing the UI.

Architectural decisions don't go here: they get a record in [adr/](../adr/README.md).

## How to add one

When a pull request makes a UI decision, or breaks a rule of the design guide on purpose, add a file here in that pull request: `YYYY-MM-DD-short-slug.md`, with the decision as its title and a paragraph on what was decided, what it replaces and why.

One file per decision, and no list of them here: two branches adding a line to the same table is a merge conflict every time ([why](../adr/2026-12-23-one-file-per-entry.md)). The file names are the index, oldest first: `ls docs/ui-decisions`, or `grep -ril <word> docs/ui-decisions`.
