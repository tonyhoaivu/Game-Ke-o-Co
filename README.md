# Kéo Co Live — TikTok Live Interactive Game

Ứng dụng web chơi kéo co tương tác trực tiếp dành cho TikTok Live, giao diện tiếng Việt tối ưu màn hình dọc 9:16 trên điện thoại để quay màn hình phát live.

## Cấu trúc thư mục

- `src/`: Giao diện React + Vite + Tailwind CSS (deploy lên **Vercel**).
- `server/`: Backend Node.js + Express + Socket.IO + `tiktok-live-connector` (deploy riêng lên **Render** hoặc **Railway** để giữ kết nối WebSocket liên tục).
- `server.ts`: File chạy gộp cả frontend và backend tại cổng `3000` khi phát triển trên máy.

---

## 1. Chạy thử trên máy (Local)

1. Cài đặt thư viện:
   ```bash
   npm install
   ```
2. Tạo file `.env` từ `.env.example` (không bắt buộc nếu chỉ chạy thử cùng cổng `3000`):
   ```bash
   cp .env.example .env
   ```
3. Chạy cả frontend và backend cùng lúc:
   ```bash
   npm run dev
   ```
4. Mở trình duyệt tại `http://localhost:3000`.
   - Khi chưa phát live thật, bật **Khán giả mô phỏng** để thử toàn bộ tính năng bình luận, thả tim, quà tặng, banner quà lớn và chia đội.
   - Khi muốn kết nối live thật, nhập `@username` của kênh TikTok đang phát trực tiếp và bấm **Kết nối**.

---

## 2. Triển khai tách rời (Production)

Do Vercel là nền tảng serverless không duy trì kết nối WebSocket liên tục cho `tiktok-live-connector`, cần deploy **Backend** và **Frontend** riêng:

### Bước A: Deploy Backend (`server/`) lên Render hoặc Railway

1. Tạo một Web Service mới trên **Render** hoặc **Railway**, chọn Root Directory là `server`.
2. Cấu hình build & start:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
3. Đặt các biến môi trường cho Backend:
   - `PORT`: (Render/Railway tự cấp, hoặc đặt `3001`)
   - `NODE_ENV`: `production`
   - `CORS_ORIGIN`: Domain frontend Vercel của bạn, ví dụ `https://keo-co-live.vercel.app` (nhiều domain cách nhau bởi dấu phẩy `,`).
   - *(Tùy chọn)* `TIKTOK_SIGN_API_KEY`, `TIKTOK_SESSION_ID`, `TIKTOK_TT_TARGET_IDC`: chỉ cấu hình ở backend nếu cần tăng độ ổn định khi đọc luồng live.
4. Sau khi deploy xong, sao chép URL backend (ví dụ `https://keo-co-live-server.onrender.com`).

### Bước B: Deploy Frontend lên Vercel

1. Kết nối repository vào **Vercel** (Root Directory giữ nguyên là `.`, Framework Preset chọn **Vite**).
2. Đặt biến môi trường trên Vercel:
   - `VITE_SERVER_URL`: URL backend ở Bước A (ví dụ `https://keo-co-live-server.onrender.com`).
3. Deploy và cập nhật lại đúng domain Vercel vào biến `CORS_ORIGIN` ở Bước A để backend cho phép kết nối Socket.IO.

---

## 3. Lưu ý bảo mật

- Không bao giờ đưa cookie TikTok hoặc khóa API vào code frontend hay biến có tiền tố `VITE_`.
- Mọi kết nối tới TikTok Live và khóa/cookie tùy chọn đều nằm hoàn toàn ở backend qua biến môi trường.
