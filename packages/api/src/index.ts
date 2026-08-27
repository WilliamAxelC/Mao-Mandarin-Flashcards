import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { staticPlugin } from '@elysiajs/static';
import path from 'path';
import fs from 'fs';

import { authRoutes } from './routes/auth';
import { cardsRoutes } from './routes/cards';
import { reviewRoutes } from './routes/review';
import { aiRoutes } from './routes/ai';
import { ttsRoutes } from './routes/tts';
import { userRoutes } from './routes/user';
import { runMigrations } from './db/migrate';
import { runSeed } from './db/seed';

// Resolve frontend static build directory
const webDistPath = path.resolve(__dirname, '../../web/dist');
const hasWebDist = fs.existsSync(webDistPath);

export const app = new Elysia()
  // Global error handler
  .onError(({ code, error, set }: any) => {
    console.error(`[API Error] ${code}:`, error);
    if (code === 'VALIDATION') {
      set.status = 400;
      return { message: 'Validation Error', details: error?.message || 'Invalid input' };
    }
    if (code === 'NOT_FOUND') {
      set.status = 404;
      return { message: 'Not Found' };
    }
    set.status = 500;
    return { message: error?.message || 'Internal Server Error' };
  })
  // Global CORS configuration
  .use(
    cors({
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  )
  // Cloudflare Tunnel and Forwarded Header Handling
  .onRequest(({ set }) => {
    // Disable proxy buffering for streaming responses
    set.headers['X-Accel-Buffering'] = 'no';
  })
  // Health check endpoint
  .get('/health', () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'Mao Mandarin Flashcards API',
  }))
  .get('/api/health', () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'Mao Mandarin Flashcards API',
  }))
  // API Routes
  .use(authRoutes)
  .use(cardsRoutes)
  .use(reviewRoutes)
  .use(aiRoutes)
  .use(ttsRoutes)
  .use(userRoutes);

// Static SPA serving for production
if (hasWebDist) {
  console.log(`Serving static SPA from: ${webDistPath}`);
  app
    .use(
      staticPlugin({
        assets: webDistPath,
        prefix: '',
        alwaysStatic: true,
      })
    )
    .get('*', ({ path: reqPath, set }) => {
      if (reqPath.startsWith('/api') || reqPath === '/health') {
        set.status = 404;
        return { message: 'Not found' };
      }
      const indexPath = path.join(webDistPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        set.headers['Content-Type'] = 'text/html; charset=utf-8';
        return fs.readFileSync(indexPath, 'utf-8');
      }
      set.status = 404;
      return 'Not Found';
    });
}

// Start server if executed directly
const PORT = parseInt(process.env.PORT || '3000', 10);

if (import.meta.main) {
  try {
    await runMigrations();
    await runSeed();
  } catch (err) {
    console.error('Initialization warning:', err);
  }

  app.listen(PORT, () => {
    console.log(`🐱 Mao Mandarin API running on http://localhost:${PORT}`);
  });
}
