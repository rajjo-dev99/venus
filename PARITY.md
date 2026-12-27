# Parity checklist

Reference: TI-Nspire CX Premium Teacher Software. Venus is an independent program with its own name, look and code.

Evidence: **Seen** = visible in the supplied screenshots. **Documented** = in the maker's published guide, eGuide or specifications. **Asked** = requested by the owner.

Status: **verified** = the check was run in the app and passed. **partial** = built, but part of it is untested or missing; the note says which. **blocked** = cannot be built with what is publicly known. **not built** = left out.

Test IDs: `W C G E S D N P K R` are in `tests/app.test.py`, `H A S T Q C B R Z` in `tests/teacher.test.py`, the calculator's own checks (home, menus, Scratchpad, programs, Python) in `tests/calculator.test.py`, scripts, simulations, pictures and lessons (`L M I E`) in `tests/pages.test.py`, every catalogue function in `tests/reference.test.js`, `V X R` for data collection in `tests/science.test.py`, the maths checks in `tests/engine.test.js`, and stand-in devices in `tests/devices.test.js`.

## Frame and handheld
| Feature | Evidence | Priority | Check | Status |
|---|---|---|---|---|
| Content, Class, Documents, Review, Portfolio workspaces | Seen | core | All five open (H2, R1) | verified |
| Toolbar, toolbox panel, page tabs, status bar, document tabs | Seen | core | W18, H1 | verified |
| Emulated handheld: keypad and side screen | Seen | core | Keys type, calculate and add pages (H3 to H7) | verified |
| Keypad, side screen, both-together and handheld-only layouts | Seen | important | H8, R2; on a phone the calculator fills the window (F1) | verified |
| Home screen: Scratchpad, New, Browse, Recent, Current, Settings, application icons | Documented | core | H1 to H5 of calculator.test.py | verified |
| Numbered and lettered cascading menus from the menu and doc keys | Documented | core | Every item acts or gives a reason (M1); every Calculator command types something (M2) | verified |
| Scratchpad Calculate and Graph, own variables, save to document, clear | Documented | core | S1 to S7, Z3 | verified |
| Status bar: coloured page tabs, name, angle, battery of this device, close | Seen | core | D7, P1; battery only where the browser reports it | verified |
| Catalogue with six tabs, symbols, units, templates, public libraries | Documented | core | C14, C15, M3 to M6, B16, B17 | verified |
| Page sorter, group, ungroup, custom split, page copy | Documented | important | P1 to P9 | verified |
| ctrl shortcuts, shift, caps lock, off and on | Documented | important | C16, C17, Z4; every key on four applications without a fault (Z6) | verified |
| Touchpad moves a pointer on graphs and drawings | Documented | important | G9; holding with ctrl and click not tested | partial |
| Document settings: digits, Fix, exponent, angle, complex, mode, algebra, base | Documented | core | D1 to D8 | verified |
| Vector format, unit system, change language, pointer speed, tap to click | Documented | minor | | not built |
| Menu order of Geometry, Spreadsheet, Statistics, Notes | Assumed | minor | Arranged from memory of the calculator; numbers may differ from yours. Extra items sit after the usual ones | partial |
| Handheld and computer page preview | Documented | important | Both used by the two app suites | verified |
| Undo, redo, problems, split pages | Documented | core | W2 to W9 | verified |
| Press-to-Test, operating system updates | Documented | minor | Belong to the calculator itself | not built |
| Instrument colours by default, plus seven other schemes; dark, light and outline keypad | Asked | important | K1 to K10 of colour.test.py, with text contrast of at least 4.5 to 1 | verified |

## Pages
| Feature | Evidence | Priority | Check | Status |
|---|---|---|---|---|
| Calculator with exact algebra and calculus | Documented | core | 256 maths checks, C1 to C16 | verified |
| Algebra switched off | Documented | important | A1 | verified |
| Graphs: function, relation, polar, parametric, analysis, table, sliders | Documented | core | G1 to G19 | verified |
| 3D graphs | Documented | important | A2 checks that a surface is added; look checked by eye | partial |
| Geometry | Documented | core | E1 to E10; not every one of the 30+ tools | partial |
| Lists & Spreadsheet | Documented | core | S1 to S14 of app.test.py | verified |
| Data & Statistics | Documented | core | D1 to D5 | verified |
| Notes with live maths boxes | Documented | core | N1 to N4 | verified |
| Question pages, 12 types | Documented | core | Q1, C2 cover choice, expression and text; others by eye | partial |
| TI-Basic: editor, check and store, functions, programs, Disp, DispAt, Request, Text, getKey, Wait, drawing commands | Documented | core | B1 to B18 | verified |
| Python: editor, shell, math, random, ti_plotlib, ti_draw, ti_system, time, cmath | Documented | core | Y1 to Y9. Runs on Skulpt, not the calculator's MicroPython, so rare features can differ. ti_image only makes pictures; it cannot load them from the document | partial |
| ti_hub, ti_rover, Send and Get to a hub | Documented | minor | Need equipment attached to a calculator; Venus says so | blocked |
| Lua scripts: drawing, menus, timers, mouse and keys, text boxes, pictures, variables | Documented | core | L1 to L9 of pages.test.py; every script page in nine public documents and a four-simulation classroom document ran. Runs on Fengari changed to act as Lua 5.1 | verified |
| Lua physics library, Bluetooth and sensor libraries | Documented | minor | Not built. A script that asks for them stops with a message | not built |
| Drawing maths inside a script's text box | Documented | minor | Shown as plain text | partial |
| 84 ready-made simulations, own designs | Asked | core | M1: every one played, every slider moved end to end, resized. M2 to M4 check numbers against theory for three; the other formulas were not checked one by one | partial |
| Change a simulation's sliders without code, search the list | Added | important | M7 to M9 | verified |
| Pictures in notes, questions, scripts and behind graphs | Asked | core | I1 to I5 | verified |
| Several items side by side on a page | Asked | important | I3 | verified |
| 16 science lessons, Grades 7 to 10, as .tns | Asked | core | E1 to E6; every page looked at. Unit names follow the CDC textbooks; learning-outcome codes were not checked | verified |
| Widgets | Documented | minor | Adds the first page of another document; not tested | partial |
| Sequence and differential-equation graphs, animated path plot, geometry drawn on a graph | Documented | important | | not built |
| PublishView | Documented in older guides | minor | Absent from the current 6.4 eGuide | not built |

