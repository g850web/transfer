// Port of pc-g850_tools/Transfer/src/G850Transfer.Gui/MainForm.cs (2026-12-22): the same steps, checks and messages,
// with Web Serial for the COM port and the browser's file pickers and downloads for the files.
import { L } from "./l10n";
import { formatHex, hex2, hex4, HexReceiver, HexTransfer } from "./core/intelHex";
import { isAsmFile, isBin, MachineImage, machineFromFile, parseAddress } from "./core/machineCode";
import { isSend, next as nextLine, Operation, OPERATIONS, Phase, Range, settingNotes, steps } from "./core/guide";
import { FlowControl, LineEnd, Parity, PocketModel, send, SioLink, SioSettings, TextCollector } from "./core/sio";
import { basicToMachine, BasicResult, decode, fromMachine, isCFile, Reading, readingName, READINGS, SourceResult, sourceToMachine } from "./core/text";
import { latin1, SerialLink, serialSupported } from "./serial";
import { $, applyLanguage, ask, beep, download, initLanguage, logLine, minSec, n0, notice, onDrop, renderSteps, showStatus } from "./ui";

/** A transfer with no data for this long is ended (BREAK on the machine, or the cable came off). */
const SILENCE = 8000;
const SETTINGS = "g850-transfer-settings", LANGUAGE = "g850-transfer-language";
const LINE_ENDS: LineEnd[] = ["CR", "LF", "CRLF"], PARITIES: Parity[] = ["none", "even", "odd"], FLOWS: FlowControl[] = ["rtscts", "none"];

const modelBox = $<HTMLSelectElement>("model"), baudBox = $<HTMLSelectElement>("baud"), dataBitsBox = $<HTMLSelectElement>("dataBits"), stopBitsBox = $<HTMLSelectElement>("stopBits");
const parityBox = $<HTMLSelectElement>("parity"), lineEndBox = $<HTMLSelectElement>("lineEnd"), flowBox = $<HTMLSelectElement>("flow");
const defaults = $<HTMLButtonElement>("defaults"), connect = $<HTMLButtonElement>("connect"), ops = $("ops");
const pick = $<HTMLButtonElement>("pick"), fileInput = $<HTMLInputElement>("fileInput"), fileName = $("fileName");
const address = $<HTMLInputElement>("address"), readingBox = $<HTMLSelectElement>("reading"), rangeStart = $<HTMLInputElement>("rangeStart"), rangeEnd = $<HTMLInputElement>("rangeEnd");
const sendButton = $<HTMLButtonElement>("send"), receiveButton = $<HTMLButtonElement>("receive"), saveButton = $<HTMLButtonElement>("save"), clearButton = $<HTMLButtonElement>("clear");
const next = $("next"), guide = $("guide"), content = $("content"), contentTitle = $("contentTitle");
const progress = $<HTMLProgressElement>("progress"), progressText = $("progressText"), logBox = $<HTMLTextAreaElement>("log");

let link: SerialLink | undefined;
/** The test hook's port (?test): keeps what is written. */
let testLink: SioLink | undefined;
let loading = false, sending = false, sent = false, waiting = false, cancelled = false;
let lastData = 0, ignoredBytes = 0, reads = 0;
// What is to be sent.
let basic: BasicResult | undefined, source: SourceResult | undefined, image: MachineImage | undefined, fileProblem: string | undefined;
// What came.
const hex = new HexReceiver();
let text = new TextCollector(0x1a);
let hexResult: HexTransfer | undefined, textResult = false, resultLine: (() => string) | undefined;  // a function, so it follows the language

/** A file the user picked: a handle (read again before sending, as the Windows app reads the path again) or a File. */
interface Picked { name: string; handle?: FileSystemFileHandle; file?: File }
let picked: Picked[] = [];

const log = (line: string) => logLine(logBox, line);
const model = (): PocketModel => PocketModel.ALL[modelBox.selectedIndex] ?? PocketModel.G850;
const op = (): Operation => OPERATIONS[Math.max(0, [...ops.querySelectorAll("input")].findIndex(r => r.checked))];
const connected = (): boolean => link !== undefined || testLink !== undefined;
const sioLink = (): SioLink | undefined => testLink ?? (link ? { paced: true, write: d => link!.write(d) } : undefined);
const reading = (): Reading => READINGS[Math.max(0, readingBox.selectedIndex)];

