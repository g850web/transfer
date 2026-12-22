"""画面を Chrome で通して確かめる。リポジトリの一番上のフォルダで、npm run build のあとに実行する：

    uv run --no-project --with playwright python tests/e2e_test.py

docs/ を手元のサーバーで配り、?test で開く（ポートの代わりに、書いたものを覚え、受けたことにする文字を渡せる）。
BASIC と、アセンブラのソース（g850.inc を INCLUDE）を送ったときに書かれるバイト、BASIC と機械語を受け取って
保存したファイル、英語の表示を確かめる。外へは何も送らない。
"""

import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


def record(address, data, kind=0):
    body = bytes([len(data), address >> 8 & 0xFF, address & 0xFF, kind]) + data
    return ":" + body.hex().upper() + f"{-sum(body) & 0xFF:02X}\r\n"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def check(ok, message):
    if not ok:
        raise AssertionError(message)
    print("ok:", message)


def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT / "docs")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_address[1]}/?test"
    out = ROOT / "out"
    out.mkdir(exist_ok=True)

    with sync_playwright() as play:
        browser = play.chromium.launch(channel="chrome", headless=True)
        page = browser.new_context(locale="ja-JP", accept_downloads=True).new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        page.evaluate("localStorage.clear()")
        page.reload()
        page.evaluate("g850test.connect()")
        check("接続中" in page.inner_text("#status"), "テスト用のポートで接続になる")

        # BASIC を送る：行番号のない行は落ち、行の終わりは CR LF、最後に 1Ah。
        page.click("label[for=op-sendBasic]")
        page.set_input_files("#fileInput", files=[{"name": "hello.bas", "mimeType": "text/plain",
                                                   "buffer": "10 PRINT \"HELLO\"\n20 GOTO 10\n".encode()}])
        page.wait_for_function("document.querySelector('#content').textContent.includes('2 行')")
        page.click("#send")
        page.wait_for_function("document.querySelector('#progressText').textContent === '送りました'")
        sent = bytes(page.evaluate("g850test.written"))
        check(sent == b'10 PRINT "HELLO"\r\n20 GOTO 10\r\n\x1a', f"BASIC は CR LF の行と最後の 1Ah で送る {sent!r}")

        # アセンブラのソースを機械語にして送る（g850.inc は同梱のものを使う）。
        page.evaluate("g850test.written.length = 0")
        page.click("label[for=op-sendMachineCode]")
        src = "INCLUDE \"g850.inc\"\n    ORG 0100H\nSTART: LD A,41H\n    CALL PUTCHR\n    RET\n"
        page.set_input_files("#fileInput", files=[{"name": "a.asm", "mimeType": "text/plain", "buffer": src.encode()}])
        page.wait_for_function("document.querySelector('#content').textContent.includes('0100h')")
        page.click("#send")
        page.wait_for_function("document.querySelector('#progressText').textContent === '送りました'")
        sent = bytes(page.evaluate("g850test.written")).decode("latin1")
        check(sent.startswith(":060100003E41CD") and sent.endswith(":00000001FF\r\n\x1a"), f"ソースをアセンブルして Intel HEX で送る（g850.inc は同梱） {sent!r}")

        # BASIC を受け取って .bas に保存する。
        page.click("label[for=op-receiveBasic]")
        page.click("#receive")
        page.evaluate("g850test.feed('10 PRINT 1\\r\\n20 END\\r\\n\\x1a')")
        page.wait_for_function("!document.querySelector('#save').disabled")
        page.click("#save")
        with page.expect_download() as d:
            page.get_by_role("button", name="BASIC（UTF-8）.bas").click()
        path = out / "received.bas"
        d.value.save_as(path)
        check(path.read_bytes() == b"10 PRINT 1\r\n20 END\r\n", "受け取った BASIC を .bas に保存する")

        # 機械語を受け取って BIN と Intel HEX に保存する。
        page.click("label[for=op-receiveMachineCode]")
        page.fill("#rangeStart", "0100")
        page.fill("#rangeEnd", "0103")
        page.click("#receive")
        page.evaluate(f"g850test.feed({(record(0x100, bytes([1, 2, 3, 4])) + ':00000001FF' + chr(13) + chr(10))!r})")
        page.wait_for_function("!document.querySelector('#save').disabled")
        with page.expect_download() as d1:
            page.click("#save")
        path = out / d1.value.suggested_filename
        d1.value.save_as(path)
        check(path.name == "W_0100-0103.bin" and path.read_bytes() == bytes([1, 2, 3, 4]), "受け取った機械語を W_0100-0103.bin に保存する")

        # 英語にする。
        page.click("#en")
        check(page.inner_text("#save") == "Save...", "ボタンが英語になる")
        check("Received" in page.inner_text("#next"), "受け取った結果も英語になる")
        check(not errors, f"ページのエラーがない {errors}")
        browser.close()
    server.shutdown()


if __name__ == "__main__":
    main()
