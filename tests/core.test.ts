// Port of the unit checks in pc-g850_tools/Transfer/tests/G850Transfer.Tests/Program.cs (the emulator and z88dk parts
// stay with the Windows app). The Shift JIS bytes were made by Python's cp932.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import { formatHex, HexReceiver, HexTransfer, parseRecord, readHexFile } from "../src/core/intelHex";
import { isBin, MachineImage, machineFromFile, parseAddress } from "../src/core/machineCode";
import { next, OPERATIONS, Phase, settingNotes, steps } from "../src/core/guide";
import { PocketModel, send, SioSettings, splitLines, TextCollector } from "../src/core/sio";
import { basicToMachine, decode, fromMachine, isCFile, isNumbered, machineEncoding, READINGS, sourceToMachine } from "../src/core/text";

const SOURCE = `; G850Transfer test
        ORG     0100H
DATA:   DB      11H,22H,33H
START:  LD      A,(DATA+1)
        LD      (0180H),A
        RET
        END     START
`;
const CODE = Uint8Array.of(0x11, 0x22, 0x33, 0x3A, 0x01, 0x01, 0x32, 0x80, 0x01, 0xC9);
const CRLF = Uint8Array.of(0x0d, 0x0a);
const ascii = (s: string) => Uint8Array.from(s, c => c.charCodeAt(0));
const latin = (b: Uint8Array) => String.fromCharCode(...b);
const hexBytes = (h: string) => Uint8Array.from(h.match(/../g)!.map(x => parseInt(x, 16)));
const cat = (...parts: (string | number[] | Uint8Array)[]) => Uint8Array.from(parts.flatMap(p => typeof p === "string" ? [...ascii(p)] : [...p]));
const utf8 = (s: string) => new TextEncoder().encode(s);

test("intel hex", () => {
  assert.equal(formatHex([[0x0100, Uint8Array.of(6, 10)]]), ":02010000060AED\r\n:00000001FF\r\n");
  assert.equal(formatHex([[0x0100, Uint8Array.of(6, 10)]], 16, "\r"), ":02010000060AED\r:00000001FF\r");
  assert.ok(parseRecord(":02010000060AEC").error!.includes("チェックサム"));
  assert.equal(readHexFile(":02010000060AED\r\n:0400000500000103F3\r\n:00000001FF\r\n\x1a").start, 0x103);
  assert.equal(readHexFile(":0400000300000103F5\n:00000001FF\n").start, 0x103);
  assert.equal(readHexFile(":020000040000FA\n:02010000060AED\n:00000001FF\n:0101000000FE\n").data.length, 1);
  assert.throws(() => readHexFile(":020000040001F9\n"));
});

test("machine code", () => {
  const image = MachineImage.fromAsm("t.asm", SOURCE);
  assert.ok(image.low === 0x100 && image.high === 0x109 && image.size === 10);
  assert.deepEqual(image.blocks[0][1], CODE);
  assert.ok(image.start === 0x103 && image.run === 0x103);
  assert.deepEqual([image.userCommand, image.runCommand, image.callCommand, image.infoText], ["USER109", "G103", "CALL &H103", "INFO:0100-0109"]);
  const hex = image.monitorHex("\r\n");
  assert.equal(hex, formatHex([[0x100, CODE]]));
  assert.equal(image.warnings().length, 0);
  const withStart = formatHex([[0x100, CODE]]).replace(":00000001FF", ":0400000500000103F3\r\n:00000001FF");
  const fromHex = MachineImage.fromHex(withStart);
  assert.ok(fromHex.start === 0x103 && fromHex.monitorHex("\r\n") === hex);
  const bin = MachineImage.fromBin(CODE, 0x200);
  assert.ok(bin.start === undefined && bin.run === 0x200 && bin.userCommand === "USER209");
  const low = MachineImage.fromBin(Uint8Array.of(1, 2), 0x80);
  assert.ok(low.userCommand === "USER100" && low.warnings().some(w => w.includes("0100h")));
  assert.ok(MachineImage.fromBin(Uint8Array.of(1), 0x7000).warnings().length === 1 && MachineImage.fromBin(Uint8Array.of(1), 0x8000).warnings().some(w => w.includes("ROM")));
  const gap = MachineImage.fromHex(formatHex([[0x100, Uint8Array.of(1)], [0x110, Uint8Array.of(2, 3)]]));
  assert.ok(gap.blocks.length === 2 && gap.low === 0x100 && gap.high === 0x111 && gap.size === 3);
  assert.ok(isBin("a.BIN") && !isBin("a.asm") && !isBin("a.HEX") && !isBin("a.ihx"));
  const w = ascii(formatHex([[0x100, CODE]]) + "\x1a");
  assert.ok(!isBin("w.txt", w) && isBin("b.txt", CODE));
  assert.ok(machineFromFile("w.txt", w, 0).low === 0x100 && machineFromFile("b.txt", CODE, 0x300).low === 0x300);
  assert.throws(() => MachineImage.fromAsm("bad.asm", " LD A,\n"));
  assert.ok(parseAddress("&H100") === 0x100 && parseAddress("100h") === 0x100 && parseAddress("0x1F") === 0x1f && parseAddress("10000") === undefined && parseAddress("G") === undefined);
});