function settings(): SioSettings {
  return new SioSettings(+baudBox.value || 1200, dataBitsBox.selectedIndex === 0 ? 7 : 8, stopBitsBox.selectedIndex === 1 ? 2 : 1,
    PARITIES[Math.max(0, parityBox.selectedIndex)], LINE_ENDS[Math.max(0, lineEndBox.selectedIndex)], 0x1a, FLOWS[Math.max(0, flowBox.selectedIndex)]);
}

function setSettings(s: SioSettings): void {
  loading = true;
  fillBauds(s.baud);
  dataBitsBox.selectedIndex = s.dataBits === 7 ? 0 : 1;
  stopBitsBox.selectedIndex = s.stopBits === 2 ? 1 : 0;
  parityBox.selectedIndex = PARITIES.indexOf(s.parity);
  lineEndBox.selectedIndex = LINE_ENDS.indexOf(s.lineEnd);
  // Only the PC-G850 series has a flow item; the others always wait for CTS, so the PC uses RTS/CTS with them.
  flowBox.selectedIndex = model().hasFlowSetting ? FLOWS.indexOf(s.flow) : 0;
  loading = false;
  settingsChanged();
}

/** The speeds the model's Format offers; the one asked for, or the nearest below it. */
function fillBauds(wanted: number): void {
  const bauds = model().bauds;
  baudBox.replaceChildren(...bauds.map(b => new Option(String(b))));
  baudBox.value = String(Math.max(...bauds.filter(b => b <= wanted), bauds[0]));
}

function fillLists(): void {
  const [m, f, r] = [modelBox.selectedIndex, flowBox.selectedIndex, readingBox.selectedIndex];
  modelBox.replaceChildren(...PocketModel.ALL.map(x => new Option(x.name)));
  flowBox.replaceChildren(...[L("RS/CS（RTS/CTS）", "RS/CS (RTS/CTS)"), L("なし", "none")].map(x => new Option(x)));
  readingBox.replaceChildren(...READINGS.map(x => new Option(readingName(x))));
  modelBox.selectedIndex = Math.max(0, m); flowBox.selectedIndex = Math.max(0, f); readingBox.selectedIndex = Math.max(0, r);
  const current = op();
  ops.replaceChildren();
  const names: Record<Operation, string> = {
    sendBasic: L("BASIC を送る", "Send BASIC"), sendMachineCode: L("機械語を送る（R）", "Send machine code (R)"), sendSource: L("ソースを送る（アセンブラ・C）", "Send a source (asm, C)"),
    receiveBasic: L("BASIC を受け取る", "Receive BASIC"), receiveMachineCode: L("機械語を受け取る（W）", "Receive machine code (W)"),
  };
  for (const o of OPERATIONS) {
    const input = Object.assign(document.createElement("input"), { type: "radio", name: "op", id: "op-" + o, checked: o === current });
    const label = Object.assign(document.createElement("label"), { htmlFor: input.id });
    label.append(Object.assign(document.createElement("b"), { textContent: names[o] }));
    input.onchange = () => { if (input.checked) operationChanged(); };
    ops.append(input, label);
  }
}

// ---- settings ----
interface AppSettings { model?: number; baud?: number; dataBits?: number; stopBits?: number; parity?: number; lineEnd?: number; flow?: number; op?: string; address?: string; rangeStart?: string; rangeEnd?: string }

function loadSettings(): void {
  let s: AppSettings | undefined;
  try { s = JSON.parse(localStorage.getItem(SETTINGS) ?? "null") ?? undefined; } catch { /* start afresh */ }
  loading = true;
  modelBox.selectedIndex = s?.model === 1 ? 1 : 0;
  const o = OPERATIONS.includes(s?.op as Operation) ? s!.op as Operation : "sendBasic";
  (ops.querySelector(`#op-${o}`) as HTMLInputElement).checked = true;
  address.value = s?.address ?? "0100";
  rangeStart.value = s?.rangeStart ?? "0100";
  rangeEnd.value = s?.rangeEnd ?? "01FF";
  loading = false;
  const d = model().defaults;
  setSettings(!s ? d : new SioSettings(s.baud ?? d.baud, s.dataBits === 7 ? 7 : 8, s.stopBits === 2 ? 2 : 1, PARITIES[s.parity ?? 0] ?? "none",
    LINE_ENDS[s.lineEnd ?? 2] ?? "CRLF", 0x1a, FLOWS[s.flow ?? 0] ?? "rtscts"));
  operationChanged();
}

