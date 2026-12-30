import { test } from '@e2e-dev/web';
import { describe, expect } from 'e2e';

describe('出張旅費精算フォーム', () => {
  test('未入力で確認へ進むと氏名の入力エラーが表示される', async ({ app, agent, screen }) => {
    await app.open('/');

    await agent.act('何も入力せずに「確認へ進む」ボタンを押す');

    const errors = screen.getByTestId('error-summary');
    await expect(errors.getByRole('link', { name: '氏名を入力してください' })).toBeVisible();
    await expect(screen.getByRole('form', { name: '出張旅費精算フォーム' })).toBeVisible();
  });

  test('全項目を入力すると確認画面が表示される', async ({ app, agent, screen }) => {
    await app.open('/');

    await agent.act(
      [
        '出張旅費精算フォームを入力して「確認へ進む」を押し、確認画面を表示する（申請はしない）。',
        '氏名: {name}、フリガナ: {kana}、社員番号: {employeeId}、本部: 開発本部、課: プロダクト課、メール: {email}、',
        '国内出張、都道府県: 大阪府、訪問先: テスト商事、出発日: 2026-12-01、帰着日: 2026-12-02、目的: 商談、',
        '出張報告: {report}、交通手段: 新幹線、',
        '経費明細1行目: 日付 2026-12-01、費目 交通費、金額 28000、領収書あり、',
        '承認者: 上野 真理子、旅費規程に同意する。',
      ].join(''),
      {
        params: {
          name: '山田 太郎',
          kana: 'ヤマダ タロウ',
          employeeId: 'E12345',
          email: 'taro@example.com',
          report: '新製品の導入について打ち合わせを行い、次回の日程を決めました。',
        },
      },
    );

    await expect(screen.getByRole('heading', { name: '申請内容の確認' })).toBeVisible();
    await expect(screen.getByRole('button', { name: 'この内容で申請する' })).toBeVisible();
  });
});
