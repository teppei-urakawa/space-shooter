# GALACTIC STRIKER

ブラウザで動くスペースシューターゲームです。バニラ JS + Canvas API のみで実装されており、ビルド不要ですぐに遊べます。

## 遊び方

```bash
python -m http.server 8000
```

ブラウザで `http://localhost:8000` を開いてください。

> ES6 modules を使用しているため、`file://` での直接起動は動作しません。HTTP サーバーが必要です。

## 操作方法

| 操作 | 内容 |
|------|------|
| マウス移動 / タッチ | 自機を左右に動かす |
| クリック / タップ | 弾を発射する |

## ゲーム内容

- **船**: 6 種類のカラーバリアント（NOVA / STORM / SOLAR / VENOM / BLAZE / GHOST）
- **難易度**: Easy / Normal / Hard
- **エイリアン**: 7 種類（Drone, Zigzag, Bomber, Spinner + ボス 3 種）
- **パワーアップ**: 8 種類（ツインショット・スプレッド・ラピッドファイア・シールド・レーザー・ホーミング・フリーズ・ボム）
- **スコア**: 上位 10 件をブラウザのローカルストレージに保存

## 技術スタック

- 純粋な JavaScript（ES6 modules）
- Canvas 2D API
- LocalStorage（スコア保存）
- 外部ライブラリ・ビルドツールなし
