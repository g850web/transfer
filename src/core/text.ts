// Port of pc-g850_tools/Transfer/src/G850Transfer.Core/BasicText.cs and SourceText.cs (2026-12-22).
// BASIC as text between the PC and the pocket computer (pc-g850_tools docs/tools/24_BASIC_FILES.md §24.3, §24.4):
// one byte a character in the machine's codes (ASCII, ¥ at 5Ch, the half-width katakana at A1h-DFh), a line ending
// as the Format screen sets it, no empty lines, every line with its number.
import { L } from "../l10n";

/** The text for the machine and what was changed on the way. */
export interface BasicResult { bytes: Uint8Array; lines: number; notes: string[] }

/** The name decode() gives a file read a byte at a time in the machine's codes. */
export const machineEncoding = (): string => L("本体の文字コード", "the machine's codes");

/** How a file is read: as decode() judges, or as the user says. */
export type Reading = "auto" | "utf8" | "sjis" | "machine";
export const READINGS: readonly Reading[] = ["auto", "utf8", "sjis", "machine"];
export const readingName = (r: Reading): string => ({ auto: L("自動", "auto"), utf8: "UTF-8", sjis: "Shift JIS", machine: machineEncoding() })[r];

const strictUtf8 = (bytes: Uint8Array): string | undefined => { try { return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); } catch { return undefined; } };
const strictSjis = (bytes: Uint8Array): string | undefined => { try { return new TextDecoder("shift_jis", { fatal: true }).decode(bytes); } catch { return undefined; } };
const hasBom = (b: Uint8Array): boolean => b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf;
const units = (s: string): number[] => Array.from({ length: s.length }, (_, i) => s.charCodeAt(i));

/**
 * Reads a file, and names how it was read (with a word when another reading was possible too):
 * - UTF-8 with a BOM, or valid UTF-8 with a character at or above U+0800 (Japanese) or none the machine lacks.
 * - Valid UTF-8 whose characters the machine lacks are all below U+0800 (é, °, ×) could also be the machine's katakana
 *   in pairs (ﾃｽ = C3 BD): read in the machine's codes when every byte above 7Fh is katakana (A1h-DFh), else as UTF-8.
 * - Valid Shift JIS with a two-byte character: Shift JIS (its kanji are then left out as characters the machine lacks).
 *   Without hiragana it could also be the machine's graphics before letters.
 * - Else a byte at a time in the machine's codes: ASCII, the katakana at A1h-DFh, and the other bytes (the graphics such
 *   as the card suits) kept as they are, so that they go back to the machine unchanged (code()).
 */
export function decode(file: Uint8Array, reading: Reading = "auto"): { text: string; encoding: string } {
  if (reading !== "auto") return decodeAs(file, reading);
  const bom = hasBom(file);
  const span = bom ? file.subarray(3) : file;
  const utf8 = strictUtf8(span);
  if (utf8 !== undefined) {
    const u = units(utf8);
    if (bom || u.some(c => c >= 0x800) || !u.some(c => c >= 0x80 && code(String.fromCharCode(c)) === undefined)) return { text: utf8, encoding: "UTF-8" };
    const kana = span.every(b => b < 0x80 || (b >= 0xa1 && b <= 0xdf));
    return kana ? { text: perByte(span), encoding: machineEncoding() + L("（UTF-8 としても読めます。UTF-8 なら「読み方」で UTF-8 を選んでください）", " (it reads as UTF-8 too; if it is UTF-8, choose UTF-8 in \"Reading\")") }
      : { text: utf8, encoding: L("UTF-8（本体の文字コードとしても読めます。「読み方」で選び直せます）", "UTF-8 (it reads in the machine's codes too; \"Reading\" can change it)") };
  }
  if (span.some(b => (b >= 0x81 && b <= 0x9f) || (b >= 0xe0 && b <= 0xfc))) {
    const sjis = strictSjis(span);
    if (sjis !== undefined)
      return { text: sjis, encoding: /[\u3041-\u3096]/.test(sjis) ? "Shift JIS"
        : L("Shift JIS（本体から受けたままのテキストなら、本体の記号を漢字として読んでいます。そのときは「読み方」で本体の文字コードを選んでください）",
          "Shift JIS (if it is text as the machine sent it, its graphics are read as kanji; then choose the machine's codes in \"Reading\")") };
  }
  return { text: perByte(span), encoding: machineEncoding() };
}

