import { test as setup, expect } from '@playwright/test';
import path from 'node:path';

//Nơi lưu session sau khi đăng nhập
const authFile = path.join(__dirname, '../playwright/.auth/user.json');

//Login 1 lần duy nhất, lưu lại session để các test khác tái dùng
setup('đăng nhập', async ({ page }) => {
    await page.goto('https://aioffice.vdax.vn/login');

    await page.fill('#email', 'dat.vu@vdax.vn');
    await page.fill('#password', '123456');

    await page.getByRole('button', { name: 'Đăng nhập vào AI Office →' }).click();

    await expect(page).toHaveURL('https://aioffice.vdax.vn', { timeout: 30000 });

    //Lưu cookie + localStorage ra file
    await page.context().storageState({ path: authFile });
});
