# G850 Transfer Web — send and receive BASIC and machine code in the browser

[日本語](README.md)

A web app that sends and receives BASIC, machine code and sources between a PC and a SHARP pocket computer (PC-G850 series, PC-E200 / E220, PC-G815 series). It is a TypeScript port of the Windows app [G850Transfer](https://github.com/litchi-gh/pc-g850_tools/tree/main/Transfer), with the same steps and checks. Connect the 11-pin SIO to the PC with a USB serial cable.

**Site: <https://g850web.github.io/transfer/>**

The "Next" box tells you what to do next, and the steps on the left show what to do on the machine and on the PC, for the model and settings you chose.

## Not yet tried on a real machine

This web version has not been tried over the 11-pin port of a real machine. What has been checked:

| Checked | How |
|---|---|
| Converting BASIC and sources (UTF-8, Shift JIS, the machine's codes), Intel HEX, BIN, assembling (with `INCLUDE`), sending line by line, checking what comes, the step texts | Unit tests (`tests/core.test.ts`, ported from the Windows app's tests) |
| The bytes written when sending BASIC and machine code, receiving and saving BASIC and machine code, English | A page test in Chrome (`tests/e2e_test.py`, with a test port in place of the serial port) |

The transfers themselves were checked with the Windows app ([G850Transfer README](https://github.com/litchi-gh/pc-g850_tools/tree/main/Transfer), Japanese).

## What you need

- The pocket computer and a USB serial cable for its 11-pin port
- Chrome or Edge on a PC (for Web Serial; Firefox, Safari and phone browsers cannot be used)

## What it does

| Task | On the PC |
|---|---|
| Send BASIC | Converts a `.bas` (UTF-8 or Shift JIS) to the machine's codes and sends it line by line, with the end-of-file code last |
| Send machine code | Sends a `.asm` (assembled), Intel HEX (`.ihx`, `.hex`) or BIN (give the address) to the monitor's `R` |
| Send a source | Sends the lines of a `.asm`, `.c` or `.txt` for the machine's assembler or C |
| Receive BASIC | Downloads it as `.bas` (UTF-8) or as the `.txt` that came |
| Receive machine code | Checks the Intel HEX of the monitor's `W` and downloads BIN and Intel HEX (e.g. `W_0100-0109.bin`) |

## How to use

1. Open the site and make the model and the settings the same as TEXT → `Sio` → `Format` on the machine ([Defaults] gives 1200 bps, 8 bits, CR LF).
2. Press [Connect] and choose the cable's port in the browser's list.
3. Choose the task and the file (you can also drop it on the page), and do what the "Next" box and the steps say.

Choose the files a source `INCLUDE`s together with it. `g850.inc`, `e200.inc` and `g815.inc` are built in.

## Differences from the Windows app

| | Windows app | Web app |
|---|---|---|
| Flow control | RS/CS, Xon/Xoff, none | RS/CS, none (Web Serial has no Xon/Xoff) |
| Saving what came | You choose where | A download |
| Settings | `%APPDATA%\G850Transfer\settings.json` | In the browser (localStorage) |
| `INCLUDE`d files | Read from the source's folder | Chosen together with the source |

Neither the files you choose nor what you receive leave your browser and PC.

## Building

Needs Node.js 20 or later.

```sh
npm install
npm run build    # makes docs/app.js
npm run check    # type check
npm test         # unit tests
uv run --no-project --with playwright python tests/e2e_test.py   # page test in Chrome (after build)
```

`src/asm/` is a copy of the assembler of the [PC-G850 dev tools VS Code extension](https://github.com/litchi-gh/pc-g850_tools/tree/main/VSCodeExtensions/pc-g850-devtools); fix it there and copy it again. `docs/` is served as it is by GitHub Pages.

## License

[MIT](LICENSE)

The font of the page, DotGothic16 (`docs/fonts/`), is under the SIL Open Font License 1.1 ([docs/fonts/OFL.txt](docs/fonts/OFL.txt)).