/** Reads a file as said (a file saved as it came, whose graphics are also Shift JIS kanji, goes back as it came when read in the machine's codes). */
function decodeAs(file: Uint8Array, reading: Reading): { text: string; encoding: string } {
  const chosen = L("（選んだ読み方）", " (as chosen)");
  if (reading === "utf8") {
    const text = strictUtf8(hasBom(file) ? file.subarray(3) : file);
    if (text === undefined) throw new Error(L("UTF-8 として読めないバイトがあります。「読み方」を変えてください", "Some bytes are not UTF-8. Change \"Reading\""));
    return { text, encoding: "UTF-8" + chosen };
  }
  if (reading === "sjis") {
    const text = strictSjis(file);
    if (text === undefined) throw new Error(L("Shift JIS として読めないバイトがあります。「読み方」を変えてください", "Some bytes are not Shift JIS. Change \"Reading\""));
    return { text, encoding: "Shift JIS" + chosen };
  }
  return { text: perByte(file), encoding: machineEncoding() + chosen };
}

/** Characters U+F780-U+F7FF (private use) stand for the machine's bytes 80h-FFh that have no PC character. */
const RAW_BASE = 0xf700;

/** The bytes in the machine's codes, those without a PC character as isRaw() characters. */
function perByte(span: Uint8Array): string {
  let text = "";
  for (const b of span) text += String.fromCharCode(b < 0x80 ? b : b >= 0xa1 && b <= 0xdf ? 0xff61 + b - 0xa1 : RAW_BASE + b);
  return text;
}

/** True for a character decode() made of a machine byte that has no PC character. */
export const isRaw = (c: string): boolean => { const n = c.charCodeAt(0); return c.length === 1 && n >= RAW_BASE + 0x80 && n <= RAW_BASE + 0xff; };

/** The machine's code for a character (one UTF-16 unit; undefined when the machine has none). */
export function code(c: string): number | undefined {
  const n = c.charCodeAt(0);
  if (n >= 0x20 && n <= 0x7e) return n;
  if (c === "¥") return 0x5c;
  if (n >= 0xff61 && n <= 0xff9f) return 0xa1 + n - 0xff61;
  if (isRaw(c)) return n - RAW_BASE;
  return undefined;
}

/** The note for the machine's bytes kept as they are (undefined when there are none). */
export const rawNote = (count: number): string | undefined => count === 0 ? undefined
  : L(`PC の文字にない本体のコード（トランプの記号など）${count} 個は、そのまま送ります`, `${count} machine codes that have no PC character (card suits and such) are sent as they are`);

const missingNote = (missing: Set<string>, extra = ""): string => {
  const list = [...missing].sort();
  return L(`本体の文字にない文字を省きました: ${list.slice(0, 20).join("")}${list.length > 20 ? "…" : ""}${extra}`, `Left out characters the machine does not have: ${list.slice(0, 20).join("")}${list.length > 20 ? "…" : ""}`);
};
const lines = (text: string): string[] => text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");

/**
 * Makes the text the pocket computer takes in TEXT's Sio Load: the line ending given, empty lines and lines with no
 * number left out, a tab as a space, ¥ and half-width katakana as the machine's bytes, characters the machine does not
 * have left out. No end-of-file code is added (the sender adds it).
 */
export function basicToMachine(text: string, lineEnd: Uint8Array): BasicResult {
  const bytes: number[] = [], notes: string[] = [], missing = new Set<string>();
  let unnumbered = 0, count = 0, raw = 0;
  if (text.startsWith("\ufeff")) text = text.slice(1);
  for (const source of lines(text)) {
    const line = source.replace(/\t/g, " ").replace(/[ \x1a]+$/, "");
    if (line.trim().length === 0) continue;
    if (!/^\s*\p{Nd}/u.test(line)) { unnumbered++; continue; }
    for (const c of line) {
      const b = c.length === 1 ? code(c) : undefined;
      if (b !== undefined) { bytes.push(b); if (isRaw(c)) raw++; } else missing.add(c);
    }
    bytes.push(...lineEnd);
    count++;
  }
  const r = rawNote(raw);
  if (r) notes.push(r);
  if (missing.size !== 0) notes.push(missingNote(missing));
  if (unnumbered !== 0) notes.push(L(`行番号のない行を ${unnumbered} 行省きました`, `Left out ${unnumbered} lines with no line number`));
  return { bytes: Uint8Array.from(bytes), lines: count, notes };
}

