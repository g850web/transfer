// Port of pc-g850_tools/Transfer/src/G850Transfer.Core/MachineCode.cs (2026-12-22). The assembler is the VS Code
// extension's port of g850asm (src/asm); INCLUDE finds the files picked together with the source, then inc/.
import { assemble, AsmHost, AsmResult } from "../asm/assembler";
import { L } from "../l10n";
import { Block, formatHex, hex4, readHexFile } from "./intelHex";
import e200 from "../../inc/e200.inc";
import g815 from "../../inc/g815.inc";
import g850 from "../../inc/g850.inc";

/** The first address of the machine-code area that USER reserves (docs/tools/11_TRANSFER.md §11.1). */
export const AREA_START = 0x0100;

/** Machine code to send to the monitor's R: the blocks of bytes, where they go, and where to run them. */
export class MachineImage {
  readonly blocks: Block[];

  /** @param start The address of END (g850asm) or of a start address record (type 05 or 03). */
  constructor(blocks: readonly Block[], readonly start: number | undefined, readonly origin: string) {
    this.blocks = blocks.filter(b => b[1].length !== 0).sort((a, b) => a[0] - b[0]);
    if (this.blocks.length === 0) throw new Error(L("機械語のバイトがありません", "There are no bytes of machine code"));
    for (const [address, data] of this.blocks)
      if (address < 0 || address + data.length > 0x10000) throw new Error(L(`${hex4(address)}h からの ${data.length} バイトが FFFFh を超えます`, `The ${data.length} bytes from ${hex4(address)}h go past FFFFh`));
    for (let i = 1; i < this.blocks.length; i++)
      if (this.blocks[i][0] < this.blocks[i - 1][0] + this.blocks[i - 1][1].length) throw new Error(L(`${hex4(this.blocks[i][0])}h が重なっています`, `${hex4(this.blocks[i][0])}h overlaps`));
  }

  get low(): number { return this.blocks[0][0]; }
  get high(): number { return Math.max(...this.blocks.map(([a, d]) => a + d.length - 1)); }
  get size(): number { return this.blocks.reduce((s, b) => s + b[1].length, 0); }
  /** Where to run it: the start address, or the lowest address when there is none. */
  get run(): number { return this.start ?? this.low; }
  /** The end address to give USER so that the area 0100h.. holds all of it. */
  get userEnd(): number { return Math.max(this.high, AREA_START); }
  get userCommand(): string { return `USER${this.userEnd.toString(16).toUpperCase()}`; }
  get runCommand(): string { return `G${this.run.toString(16).toUpperCase()}`; }
  get callCommand(): string { return `CALL &H${this.run.toString(16).toUpperCase()}`; }
  /** What the monitor's R shows when it has taken the lines (seen in the emulator for one block). */
  get infoText(): string { return `INFO:${hex4(this.low)}-${hex4(this.high)}`; }

  /** Things to tell before sending: places the area does not cover, ROM, a start outside the bytes. */
  warnings(): string[] {
    const list: string[] = [];
    if (this.low < AREA_START) list.push(L(`${hex4(this.low)}h は機械語の領域（0100h〜）の外です。本体のシステムが使う所を書き換えます`, `${hex4(this.low)}h is outside the machine-code area (0100h-); it overwrites what the system uses`));
    if (this.high >= 0x8000) list.push(L(`${hex4(this.high)}h は ROM の範囲（8000h〜）です。R はそこに書きません`, `${hex4(this.high)}h is in the ROM (8000h-); R does not write there`));
    else if (this.high >= 0x7000) list.push(L(`${hex4(this.high)}h まで使います。USER で取れる大きさを超えるかもしれません（本体の RAM の残りしだい）`, `It goes up to ${hex4(this.high)}h, which may be more than USER can reserve (it depends on the free RAM)`));
    const s = this.start;
    if (s !== undefined && !this.blocks.some(([a, d]) => s >= a && s < a + d.length)) list.push(L(`実行の番地 ${hex4(s)}h は送るバイトの外です`, `The run address ${hex4(s)}h is outside the bytes sent`));
    return list;
  }

  /** The Intel HEX for the monitor's R: capitals, 16 bytes a line, types 00 and 01 only, the line end of the settings. */
  monitorHex(lineEnd: string): string { return formatHex(this.blocks, 16, lineEnd); }

  static fromBin(data: Uint8Array, address: number, name = "BIN"): MachineImage {
    if (!(address >= 0 && address <= 0xffff)) throw new Error(L("置く番地は 0000h〜FFFFh です", "The address is 0000h to FFFFh"));
    return new MachineImage([[address, data]], undefined, L(`${name}（${hex4(address)}h から）`, `${name} (from ${hex4(address)}h)`));
  }

  /** An Intel HEX file. Data records next to each other become one block. */
  static fromHex(text: string, name = "HEX"): MachineImage {
    const { data, start } = readHexFile(text);
    const blocks: [number, number[]][] = [];
    for (const r of [...data].sort((a, b) => a.address - b.address)) {
      const last = blocks.at(-1);
      if (last && last[0] + last[1].length === r.address) last[1].push(...r.data);
      else blocks.push([r.address, [...r.data]]);
    }
    return new MachineImage(blocks.map(([a, d]) => [a, Uint8Array.from(d)] as const), start, name);
  }

