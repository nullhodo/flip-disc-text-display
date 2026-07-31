# Flip Disc Text Display

フリップディスクディスプレイの挙動をシミュレートし、任意のテキストを動的に表示するWebアプリ。

## 概要

任意テキストのアニメーション表示、グリッド密度やディスク形状の変更、カラーパレットのカスタマイズ、JSONC形式による設定の保存・復元、およびWebCodecs API / mp4-muxer / webm-muxer を用いた高画質動画（MP4 / WebM）エクスポート機能を備えたp5.jsベースのシミュレーターです。

### 主な機能

- 任意の複数行テキストのアニメーション表示
- グリッドサイズ、ディスク比率、ディスク形状（丸型、四角型）の動的調整
- カラーパレットの選択および個別色のカスタマイズ
- アニメーションのタイミング制御（スキャン速度、待機時間、ランダム遅延）
- パラメータ設定の状態保存（Undo / Redo機能）
- パラメータ設定のJSONC形式による書き出しおよび読み込み
- 高解像度静止画およびMP4 / WebM動画のエクスポート

## 仕組み

- 描画ライブラリ: p5.js
- 動画出力 API・ライブラリ: WebCodecs API, mp4-muxer, webm-muxer, MediaRecorder API
- ツールチェーン / フォーマッター: Biome
- 言語: JavaScript (ES6+), HTML5, CSS3

### 構造

```text
FlipDisc/
├── index.html
├── style.css
├── README.md
├── package.json       - npmパッケージ・コマンド定義
├── biome.json         - Biome (フォーマッター/リンター) 設定
├── .gitignore
└── js/
    ├── constants.js   - 各種定数およびカラーパレット定義
    ├── state.js       - アプリケーション状態管理・履歴（Undo / Redo）
    ├── exporter.js    - 静止画・JSONC保存およびMP4/WebM動画レンダリング処理
    ├── ui.js          - コントロールパネルGUI構築・状態更新
    └── sketch.js      - p5.js描画コアロジック
```

## 使用方法

1. `index.html` をブラウザで開きます。
2. 画面左上のメニューアイコンをクリックして設定パネルを表示します。
3. 表示テキストやパラメータ、カラーパレットを自由に変更します。
4. 設定内容はJSONC形式で保存・復元が可能です。
5. 「🎬 REC 1 Loop MP4 (High Quality)」を押すと、1サイクルのアニメーションがオフラインで高品質にレンダリングされ、MP4形式の動画として保存されます（WebM出力も選択可能）。

## 開発コマンド

| コマンド | 実行内容 |
| -- | -- |
| `npm run check` | Biomeによるコードの構文・リンターチェック |
| `npm run format` | Biomeによる全コードの自動フォーマット |
| `npm run lint` | Biomeによる静的解析の実行 |
