// Port of pc-g850_tools/Transfer/src/G850Transfer.Core/SioSettings.cs, PocketModel.cs and Link.cs (2026-12-22).
import { L } from "../l10n";

export type Parity = "none" | "even" | "odd";
/** Web Serial has no Xon/Xoff, so the page offers RS/CS (RTS/CTS) and none only. */
export type FlowControl = "rtscts" | "none";
export type LineEnd = "CR" | "LF" | "CRLF";

export const ALL_BAUDS = [300, 600, 1200, 2400, 4800, 9600];

/**
 * The SIO settings, as TEXT → Sio → Format sets them on the pocket computer and the PC has to match them. The ROM
 * keeps them at 78EDh (the speed), 78EEh (the form) and 78EFh (the end-of-file code).
 */
export class SioSettings {
  constructor(readonly baud = 1200, readonly dataBits: 7 | 8 = 8, readonly stopBits: 1 | 2 = 1, readonly parity: Parity = "none",
    readonly lineEnd: LineEnd = "CRLF", readonly endOfFile = 0x1a, readonly flow: FlowControl = "rtscts") {}

  with(change: Partial<{ baud: number; dataBits: 7 | 8; stopBits: 1 | 2; parity: Parity; lineEnd: LineEnd; endOfFile: number; flow: FlowControl }>): SioSettings {
    const s = { ...this, ...change };
    return new SioSettings(s.baud, s.dataBits, s.stopBits, s.parity, s.lineEnd, s.endOfFile, s.flow);
  }

  get lineEndBytes(): Uint8Array { return this.lineEnd === "CR" ? Uint8Array.of(0x0d) : this.lineEnd === "LF" ? Uint8Array.of(0x0a) : Uint8Array.of(0x0d, 0x0a); }
  get lineEndString(): string { return this.lineEnd === "CR" ? "\r" : this.lineEnd === "LF" ? "\n" : "\r\n"; }
  /** The names the pocket computer shows on the Format screen. */
  get lineEndName(): string { return this.lineEnd === "CRLF" ? "CR LF" : this.lineEnd; }
  get flowName(): string { return this.flow === "none" ? "none" : "RS/CS"; }
  /** The bits of one character on the wire: start, data, parity, stop. */
  get bitsPerChar(): number { return 1 + this.dataBits + (this.parity === "none" ? 0 : 1) + this.stopBits; }
  /** The milliseconds the characters take on the wire at this speed. */
  wireTime(chars: number): number { return chars * this.bitsPerChar * 1000 / this.baud; }
  /** 78EDh: one bit of bits 0-5 for 300 to 9600. */
  get speedByte(): number { return 1 << Math.max(0, ALL_BAUDS.indexOf(this.baud)); }
  /** 78EEh: bit 7 eight bits, bit 6 parity, bit 5 even, bit 4 two stop bits, bit 2 CR, bit 1 CR LF, bit 0 LF. */
  get formByte(): number {
    return (this.dataBits === 8 ? 0x80 : 0) | (this.parity !== "none" ? 0x40 : 0) | (this.parity === "even" ? 0x20 : 0)
      | (this.stopBits === 2 ? 0x10 : 0) | (this.lineEnd === "CR" ? 4 : this.lineEnd === "LF" ? 1 : 2);
  }

  /** The settings the ROM's work bytes (78EDh, 78EEh, 78EFh) say; the flow is not in them. */
  static fromWork(speed: number, form: number, endOfFile: number, flow: FlowControl = "rtscts"): SioSettings {
    let baud = 1200;
    for (let i = 5; i >= 0; i--) if ((speed >> i & 1) !== 0) { baud = ALL_BAUDS[i]; break; }
    const parity: Parity = (form & 0x40) === 0 ? "none" : (form & 0x20) !== 0 ? "even" : "odd";
    const lineEnd: LineEnd = (form & 4) !== 0 ? "CR" : (form & 1) !== 0 ? "LF" : "CRLF";
    return new SioSettings(baud, (form & 0x80) !== 0 ? 8 : 7, (form & 0x10) !== 0 ? 2 : 1, parity, lineEnd, endOfFile, flow);
  }

  toString(): string {
    return L(`${this.baud} bps、${this.dataBits} ビット、ストップ ${this.stopBits}、パリティ ${this.parity}、行の終わり ${this.lineEndName}、ファイルの終わり ${hex2(this.endOfFile)}h、フロー制御 ${this.flowName}`,
      `${this.baud} bps, ${this.dataBits} bits, stop ${this.stopBits}, parity ${this.parity}, line end ${this.lineEndName}, end of file ${hex2(this.endOfFile)}h, flow control ${this.flowName}`);
  }
}

const hex2 = (n: number) => n.toString(16).toUpperCase().padStart(2, "0");

/**
 * The two groups of models the page offers: they are sent to differently (the monitor's R). All the values were read
 * off the ROMs in the PC-G850 emulator (TEXT → Sio → Format right after a memory clear, the monitor's R).
 * - g850: PC-G850, G850S, G850V, G850VS: Format has a flow item; 300 to 9600 bps; R waits for the end-of-file code.
 * - other: PC-E200, E220, G815, G813, G802: no flow item, 300 to 4800 bps, R ends at the end record.
 */