function saveSettings(): void {
  if (loading) return;
  const s = settings();
  localStorage.setItem(SETTINGS, JSON.stringify({ model: modelBox.selectedIndex, baud: s.baud, dataBits: s.dataBits, stopBits: s.stopBits, parity: PARITIES.indexOf(s.parity),
    lineEnd: LINE_ENDS.indexOf(s.lineEnd), flow: FLOWS.indexOf(s.flow), op: op(), address: address.value.trim(), rangeStart: rangeStart.value.trim(), rangeEnd: rangeEnd.value.trim() } satisfies AppSettings));
}

// ---- changes ----
function modelChanged(): void {
  if (loading) return;
  const s = settings();
  setSettings(s);   // the speeds the model offers
  if (!model().bauds.includes(s.baud)) log(L(`${model().shortName} の Format は ${model().bauds.at(-1)} bps までなので、速さを ${settings().baud} bps にしました`, `The Format of ${model().shortName} goes up to ${model().bauds.at(-1)} bps, so the speed is now ${settings().baud} bps`));
}

function settingsChanged(): void {
  if (loading) return;
  saveSettings();
  // The line end is part of what is sent: make it again.
  if (isSend(op())) void readFile(true);
  else updateAll();
}

function operationChanged(): void {
  if (loading) return;
  const send = isSend(op());
  $("fileRow").hidden = !send;
  $("rangeRow").hidden = op() !== "receiveMachineCode";
  // clearResult first: a W cut off halfway ends there as a failure, which waits again.
  clearResult();
  sent = false; waiting = false;
  saveSettings();
  if (send) void readFile(true);
  else { content.textContent = ""; updateAll(); }
}

// ---- files ----
const extension = (name: string) => (/\.[^.]*$/.exec(name)?.[0] ?? "").toLowerCase();

/** The file to send among those picked: the first of the kinds the operation sends; the others are for INCLUDE and INCBIN. */
function mainFile(): Picked | undefined {
  const rank = (p: Picked): number => {
    const e = extension(p.name);
    switch (op()) {
      case "sendBasic": return e === ".bas" ? 0 : e === ".txt" ? 1 : 2;
      case "sendSource": return e === ".asm" || e === ".c" ? 0 : e === ".txt" ? 1 : 2;
      default: return isAsmFile(p.name) ? 0 : e === ".hex" || e === ".ihx" ? 1 : e === ".inc" || e === ".h" ? 3 : 2;
    }
  };
  return [...picked].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))[0];
}

async function bytesOf(p: Picked): Promise<Uint8Array> {
  const file = p.handle ? await p.handle.getFile() : p.file!;
  return new Uint8Array(await file.arrayBuffer());
}

function setPicked(list: Picked[]): void {
  if (sending) return;   // what is being sent stays on show (a drop is not blocked as the button is)
  picked = list;
  loading = true; readingBox.selectedIndex = 0; loading = false;   // a new file starts from Auto
  void readFile();
}

async function chooseFiles(): Promise<void> {
  const showOpen = (window as unknown as { showOpenFilePicker?: (o: object) => Promise<FileSystemFileHandle[]> }).showOpenFilePicker;
  if (!showOpen) { fileInput.click(); return; }
  try { setPicked((await showOpen({ multiple: true, id: "transfer" })).map(h => ({ name: h.name, handle: h }))); }
  catch (e) { if ((e as DOMException).name !== "AbortError") log("× " + (e as Error).message); }
}

