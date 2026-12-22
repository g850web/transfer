// Copied from romdump_web/src/core/intelHex.ts (2026-12-22), with readHexFile added for the Transfer
// (as pc-g850_tools/Transfer/src/G850Transfer.Core/IntelHex.cs is RomDump's with ReadFile added).
import { L } from "../l10n";

/** One Intel HEX record. Type 00 is data, 01 is the end. */
export interface HexRecord { type: number; address: number; data: Uint8Array }

export const hex2 = (n: number): string => (n & 0xff).toString(16).toUpperCase().padStart(2, "0");
export const hex4 = (n: number): string => (n & 0xffff).toString(16).toUpperCase().padStart(4, "0");

/** Reads one line such as ":10010000...CC". Spaces around it are allowed; letters may be either case. */
export function parseRecord(line: string): { record?: HexRecord; error?: string } {
  const text = line.trim();
  if (text.length === 0 || text[0] !== ":") return { error: L("「:」で始まっていない", "does not start with \":\"") };
  if (text.length < 11 || (text.length - 1) % 2 !== 0) return { error: L("長さが合わない", "wrong length") };
  if (!/^[0-9A-Fa-f]+$/.test(text.slice(1))) return { error: L("16 進でない文字がある", "a character that is not hex") };
  const bytes = new Uint8Array((text.length - 1) / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(text.substr(1 + i * 2, 2), 16);
  const length = bytes[0];
  if (bytes.length !== length + 5) return { error: L("長さが合わない", "wrong length") };
  if (bytes.reduce((s, b) => s + b, 0) % 256 !== 0) return { error: L("チェックサムが合わない", "bad checksum") };
  return { record: { type: bytes[3], address: bytes[1] << 8 | bytes[2], data: bytes.slice(4, 4 + length) } };
}

export type Block = readonly [address: number, data: Uint8Array];

/** Writes blocks as data records (capitals, types 00 and 01 only, as the monitor's R takes them) and an end record. */
export function formatHex(blocks: readonly Block[], perLine = 16, lineEnd = "\r\n"): string {
  let text = "";
  for (const [address, data] of blocks)
    for (let i = 0; i < data.length; i += perLine) {
      const n = Math.min(perLine, data.length - i), at = address + i;
      let sum = n + (at >> 8 & 0xff) + (at & 0xff);
      text += ":" + hex2(n) + hex4(at) + "00";
      for (let k = 0; k < n; k++) { text += hex2(data[i + k]); sum += data[i + k]; }
      text += hex2(-sum) + lineEnd;
    }
  return text + ":00000001FF" + lineEnd;
}

/** What one W command sent: the records, the problems found, and the text as it came. */
export class HexTransfer {
  readonly records: HexRecord[] = [];
  readonly errors: string[] = [];
  raw = "";
  /** True when the end record (:00000001FF) came. */
  ended = false;
  readonly started = new Date();
  get byteCount(): number { return this.records.reduce((s, r) => s + r.data.length, 0); }

  /** Puts the data records together. Fails when a record is bad, the data has a gap, or two records overlap. */
  image(): { start: number; data: Uint8Array } | { problem: string } {
    if (this.errors.length !== 0) return { problem: this.errors[0] + (this.errors.length > 1 ? L(` ほか ${this.errors.length - 1} 件`, ` and ${this.errors.length - 1} more`) : "") };
    const records = this.records.filter(r => r.type === 0 && r.data.length !== 0).sort((a, b) => a.address - b.address);
    if (records.length === 0) return { problem: L("データがない", "no data") };
    const start = records[0].address;
    let end = start;
    for (const r of records) {
      if (r.address < end) return { problem: L(`${hex4(r.address)}h が重なっている`, `${hex4(r.address)}h overlaps`) };
      if (r.address > end) return { problem: L(`${hex4(end)}h〜${hex4(r.address - 1)}h が抜けている`, `${hex4(end)}h-${hex4(r.address - 1)}h is missing`) };
      end = r.address + r.data.length;
    }
    if (end > 0x10000) return { problem: L("アドレスが FFFFh を超えている", "the address goes past FFFFh") };
    const data = new Uint8Array(end - start);
    for (const r of records) data.set(r.data, r.address - start);
    return { start, data };
  }
}

const NO_END = () => L("終わりの行（:00000001FF）が来なかった", "the end record (:00000001FF) did not come");
const shorten = (s: string): string => s.length <= 48 ? s : s.slice(0, 48) + "…";

/**
 * Cuts the text from the serial port into lines and groups the Intel HEX records into transfers. A transfer starts at
 * the first record and ends at the end record or at the end-of-file code (1Ah).
 */
export class HexReceiver {
  private line = "";
  private current?: HexTransfer;
  onCompleted?: (t: HexTransfer) => void;
  onProgress?: (t: HexTransfer) => void;
  /** The end-of-file code (1Ah) came after the last transfer: the pocket computer has sent everything. */
  onFileEnded?: () => void;
  /** A line that is not part of a transfer (shown in the log). */
  onIgnored?: (line: string) => void;

  get active(): boolean { return this.current !== undefined; }

  feed(text: string): void {
    for (const c of text) {
      if (c === "\r" || c === "\n" || c === "\x1a") {
        if (this.line.length !== 0) { const l = this.line; this.line = ""; this.take(l); }
        if (c === "\x1a") {
          if (this.current) {
            if (!this.current.ended) this.current.errors.push(NO_END());
            this.finish();
          }
          this.onFileEnded?.();
        }
        continue;
      }
      if (c === "\0") continue;
      this.line += c;
      if (this.line.length > 600) { const l = this.line; this.line = ""; this.take(l); }   // no end of line: do not grow without end
    }
  }

  /** Ends the transfer now (no data for a while, or the user stopped it). */
  flush(): HexTransfer | undefined {
    if (this.line.length !== 0) { const l = this.line; this.line = ""; this.take(l); }
    const t = this.current;
    if (t) {
      if (!t.ended) t.errors.push(NO_END());
      this.finish();
    }
    return t;
  }

  private take(text: string): void {
    const trimmed = text.trim();
    if (trimmed.length === 0) return;
    if (!trimmed.startsWith(":")) {
      if (this.current && trimmed.startsWith("#")) {
        // The helper's first line: the last transfer was cut (BREAK, then G100 again). End it, then report.
        this.current.errors.push(NO_END());
        this.finish();
      }
      if (!this.current) this.onIgnored?.(trimmed);
      else { this.current.raw += text + "\r\n"; this.current.errors.push(L(`読めない行: ${shorten(trimmed)}`, `unreadable line: ${shorten(trimmed)}`)); }
      return;
    }
    this.current ??= new HexTransfer();
    this.current.raw += trimmed + "\r\n";
    const { record, error } = parseRecord(trimmed);
    if (!record) { this.current.errors.push(`${error}: ${shorten(trimmed)}`); this.onProgress?.(this.current); return; }
    this.current.records.push(record);
    if (record.type === 1) { this.current.ended = true; this.finish(); return; }
    if (record.type !== 0) this.current.errors.push(L(`使わない種類の行 ${hex2(record.type)}`, `unused record type ${hex2(record.type)}`));
    this.onProgress?.(this.current);
  }

  private finish(): void {
    const t = this.current!;
    this.current = undefined;
    this.onCompleted?.(t);
  }
}

/** Reads a saved transfer (or any Intel HEX file) back into transfers: a file may hold many (the automatic helper's output saved by a terminal). */
export function readTransfers(text: string): HexTransfer[] {
  const transfers: HexTransfer[] = [];
  const receiver = new HexReceiver();
  receiver.onCompleted = t => transfers.push(t);
  receiver.feed(text);
  const rest = receiver.flush();
  if (rest && rest.records.length !== 0 && !transfers.includes(rest)) transfers.push(rest);
  return transfers;
}

/**
 * Reads a whole Intel HEX file: the data records, and the start address of a type 05 (or 03) record. Lines that are
 * not records (blank lines, the end-of-file code 1Ah) are skipped; nothing after the end record is read.
 * Throws when a record is broken, or of a type that has no meaning for 64 KB (02 or 04 with a value).
 */
export function readHexFile(text: string): { data: HexRecord[]; start?: number } {
  const data: HexRecord[] = [];
  let start: number | undefined;
  let number = 0;
  for (const raw of text.replace(/\x1a/g, "\n").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n")) {
    number++;
    const line = raw.trim();
    if (line.length === 0) continue;
    const { record, error } = parseRecord(line);
    if (!record) throw new Error(L(`${number} 行目: ${error}`, `line ${number}: ${error}`));
    switch (record.type) {
      case 0: if (record.data.length !== 0) data.push(record); break;
      case 1: return { data, start };
      case 3: case 5: if (record.data.length === 4) start = (record.data[2] << 8 | record.data[3]) & 0xffff; break;   // 03 is CS:IP; the Z80 uses IP
      case 2: case 4:
        if (record.data.some(b => b !== 0)) throw new Error(L(`${number} 行目: 64KB より上の番地の行（種類 ${hex2(record.type)}）は使えません`, `line ${number}: a record above 64 KB (type ${hex2(record.type)}) cannot be used`));
        break;
      default: throw new Error(L(`${number} 行目: 知らない種類の行 ${hex2(record.type)}`, `line ${number}: unknown record type ${hex2(record.type)}`));
    }
  }
  return { data, start };
}
