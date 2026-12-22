// node:fs for the browser: the assembler reads files only through the host the page gives it.
export function readFileSync(): never { throw new Error("no file system"); }