test("INCLUDE: the bundled files and the files picked with the source", () => {
  const image = MachineImage.fromAsm("m.asm", ' INCLUDE "g850.inc"\n INCLUDE "my.inc"\n ORG 100H\n LD A,VALUE\n RET\n', new Map([["MY.INC", utf8("VALUE EQU 42H\n")]]));
  assert.deepEqual(image.blocks[0][1], Uint8Array.of(0x3e, 0x42, 0xc9));
  assert.throws(() => MachineImage.fromAsm("m.asm", ' INCLUDE "none.inc"\n'), /none\.inc/);
});

test("BASIC text", () => {
  const r = basicToMachine("\ufeff10 PRINT \"ｱｲｳ¥\"\r\n\r\nREM no number\n20\tEND\n30 PRINT \"漢\"", CRLF);
  assert.equal(latin(r.bytes), "10 PRINT \"±²³\\\"\r\n20 END\r\n30 PRINT \"\"\r\n");
  assert.ok(r.lines === 3 && r.notes.some(n => n.includes("漢")) && r.notes.some(n => n.includes("1 行")));
  assert.deepEqual(basicToMachine("10 A=1\n20 B=2\n", Uint8Array.of(0x0d)).bytes, ascii("10 A=1\r20 B=2\r"));
  let d = decode(hexBytes("3130205052494e542022b6c5220d0a"));
  assert.ok(d.encoding === machineEncoding() && d.text === "10 PRINT \"ｶﾅ\"\r\n");
  const asCame = cat("10 A$=\"", [0xe9], "AB\"\r\n20 A=1:", [0x9a], "20\r\n30 PRINT \"", [0xe9], "\"\r\n");
  d = decode(asCame);
  const again = basicToMachine(d.text, CRLF);
  assert.ok(d.encoding === machineEncoding() && again.notes.some(n => n.includes("3 個")));
  assert.deepEqual(again.bytes, asCame);
  const kana = cat("10 PRINT \"", [0xc3, 0xbd], "\"\r\n");
  d = decode(kana);
  assert.ok(d.encoding.startsWith(machineEncoding()) && d.encoding.includes("UTF-8 としても"));
  assert.deepEqual(basicToMachine(d.text, CRLF).bytes, kana);
  d = decode(utf8("10 PRINT \"ﾃｽ\" ' テスト\n"));
  assert.ok(d.encoding === "UTF-8" && d.text.includes("ﾃｽ"));
  assert.equal(decode(cat([0xef, 0xbb, 0xbf], utf8("10 PRINT \"é\"\n"))).encoding, "UTF-8");
  d = decode(hexBytes("31302052454d2082a982c88abf8e9a20b6c50d0a323020454e440d0a"));
  const sjisSent = basicToMachine(d.text, CRLF);
  assert.equal(d.encoding, "Shift JIS");
  assert.deepEqual(sjisSent.bytes, cat("10 REM  ", [0xb6, 0xc5, 0x0d, 0x0a], "20 END\r\n"));
  assert.ok(!sjisSent.notes.some(n => n.includes("そのまま")));
  d = decode(utf8("10 PRINT\u00a0\"\u00a5100 \u00d7\"\r\n"));
  const latinSent = basicToMachine(d.text, CRLF);
  assert.ok(d.encoding.startsWith("UTF-8") && latinSent.notes.some(n => n.includes("省きました")));
  assert.deepEqual(latinSent.bytes, ascii("10 PRINT\"\\100 \"\r\n"));
  for (const [hex, space] of [["31302052454d208f898afa89bb0d0a323020454e440d0a", ""], ["31302052454d2093be935f955c0d0a323020454e440d0a", ""],
    ["31302052454d2082d082e782aa82c820e05f0d0a323020454e440d0a", " "], ["31302052454d20835c0d0a323020454e440d0a", ""]]) {
    d = decode(hexBytes(hex));
    assert.ok(d.encoding.startsWith("Shift JIS"), d.encoding);
    assert.deepEqual(basicToMachine(d.text, CRLF).bytes, ascii(`10 REM ${space}\r\n20 END\r\n`));
  }
  d = decode(cat([0xef, 0xbb, 0xbf], "10 END"));
  assert.ok(d.encoding === "UTF-8" && d.text === "10 END");
  const graphics = cat("10 PRINT \"", [0x8f, 0x8f, 0x8f, 0x8f], "\"\r\n20 PRINT \"", [0xe8], "A\"\r\n");
  d = decode(graphics);
  assert.ok(d.encoding.startsWith("Shift JIS") && d.encoding.includes("読み方"), d.encoding);
  d = decode(graphics, "machine");
  assert.ok(d.encoding.startsWith(machineEncoding()));
  assert.deepEqual(basicToMachine(d.text, CRLF).bytes, graphics);
  assert.ok(decode(kana, "utf8").text.includes("ý") && decode(graphics, "auto").encoding === decode(graphics).encoding);
  assert.throws(() => decode(graphics, "utf8"), /UTF-8/);
  assert.equal(READINGS.length, 4);
  const back = fromMachine(cat("10A=1\r20B$=\"", [0xb1, 0x5c, 0xec], "\"\n30END\r\n", [0x1a], "junk"));
  assert.ok(back.text === "10A=1\r\n20B$=\"ｱ\\?\"\r\n30END\r\n" && back.unknown === 1);
  assert.deepEqual(fromMachine(ascii("10\tA\r\n")), { text: "10\tA\r\n", unknown: 0 });
});

