// Port of pc-g850_tools/Transfer/src/G850Transfer.Core/Guide.cs (2026-12-22): what to do on the pocket computer, for
// the model, the operation and the settings. The keys and screens were seen on the ROMs in the PC-G850 emulator.
import { L } from "../l10n";
import { hex4 } from "./intelHex";
import { MachineImage } from "./machineCode";
import { PocketModel, SioSettings } from "./sio";
import { SourceResult } from "./text";

/** What the page does. */
export type Operation = "sendBasic" | "sendMachineCode" | "receiveBasic" | "receiveMachineCode" | "sendSource";
export const OPERATIONS: readonly Operation[] = ["sendBasic", "sendMachineCode", "sendSource", "receiveBasic", "receiveMachineCode"];
export const isSend = (op: Operation): boolean => op === "sendBasic" || op === "sendMachineCode" || op === "sendSource";

/** Where the work stands, for the box at the top. */
export type Phase = "notConnected" | "noFile" | "ready" | "sending" | "sent" | "waiting" | "received";

export type Range = { start: number; end: number } | undefined;
const hx = (n: number) => n.toString(16).toUpperCase();
const SET = () => L("（↑↓ で項目、←→ で値。値を変えたら、そのつど、その項目で ↵ を押して記録する）", " (↑↓ for the item, ←→ for the value; after each change press ↵ on that item to keep it)");

/** The Format line: how to set the machine as the PC is set. */
export function formatLine(m: PocketModel, s: SioSettings): string {
  const flow = m.hasFlowSetting ? L(`、flow ${s.flowName}`, `, flow ${s.flowName}`) : "";
  const eof = s.endOfFile.toString(16).toUpperCase().padStart(2, "0");
  return L(`${m.textKey} → S（Sio）→ F（Format）で baud rate ${s.baud}、data bit ${s.dataBits}、stop bit ${s.stopBits}、parity ${s.parity}、end of line ${s.lineEndName}、end of file ${eof}${flow} にする`,
    `${m.textKey} → S (Sio) → F (Format): baud rate ${s.baud}, data bit ${s.dataBits}, stop bit ${s.stopBits}, parity ${s.parity}, end of line ${s.lineEndName}, end of file ${eof}${flow}`) + SET();
}

/** Things about the settings that will not work, or need care, on this model. */
export function settingNotes(m: PocketModel, s: SioSettings, op: Operation): string[] {
  const notes: string[] = [];
  if (!m.bauds.includes(s.baud)) notes.push(L(`${m.shortName} の Format は ${m.bauds.at(-1)} bps までです。速さを下げてください`, `The Format of ${m.shortName} goes up to ${m.bauds.at(-1)} bps. Lower the speed`));
  if (!m.hasFlowSetting && s.flow !== "rtscts")
    notes.push(L(`${m.shortName} の Format には flow の項目がありません。本体は送る前にいつも CTS を待つので、PC のフロー制御は RS/CS（RTS/CTS）にします`,
      `The Format of ${m.shortName} has no flow item. The machine always waits for CTS before it sends, so set the PC's flow control to RS/CS (RTS/CTS)`));
  if (m.hasFlowSetting && s.flow === "none")
    notes.push(L("本体は flow が none でも、送る前に CTS を待ちます（ROM）。ケーブルが RTS/CTS をつないでいないと本体から送れません", "Even with flow none the machine waits for CTS before it sends (ROM). Without RTS/CTS in the cable it cannot send"));
  if (s.dataBits === 7 && (op === "sendBasic" || op === "receiveBasic" || op === "sendSource"))
    notes.push(L("data bit が 7 だと、半角カナ（A1h〜DFh）が正しく届きません。カナがあるなら 8 にします", "With data bit 7 the half-width katakana (A1h-DFh) do not come through. Use 8 if there are any"));
  return notes;
}

