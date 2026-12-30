# Playwright と e2e：画面変更後のテスト修正コスト（各 3 回、2026-12-30）

## 条件

- 画面の変更は 2 種類
  - 文言: 「確認へ進む」を「内容を確認する」に変更
  - 構造: 申請者欄に必須項目「緊急連絡先」を追加
- テスト: 未入力エラーと全項目入力の 2 件（e2e 側には画面が開くことを見る `example.e2e.ts` もある）
- 作業: 毎回、変更前の状態のコピーで、新しいセッションの `claude -p`（`claude-sonnet-5-6`）に同じ指示を出す（指示文は `bench/run.sh`）
- e2e の AI ステップは `claudeCode({ model: 'sonnet' })`。変更前のリプレイキャッシュがある状態で開始
- README と Git 履歴は除いたコピーを使用

## 結果（3 回の平均、括弧内は最小〜最大）

| 変更 | ツール | 合計トークン | うち Claude Code | うち e2e の AI ステップ | 概算コスト | 時間 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 文言 | Playwright | 320,475（195,666〜434,632） | 320,475 | 0 | $0.206 | 84 秒 |
| 文言 | e2e | 595,987（549,172〜635,472） | 274,680 | 321,307 | $0.434 | 110 秒 |
| 構造 | Playwright | 389,486（368,055〜429,330） | 389,486 | 0 | $0.251 | 32 秒 |
| 構造 | e2e | 617,765（486,189〜792,710） | 367,419 | 250,346 | $0.497 | 96 秒 |

## 直す前の最初の実行

| 変更 | Playwright | e2e |
| --- | --- | --- |
| 文言 | 3 回とも 2 件失敗 | 3 回とも全件成功（AI が読み替えて操作） |
| 構造 | 3 回とも全項目入力の 1 件が失敗 | 1 回は全件成功（AI が指示にない緊急連絡先を自分で入力）、2 回は全項目入力の 1 件が失敗 |

- 未入力エラーのテストは、項目を追加しても両ツールで失敗しなかった。
- 最終的には 12 回すべてテストが成功し、アプリのソースは変更されなかった。
- e2e の最初の実行の AI ステップは、文言の変更で約 12 万、構造の変更で約 8.1 万〜10.5 万トークン。

## 注意点

- 各 3 回で、ばらつきが大きい（Playwright の文言変更は最大と最小で約 2.2 倍）。
- 合計はターンごとに再送される文脈を含む累計で、大半はキャッシュ読み取り。コストは概算。
- e2e の文言変更の 2 回目と 3 回目は、Claude Code が `--no-cache` で確認した分を含む。
- 途中で別のアプリがポート 3000 を使い始めたため、残りはポート 3417 で測定した。影響を受けた回はやり直し、e2e のキャッシュは作り直した。
- 時間は Claude Code の所要時間。Playwright の文言変更は、失敗時の 30 秒のタイムアウトを含む。
- Claude Code は変更コミットの差分を参照できる（両ツール同じ条件）。
- 小さなフォーム 1 画面での結果で、ほかのアプリにそのまま当てはまるとは限らない。

## 各回の値

```text
playwright label 1 claude  331129 $0.244   84s turns 11 success | ai       0 $0.000 runs 0 | total  331129 $0.244
playwright label 2 claude  434632 $0.255   87s turns 12 success | ai       0 $0.000 runs 0 | total  434632 $0.255
playwright label 3 claude  195666 $0.119   81s turns 12 success | ai       0 $0.000 runs 0 | total  195666 $0.119
playwright field 1 claude  371074 $0.254   34s turns 12 success | ai       0 $0.000 runs 0 | total  371074 $0.254
playwright field 2 claude  429330 $0.255   32s turns 11 success | ai       0 $0.000 runs 0 | total  429330 $0.255
playwright field 3 claude  368055 $0.244   29s turns 12 success | ai       0 $0.000 runs 0 | total  368055 $0.244
e2e        label 1 claude  218774 $0.149  104s turns 12 success | ai  330398 $0.275 runs 2 | total  549172 $0.424
e2e        label 2 claude  299167 $0.157  116s turns 13 success | ai  304152 $0.274 runs 3 | total  603319 $0.431
e2e        label 3 claude  306101 $0.174  110s turns 15 success | ai  329371 $0.273 runs 2 | total  635472 $0.448
e2e        field 1 claude  496705 $0.335   97s turns 14 success | ai  296005 $0.295 runs 2 | total  792710 $0.630
e2e        field 2 claude  324390 $0.203  102s turns 17 success | ai  250008 $0.286 runs 2 | total  574398 $0.489
e2e        field 3 claude  281163 $0.157   89s turns 12 success | ai  205026 $0.215 runs 2 | total  486189 $0.372
```