  /** Assembles a source. The address of END is where to run it. Throws with the first error. */
  static fromAsm(name: string, text: string, others: ReadonlyMap<string, Uint8Array> = new Map()): MachineImage {
    const result = assembleSource(name, text, others);
    return new MachineImage(blocks(result), result.run, L(`${name}（g850asm でアセンブル）`, `${name} (assembled as g850asm)`));
  }
}

/** The INCLUDE files that come with the page (pc-g850_tools Assembler/include). */
export const BUNDLED_INCLUDES: ReadonlyMap<string, string> = new Map([["g850.inc", g850], ["e200.inc", e200], ["g815.inc", g815]]);

/** Assembles in a small file system: /src holds the source and the files picked with it, /inc the bundled INCLUDE files. */
export function assembleSource(name: string, text: string, others: ReadonlyMap<string, Uint8Array>): AsmResult {
  const files = new Map<string, Uint8Array | string>([[`/src/${name}`.toLowerCase(), text]]);
  for (const [n, b] of others) files.set(`/src/${n}`.toLowerCase(), b);
  for (const [n, t] of BUNDLED_INCLUDES) files.set(`/inc/${n}`, t);
  const get = (p: string) => files.get(p.toLowerCase());
  const host: AsmHost = {
    readText: p => { const f = get(p); return f === undefined ? undefined : typeof f === "string" ? f : new TextDecoder().decode(f); },
    readBinary: p => { const f = get(p); return f === undefined ? undefined : typeof f === "string" ? new TextEncoder().encode(f) : f; },
  };
  const result = assemble(text, { filePath: `/src/${name}`, includeDirectories: ["/inc"], host });
  const error = result.issues.find(i => i.severity === "error");
  if (error) {
    const where = error.origin ? `${error.origin.file.replace(/^\/(src|inc)\//, "")}(${error.origin.range.line + 1})` : `${name}(${error.range.line + 1})`;
    throw new Error(`${where}: ${error.origin?.message ?? error.message}`);
  }
  return result;
}

/** The bytes as blocks, as G850Assembler's Blocks(): the listed bytes, those next to each other joined. */
export function blocks(result: AsmResult): Block[] {
  const out: [number, number[]][] = [];
  for (const line of [...result.listing].filter(x => x.data.length !== 0).sort((a, b) => a.address - b.address)) {
    const last = out.at(-1);
    if (last && last[0] + last[1].length === line.address) last[1].push(...line.data);
    else out.push([line.address, [...line.data]]);
  }
  return out.map(([a, d]) => [a, Uint8Array.from(d)] as const);
}

const ext = (name: string): string => (/\.[^.]*$/.exec(name)?.[0] ?? "").toLowerCase();
export const isAsmFile = (name: string): boolean => [".asm", ".s", ".z80"].includes(ext(name));

/** True when every line that is not empty starts with a colon (the end-of-file code may follow). */
export function looksLikeHex(bytes: Uint8Array): boolean {
  const lines = latin1(bytes).split("\n").map(l => l.replace(/^[\r \t\x1a\0]+|[\r \t\x1a\0]+$/g, "")).filter(l => l.length !== 0);
  return lines.length !== 0 && lines.every(l => l[0] === ":");
}

/** True for the files read as BIN (they need an address). */
export function isBin(name: string, bytes?: Uint8Array): boolean {
  const e = ext(name);
  if (isAsmFile(name) || e === ".hex" || e === ".ihx") return false;
  if (e !== ".txt") return true;
  return bytes === undefined || !looksLikeHex(bytes);
}

/**
 * Reads a file: .asm/.s/.z80 assembled, .hex/.ihx Intel HEX, a .txt that holds only Intel HEX lines (as a terminal
 * saves W) also Intel HEX, anything else a BIN at address.
 */
export function machineFromFile(name: string, bytes: Uint8Array, address: number, others: ReadonlyMap<string, Uint8Array> = new Map()): MachineImage {
  if (isAsmFile(name)) return MachineImage.fromAsm(name, new TextDecoder().decode(bytes), others);
  if (!isBin(name, bytes)) return MachineImage.fromHex(latin1(bytes), name);
  return MachineImage.fromBin(bytes, address, name);
}

function latin1(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return s;
}

/** An address as g850asm takes it: 100, 100h, &H100, $100 or 0x100. Undefined when it is not one in 0000h-FFFFh. */
export function parseAddress(text: string): number | undefined {
  let n = text.trim().replace(/_/g, "");
  if (/^&H/i.test(n)) n = n.slice(2);
  else if (n.startsWith("$") || n.startsWith("&")) n = n.slice(1);
  else if (/^0x/i.test(n)) n = n.slice(2);
  else if (/h$/i.test(n)) n = n.slice(0, -1);
  if (!/^[0-9A-Fa-f]+$/.test(n)) return undefined;
  const v = parseInt(n, 16);
  return v <= 0xffff ? v : undefined;
}
