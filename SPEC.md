# Specification

Plain HTML, CSS and JavaScript. No build step, no server.

## Screens
Header, workspace tabs (Content, Class, Documents, Review, Portfolio), toolbar, toolbox panel (handheld keypad, document tools, page sorter, utilities, content explorer), page area with page tabs and a handheld bezel, status bar. Below 760 px the panel moves to the bottom.

## Files
| File | Job |
|---|---|
| `js/engine-*.js`, `js/worker.js` | Parser, exact algebra, functions; run off the main thread |
| `js/mathedit.js` | Typeset results and template entry |
| `js/core.js` | Documents, storage, undo, calculation queue, dialogs |
| `js/files.js` | Opening and saving, zip, bundles, chosen folder |
| `js/tns.js`, `js/tnsdoc.js` | `.tns` container, and page conversion both ways |
| `js/devices/` | Sensors and calculator links |
| `js/apps/*.js` | One file for each kind of page |
| `js/devices/practice.js` | Practice sensors, always labelled |
| `js/experiments.js` | The twelve experiments |
| `js/handheld.js` | Keypad, side screen, layouts |
| `js/content.js`, `js/classes.js`, `js/present.js` | Content; Class, Review, Portfolio; capture and printing |
| `js/main.js` | Frame, menus, start-up |

### Added for the calculator
- `js/os.js`: the calculator's own screens as a stack of layers (Home, menus, catalogue, documents, sorter, dialogs). The top layer gets every key first.
- `js/apps/program.js`: TI-Basic editor, drawing area, and the console a running program talks to. `js/apps/python.js`: Python editor, shell and `ti_` modules on `vendor/skulpt`.
- `js/apps/lua.js`: script pages on `vendor/fengari/lua51.js`, a build of Fengari changed to act as Lua 5.1 (`tools/` has the patch and build steps).
- `js/sims.js`, `sims-physics.js`, `sims-more.js`: the simulations. `KIT` in `sims.js` is the part each script shares.
- `js/insert.js`: pictures, question kinds, placing. `js/lessons.js`: the lesson list; `js/lessons-list.js` is written by `tools/lessons/build.py`.
- `js/engine-more.js`, `js/engine-program.js`: further functions, units, and the program interpreter. Programs run in the worker and message the page for input and output.
- A page may offer `cmd(name)`, `point(key)`, `setup()` and `context()` to answer ctrl shortcuts, the touchpad, its settings and the context menu.

## Data
`document { v, id, name, settings, problems[], at, tns? }`, `problem { vars, pages[] }`, `page { layout, panes[] }`, `pane { app, state, src? }`. `src` holds a page's original `.tns` XML, written back unchanged if the page was not edited.

Storage is an IndexedDB database `venus`, version 1, with stores `kv`, `files` and `bundles`. `localStorage` key `venus:waiting` holds writes that were pending when the page closed. On first start, the database `luna` from the earlier name is copied in and left in place. Files end in `.venus` (JSON); `.luna` and `.ganit` also open; each is checked when opened.

## Adding a page type
Add an object to `Venus.apps` with `name`, `icon`, `hint`, `init()` and `mount(host, state, api)`, which returns `{ focus, destroy, resize, settings, vars, menu }`. Call `Venus.commit()` after each change.

## Look
Dark ochre for the frame, pale cloud for the panels, a white page, sulphur gold for the accent, and violet for the ctrl layer. Light is "Day side", dark is "Night side". The touchpad and logo are NASA's Mariner 10 photograph. The disc by the angle unit shows the phases of Venus: a large crescent on the first page, a smaller full disc on the last. Colours are variables at the top of `css/app.css`, with one `[data-scheme]` block for each calmer scheme. Text pairs are checked at 4.5 to 1 or better by `tests/colour.test.py`.