/**
 * Makes PC text of what the machine sent: CR LF, CR or LF as CR LF, a tab as a tab, ¥ (5Ch) as \, the katakana as
 * half-width katakana, and the bytes that have no character on the PC (graphics such as the card suits) as ?. The
 * end-of-file code at the end is dropped.
 */
export function fromMachine(data: Uint8Array, endOfFile = 0x1a): { text: string; unknown: number } {
  const end = data.indexOf(endOfFile);
  if (end >= 0) data = data.subarray(0, end);
  let text = "", unknown = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i];
    if (x === 0x0d) { text += "\r\n"; if (data[i + 1] === 0x0a) i++; }
    else if (x === 0x0a) text += "\r\n";
    else if (x === 0x09) text += "\t";
    else if (x >= 0x20 && x <= 0x7e) text += String.fromCharCode(x);
    else if (x >= 0xa1 && x <= 0xdf) text += String.fromCharCode(0xff61 + x - 0xa1);
    else if (x !== 0x00) { text += "?"; unknown++; }
  }
  return { text, unknown };
}

// ---- sources for the machine's own assembler and C (SourceText.cs) ----

/** The text for the machine, its lines, whether it has its own line numbers, whether it is C, and what was changed. */
export interface SourceResult { bytes: Uint8Array; lines: number; numbered: boolean; isC: boolean; notes: string[] }

/** The most characters a line of TEXT holds. */
export const MAX_LINE_LENGTH = 254;

/** Whether every line starts with a line number (digits, then anything but a digit), the numbers rising, 1-65279. */
export function isNumbered(list: readonly string[]): boolean {
  let last = 0;
  for (const l of list) {
    const m = /^(\p{Nd}{1,5})(?=\P{Nd}|$)/u.exec(l);
    const n = m && /^[0-9]+$/.test(m[1]) ? parseInt(m[1], 10) : NaN;
    if (!(n >= 1 && n <= 65279 && n > last)) return false;
    last = n;
  }
  return list.length !== 0;
}

/** Whether a file is C for the machine (.c), else assembler or plain text. */
export const isCFile = (name: string): boolean => /\.c$/i.test(name);

/**
 * A source sent to TEXT's Sio Load as it is: every line kept (with its number or without), a TAB kept as 09h, empty
 * lines left out, the machine's codes for the characters. Lines without numbers are numbered by the ROM when the
 * Format's line number is no. No end-of-file code is added (the sender adds it).
 */
export function sourceToMachine(text: string, lineEnd: Uint8Array, isC: boolean): SourceResult {
  if (text.startsWith("\ufeff")) text = text.slice(1);
  const eof = text.indexOf("\x1a");
  if (eof >= 0) text = text.slice(0, eof);
  const list = lines(text).filter(l => l.length !== 0);
  const bytes: number[] = [], notes: string[] = [], missing = new Set<string>();
  let longLines = 0, raw = 0;
  for (const line of list) {
    const start = bytes.length;
    for (const c of line) {
      const b = c === "\t" ? 0x09 : c.length === 1 ? code(c) : undefined;
      if (b !== undefined) { bytes.push(b); if (isRaw(c)) raw++; } else missing.add(c);
    }
    if (bytes.length - start > MAX_LINE_LENGTH) longLines++;
    bytes.push(...lineEnd);
  }
  const numbered = isNumbered(list);
  const r = rawNote(raw);
  if (r) notes.push(r);
  if (missing.size !== 0) notes.push(missingNote(missing, "（コメントの漢字なども省きます）"));
  if (longLines !== 0) notes.push(L(`${MAX_LINE_LENGTH} 文字を超える行が ${longLines} 行あります。本体はそこで切ります`, `${longLines} lines are longer than ${MAX_LINE_LENGTH} characters; the machine cuts them there`));
  if (list.length * 10 > 65279) notes.push(numbered ? L("行が多すぎます", "Too many lines")
    : L(`行番号のない行が ${list.length} 行あり、10 ずつでは 65279 を超えます`, `${list.length} lines without numbers go past 65279 when numbered by 10`));
  return { bytes: Uint8Array.from(bytes), lines: list.length, numbered, isC, notes };
}