test("sources for the machine's assembler and C", () => {
  const r = sourceToMachine("\ufeffmain()\r\n{\r\n\r\n\tputs(\"ｱ\"); /* 漢 */\r\n}\x1a junk", CRLF, true);
  assert.equal(latin(r.bytes), "main()\r\n{\r\n\tputs(\"\xb1\"); /*  */\r\n}\r\n");
  assert.ok(r.lines === 4 && !r.numbered && r.isC && r.notes.some(n => n.includes("漢")));
  const n = sourceToMachine("10 ORG 100H\n20START: LD A,1\n30 RET\n", Uint8Array.of(0x0d), false);
  assert.ok(n.numbered && !n.isC && n.lines === 3 && latin(n.bytes) === "10 ORG 100H\r20START: LD A,1\r30 RET\r");
  assert.ok(!isNumbered(["10 A", "10 B"]) && !isNumbered(["10 A", " B"]) && isNumbered(["5main()", "10{"]));
  assert.ok(isCFile("a.C") && !isCFile("a.asm"));
  const g850 = PocketModel.G850, s = new SioSettings();
  const c = steps(g850, "sendSource", s, undefined, undefined, r).join("\n");
  assert.ok(c.includes("line number を no") && c.includes("2ndF → TEXT") && c.includes("置き換わります"));
  const a = steps(g850, "sendSource", s, undefined, undefined, n).join("\n");
  assert.ok(a.includes("line number を yes") && a.includes("2ndF → BASIC → A（Assembler）→ A") && a.includes("G100"));
  assert.ok(next(g850, "sendSource", s, "ready", undefined, undefined, undefined, r).includes("line number = no"));
});

test("settings", () => {
  const g850 = PocketModel.G850, other = PocketModel.OTHER;
  assert.ok(g850.defaults.speedByte === 0x04 && g850.defaults.formByte === 0x82);
  const s = new SioSettings(9600, 7, 2, "even", "LF", 0x1b);
  assert.deepEqual(SioSettings.fromWork(s.speedByte, s.formByte, s.endOfFile), s);
  assert.ok(s.bitsPerChar === 11 && Math.abs(new SioSettings(1200).wireTime(120) - 1000) < 1e-9);
  assert.ok(g850.bauds.includes(9600) && !other.bauds.includes(9600) && other.bauds.at(-1) === 4800);
});

