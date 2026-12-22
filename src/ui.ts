// Copied from romdump_web/src/ui.ts (2026-12-22); keep the two the same.
// Small pieces of the page shared by the G850 RomDump and Transfer pages: dialogs in place of the Windows message
// boxes, the sounds in place of SystemSounds, downloads, the log and the language.
import { isEnglish, L, setLanguage } from "./l10n";

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

/** Japanese or English: the saved choice, else the browser's language. */
export function initLanguage(key: string): void {
  setLanguage(localStorage.getItem(key) ?? navigator.language);
  document.documentElement.lang = isEnglish() ? "en" : "ja";
}

/** Sets the language and the fixed texts of the page: an element with data-en has its Japanese text kept in data-ja. */
export function applyLanguage(key: string, english?: boolean): void {
  if (english !== undefined) { localStorage.setItem(key, english ? "en" : "ja"); setLanguage(english ? "en" : "ja"); }
  document.documentElement.lang = isEnglish() ? "en" : "ja";
  for (const el of document.querySelectorAll<HTMLElement>("[data-en]")) {
    el.dataset.ja ??= el.textContent ?? "";
    el.textContent = isEnglish() ? el.dataset.en! : el.dataset.ja;
  }
  for (const el of document.querySelectorAll<HTMLElement>("[data-title-en]")) {
    el.dataset.titleJa ??= el.title;
    el.title = isEnglish() ? el.dataset.titleEn! : el.dataset.titleJa;
  }
  document.title = L(document.body.dataset.titleJa!, document.body.dataset.titleEn!);
}

/** A message with buttons; resolves to the value of the button pressed (undefined for Esc). The first button is the default. */
export function ask<T>(message: string, buttons: [label: string, value: T][], wide = false): Promise<T | undefined> {
  const dialog = document.createElement("dialog");
  dialog.className = wide ? "wide" : "";
  const text = document.createElement(wide ? "pre" : "p");
  text.textContent = message;
  const row = document.createElement("div");
  row.className = "buttons";
  dialog.append(text, row);
  document.body.append(dialog);
  return new Promise(resolve => {
    let result: T | undefined;
    for (const [label, value] of buttons) {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => { result = value; dialog.close(); };
      row.append(b);
    }
    dialog.onclose = () => { dialog.remove(); resolve(result); };
    dialog.showModal();
    (row.firstElementChild as HTMLButtonElement | null)?.focus();
  });
}

export const notice = (message: string, wide = false): Promise<unknown> => ask(message, [["OK", true]], wide);
export const confirmBox = async (message: string, yes = L("はい", "Yes"), no = L("いいえ", "No")): Promise<boolean> => (await ask(message, [[yes, true], [no, false]])) === true;

let audio: AudioContext | undefined;
/** "ok" a high tone, "warn" two low ones, "error" a long low one (as the Windows apps' Asterisk, Exclamation and Hand). */
export function beep(kind: "ok" | "warn" | "error"): void {
  try {
    audio ??= new AudioContext();
    const tones = kind === "ok" ? [[880, 0, 0.15]] : kind === "warn" ? [[440, 0, 0.12], [440, 0.18, 0.12]] : [[220, 0, 0.5]];
    for (const [freq, at, length] of tones) {
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.frequency.value = freq;
      gain.gain.value = 0.15;
      osc.connect(gain).connect(audio.destination);
      osc.start(audio.currentTime + at);
      osc.stop(audio.currentTime + at + length);
    }
  } catch { /* no sound */ }
}

export function download(name: string, data: Uint8Array | string, type = "application/octet-stream"): void {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

const pad = (n: number) => String(n).padStart(2, "0");
export function logLine(box: HTMLTextAreaElement, text: string): void {
  const t = new Date();
  box.value += `${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())} ${text}\n`;
  box.scrollTop = box.scrollHeight;
}

/** m:ss */
export const minSec = (ms: number): string => `${Math.floor(ms / 60000)}:${pad(Math.floor(ms / 1000) % 60)}`;
export const n0 = (n: number): string => n.toLocaleString("en-US");

/** Calls work for files dropped anywhere on the page. */
export function onDrop(work: (files: File[]) => void): void {
  addEventListener("dragover", e => { if (e.dataTransfer?.types.includes("Files")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } });
  addEventListener("drop", e => { if (e.dataTransfer?.files.length) { e.preventDefault(); work([...e.dataTransfer.files]); } });
}

/** Shows the steps text (as the Windows apps write it) as headings ("■"), numbered steps, sub-lines, bullets ("・") and notes ("△"). */
export function renderSteps(box: HTMLElement, lines: string[]): void {
  const items: HTMLElement[] = [];
  for (const line of lines) {
    if (line.trim().length === 0) continue;
    let el: HTMLElement, m: RegExpExecArray | null;
    if (line.startsWith("■")) { el = document.createElement("h3"); el.textContent = line.slice(1).trim(); }
    else if ((m = /^(\d+)\.\s*(.*)$/.exec(line))) { el = document.createElement("p"); el.className = "num"; el.dataset.n = m[1]; el.append(document.createElement("span")); el.lastChild!.textContent = m[2]; }
    else if (line.startsWith("△")) { el = document.createElement("p"); el.className = "note"; el.textContent = line; }
    else if (line.startsWith("・")) { el = document.createElement("p"); el.className = "dot"; el.textContent = line.slice(1); }
    else { el = document.createElement("p"); el.className = "sub"; el.textContent = line.trim(); }
    items.push(el);
  }
  box.replaceChildren(...items);
}

/** The badge at the top right: connected or not. */
export function showStatus(on: boolean, text: string): void {
  $("status").classList.toggle("on", on);
  $("statusText").textContent = text;
}