## .tns documents
| Feature | Evidence | Priority | Check | Status |
|---|---|---|---|---|
| Open | Asked | core | 138 of 138 real public documents opened | verified |
| Save without edits | Asked | core | 138 of 138 came back identical | verified |
| Edit, save, reopen in Venus | Asked | core | T1 to T3 | verified |
| Edited file opens in the maker's software or on a calculator | Asked | core | Needs that software or a calculator; **not tested** | partial |
| Programs and functions in a document's variables | Documented | important | Written and read back the same in Venus (B18); not tried in the maker's software | partial |
| Saving new Python pages, scripts, and pictures in notes and scripts | Asked | core | I6; built from the layout of real documents, **not tried** on a calculator or in the maker's software | partial |
| Saving new TI-Basic program pages, Geometry edits, 3D graphs, non-function plots, collected data, pictures in questions and behind graphs | Asked | important | Not stored; Venus lists what was left out (T1, I7) | partial |
| Password-protected documents | | minor | Refused on purpose | not built |
| Damaged files | | important | Refused with a reason (T4) | verified |

## Devices
No real device has been connected to Venus. "Stand-in" means a program that answers as the published protocol says.

| Feature | Evidence | Priority | Check | Status |
|---|---|---|---|---|
| Calculator by USB: list, get, send, delete files, screen picture | Asked | core | Stand-in only (54 checks) | partial |
| Vernier Go Direct by Bluetooth or USB, using Vernier's library | Asked | core | Stand-in only | partial |
| Vernier Go!Link, Go!Temp, Go!Motion by USB | Asked | core | Stand-in only | partial |
| Lab Cradle readings | Asked | core | No public description of its protocol was found. Venus can identify it and save a report | blocked |
| CBR 2, EasyTemp, EasyLink | Documented | important | No public protocol was used | not built |
| Arduino serial, microphone, phone motion | Added | important | Microphone with a fake input (P4); others untested | partial |

## Data collection and experiments
Checked with Venus's own practice sensors, which make up readings from equations. That tests the page, not real hardware.

| Feature | Evidence | Priority | Check | Status |
|---|---|---|---|---|
| Meter, Graph and Table views | Documented | core | V8, V12 of science.test.py | verified |
| Steady rate, kept readings with a typed value, numbered readings | Documented | core | X1 to X4, V18 | verified |
| Average each kept reading | Documented | important | Setting is stored (X6); averaging itself not checked | partial |
| Start a run when a level is passed | Documented | important | V16 | verified |
| Zero and reverse a sensor | Documented | core | V4 | verified |
| Reading, slope and tangent at a point; statistics and area of a part; fits to a part | Documented | core | V6 to V9 | verified |
| Strike out and restore readings | Documented | important | V10 to V13 | verified |
| Draw a prediction, replay, notes on the graph, several runs together | Documented | important | V5, V14, V15, V17 | verified |
| One measurement against another | Documented | important | X3, voltage and current | verified |
| Twelve ready-made experiments | Asked | core | X1 to X7: opened, collected or typed, and fits compared with known values. Not carried out with equipment | verified |
| Allowed USB sensors reconnect when plugged in | Documented | important | Needs a sensor; **not tested** | partial |
| Photogate timing, drop counting | Documented | important | Need those sensors to build and test against | not built |
| Calculated columns, live readings in other pages | Documented | minor | Send to lists instead | not built |

## Class and content
| Feature | Evidence | Priority | Check | Status |
|---|---|---|---|---|
| Class list, returned files, automatic and hand marking | Documented | core | C1 to C3 of teacher.test.py | verified |
| Student copy without answers | Documented | core | Q1 | verified |
| Review and Portfolio | Documented | core | C2, C4 | verified |
| Lesson bundles | Documented | important | Zip format (B1); adding files through the screen untested | partial |
| Screens of the class, sending to several calculators | Documented | important | Built for USB; needs calculators | partial |
| Wireless classroom network, live quick polls | Documented | important | Needs the maker's access point and private protocol | blocked |
| Page capture | Documented | important | A3 | verified |
| Printing | Documented | minor | Not tested | partial |

## Storage
| Feature | Evidence | Priority | Check | Status |
|---|---|---|---|---|
| Work kept in this device's browser database | Asked | core | Survives reload and sudden close (S1 to S3 of teacher.test.py) | verified |
| Work also written to a folder you choose | Asked | important | Needs a person to answer the browser's prompt; **not tested** | partial |
| Phone and tablet layout | Added | core | No overflow (R1) | verified |

Tested in Chrome only. Safari and Firefox have not been tried.

## Known gaps
- TI's private symbols in notes, such as the hand sign after “Grab” in some lessons, show as a blank or a box. Their drawings are not public.
- Short-text answers keep only the first accepted answer in a `.tns`.
