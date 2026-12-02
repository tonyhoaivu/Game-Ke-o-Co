import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import { ClientTikTokSession } from './tiktokManager.js';

export function resolveAllowedOrigins(): string[] {
  const raw = process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '';
  const origins = raw
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (process.env.APP_URL) {
    origins.push(process.env.APP_URL.trim().replace(/\/+$/, ''));
  }

  if (process.env.NODE_ENV !== 'production') {
    origins.push('http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173');
  }

  return Array.from(new Set(origins));
}

export function createBackendServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const allowedOrigins = resolveAllowedOrigins();

  const corsOriginValidator = (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void
  ) => {
    // Allow non-browser requests (health checks, server-to-server)
    if (!origin) {
      callback(null, true);
      return;
    }
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes(normalized)) {
      callback(null, true);
      return;
    }
    if (process.env.NODE_ENV !== 'production' && normalized.startsWith('http://localhost:')) {
      callback(null, true);
      return;
    }
    callback(new Error(`Origin ${origin} không được phép bởi CORS`));
  };

  app.use(
    cors({
      origin: corsOriginValidator,
      methods: ['GET', 'POST'],
      credentials: false,
    })
  );

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'keo-co-live-server',
      timestamp: Date.now(),
    });
  });

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: corsOriginValidator,
      methods: ['GET', 'POST'],
      credentials: false,
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket) => {
    const session = new ClientTikTokSession(socket);

    socket.on('tiktok:connect', (payload: unknown) => {
      const username =
        typeof payload === 'object' && payload !== null && 'username' in payload
          ? String((payload as { username: unknown }).username ?? '')
          : '';
      void session.connect(username);
    });

    socket.on('tiktok:disconnect', () => {
      void session.disconnect();
    });

    socket.on('disconnect', () => {
      void session.destroy();
    });
  });

  return { app, httpServer, io, allowedOrigins };
}
