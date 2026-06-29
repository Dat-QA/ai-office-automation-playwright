import { test, expect } from '@playwright/test';
import { parse } from 'csv-parse/sync';
import fs from 'node:fs';
import path from 'node:path';
import { scoreAnswer } from '../utils/gemini';

//Đọc bộ câu hỏi từ file CSV (đồng bộ, ngay khi nạp file)
const csv = fs.readFileSync(path.join(__dirname, '../data/TC01_Question.csv'), 'utf-8');
const rows = parse(csv, { columns: true, skip_empty_lines: true, trim: true }) as Record<string, string>[];

//TC-01: 10 biến thể câu hỏi khi gửi file PDF (đã đăng nhập sẵn qua storageState)
for (const row of rows) {
    test(`TC01-${row.ID}: ${row['Câu hỏi'].slice(0, 50)}...`, async ({ page }) => {
        //AI trả lời lâu + gọi Gemini nên nới thời gian chờ
        test.setTimeout(180000);

        await page.goto('https://aioffice.vdax.vn/chat');

        //1. Upload file pdf
        await page.locator('input[type="file"]').setInputFiles('data/CV_NguyenMinhQuan_MoiGioiCK.pdf');

        //2. Đợi file load lên thành công (pill chuyển sang trạng thái done)
        await expect(page.locator('.aio-chathub-file-pill--done')).toBeVisible({ timeout: 30000 });

        //3. Nhập câu hỏi từ bộ câu hỏi
        const input = page.locator('.aio-chathub-input-area');
        await input.click();
        await input.fill(row['Câu hỏi']);

        //4. Gửi
        await page.locator('.aio-chathub-input-send').click();

        //5+6. Đợi AI trả lời xong rồi lấy nội dung.
        //     Chat có thể mất tín hiệu giữa chừng -> bọc try/catch để không crash mơ hồ.
        const thinking = page.locator('[data-testid="chub-thinking"]');
        const bubble = page.locator('.aio-chathub-msg--ai .aio-chathub-msg-bubble').last();
        let answer = '';
        try {
            await thinking.waitFor({ state: 'visible', timeout: 30000 });
            await thinking.waitFor({ state: 'hidden', timeout: 120000 });

            //Chờ nội dung ổn định (không còn stream chữ)
            for (let i = 0; i < 15; i++) {
                const current = (await bubble.innerText()).trim();
                if (current.length > 0 && current === answer) break;
                answer = current;
                await page.waitForTimeout(1000);
            }
        } catch {
            //thinking không tắt / page mất kết nối / hết giờ -> giữ những gì lấy được (có thể rỗng)
            answer = answer.trim();
        }

        //7. Nếu chat mất tín hiệu / không có câu trả lời -> fail rõ ràng, KHÔNG gọi Gemini
        expect(
            answer,
            'Không nhận được câu trả lời từ AI (chat có thể đã mất tín hiệu hoặc bị lỗi).'
        ).not.toBe('');

        //8. Gọi Gemini chấm điểm
        const { score, reason } = await scoreAnswer(row['Câu hỏi'], answer);
        console.log(`TC01-${row.ID} | Điểm: ${score}/10 | ${reason}`);

        //9. >= 7 điểm: pass, < 7 điểm: fail
        expect(score, `Câu trả lời chưa đạt (${score}/10): ${reason}`).toBeGreaterThanOrEqual(7);
    });
}