/** All the steps, for the box on the left. */
export function steps(m: PocketModel, op: Operation, s: SioSettings, image?: MachineImage, range?: Range, source?: SourceResult): string[] {
  const eof = s.endOfFile.toString(16).toUpperCase().padStart(2, "0");
  const lines: string[] = [
    L("■ 準備", "■ Getting ready"),
    L("1. 11 ピンと PC を USB シリアルのケーブルでつなぎ、上で設定を選んで［接続］（ポートはブラウザーの一覧で選ぶ）", "1. Connect the 11-pin port to the PC with a USB serial cable, set the line above and press [Connect] (choose the port in the browser's list)"),
    L(`2. 本体: ${formatLine(m, s)}（同じなら要りません）`, `2. Machine: ${formatLine(m, s)} (not needed when they are the same)`),
  ];
  if (m.family === "other")
    lines.push(
      L("   ・機種で違う所: PC-E220 の TEXT は SHIFT ＋ CAL（CAL の上の TEXT）。ほかは TEXT キー", "   ・Differences: on the PC-E220, TEXT is SHIFT + CAL (TEXT above CAL); the others have a TEXT key"),
      L("   ・PC-E200 はメモリを消した直後が data bit 7・end of line CR です。Format で data bit 8・end of line CR LF にします", "   ・The PC-E200 starts with data bit 7 and end of line CR after a memory clear. Set data bit 8 and CR LF in Format"),
      L("   ・Format に flow の項目はありません。速さは 4800 まで", "   ・Format has no flow item. The speed goes up to 4800"));
  switch (op) {
    case "sendBasic":
      lines.push("",
        L("■ BASIC を送る（本体は TEXT の Sio で受けて、BASIC に変える）", "■ Sending BASIC (the machine takes it in TEXT's Sio and turns it into BASIC)"),
        L("3. 上の「ファイル」で .bas を選ぶ（UTF-8 か Shift JIS。行番号のない行と本体にない文字は省きます）", "3. Choose the .bas in \"File\" above (UTF-8 or Shift JIS; lines with no number and characters the machine lacks are left out)"),
        L(`4. 本体: ${m.textKey} → S（Sio）→ L（Load）。--- RECEIVING --- が出て待ちます`, `4. Machine: ${m.textKey} → S (Sio) → L (Load). --- RECEIVING --- shows and it waits`),
        L(`5. PC: ［送る］。最後にファイルの終わりのコード（${eof}h）を送ると、本体は Sio のメニューに戻ります`, `5. PC: [Send]. Last it sends the end-of-file code (${eof}h), and the machine goes back to the Sio menu`),
        L("6. 本体: BREAK → B（Basic）→ B（Basic←text）で BASIC のプログラムにする", "6. Machine: BREAK → B (Basic) → B (Basic←text) makes it a BASIC program"),
        L(`7. 本体: ${m.basicKey} キーで BASIC に戻り、RUN ↵`, `7. Machine: back to BASIC with the ${m.basicKey} key, and RUN ↵`),
        "",
        L("・BASIC の LOAD \"COM:\" は使えません（ERROR 95）。TEXT の Sio を通します", "・BASIC's LOAD \"COM:\" does not work (ERROR 95); it goes through TEXT's Sio"));
      break;
    case "sendMachineCode": {
      const user = image?.userCommand ?? L("USER（終わりの番地）", "USER(end address)");
      const area = image ? L(`（0100h〜${hex4(image.userEnd)}h を機械語の領域にする。送るのは ${hex4(image.low)}h〜${hex4(image.high)}h の ${image.size} バイト）`,
        ` (makes 0100h-${hex4(image.userEnd)}h the machine-code area; it sends the ${image.size} bytes at ${hex4(image.low)}h-${hex4(image.high)}h)`) : "";
      lines.push("",
        L("■ 機械語の領域を取る", "■ Reserving the machine-code area"),
        L(`3. 本体: ${m.basicKey} キーで BASIC の RUN モードにし、MON ↵（* が出る）`, `3. Machine: the ${m.basicKey} key for BASIC's RUN mode, then MON ↵ (* shows)`),
        L(`4. 本体: ${user} ↵${area}`, `4. Machine: ${user} ↵${area}`),
        image ? L(`   FREE:0100-${hex4(image.userEnd)} と出れば取れています`, `   FREE:0100-${hex4(image.userEnd)} shows when it is reserved`) : L("   FREE:0100-… と出れば取れています", "   FREE:0100-… shows when it is reserved"),
        "",
        L("■ 送る（モニタの R）", "■ Sending (the monitor's R)"),
        L("5. 本体: R ↵（本体が待ちます）", "5. Machine: R ↵ (it waits)"),
        m.monitorReadTakesEndOfFile
          ? L(`6. PC: ［送る］。Intel HEX を 1 行ずつ送り、最後にファイルの終わりのコード（${eof}h）を送ります（R はこれで終わります。種類 05 の行は送りません）`, `6. PC: [Send]. It sends the Intel HEX line by line and last the end-of-file code (${eof}h), which ends R (type 05 records are not sent)`)
          : L("6. PC: ［送る］。Intel HEX を 1 行ずつ送ります（R は終わりの行 :00000001FF で終わります。種類 05 の行は送りません）", "6. PC: [Send]. It sends the Intel HEX line by line (R ends at the end record :00000001FF; type 05 records are not sent)"),
        image ? L(`7. 本体に ${image.infoText} と出れば入っています`, `7. It is in when the machine shows ${image.infoText}`) : L("7. 本体に INFO:…… と出れば入っています", "7. It is in when the machine shows INFO:……"),
        "",
        L("■ 動かす", "■ Running it"),
        image ? L(`8. モニタで ${image.runCommand} ↵（RET で * に戻ります）、または ${m.basicKey} キーで BASIC に戻って ${image.callCommand} ↵`, `8. In the monitor ${image.runCommand} ↵ (RET comes back to *), or back in BASIC with the ${m.basicKey} key, ${image.callCommand} ↵`)
          : L("8. モニタで G（番地）↵、または BASIC で CALL &H（番地）↵", "8. In the monitor G(address) ↵, or in BASIC CALL &H(address) ↵"));
      if (image) lines.push(image.start === undefined
        ? L(`   実行の番地: END に番地がないので、いちばん前の ${hex4(image.low)}h としています`, `   Run address: END has none, so the lowest, ${hex4(image.low)}h`)
        : L(`   実行の番地: ${hex4(image.run)}h（END の番地、または Intel HEX の開始番地の行）`, `   Run address: ${hex4(image.run)}h (the address of END, or the start record of the Intel HEX)`));
      lines.push(L("・止めるときは、* が出るまで BREAK を押し続けます", "・To stop, hold BREAK until * shows"));
      if (image) for (const w of image.warnings()) lines.push("△ " + w);
      break;
    }
    case "sendSource": {
      // The keys of the machine's assembler and C were tried on the PC-G850 series' ROMs; on the others only the print over the keys is told.
      const g850 = m.family === "g850";
      const lineNumber = !source ? L("yes（行番号つきのファイル）か no（行番号のないファイル）", "yes (a file with line numbers) or no (a file without)")
        : source.numbered ? L("yes（このファイルは行番号つき）", "yes (this file has line numbers)") : L("no（このファイルは行番号なし。本体が 10、20 … と付けます）", "no (this file has no line numbers; the machine numbers it 10, 20 …)");
      lines.push("",
        L("■ ソースを送る（本体のアセンブラ・C のソースを TEXT の Sio で受ける）", "■ Sending a source (for the machine's assembler or C, taken in TEXT's Sio)"),
        L("3. 上の「ファイル」で .asm・.c・.txt を選ぶ（UTF-8 か Shift JIS。行はそのまま送り、空の行と本体にない文字は省きます）", "3. Choose the .asm, .c or .txt in \"File\" above (UTF-8 or Shift JIS; lines go as they are, empty lines and characters the machine lacks are left out)"),
        L(`4. 本体: ${m.textKey} → S（Sio）→ F（Format）で line number を ${lineNumber} にする`, `4. Machine: ${m.textKey} → S (Sio) → F (Format): line number ${lineNumber}`) + SET(),
        L("5. 本体: BREAK → L（Load）。--- RECEIVING --- が出て待ちます。TEXT に前の文があっても、受けたもので置き換わります", "5. Machine: BREAK → L (Load). --- RECEIVING --- shows and it waits. What TEXT held is replaced by what comes"),
        L(`6. PC: ［送る］。最後にファイルの終わりのコード（${eof}h）を送ると、本体は Sio のメニューに戻ります`, `6. PC: [Send]. Last it sends the end-of-file code (${eof}h), and the machine goes back to the Sio menu`),
        "",
        source?.isC ? L("■ C で動かす", "■ Running it as C") : L("■ アセンブルして動かす", "■ Assembling and running it"));
      if (source?.isC)
        lines.push(...(g850
          ? [L(`7. 本体: BREAK を 2 回で TEXT を出て、${m.basicKey} キーで BASIC に戻る`, `7. Machine: BREAK twice leaves TEXT; back to BASIC with the ${m.basicKey} key`),
            L("8. 本体: 2ndF → TEXT で C のメニュー。G（Go）でコンパイルして動かします（*EXIT (行番号) で終わり）", "8. Machine: 2ndF → TEXT opens the C menu; G (Go) compiles and runs it (it ends with *EXIT (line))")]
          : [L("7. 本体: BASIC に戻り、C のメニュー（キーの上に C と印字された所）から Go でコンパイルして動かします（この機種のキーは試していません）", "7. Machine: back in BASIC, Go in the C menu (the key with C printed over it) compiles and runs it (the keys of these models were not tried)")]));
      else
        lines.push(...(g850
          ? [L(`7. 本体: BREAK を 2 回で TEXT を出て、${m.basicKey} キーで RUN モード。先に MON ↵ USER（終わりの番地）↵ で機械語の領域を取り、${m.basicKey} キーで戻る`, `7. Machine: BREAK twice leaves TEXT; the ${m.basicKey} key for RUN mode. First reserve the machine-code area with MON ↵ USER(end address) ↵, then back with the ${m.basicKey} key`),
            L("8. 本体: 2ndF → BASIC → A（Assembler）→ A（Asm）でアセンブル。complete ! が出れば組めています", "8. Machine: 2ndF → BASIC → A (Assembler) → A (Asm) assembles it; complete ! shows when it is done"),
            L("9. 本体: CLS でモニタへ。G100 ↵ のように打って動かします", "9. Machine: CLS to the monitor, then run it with G100 ↵ or such")]
          : [L("7. 本体: 先にモニタの USER で機械語の領域を取り、アセンブラ（キーの上に ASMBL と印字された所）でアセンブルします（この機種のキーは試していません）", "7. Machine: reserve the area with the monitor's USER, then assemble with the assembler (the key with ASMBL printed over it; the keys of these models were not tried)")]));
      lines.push(L("・BASIC のプログラムは「BASIC を送る」で送ります（行番号のない行を省きます）", "・Send BASIC programs with \"Send BASIC\" (it leaves out lines with no number)"));
      break;
    }
    case "receiveBasic":
      lines.push("",
        L("■ BASIC を受け取る（本体は BASIC を TEXT にして、Sio で送る）", "■ Receiving BASIC (the machine turns BASIC into TEXT and sends it by Sio)"),
        L("3. PC: ［受け取る］を押して待つ", "3. PC: press [Receive] and wait"),
        L(`4. 本体: ${m.textKey} → B（Basic）→ T（Text←basic）。TEXT に前の文章があると TEXT DELETE OK? と聞くので Y`, `4. Machine: ${m.textKey} → B (Basic) → T (Text←basic). When TEXT holds text it asks TEXT DELETE OK?; answer Y`),
        L("5. 本体: S（Sio）→ S（Save）。--- SENDING --- が出て送ります", "5. Machine: S (Sio) → S (Save). --- SENDING --- shows and it sends"),
        L(`6. PC: ファイルの終わりのコード（${eof}h）が届くと受け終わります。［保存...］で .bas（UTF-8）か、届いたままの .txt に`, `6. PC: it ends when the end-of-file code (${eof}h) comes. [Save...] as .bas (UTF-8) or as the .txt as it came`),
        "",
        L("・T で作った文は、空白の入り方が打ち込んだときと違うことがあります（10 A=1 は 10A=1、ASC(A$) は ASC (A$) になります）", "・Text made by T may differ in spaces from what was typed (10 A=1 becomes 10A=1, ASC(A$) becomes ASC (A$))"),
        L("・BASIC の SAVE \"COM:\" は使えません（ERROR 95）。TEXT の Sio を通します", "・BASIC's SAVE \"COM:\" does not work (ERROR 95); it goes through TEXT's Sio"));
      break;
    case "receiveMachineCode": {
      const w = range ? `W${hx(range.start)},${hx(range.end)}` : L("W（先頭）,（終わり）", "W(start),(end)");
      lines.push("",
        L("■ 機械語を受け取る（モニタの W）", "■ Receiving machine code (the monitor's W)"),
        L("3. PC: 上の「範囲」に先頭と終わりの番地を入れて、［受け取る］を押して待つ", "3. PC: put the start and end addresses in \"Range\" above, press [Receive] and wait"),
        L(`4. 本体: ${m.basicKey} キーで BASIC の RUN モードにし、MON ↵`, `4. Machine: the ${m.basicKey} key for BASIC's RUN mode, then MON ↵`),
        L(`5. 本体: ${w} ↵。Intel HEX が届きます`, `5. Machine: ${w} ↵. The Intel HEX comes`),
        L("6. PC: 1 行ごとのチェックサムと番地を確かめます。［保存...］で BIN と Intel HEX を保存（ファイル名に番地の範囲が入ります）", "6. PC: it checks each line's checksum and the addresses. [Save...] saves a BIN and an Intel HEX (the names carry the range)"));
      break;
    }
  }
  const notes = settingNotes(m, s, op);
  if (notes.length !== 0) lines.push("", L("■ 設定の注意", "■ About the settings"), ...notes.map(n => "△ " + n));
  lines.push("",
    L("■ うまくいかないとき", "■ When it does not work"),
    L("・本体と PC の速さ、data bit、stop bit、parity、行の終わりを同じにする", "・Set the same speed, data bit, stop bit, parity and line end on both"),
    L("・本体は送る前に CTS（PC の RTS）を待ちます。ケーブルが RTS/CTS をつないでいるか確かめる", "・The machine waits for CTS (the PC's RTS) before it sends. Check that the cable connects RTS/CTS"));
  return lines;
}

