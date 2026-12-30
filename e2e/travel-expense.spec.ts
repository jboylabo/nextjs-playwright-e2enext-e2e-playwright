import { expect, test } from "@playwright/test";

test("未入力で確認へ進むと氏名の入力エラーが表示される", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "確認へ進む" }).click();

  const errors = page.getByTestId("error-summary");
  await expect(errors.getByRole("link", { name: "氏名を入力してください" })).toBeVisible();
  await expect(page.getByRole("form", { name: "出張旅費精算フォーム" })).toBeVisible();
});