/** Reads the chosen file for the operation and shows what will be sent. */
async function readFile(quiet = false): Promise<void> {
  if (loading) return;
  const mine = ++reads;
  basic = undefined; image = undefined; source = undefined; fileProblem = undefined; sent = false;
  const o = op(), main = mainFile();
  const others = picked.filter(p => p !== main);
  fileName.textContent = main ? main.name + (others.length ? L(`（ほかに ${others.map(p => p.name).join("、")}）`, ` (with ${others.map(p => p.name).join(", ")})`) : "") : "";
  $("readingField").hidden = !(o === "sendBasic" || o === "sendSource");
  if (!isSend(o)) { updateAll(); return; }
  if (!main) { content.textContent = ""; $("addressField").hidden = o !== "sendMachineCode"; updateAll(); return; }
  try {
    const bytes = await bytesOf(main);
    if (mine !== reads) return;   // a newer read has started
    const s = settings();
    const bin = o === "sendMachineCode" && isBin(main.name, bytes);
    $("addressField").hidden = !bin;
    const eof = L(`最後にファイルの終わりのコード ${hex2(s.endOfFile)}h を付けて送ります`, `The end-of-file code ${hex2(s.endOfFile)}h goes last`);
    if (o === "sendSource") {
      const d = decode(bytes, reading());
      const r = source = sourceToMachine(d.text, s.lineEndBytes, isCFile(main.name));
      content.textContent = [
        L(`${main.name}（${d.encoding}）→ 本体の文字で ${r.lines} 行、${n0(r.bytes.length)} バイト（${r.isC ? "C" : "アセンブラ"}）`, `${main.name} (${d.encoding}) → ${r.lines} lines, ${n0(r.bytes.length)} bytes in the machine's codes (${r.isC ? "C" : "assembler"})`),
        r.numbered ? L("行番号つき: 本体の Format は line number = yes で受けます", "With line numbers: the machine's Format takes it with line number = yes")
          : L("行番号なし: 本体の Format を line number = no にして受けます（本体が 10、20 … と付けます）", "No line numbers: set the machine's Format to line number = no (it numbers the lines 10, 20 …)"),
        eof, ...r.notes.map(n => "△ " + n), "", fromMachine(r.bytes, s.endOfFile).text].join("\n");
      if (!quiet) log(L(`${main.name} を読みました（${r.lines} 行、${r.numbered ? "行番号つき" : "行番号なし"}）`, `Read ${main.name} (${r.lines} lines, ${r.numbered ? "with line numbers" : "no line numbers"})`) + r.notes.map(n => L("。△ ", ". △ ") + n).join(""));
      if (r.lines === 0) fileProblem = L("送る行がありません", "There are no lines to send");
    } else if (o === "sendBasic") {
      const d = decode(bytes, reading());
      const r = basic = basicToMachine(d.text, s.lineEndBytes);
      content.textContent = [L(`${main.name}（${d.encoding}）→ 本体の文字で ${r.lines} 行、${n0(r.bytes.length)} バイト`, `${main.name} (${d.encoding}) → ${r.lines} lines, ${n0(r.bytes.length)} bytes in the machine's codes`),
        eof, ...r.notes.map(n => "△ " + n), "", fromMachine(r.bytes, s.endOfFile).text].join("\n");
      if (!quiet) log(L(`${main.name} を読みました（${r.lines} 行）`, `Read ${main.name} (${r.lines} lines)`) + r.notes.map(n => L("。△ ", ". △ ") + n).join(""));
      if (r.lines === 0) fileProblem = L("行番号の付いた行がありません", "There are no lines with a line number");
    } else {
      const at = bin ? parseAddress(address.value) : 0x100;
      if (at === undefined) throw new Error(L("置く番地は 16 進の 0000〜FFFF で書いてください", "Write the address in hex, 0000 to FFFF"));
      const files = new Map<string, Uint8Array>();
      for (const p of others) files.set(p.name, await bytesOf(p));
      if (mine !== reads) return;
      const m = image = machineFromFile(main.name, bytes, at, files);
      content.textContent = describe(m) + "\n\n" + m.monitorHex("\n");
      if (!quiet) log(L(`${m.origin} を読みました（${hex4(m.low)}h〜${hex4(m.high)}h、${m.size} バイト、実行 ${hex4(m.run)}h）`, `Read ${m.origin} (${hex4(m.low)}h-${hex4(m.high)}h, ${m.size} bytes, run ${hex4(m.run)}h)`));
    }
  } catch (e) {
    if (mine !== reads) return;
    fileProblem = (e as Error).message;
    content.textContent = L("読めません: ", "Cannot read it: ") + fileProblem;
    if (!quiet) log(`× ${main.name}: ${fileProblem}`);
  }
  updateAll();
}

function describe(m: MachineImage): string {
  return [
    m.origin,
    L(`番地 ${hex4(m.low)}h〜${hex4(m.high)}h、${m.size} バイト`, `Address ${hex4(m.low)}h-${hex4(m.high)}h, ${m.size} bytes`) + (m.blocks.length > 1 ? L(`（${m.blocks.length} か所）`, ` (${m.blocks.length} places)`) : ""),
    L(`機械語の領域: ${m.userCommand}（0100h〜${hex4(m.userEnd)}h）`, `Machine-code area: ${m.userCommand} (0100h-${hex4(m.userEnd)}h)`),
    L(`実行: ${m.runCommand}（BASIC では ${m.callCommand}）`, `Run: ${m.runCommand} (in BASIC ${m.callCommand})`) + (m.start === undefined ? L("　※ 開始番地がないので先頭の番地", "  * no start address, so the lowest") : ""),
    ...m.warnings().map(w => "△ " + w),
  ].join("\n");
}