export class PocketModel {
  private constructor(readonly family: "g850" | "other") {}
  static readonly G850 = new PocketModel("g850");
  static readonly OTHER = new PocketModel("other");
  static readonly ALL: readonly PocketModel[] = [PocketModel.G850, PocketModel.OTHER];

  get name(): string { return this.family === "g850" ? L("PC-G850 系（G850・G850S・G850V・G850VS）", "PC-G850 series (G850, G850S, G850V, G850VS)") : L("それ以外（PC-E200・E220・G815・G813・G802 など）", "Others (PC-E200, E220, G815, G813, G802 ...)"); }
  /** Only the PC-G850 series has the flow item on its Format screen. The others always wait for CTS before they send. */
  get hasFlowSetting(): boolean { return this.family === "g850"; }
  /** The speeds the Format screen offers: 300 to 9600 on the PC-G850 series, 300 to 4800 on the others. */
  get bauds(): number[] { return this.family === "g850" ? ALL_BAUDS : ALL_BAUDS.slice(0, 5); }
  /** The settings of a memory clear: 1200 bps, 8 bits, CR LF (the PC-E200 alone starts with 7 bits and CR; the steps tell to change it). */
  get defaults(): SioSettings { return new SioSettings(1200, 8, 1, "none", "CRLF"); }
  /** On the PC-G850 series R stays busy until the end-of-file code comes; the others end at the end record and leave it unread. */
  get monitorReadTakesEndOfFile(): boolean { return this.family === "g850"; }
  monitorReadTail(s: SioSettings): Uint8Array { return this.monitorReadTakesEndOfFile ? Uint8Array.of(s.endOfFile) : new Uint8Array(0); }
  /** The keys that open TEXT, as printed on the case. */
  get textKey(): string { return this.family === "g850" ? "TEXT" : L("TEXT（PC-E220 は SHIFT ＋ CAL）", "TEXT (SHIFT + CAL on the PC-E220)"); }
  /** The key that brings BASIC (RUN and PRO). */
  readonly basicKey = "BASIC";
  /** The group in a few words, for sentences. */
  get shortName(): string { return this.family === "g850" ? L("PC-G850 系", "the PC-G850 series") : L("PC-E200・E220・G815 など", "the PC-E200, E220, G815 and such"); }
}

/** The other end of the cable as the sending sees it. */
export interface SioLink {
  /** True when the bytes go out on a wire at the settings' speed, so that the sender waits for each line to leave. */
  readonly paced: boolean;
  write(data: Uint8Array): Promise<void>;
}

/**
 * The time to wait after each line on a paced link, on top of the line's time on the wire. The ROM reads the SIO by
 * program and works on a line (R writes it into memory) with RTS down; RomDump waits 150 ms the same way.
 */
export const LINE_GAP = 150;

/** Cuts bytes into lines that end with the line end (the rest, with no line end, is the last piece). */
export function splitLines(data: Uint8Array, lineEnd: Uint8Array): Uint8Array[] {
  const out: Uint8Array[] = [];
  let start = 0;
  for (let i = 0; i + lineEnd.length <= data.length; i++)
    if (lineEnd.every((b, k) => data[i + k] === b)) {
      out.push(data.slice(start, i + lineEnd.length));
      start = i + lineEnd.length;
      i += lineEnd.length - 1;
    }
  if (start < data.length) out.push(data.slice(start));
  return out;
}

/** Sends data line by line, then tail (the end-of-file code, or nothing). Stops when cancelled() says so. */
export async function send(link: SioLink, data: Uint8Array, tail: Uint8Array, s: SioSettings, progress?: (done: number, total: number) => void, cancelled: () => boolean = () => false): Promise<void> {
  const list = splitLines(data, s.lineEndBytes);
  if (tail.length !== 0) list.push(tail);
  for (let i = 0; i < list.length; i++) {
    if (cancelled()) throw new DOMException("cancelled", "AbortError");
    await link.write(list[i]);
    progress?.(i + 1, list.length);
    if (link.paced) await new Promise(r => setTimeout(r, s.wireTime(list[i].length) + LINE_GAP));
  }
}

/** Text from TEXT's Sio Save (or PRINT #1): the bytes up to the end-of-file code. */
export class TextCollector {
  private readonly bytes: number[] = [];
  /** True once the end-of-file code came. */
  ended = false;
  onCompleted?: () => void;
  constructor(readonly endOfFile: number) {}
  get count(): number { return this.bytes.length; }
  get data(): Uint8Array { return Uint8Array.from(this.bytes); }

  /** Takes bytes; what comes after the end-of-file code is left out. */
  feed(data: Uint8Array): void {
    if (this.ended) return;
    const end = data.indexOf(this.endOfFile);
    this.bytes.push(...(end >= 0 ? data.subarray(0, end) : data));
    if (end >= 0) { this.ended = true; this.onCompleted?.(); }
  }
}
