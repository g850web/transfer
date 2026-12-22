# G850 Transfer Web — ブラウザで BASIC と機械語を送り受け

[English](README_en.md)

PC と SHARP のポケコン（PC-G850 シリーズ、PC-E200 / E220、PC-G815 シリーズ）の間で、BASIC、機械語、ソースを送り受けする Web アプリです。Windows アプリ [G850Transfer](https://github.com/litchi-gh/pc-g850_tools/tree/main/Transfer) を TypeScript に移したもので、手順と検査は同じです。11 ピンの SIO と PC を USB シリアルのケーブルでつないで使います。

**サイト：<https://g850web.github.io/transfer/>**

画面の「次にすること」に次にすること、左に本体と PC の手順が、選んだ機種と設定に合わせて出ます。

## 実機ではまだ確かめていません

この Web 版は、実機の 11 ピンでの送り受けを試していません。確かめたのは次のところまでです。

| 確かめたこと | 方法 |
|---|---|
| BASIC とソースの文字の置き換え（UTF-8、Shift JIS、本体の文字）、Intel HEX、BIN、アセンブル（`INCLUDE` も）、1 行ずつの送り方、受け取りの検査、手順の文 | 自動テスト（`tests/core.test.ts`。Windows 版のテストを移したもの） |
| BASIC と機械語を送ったときに書くバイト、BASIC と機械語の受け取りと保存、英語の表示 | Chrome での画面のテスト（`tests/e2e_test.py`。ポートの代わりにテスト用の口を使う） |

送り受けの手順そのものは、Windows 版で確かめています（[G850Transfer の README](https://github.com/litchi-gh/pc-g850_tools/tree/main/Transfer)）。

## 用意するもの

- ポケコンと、11 ピンを PC につなぐ USB シリアルのケーブル
- PC の Chrome か Edge（Web Serial を使うため。Firefox、Safari、スマホのブラウザでは使えません）

## できること

| すること | PC の側 |
|---|---|
| BASIC を送る | `.bas`（UTF-8 か Shift JIS）を本体の文字にして 1 行ずつ送る。最後にファイルの終わりのコード |
| 機械語を送る | `.asm`（アセンブルする）、Intel HEX（`.ihx`、`.hex`）、BIN（置く番地を入れる）を、モニタの `R` に送る |
| ソースを送る | `.asm`・`.c`・`.txt` の行を、本体のアセンブラや C のために送る |
| BASIC を受け取る | `.bas`（UTF-8）か、届いたままの `.txt` でダウンロード |
| 機械語を受け取る | モニタの `W` の Intel HEX を確かめ、BIN と Intel HEX でダウンロード（例 `W_0100-0109.bin`） |

## 使い方

1. サイトを開き、機種と通信の設定を、本体の TEXT → `Sio` → `Format` と同じにします（［最初の値］で 1200 bps、8 ビット、CR LF）。
2. ［接続］を押し、ブラウザーの一覧からケーブルのポートを選びます。
3. 「すること」を選び、ファイルを選んで（ページにドロップしても選べます）、「次にすること」と左の手順のとおりに本体と PC を操作します。

`INCLUDE` するファイルは、ソースと一緒に選びます。`g850.inc`、`e200.inc`、`g815.inc` は入っています。

## Windows 版との違い

| | Windows 版 | Web 版 |
|---|---|---|
| フロー制御 | RS/CS、Xon/Xoff、なし | RS/CS、なし（Web Serial に Xon/Xoff がないため） |
| 受け取ったものの保存 | 保存先を選ぶ | ダウンロード |
| 設定 | `%APPDATA%\G850Transfer\settings.json` | ブラウザーの中（localStorage） |
| `INCLUDE` するファイル | ソースのあるフォルダから読む | ソースと一緒に選ぶ |

選んだファイルも受け取ったものも、ブラウザーと PC の外へは送りません。

## 作る

Node.js 20 以上を使います。

```sh
npm install
npm run build    # docs/app.js を作る
npm run check    # 型の検査
npm test         # 自動テスト
uv run --no-project --with playwright python tests/e2e_test.py   # Chrome での画面のテスト（build のあと）
```

`src/asm/` は [PC-G850 開発ツールの VS Code 拡張](https://github.com/litchi-gh/pc-g850_tools/tree/main/VSCodeExtensions/pc-g850-devtools)のアセンブラを、そのまま写したものです。直すときは元を直して、写し直します。`docs/` をそのまま GitHub Pages で配ります。

## ライセンス

[MIT](LICENSE)

画面の文字のフォント DotGothic16（`docs/fonts/`）は、SIL Open Font License 1.1 です（[docs/fonts/OFL.txt](docs/fonts/OFL.txt)）。