const range = (): Range => {
  const a = parseAddress(rangeStart.value), b = parseAddress(rangeEnd.value);
  return a !== undefined && b !== undefined && a <= b ? { start: a, end: b } : undefined;
};
const rangeCommand = (): string => { const r = range(); return r ? `W${r.start.toString(16).toUpperCase()},${r.end.toString(16).toUpperCase()}` : L("W（先頭）,（終わり）", "W(start),(end)"); };

// ---- the port ----
async function toggleConnection(): Promise<void> {
  if (connected()) { await closeLink(); testLink = undefined; log(L("切断しました", "Disconnected")); updateAll(); return; }
  const s = settings();
  try {
    const l = await SerialLink.open({ baudRate: s.baud, dataBits: s.dataBits, stopBits: s.stopBits, parity: s.parity, flow: s.flow === "rtscts" ? "hardware" : "none" },
      received,
      message => { log(L(`ポートが使えなくなりました（${message}）。ケーブルを確かめて、もう一度［接続］してください`, `The port went away (${message}). Check the cable and connect again`)); link = undefined; updateAll(); });
    if (!l) return;
    link = l;
    log(L(`ポート ${l.name} を開きました（${s}）`, `Opened the port ${l.name} (${s})`));
  } catch (e) {
    await notice(L(`ポートを開けません。\n${(e as Error).message}`, `Cannot open the port.\n${(e as Error).message}`));
  }
  updateAll();
}

async function closeLink(): Promise<void> {
  const l = link; link = undefined;
  await l?.close();
}

/** Bytes from the pocket computer. */
function received(data: Uint8Array): void {
  lastData = Date.now();
  if (!waiting) {
    // Line ends and the end-of-file code the machine sends after a transfer are no data to warn about.
    if (data.every(b => b === 0x0d || b === 0x0a || b === 0x1a)) return;
    ignoredBytes += data.length;
    if (ignoredBytes === data.length) log(L("［受け取る］を押していないときにデータが来ました。受け取るには［受け取る］を押してから、本体でもう一度送ってください", "Data came while not receiving. Press [Receive], then send again from the machine"));
    return;
  }
  if (op() === "receiveBasic") {
    text.feed(data);
    if (!text.ended) { progressText.textContent = L(`受信中 ${n0(text.count)} バイト`, `receiving ${n0(text.count)} bytes`); content.textContent = fromMachine(text.data, text.endOfFile).text; }
  } else hex.feed(latin1(data));
}

function tick(): void {
  if (!waiting || Date.now() - lastData <= SILENCE) return;
  if (op() === "receiveMachineCode" && hex.active) {
    log(L(`${SILENCE / 1000} 秒データが来ないので、受信を打ち切りました`, `No data for ${SILENCE / 1000} seconds: the transfer was ended`));
    hex.flush();
  } else if (op() === "receiveBasic" && text.count !== 0 && !text.ended) {
    log(L(`${SILENCE / 1000} 秒データが来ません。ファイルの終わりのコード（${hex2(text.endOfFile)}h）が来ていないので、途中までかもしれません。［保存...］で、届いた分を保存できます`,
      `No data for ${SILENCE / 1000} seconds. The end-of-file code (${hex2(text.endOfFile)}h) has not come, so it may be cut off. [Save...] saves what came`));
    textResult = true; waiting = false;
    resultLine = () => L(`届いた ${n0(text.count)} バイトで止まりました（ファイルの終わりのコードが来ていません）。［保存...］で保存できます`, `Stopped at ${n0(text.count)} bytes (no end-of-file code came). [Save...] saves it`);
    beep("warn");
    updateAll();
  }
}

function startReceiving(): void {
  clearResult();
  waiting = true;
  lastData = Date.now();
  content.textContent = "";
  log(op() === "receiveBasic" ? L("待っています（本体で TEXT の Sio の Save）", "Waiting (Save in TEXT's Sio on the machine)") : L(`待っています（本体のモニタで ${rangeCommand()}）`, `Waiting (${rangeCommand()} in the machine's monitor)`));
  updateAll();
}

function clearResult(): void {
  hex.flush();
  hexResult = undefined; textResult = false; resultLine = undefined;
  text = new TextCollector(settings().endOfFile);
  text.onCompleted = textCompleted;
  ignoredBytes = 0;
  progress.value = 0; progressText.textContent = "";
  if (!isSend(op())) content.textContent = "";
}

