import { test, expect } from '@playwright/test';

//TC-01: Đăng nhập thành công 
test('Kiểm tra link đăng nhập có phù hợp không?', async ({ page }) => {
  await page.goto('https://aioffice.vdax.vn/login');

  await page.fill('#email', 'dat.vu@vdax.vn');
  await page.fill('#password', '123456');

  await page.getByRole('button', {name: 'Đăng nhập vào AI Office →'}).click();  
  
  await expect(page).toHaveURL('https://aioffice.vdax.vn');
});