test("sending and collecting", async () => {
  assert.deepEqual(splitLines(ascii("A\r\nB\r\nC"), CRLF).map(latin), ["A\r\n", "B\r\n", "C"]);
  const writes: Uint8Array[] = [];
  await send({ paced: false, write: async d => { writes.push(d); } }, ascii("1\r2\r"), Uint8Array.of(0x1a), new SioSettings(1200, 8, 1, "none", "CR"));
  assert.ok(writes.length === 3 && writes[2][0] === 0x1a);
  const c = new TextCollector(0x1a);
  let done = 0; c.onCompleted = () => done++;
  c.feed(ascii("10A")); c.feed(ascii("=1\r\n\x1a!!")); c.feed(ascii("more"));
  assert.ok(c.ended && done === 1 && latin(c.data) === "10A=1\r\n");
  const receiver = new HexReceiver();
  let got: HexTransfer | undefined; receiver.onCompleted = t => { got = t; };
  receiver.feed(formatHex([[0x100, CODE]], 16, "\r") + "\x1a");
  const image = got!.image();
  assert.ok("data" in image && image.start === 0x100);
  if ("data" in image) assert.deepEqual(image.data, CODE);
});

test("what the page says", () => {
  const settings = new SioSettings(), image = MachineImage.fromAsm("t.asm", SOURCE);
  const phases: Phase[] = ["notConnected", "noFile", "ready", "sending", "sent", "waiting", "received"];
  for (const m of PocketModel.ALL)
    for (const op of OPERATIONS) {
      const text = steps(m, op, settings, image, { start: 0x100, end: 0x109 }).join("\n");
      assert.ok(text.includes(m.textKey) && text.includes(m.hasFlowSetting ? "flow RS/CS" : "end of file 1A にする"), `${m.family} ${op}`);
      assert.equal(m.hasFlowSetting, text.includes("、flow "));
      for (const p of phases) assert.ok(next(m, op, settings, p, image, { start: 0x100, end: 0x109 }).length > 0);
    }
  const other = PocketModel.OTHER, g850 = PocketModel.G850;
  assert.ok(next(other, "sendBasic", settings, "ready").includes("TEXT（PC-E220 は SHIFT ＋ CAL）"));
  const os = steps(other, "sendBasic", settings).join("\n");
  assert.ok(os.includes("PC-E200 はメモリを消した直後が data bit 7") && os.includes("4800"));
  assert.ok(!steps(g850, "sendBasic", settings).join("\n").includes("PC-E200"));
  assert.ok(next(other, "sendBasic", settings, "notConnected").includes("8 ビット"));
  const mc = steps(g850, "sendMachineCode", settings, image).join("\n");
  for (const part of ["MON ↵", "USER109 ↵", "FREE:0100-0109", "R ↵", "INFO:0100-0109", "G103 ↵", "CALL &H103", "END の番地"]) assert.ok(mc.includes(part), part);
  assert.ok(next(g850, "sendMachineCode", settings, "ready", image).includes("USER109 ↵  R ↵"));
  for (const m of PocketModel.ALL) {
    assert.deepEqual([...m.monitorReadTail(settings)], m.family === "g850" ? [0x1a] : []);
    assert.equal(steps(m, "sendMachineCode", settings, image).join("\n").includes("（1Ah）"), m.family === "g850");
  }
  assert.ok(next(g850, "sendMachineCode", settings, "ready", image).includes("G103 ↵"));
  assert.ok(next(g850, "receiveMachineCode", settings, "waiting", undefined, { start: 0x100, end: 0x1ff }).includes("W100,1FF ↵"));
  assert.ok(settingNotes(other, settings.with({ baud: 9600 }), "sendBasic").some(n => n.includes("4800")));
  assert.ok(settingNotes(other, settings.with({ dataBits: 7 }), "sendBasic").some(n => n.includes("半角カナ")));
  assert.ok(settingNotes(other, settings.with({ flow: "none" }), "sendBasic").some(n => n.includes("CTS")));
});
