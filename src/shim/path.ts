// node:path for the browser: the assembler only sees the virtual files of this page ("/src/x.asm", "/inc/g850.inc").
export const sep = "/";
export const isAbsolute = (p: string): boolean => p.startsWith("/");
export function resolve(...parts: string[]): string {
  const out: string[] = [];
  for (const part of parts) {
    if (isAbsolute(part)) out.length = 0;
    for (const s of part.split("/")) {
      if (s === "" || s === ".") continue;
      if (s === "..") out.pop(); else out.push(s);
    }
  }
  return "/" + out.join("/");
}
export const dirname = (p: string): string => resolve(p, "..");
