import { GoogleGenerativeAI } from "@google/generative-ai";
import 'dotenv/config';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

//Hàm chấm điểm
export async function scoreAnswer(question: string, answer: string) {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `
    Bạn là một giám khảo với 10 năm kinh nghiệm về chấm điểm câu trả lời.

    BỐI CẢNH QUAN TRỌNG: Người dùng ĐÃ đính kèm sẵn một file CV (PDF) của ứng viên
    Nguyễn Minh Quân để ứng tuyển vị trí "Chuyên viên Môi giới chứng khoán".
    AI được kỳ vọng đọc và phân tích nội dung CV đính kèm đó so với JD.
    Vì vậy, nếu AI có nhắc tên "Nguyễn Minh Quân" hoặc trích thông tin từ CV thì
    đó là hành vi ĐÚNG (AI đọc đúng file đính kèm), TUYỆT ĐỐI KHÔNG coi đó là bịa đặt.

    Câu hỏi của người dùng: "${question}"
    Câu trả lời của AI: "${answer}"

    Tiêu chí chấm (thang 0-10):
    - AI có phân tích CV so với JD vị trí Môi giới chứng khoán không.
    - Có chỉ ra điểm mạnh/điểm yếu và đưa ra mức độ phù hợp/điểm số không.
    - Câu trả lời có đầy đủ, rõ ràng, không bị lỗi kỹ thuật hay cắt cụt không.
    Chấm 0 nếu AI trả về thông báo lỗi hoặc không xử lý được yêu cầu.

    Chỉ trả về JSON đúng định dạng: {"score":number,"reason":string}
    `;

    const maxRetries = 3;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const result = await model.generateContent(prompt);
            const text = result.response.text().replace(/```json|```/g, '').trim();
            return JSON.parse(text) as { score: number; reason: string };
        } catch (err: any) {
            const msg = String(err?.message ?? '');
            const isRateLimit = msg.includes('429') || msg.includes('Too Many Requests');
            if (isRateLimit && attempt < maxRetries) {
                const waitMs = 30000 * attempt; // 30s, 60s
                console.log(`Gemini bi rate limit, cho ${waitMs / 1000}s roi thu lai (lan ${attempt})...`);
                await new Promise((r) => setTimeout(r, waitMs));
                continue;
            }
            throw err;
        }
    }
    throw new Error('Khong goi duoc Gemini sau nhieu lan thu (rate limit).');
}