function textCompleted(): void {
  const { text: shown, unknown } = fromMachine(text.data, text.endOfFile);
  const lines = shown.split("\r\n").filter(l => l.length !== 0).length;
  content.textContent = shown;
  textResult = true; waiting = false;
  resultLine = () => L(`受け取りました（${lines} 行、${n0(text.count)} バイト）。［保存...］で .bas に`, `Received (${lines} lines, ${n0(text.count)} bytes). [Save...] as .bas`);
  log(L(`○ BASIC を受け取りました（${lines} 行、${n0(text.count)} バイト）`, `○ Received BASIC (${lines} lines, ${n0(text.count)} bytes)`)
    + (unknown !== 0 ? L(`。△ PC の文字にないコードが ${unknown} 個あり、? にしました（届いたままの .txt にも保存できます）`, `. △ ${unknown} codes have no PC character and became ? (the .txt as it came keeps them)`) : ""));
  progress.value = 1000; progressText.textContent = L("受け取りました", "Received");
  beep("ok");
  updateAll();
}

hex.onProgress = t => {
  progressText.textContent = L(`受信中 ${n0(t.byteCount)} バイト`, `receiving ${n0(t.byteCount)} bytes`) + (t.errors.length !== 0 ? L(`　誤り ${t.errors.length} 行`, `  ${t.errors.length} bad lines`) : "");
  content.textContent = t.raw;
};
hex.onIgnored = line => log(L(`（受信）${line}`, `(received) ${line}`));
hex.onCompleted = t => {
  hexResult = t; waiting = false;
  const parts: string[] = [];
  const img = t.image();
  if ("data" in img) {
    const end = img.start + img.data.length - 1;
    const rangeText = () => L(`${hex4(img.start)}h〜${hex4(end)}h、${img.data.length} バイト`, `${hex4(img.start)}h-${hex4(end)}h, ${img.data.length} bytes`);
    parts.push(L(`受け取ったもの: ${rangeText()}`, `Received: ${rangeText()}`));
    const r = range();
    const check = () => r && (r.start !== img.start || r.end !== end) ? L(`。△ 範囲の欄（${hex4(r.start)}h〜${hex4(r.end)}h）と違います`, `. △ It differs from the range (${hex4(r.start)}h-${hex4(r.end)}h)`) : "";
    resultLine = () => L(`受け取りました（${rangeText()}）${check()}。［保存...］で BIN と Intel HEX に`, `Received (${rangeText()})${check()}. [Save...] as BIN and Intel HEX`);
    log(L(`○ 機械語を受け取りました（${rangeText()}、チェックサムはすべて正しい）${check()}`, `○ Received machine code (${rangeText()}, every checksum right)${check()}`));
    progress.value = 1000; progressText.textContent = L("受け取りました", "Received");
    beep("ok");
    parts.push("", hexDump(img.start, img.data));
  } else {
    resultLine = () => L(`受け取れませんでした（${img.problem}）。本体でもう一度 W を打ってください`, `Not received (${img.problem}). Type W on the machine again`);
    log(L(`× 機械語を受け取れませんでした: ${img.problem}`, `× Machine code not received: ${img.problem}`));
    for (const e of t.errors.slice(1, 11)) log("  " + e);
    progress.value = 0; progressText.textContent = L("受け取れませんでした", "Not received");
    parts.push("× " + img.problem);
    beep("warn");
    hexResult = undefined;
    waiting = true;   // ready for the next try
  }
  content.textContent = [...parts, "", t.raw].join("\n");
  updateAll();
};

function hexDump(start: number, data: Uint8Array): string {
  const rows: string[] = [];
  for (let i = 0; i < data.length; i += 16) rows.push(`${hex4(start + i)}: ${[...data.subarray(i, i + 16)].map(hex2).join(" ")}`);
  return rows.join("\n");
}

