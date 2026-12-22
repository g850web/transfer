// Copied from romdump_web/src/serial.ts (2026-12-22); keep the two the same.
// The serial port through Web Serial (Chrome and Edge on a PC). It is set as G850RomDump and G850Transfer set their
// COM port (pc-g850_tools/Transfer/src/G850Transfer.Gui/SerialPortLink.cs): DTR on, RTS on when the hardware flow
// control does not drive it, and a write that waits longer than 15 seconds (on CTS) fails.

export interface PortSettings {
  baudRate: number;
  dataBits?: 7 | 8;
  stopBits?: 1 | 2;
  parity?: ParityType;
  /** RTS/CTS ("hardware") or none. Web Serial has no Xon/Xoff. */
  flow: "hardware" | "none";
}

export const serialSupported = (): boolean => typeof navigator !== "undefined" && "serial" in navigator;

export class SerialLink {
  private closing = false;
  private reader?: ReadableStreamDefaultReader<Uint8Array>;
  private reading?: Promise<void>;

  private constructor(private readonly port: SerialPort, readonly name: string) {}

  /**
   * Asks the user for a port (the browser's own list) and opens it. Undefined when the user closed the list.
   * @param onData bytes from the pocket computer
   * @param onLost the port went away (the cable came off) or could not be read any more
   */
  static async open(settings: PortSettings, onData: (data: Uint8Array) => void, onLost: (message: string) => void): Promise<SerialLink | undefined> {
    let port: SerialPort;
    try { port = await navigator.serial.requestPort(); }
    catch (e) { if ((e as DOMException).name === "NotFoundError") return undefined; throw e; }
    await port.open({ baudRate: settings.baudRate, dataBits: settings.dataBits ?? 8, stopBits: settings.stopBits ?? 1, parity: settings.parity ?? "none", flowControl: settings.flow, bufferSize: 65536 });
    try { await port.setSignals(settings.flow === "hardware" ? { dataTerminalReady: true } : { dataTerminalReady: true, requestToSend: true }); }
    catch { /* some adapters do not take it; the transfer may still work */ }
    const info = port.getInfo();
    const name = info.usbVendorId !== undefined ? `USB ${hex(info.usbVendorId)}:${hex(info.usbProductId ?? 0)}` : "serial";
    const link = new SerialLink(port, name);
    link.reading = link.readLoop(onData, onLost);
    return link;
  }

  private async readLoop(onData: (data: Uint8Array) => void, onLost: (message: string) => void): Promise<void> {
    while (!this.closing && this.port.readable) {
      this.reader = this.port.readable.getReader();
      try {
        for (;;) {
          const { value, done } = await this.reader.read();
          if (done) break;
          if (value && value.length !== 0) onData(value);
        }
      } catch (e) {
        // A framing or parity error ends this stream only; readable gives a new one. A lost device ends it for good.
        if (!this.closing && (e as DOMException).name === "NetworkError") { onLost((e as Error).message); return; }
      } finally {
        this.reader.releaseLock();
        this.reader = undefined;
      }
    }
    if (!this.closing) onLost("closed");
  }

  /** Hands the bytes to the port. Throws a TimeoutError when they do not go within the time (the other end holds CTS off). */
  async write(data: Uint8Array, timeoutMs = 15000): Promise<void> {
    if (!this.port.writable) throw new Error("the port cannot be written");
    const writer = this.port.writable.getWriter();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        writer.write(data),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new DOMException("write timed out", "TimeoutError")), timeoutMs); }),
      ]);
    } catch (e) {
      await writer.abort().catch(() => undefined);   // drop what still waits, so that the port can be written again
      throw e;
    } finally {
      clearTimeout(timer);
      writer.releaseLock();
    }
  }

  async close(): Promise<void> {
    this.closing = true;
    await this.reader?.cancel().catch(() => undefined);
    await this.reading;
    // A removed USB adapter makes close throw.
    await this.port.close().catch(() => undefined);
  }
}

const hex = (n: number) => n.toString(16).toUpperCase().padStart(4, "0");

/** The bytes as they came, one character a byte (the Windows apps read the port as Latin-1). */
export function latin1(data: Uint8Array): string {
  let text = "";
  for (let i = 0; i < data.length; i += 8192) text += String.fromCharCode(...data.subarray(i, i + 8192));
  return text;
}