/** The box at the top: the next thing to do. */
export function next(m: PocketModel, op: Operation, s: SioSettings, phase: Phase, image?: MachineImage, range?: Range, result?: string, source?: SourceResult): string {
  if (phase === "notConnected")
    return L(`［接続］を押してポートを選んでください。本体は ${m.textKey} → S → F で同じ設定にします（左の手順）`, `Press [Connect] and choose the port. Set the machine the same in ${m.textKey} → S → F (the steps on the left)`)
      + (m.family === "other" ? L("\nPC-E200 は最初が 7 ビット・CR なので、Format で 8 ビット・CR LF にします", "\nThe PC-E200 starts with 7 bits and CR: set 8 bits and CR LF in Format") : "");
  const sending = L("送っています。本体はそのまま待ってください", "Sending. Let the machine wait");
  switch (op) {
    case "sendBasic":
      return phase === "noFile" ? L("送る .bas を「ファイル」で選んでください", "Choose the .bas to send in \"File\"")
        : phase === "sending" ? sending
        : phase === "sent" ? L(`送りました。本体で  BREAK → B → B（Basic←text）→ ${m.basicKey} → RUN ↵`, `Sent. On the machine:  BREAK → B → B (Basic←text) → ${m.basicKey} → RUN ↵`)
        : L(`本体で  ${m.textKey} → S → L（Load）と打ち、--- RECEIVING --- が出たら［送る］`, `On the machine  ${m.textKey} → S → L (Load); when --- RECEIVING --- shows, [Send]`);
    case "sendMachineCode":
      if (!image || phase === "noFile") return L("送る機械語（.asm、.hex、.bin）を「ファイル」で選んでください", "Choose the machine code to send (.asm, .hex, .bin) in \"File\"");
      return phase === "sending" ? sending
        : phase === "sent" ? L(`本体に ${image.infoText} と出れば入っています。動かすには  ${image.runCommand} ↵（BASIC では ${image.callCommand}）`, `It is in when the machine shows ${image.infoText}. Run it with  ${image.runCommand} ↵ (in BASIC ${image.callCommand})`)
        : L(`本体で  MON ↵  ${image.userCommand} ↵  R ↵  と打ってから［送る］（0100h〜${hex4(image.userEnd)}h を機械語の領域にします）\n入ったら  ${image.runCommand} ↵ で動きます（BASIC では ${image.callCommand}）`,
          `On the machine  MON ↵  ${image.userCommand} ↵  R ↵, then [Send] (0100h-${hex4(image.userEnd)}h becomes the machine-code area)\nOnce in, it runs with  ${image.runCommand} ↵ (in BASIC ${image.callCommand})`);
    case "sendSource": {
      const yesNo = !source ? "yes / no" : source.numbered ? "yes" : "no";
      const after = source?.isC
        ? (m.family === "g850" ? L("BREAK → BREAK → BASIC → 2ndF → TEXT → G で動かします", "BREAK → BREAK → BASIC → 2ndF → TEXT → G runs it") : L("C のメニューの Go で動かします", "Go in the C menu runs it"))
        : (m.family === "g850" ? L("BREAK → BREAK → BASIC（USER で領域を取ってから）→ 2ndF → BASIC → A → A でアセンブル", "BREAK → BREAK → BASIC (reserve the area with USER first) → 2ndF → BASIC → A → A assembles it") : L("アセンブラ（ASMBL）でアセンブルします", "assemble it with the assembler (ASMBL)"));
      return phase === "noFile" ? L("送るソース（.asm、.c、.txt）を「ファイル」で選んでください", "Choose the source to send (.asm, .c, .txt) in \"File\"")
        : phase === "sending" ? sending
        : phase === "sent" ? L(`送りました。本体で  ${after}`, `Sent. On the machine:  ${after}`)
        : L(`本体で  ${m.textKey} → S → F で line number = ${yesNo}、BREAK → L（Load）と打ち、--- RECEIVING --- が出たら［送る］`, `On the machine  ${m.textKey} → S → F: line number = ${yesNo}, then BREAK → L (Load); when --- RECEIVING --- shows, [Send]`);
    }
    case "receiveBasic":
      return phase === "waiting" ? L(`待っています。本体で  ${m.textKey} → B → T（Text←basic）→ S → S（Save）`, `Waiting. On the machine  ${m.textKey} → B → T (Text←basic) → S → S (Save)`)
        : phase === "received" ? result ?? L("受け取りました。［保存...］を押してください", "Received. Press [Save...]")
        : L("［受け取る］を押してから、本体で TEXT の Sio の Save をします", "Press [Receive], then Save in TEXT's Sio on the machine");
    default: {
      const w = range ? `W${hx(range.start)},${hx(range.end)}` : L("W（先頭）,（終わり）", "W(start),(end)");
      return phase === "waiting" ? L(`待っています。本体のモニタで  ${w} ↵（MON ↵ でモニタに入ります）`, `Waiting. In the machine's monitor  ${w} ↵ (MON ↵ enters the monitor)`)
        : phase === "received" ? result ?? L("受け取りました。［保存...］を押してください", "Received. Press [Save...]")
        : L(`範囲を入れて［受け取る］を押してから、本体のモニタで  ${w} ↵`, `Put in the range, press [Receive], then in the machine's monitor  ${w} ↵`);
    }
  }
}
