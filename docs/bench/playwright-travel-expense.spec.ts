import { expect, test } from "@playwright/test";

test("未入力で確認へ進むと氏名の入力エラーが表示される", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "確認へ進む" }).click();

  const errors = page.getByTestId("error-summary");
  await expect(errors.getByRole("link", { name: "氏名を入力してください" })).toBeVisible();
  await expect(page.getByRole("form", { name: "出張旅費精算フォーム" })).toBeVisible();
});

test("全項目を入力すると確認画面が表示される", async ({ page }) => {
  await page.goto("/");

  await page.getByTestId("name").fill("山田 太郎");
  await page.getByTestId("kana").fill("ヤマダ タロウ");
  await page.getByTestId("employeeId").fill("E12345");
  await page.getByTestId("division").selectOption("開発本部");
  await page.getByTestId("section").selectOption("プロダクト課");
  await page.getByTestId("email").fill("taro@example.com");
  await page.getByTestId("prefecture").selectOption("大阪府");
  await page.getByTestId("destination").fill("テスト商事");
  await page.getByTestId("startDate").fill("2026-12-01");
  await page.getByTestId("endDate").fill("2026-12-02");
  await page.locator("label").filter({ hasText: "商談" }).click();
  await page.getByTestId("report").fill("新製品の導入について打ち合わせを行い、次回の日程を決めました。");
  await page.locator("label").filter({ hasText: "新幹線" }).click();
  await page.getByTestId("line-1-date").fill("2026-12-01");
  await page.getByTestId("line-1-category").selectOption("交通費");
  await page.getByTestId("line-1-amount").fill("28000");
  await page.getByRole("combobox", { name: /承認者/ }).fill("上野");
  await page.getByRole("option", { name: /上野 真理子/ }).click();
  await page.getByTestId("agree").check();
  await page.getByRole("button", { name: "確認へ進む" }).click();

  await expect(page.getByRole("heading", { name: "申請内容の確認" })).toBeVisible();
  await expect(page.getByRole("button", { name: "この内容で申請する" })).toBeVisible();
});
