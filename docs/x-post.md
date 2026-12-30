# X 投稿用（2026-12-30）

## 投稿文

```text
Playwright vs e2e, same 2 tests after renaming a button:

• Unedited run: ❌ failed / ✅ passed
• Element locators: 26 / 5
• Fix with Claude Code: 320k / 596k tokens

e2e: write steps in plain language. AI uses tokens, but cached replays use none.

Small test, 3 runs each.
```

## 日本語訳

ボタン名を変えたあと、同じ 2 件のテストで Playwright と e2e を比較（左が Playwright、右が e2e）。

- 直さずに実行: 失敗 / 成功
- 要素の指定: 26 か所 / 5 か所
- Claude Code で直すトークン: 32 万 / 59.6 万

e2e は手順を自然な言葉で書ける。AI はトークンを使うが、キャッシュの再生では使わない。小さなテストで、各 3 回。

## 表

| 比較（ボタン名の変更） | Playwright | e2e |
| --- | ---: | ---: |
| 直さずに実行 | 失敗 | 成功 |
| 要素の指定（2 件のテスト） | 26 か所 | 5 か所 |
| テストを直すトークン（3 回平均） | 320,475 | 595,987 |
| 概算コスト | $0.206 | $0.434 |
| 所要時間 | 84 秒 | 110 秒 |
