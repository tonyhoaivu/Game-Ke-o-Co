import 'dotenv/config';
import { createBackendServer } from './app.js';

const PORT = Number(process.env.PORT || 3001);
const { httpServer, allowedOrigins } = createBackendServer();

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Kéo Co Live Backend đang chạy tại cổng ${PORT}`);
  if (allowedOrigins.length === 0) {
    console.warn('Cảnh báo: Chưa cấu hình CORS_ORIGIN. Hãy đặt CORS_ORIGIN=https://ten-app.vercel.app');
  } else {
    console.log(`CORS cho phép các domain: ${allowedOrigins.join(', ')}`);
  }
});
