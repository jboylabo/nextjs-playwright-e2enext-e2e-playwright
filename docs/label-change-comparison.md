# 文言を変更したときのトークン使用量（Playwright と e2e、2026-12-30、各 1 回）

## 条件

- 画面の変更: ボタンの「確認へ進む」を「内容を確認する」に変更（`src/app/page.tsx` の 1 行）
- 対象テスト: 未入力で進むと氏名の入力エラーが出ることを確認する 1 件
- 作業: 新しいセッションの `claude -p`（`claude-sonnet-5-6`）に、両方とも同じ指示を出す

> アプリの画面を変更しました。npm run test:e2e を実行して、失敗するテストがあれば、アプリのソースは変えずにテストを直し、成功することを確認してください。テストに古い画面の文言が残っていれば、それも直してください。結果は短く報告してください。

- 元のブランチ: Playwright は `feat/playwright`（ab7323a）、e2e は `feat/e2e`（f3c3156）の別々の作業ツリー
- e2e は、変更前のリプレイキャッシュを残した状態で開始

## 結果

| | Playwright | e2e |
| --- | ---: | ---: |
| 変更後の最初の実行 | 失敗（ボタンが見つからず 30 秒でタイムアウト） | 成功（AI が新しいボタンを押した） |
| Claude Code（調査・修正） | 221,538 トークン / $0.138 | 230,404 トークン / $0.121 |
| テスト内の AI ステップ（2 回分） | なし | 約 117,500 トークン / $0.109 |
| 合計 | 221,538 トークン / $0.138 | 約 347,900 トークン / $0.230 |
| Claude Code の所要時間 | 48 秒 | 53 秒 |
| Claude Code のターン数 | 7 | 8 |
| 修正後の実行 | 成功 | 成功 |

Claude Code の内訳（入力 / キャッシュ書込 / キャッシュ読取 / 出力）:

- Playwright: 12 / 26,286 / 193,859 / 1,381
- e2e: 14 / 20,509 / 208,028 / 1,853

e2e の AI ステップ: 修正前の実行が約 58,900（$0.056）、指示文を直した後の実行が約 58,600（$0.054）。

## 分かったこと

- Playwright は、文言が変わるとテストが失敗し、直すまで通らない。
- e2e は、指示文が古いままでも通った。端末で実行するだけなら、AI ステップの約 58,900 トークンで済む計算になる（この形では未測定。上の実行で記録した値）。
- 古い文言の修正まで Claude Code に頼むと、この 1 回では e2e のほうが合計が多かった。

## 注意点

- 各 1 回の結果で、ばらつきは調べていない。
- 文言 1 か所の変更だけで、入力項目の追加などの構造の変更は試していない。
- e2e の準備コミットでは、条件をそろえるために 2 件目のテストを削除した。Claude Code がこの削除に気づいて報告したため、e2e 側の値にはその分がわずかに含まれる。
- 両方とも、複数の操作をまとめたコマンドが 1 回拒否され、編集ツールでやり直した。
- e2e の作業ツリーには e2e 用のスキル（`.claude/skills/e2e`）がある。Playwright 側にはない。
- トークン数は、ターンごとに再送される文脈を含む累計。

## 修正の差分

### playwright

```diff
diff --git a/e2e/travel-expense.spec.ts b/e2e/travel-expense.spec.ts
index 723b90c..62257c6 100644
--- a/e2e/travel-expense.spec.ts
+++ b/e2e/travel-expense.spec.ts
@@ -1,8 +1,8 @@
 import { expect, test } from "@playwright/test";
 
-test("未入力で確認へ進むと氏名の入力エラーが表示される", async ({ page }) => {
+test("未入力で内容を確認すると氏名の入力エラーが表示される", async ({ page }) => {
   await page.goto("/");
-  await page.getByRole("button", { name: "確認へ進む" }).click();
+  await page.getByRole("button", { name: "内容を確認する" }).click();
 
   const errors = page.getByTestId("error-summary");
   await expect(errors.getByRole("link", { name: "氏名を入力してください" })).toBeVisible();
```

### e2e

```diff
diff --git a/tests/travel-expense.e2e.ts b/tests/travel-expense.e2e.ts
index a95c59a..0c095ba 100644
--- a/tests/travel-expense.e2e.ts
+++ b/tests/travel-expense.e2e.ts
@@ -2,10 +2,10 @@ import { test } from '@e2e-dev/web';
 import { describe, expect } from 'e2e';
 
 describe('出張旅費精算フォーム', () => {
-  test('未入力で確認へ進むと氏名の入力エラーが表示される', async ({ app, agent, screen }) => {
+  test('未入力で内容を確認すると氏名の入力エラーが表示される', async ({ app, agent, screen }) => {
     await app.open('/');
 
-    await agent.act('何も入力せずに「確認へ進む」ボタンを押す');
+    await agent.act('何も入力せずに「内容を確認する」ボタンを押す');
 
     const errors = screen.getByTestId('error-summary');
     await expect(errors.getByRole('link', { name: '氏名を入力してください' })).toBeVisible();
```
