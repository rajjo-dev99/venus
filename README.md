# Venus

A maths and science workspace for teachers: calculator with algebra, graphs, geometry, spreadsheet, statistics, notes, questions, data collection, an emulated handheld, and class marking. It opens and edits `.tns` documents.

## Run it
Put this folder on any https web host. GitHub Pages works as it is, with no build step. To run it on your own computer, start a small web server in this folder:

    python3 -m http.server 8123

then open `http://localhost:8123`. Opening `index.html` straight from disk works for maths, but not for devices.

## Where your work is kept
In the browser's own database on the device you are using. Nothing is sent anywhere. Clearing the browser's site data deletes it, so also choose a folder (Edit > Storage on this device) or save files you care about.

## Connecting devices
Use Chrome or Edge on a computer, over https or localhost. iPhone, iPad, Safari and Firefox do not let web pages reach USB or Bluetooth devices.

- **Calculator:** plug it in by USB, close other calculator software, then Content > Connect a calculator. On Windows the calculator may need the WinUSB driver. On Linux it may need a udev rule. The app shows the steps.
- **Vernier Go Direct:** Bluetooth or USB, from a Data Collection page.
- **Go!Link, Go!Temp, Go!Motion:** USB, from a Data Collection page.
- **Lab Cradle:** Venus can identify it and save a report. It cannot read its sensors, because the protocol is not public.

None of this has been tried with real devices yet. Try it on files you have copies of.

## Experiments
Insert > Science experiment lists twelve, in physics, chemistry and biology. Each adds instructions with safety notes, a Data Collection page that is already set up, and a question. The pendulum needs only a stopwatch and ruler, and the sound experiment only a microphone.

Without equipment, choose a practice sensor. Its readings are made up from equations and are marked "Practice" on the graph, in the run's name and in the CSV file. They are not measurements.

## The calculator
The handheld in the Documents workspace is a working calculator. Use its keys, or your keyboard.

- **on** opens Home. **ctrl on** turns the calculator off.
- The key with a small calculator on it opens the Scratchpad; press it again for its graph, and esc to leave.
- **menu** opens the numbered menu of the page, **doc** the document menu, and the book key the catalogue. Type the number or letter to choose.
- **ctrl** then a letter works as on the calculator: I adds a page, R runs, B checks and stores, G shows the entry line, T the table.
- On your keyboard, F10 is the menu key and Esc is esc. F12 or **on** stops a running program.
- Programs: doc > Insert > Program Editor or Python. Handheld Only (above the keypad) shows the calculator alone, and on a phone it fills the window.

Python runs on Skulpt inside the browser. It is not the calculator's own Python, so test a program on a calculator before you rely on it in class.

## Adding things to a document
Insert has Image, Question, Python and Simulation at the top. They go on a new page, or beside what is already there if you choose Insert > Place new items > On this page. You can also paste or drop a picture into Notes. Tap a picture to resize, describe or delete it.

**Simulations:** 84 ready-made ones in physics, chemistry, biology and mathematics. They are Venus's own designs, written in Lua. In the page menu, Script > Change Sliders sets starting values and limits; Edit Script opens the code.

**Lessons:** File > Lessons, Grades 7-10 has 16 science lessons on units of Nepal's CDC textbooks. Open makes an editable copy. The same files are in `lessons/`. To rebuild them, edit `tools/lessons/spec.js` and run `tools/lessons/build.py`. Photo credits are on the last page of each lesson and in `tools/lessons/photos/credits.json`.

## Colours
View > Colour scheme: Instrument (the default), Venus, Sage, Lake, Lavender, Rose, Stone and Night lamp. Each has a light and a dark version, except Night lamp, which is always dark. The choice is kept on the device.

## .tns documents
Parts you don't change are written back exactly as they were. Edited Geometry pages, 3D graphs, non-function plots, collected data, and pictures in questions or behind graphs cannot be stored in `.tns`; Venus tells you when it leaves something out. Keep the original until you have opened the edited copy in your calculator or its software. Password-protected documents are refused.

## Tests
    node tests/engine.test.js
    node tests/reference.test.js
    node tests/devices.test.js         # stand-in devices, not real ones
    python3 -m http.server 8123        # in another terminal, for the six below
    python3 tests/app.test.py
    python3 tests/teacher.test.py
    python3 tests/science.test.py
    python3 tests/colour.test.py
    python3 tests/calculator.test.py
    python3 tests/pages.test.py

The last six need Playwright and Chrome. `PARITY.md` lists what is verified, partial, blocked and left out.

## Licences
- `js/devices/nspire.js` is **GPL-3.0-or-later**, because it builds on libnspire and tilibs. If you distribute Venus with it, GPL terms apply. Delete the file and its line in `index.html` to leave calculator links out; everything else keeps working.
- `vendor/godirect.js` and the knowledge in `js/devices/golink.js` come from Vernier's open projects (BSD-3-Clause).
- Algebrite (MIT). Skulpt (MIT, with parts under the PSF licence; see `vendor/skulpt/LICENSE.txt`). Instrument Sans and STIX Two Text (SIL Open Font Licence).
- `img/venus.jpg` and `img/icon.png`: "Venus From Mariner 10", NASA/JPL-Caltech, public domain (https://science.nasa.gov/image-detail/venus-mariner-10-pia23791-fig2-2/), cropped and resized.
- The `.tns` format follows public notes by nspire-driver and TnsTools (MIT) and Hackspire.

Get legal advice before selling Venus: the `.tns` reader includes a format key that other developers describe as a grey area, and "Venus" is already used for other software, including at least one classroom product and registered US trademarks.

This program was called Luna until December 2026. Files ending in `.luna` still open, and work saved in the browser under that name is copied over on first start.

Venus is independent. It is not made by, or connected with, Texas Instruments or Vernier.
