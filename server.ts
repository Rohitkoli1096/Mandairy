import express from 'express';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { initDatabase, seedDefaultData } from './server/config/db.ts';

// Routes
import authRoutes from './server/routes/authRoutes.ts';
import mandalRoutes from './server/routes/mandalRoutes.ts';
import utsavRoutes from './server/routes/utsavRoutes.ts';
import memberRoutes from './server/routes/memberRoutes.ts';
import incomeRoutes from './server/routes/incomeRoutes.ts';
import expenseRoutes from './server/routes/expenseRoutes.ts';
import pendingVarganiRoutes from './server/routes/pendingVarganiRoutes.ts';
import donorRoutes from './server/routes/donorRoutes.ts';
import receiptRoutes from './server/routes/receiptRoutes.ts';
import reportRoutes from './server/routes/reportRoutes.ts';
import documentRoutes from './server/routes/documentRoutes.ts';
import auditLogRoutes from './server/routes/auditLogRoutes.ts';
import upiRoutes from './server/routes/upiRoutes.ts';
import alertRoutes from './server/routes/alertRoutes.ts';
import aiRoutes from './server/routes/aiRoutes.ts';
import inviteRoutes from './server/routes/inviteRoutes.ts';
import billingRoutes from './server/routes/billingRoutes.ts';
import adminRoutes from './server/routes/adminRoutes.ts';
import automationRoutes from './server/routes/automationRoutes.ts';
import { errorHandler } from './server/middleware/errorHandler.ts';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);

  // Initialize DB (PostgreSQL Cloud SQL lazy pool)
  await initDatabase();

  // Basic Middlewares
  app.use(cors());
  app.use(express.json({ limit: '10mb', strict: false }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(express.text({ type: ['text/*', 'application/json'] }));

  // API Health & Info
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'Mandairy Backend API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  });

  // Check if a compiled Android APK binary is hosted in public/downloads/mandairy.apk
  app.get('/api/apk-status', (_req, res) => {
    const publicApk = path.join(process.cwd(), 'public', 'downloads', 'mandairy.apk');
    const distApk = path.join(process.cwd(), 'dist', 'downloads', 'mandairy.apk');
    const available = fs.existsSync(publicApk) || fs.existsSync(distApk);
    res.json({
      available,
      downloadUrl: available ? '/downloads/mandairy.apk' : null,
      packageId: 'app.mandairy.twa',
    });
  });

  // Re-seed endpoint for testing / demo reset
  app.post('/api/admin/reset-demo', async (req, res) => {
    await seedDefaultData();
    res.json({ success: true, message: 'Database reset to default demo seed data.' });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/mandals', mandalRoutes);
  app.use('/api/utsavs', utsavRoutes);
  app.use('/api/members', memberRoutes);
  app.use('/api/income', incomeRoutes);
  app.use('/api/expenses', expenseRoutes);
  app.use('/api/pending-vargani', pendingVarganiRoutes);
  app.use('/api/donors', donorRoutes);
  app.use('/api/receipts', receiptRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/documents', documentRoutes);
  app.use('/api/audit-logs', auditLogRoutes);
  app.use('/api/upi', upiRoutes);
  app.use('/api/alerts', alertRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/invites', inviteRoutes);
  app.use('/api/billing', billingRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/automations', automationRoutes);

  // Global API Error Handler
  app.use(errorHandler);

  // Ensure Service Worker, Web App Manifest, Digital Asset Links, and APK downloads use strict MIME & cache headers
  app.use((req, res, next) => {
    if (req.path === '/service-worker.js') {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Service-Worker-Allowed', '/');
    } else if (req.path === '/manifest.json') {
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    } else if (req.path === '/.well-known/assetlinks.json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    } else if (req.path.endsWith('.apk')) {
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', 'attachment; filename="mandairy.apk"');
    }
    next();
  });

  // Vite middleware for development vs static build for production
  if (process.env.NODE_ENV !== 'production') {
    app.use(express.static(path.join(process.cwd(), 'public'), { dotfiles: 'allow' }));

    let viteInstance: Awaited<ReturnType<typeof createViteServer>> | null = null;
    const viteReady = createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    })
      .then((vite) => {
        viteInstance = vite;
        return vite;
      })
      .catch((err) => {
        console.error('Failed to initialize Vite dev middleware:', err);
        throw err;
      });

    app.use(async (req, res, next) => {
      try {
        const vite = viteInstance || (await viteReady);
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath, { dotfiles: 'allow' }));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚩 Mandairy Full-Stack Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal Server Startup Error:', err);
  process.exit(1);
});