// ---- sending ----
async function sendNow(): Promise<void> {
  const l = sioLink();
  if (!l) { await notice(L("先に［接続］してください。", "Connect first.")); return; }
  await readFile(true);   // the file may have changed (the source edited and saved again)
  const s = settings(), m = model(), o = op();
  let data: Uint8Array, tail: Uint8Array, what: string;
  if (o === "sendBasic" && basic && basic.lines > 0) { data = basic.bytes; tail = Uint8Array.of(s.endOfFile); what = L(`BASIC ${basic.lines} 行`, `BASIC, ${basic.lines} lines,`); }
  else if (o === "sendSource" && source && source.lines > 0) { data = source.bytes; tail = Uint8Array.of(s.endOfFile); what = L(`ソース ${source.lines} 行`, `the source, ${source.lines} lines,`); }
  else if (o === "sendMachineCode" && image) {
    data = Uint8Array.from(image.monitorHex(s.lineEndString), c => c.charCodeAt(0)); tail = m.monitorReadTail(s);
    what = L(`機械語 ${hex4(image.low)}h〜${hex4(image.high)}h（${image.size} バイト）`, `machine code ${hex4(image.low)}h-${hex4(image.high)}h (${image.size} bytes)`);
  } else { await notice(fileProblem ?? L("送るファイルを選んでください。", "Choose the file to send.")); return; }
  sending = true; sent = false; cancelled = false;
  updateAll();
  const started = Date.now();
  try {
    await send(l, data, tail, s, (done, total) => {
      progress.value = Math.floor(done * 1000 / Math.max(1, total));
      progressText.textContent = L(`送っています ${done} / ${total} 行（${minSec(Date.now() - started)}）`, `Sending line ${done} of ${total} (${minSec(Date.now() - started)})`);
    }, () => cancelled);
    sent = true;
    progressText.textContent = L("送りました", "Sent");
    log(L(`○ ${what}を送りました`, `○ Sent ${what}`) + (tail.length !== 0 ? L(`（最後に ${hex2(tail[0])}h）`, ` (${hex2(tail[0])}h last)`) : ""));
  } catch (e) {
    if ((e as DOMException).name === "AbortError") { log(L("送るのを止めました。本体は BREAK で止めてください", "Stopped sending. Stop the machine with BREAK")); progressText.textContent = L("止めました", "Stopped"); }
    else {
      log(L("× 送れませんでした: ", "× Could not send: ") + (e as Error).message + ((e as DOMException).name === "TimeoutError"
        ? L("（本体が受けていません。R や Load で待っているか、ケーブルとフロー制御を確かめてください）", " (the machine is not taking it; check that it waits in R or Load, and the cable and flow control)") : ""));
      progressText.textContent = L("送れませんでした", "Could not send");
      beep("warn");
    }
  } finally { sending = false; updateAll(); }
}

// ---- saving ----
async function save(): Promise<void> {
  if (op() === "receiveBasic" && textResult) {
    const how = await ask(L("受け取った BASIC をどちらで保存しますか？", "Save the BASIC that came as:"),
      [[L("BASIC（UTF-8）.bas", "BASIC (UTF-8) .bas"), "bas"], [L("届いたまま（本体の文字コード）.txt", "As it came (machine codes) .txt"), "txt"], [L("やめる", "Cancel"), undefined]]);
    if (how === "txt") download("received.txt", text.data);
    else if (how === "bas") download("received.bas", fromMachine(text.data, text.endOfFile).text, "text/plain;charset=utf-8");
    else return;
    log(L(`received.${how} を保存しました（ダウンロードのフォルダ）`, `Saved received.${how} (in the downloads folder)`));
  } else if (op() === "receiveMachineCode" && hexResult) {
    const img = hexResult.image();
    if (!("data" in img)) return;
    const name = `W_${hex4(img.start)}-${hex4(img.start + img.data.length - 1)}`;
    download(name + ".bin", img.data);
    download(name + ".ihx", formatHex([[img.start, img.data]]), "text/plain");
    log(L(`${name}.bin（${img.data.length} バイト）と ${name}.ihx を保存しました（ダウンロードのフォルダ）`, `Saved ${name}.bin (${img.data.length} bytes) and ${name}.ihx (in the downloads folder)`));
  }
}

// ---- display ----
function currentPhase(): Phase {
  if (!connected()) return "notConnected";
  const o = op();
  if (isSend(o)) {
    if (sending) return "sending";
    if (o === "sendBasic" ? !(basic && basic.lines > 0) : o === "sendSource" ? !(source && source.lines > 0) : !image) return "noFile";
    return sent ? "sent" : "ready";
  }
  if (o === "receiveBasic" ? textResult : hexResult) return "received";
  return waiting ? "waiting" : "ready";
}

