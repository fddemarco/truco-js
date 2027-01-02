# Textures are static images

Pull request: #82

Textures are static images: a seamless tile from `pnpm gen-cards`, laid at a fixed size (never `cover` on a box that grows with its content) and on a layer of its own where the content over it changes (`.table-panel::before`), so a click repaints the text and not the wood. No noise filters in a page (Party mode's smoke is a mask image), and the CSS only names images that exist. `cover` rescaled and redrew the grain whenever an option made the menu workshop (truco's formats: 96–204 ms of drawing a click before, 33–56 ms after)
