import 'dotenv/config';
import { createBackendServer } from './app.js';

const PORT = Number(process.env.PORT || 3001);
const { httpServer } = createBackendServer();

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Kéo Co Live Backend đang chạy tại cổng ${PORT}`);
});