function updateAll(): void {
  const open = connected(), o = op(), send = isSend(o), m = model(), s = settings();
  connect.textContent = open ? L("切断", "Disconnect") : L("接続", "Connect");
  connect.classList.toggle("primary", !open);
  connect.disabled = sending || (!serialSupported() && !testLink);
  showStatus(open, open ? L("接続中", "Connected") + ` · ${link?.name ?? "test"}` : L("未接続", "Not connected"));
  for (const b of [baudBox, dataBitsBox, stopBitsBox, parityBox, lineEndBox, defaults]) b.disabled = open;
  flowBox.disabled = open || !m.hasFlowSetting;
  for (const r of ops.querySelectorAll("input")) r.disabled = sending;
  // The model sets the speed and flow control, which an open port does not take on.
  modelBox.disabled = sending || open;
  sendButton.hidden = !send; receiveButton.hidden = saveButton.hidden = clearButton.hidden = send;
  sendButton.textContent = sending ? L("止める", "Stop") : L("送る", "Send");
  sendButton.classList.toggle("danger", sending);
  sendButton.classList.toggle("primary", !sending);
  const phase = currentPhase();
  sendButton.disabled = !open || !(sending || phase === "ready" || phase === "sent");
  receiveButton.disabled = !open;
  receiveButton.textContent = waiting ? L("受け取り直す", "Receive again") : L("受け取る", "Receive");
  saveButton.disabled = !(o === "receiveBasic" ? textResult : hexResult);
  clearButton.disabled = saveButton.disabled && !waiting;
  pick.disabled = sending;
  contentTitle.textContent = send ? L("送るもの", "What is sent") : L("受け取ったもの", "What came");

  let line = nextLine(m, o, s, phase, image, range(), resultLine?.(), source);
  if (send && phase === "noFile" && fileProblem) line = L("ファイルを読めません: ", "Cannot read the file: ") + fileProblem;
  const notes = settingNotes(m, s, o);
  next.textContent = line + (notes.length !== 0 ? "\n△ " + notes[0] : "");
  next.classList.toggle("bad", notes.length !== 0 && !m.bauds.includes(s.baud));
  renderSteps(guide, steps(m, o, s, o === "sendMachineCode" ? image : undefined, range(), o === "sendSource" ? source : undefined));
}

function setLanguage(english?: boolean): void {
  applyLanguage(LANGUAGE, english);
  $("ja").setAttribute("aria-pressed", String(document.documentElement.lang === "ja"));
  $("en").setAttribute("aria-pressed", String(document.documentElement.lang === "en"));
  loading = true; fillLists(); loading = false;
  if (isSend(op())) void readFile(true); else updateAll();
}

// ---- start ----
initLanguage(LANGUAGE);
fillLists();
applyLanguage(LANGUAGE);
loadSettings();
setLanguage();
$("unsupported").hidden = serialSupported();
$("ja").onclick = () => setLanguage(false);
$("en").onclick = () => setLanguage(true);
modelBox.onchange = modelChanged;
for (const b of [baudBox, dataBitsBox, stopBitsBox, parityBox, lineEndBox, flowBox]) b.onchange = settingsChanged;
defaults.onclick = () => setSettings(model().defaults.with({ flow: settings().flow }));
connect.onclick = () => void toggleConnection();
pick.onclick = () => void chooseFiles();
fileInput.onchange = () => { setPicked([...fileInput.files ?? []].map(f => ({ name: f.name, file: f }))); fileInput.value = ""; };
readingBox.onchange = () => { if (!loading) void readFile(); };
address.onchange = () => { saveSettings(); void readFile(); };
rangeStart.oninput = rangeEnd.oninput = () => { saveSettings(); updateAll(); };
sendButton.onclick = () => { if (sending) cancelled = true; else void sendNow(); };
receiveButton.onclick = startReceiving;
saveButton.onclick = () => void save();
clearButton.onclick = () => { clearResult(); waiting = false; updateAll(); };
onDrop(files => setPicked(files.map(f => ({ name: f.name, file: f }))));
addEventListener("beforeunload", () => { void link?.close(); });
setInterval(tick, 500);

// For tests/e2e_test.py: with ?test, a port that keeps what is written (not paced) and takes bytes as if they came.
if (new URLSearchParams(location.search).has("test")) {
  const written: number[] = [];
  Object.assign(window, { g850test: {
    written,
    connect: () => { testLink = { paced: false, write: async d => { written.push(...d); } }; updateAll(); },
    feed: (s: string) => received(Uint8Array.from(s, c => c.charCodeAt(0))),
    next: () => next.textContent,
    log: () => logBox.value,
  } });
}
