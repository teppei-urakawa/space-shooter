# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

ブラウザで動くスペースシューター「GALACTIC STRIKER」。バニラ JS + Canvas API で実装。ビルドツール・パッケージマネージャ・テストフレームワーク・外部ライブラリは一切不使用。

## ローカル実行

```bash
python -m http.server 8000
# → http://localhost:8000 をブラウザで開く
```

または VS Code の Live Server 拡張。ES6 modules を使うため **file:// では動かない**（HTTP サーバー必須）。

## アーキテクチャ

MVC パターン。エントリポイントは `js/main.js` で全クラスをインスタンス化して接続する。

### Controllers（ゲームロジック）
- `js/controllers/GameController.js` — ゲームループ・状態管理・衝突検出・スポーン・パワーアップ処理
- `js/controllers/ScreenController.js` — 画面遷移・難易度/船色の選択イベント
- `js/controllers/InputController.js` — マウス・タッチ入力

### Views（描画・UI）
- `js/views/GameRenderer.js` — Canvas 描画パイプライン
- `js/views/DrawUtils.js` — 船・エイリアンの描画ヘルパー
- `js/views/HudView.js` — DOM 上のスコア・残機・パワーアップ表示
- `js/views/ScreenManager.js` — 5 画面の表示切り替え
- `js/views/RankingView.js` — ランキング表示

### Models（データ）
- `js/models/StarField.js` — 視差背景の星 120 個
- `js/models/Particle.js` — 爆発パーティクル
- `js/models/RankingModel.js` — localStorage でスコア上位 10 件を保存

### Data（定数・設定）
- `js/data/ships.js` — 船の色 6 種 + エイリアン 7 種の定義
- `js/data/powerups.js` — パワーアップ 8 種 + 難易度 3 段階の設定

### 画面フロー
Title → Color Select → Difficulty Select → Game → Game Over → Ranking → Title

## コードを読む起点

1. `js/main.js` — クラスの配線
2. `GameController._loop()` — ゲームループ
3. `GameController._update()` — 衝突・スポーン・パワーアップ処理
4. `GameRenderer.render()` — 描画
