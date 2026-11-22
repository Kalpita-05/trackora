import path from 'node:path';
import express from 'express';
import {
  addUnitQrsToBatch,
  createDurableBatch,
  createElectronicProduct,
  getRegistryState,
  lookupQrCode,
  markAllNotificationsRead,
  markNotificationRead,
  maskMobile,
  requestOtpChallenge,
  resetDemoDatabase,
  updateBatchStock,
  verifyOtpAndLinkBatch,
  verifyOtpAndRegisterElectronic,
} from './server/store.ts';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/state', (_req, res) => {
    try {
      res.json(getRegistryState());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load state' });
    }
  });

  app.post('/api/manufacturer/electronics', (req, res) => {
    try {
      const {
        name,
        brand,
        modelNumber,
        sku,
        serialNumber,
        manufacturerName,
        manufacturingFacility,
        manufacturingDate,
        warrantyMonths,
        coverageType,
        warrantyTerms,
      } = req.body ?? {};

      if (!name || !brand || !modelNumber || !serialNumber || !manufacturingDate || !warrantyMonths) {
        res.status(400).json({ error: 'All required product, serial, and warranty fields must be provided.' });
        return;
      }

      const product = createElectronicProduct({
        name,
        brand,
        modelNumber,
        sku: sku || modelNumber,
        serialNumber,
        manufacturerName: manufacturerName || brand,
        manufacturingFacility: manufacturingFacility || 'Main Assembly Plant',
        manufacturingDate,
        warrantyMonths: Number(warrantyMonths),
        coverageType: coverageType || 'Standard Manufacturer Hardware Warranty',
        warrantyTerms:
          warrantyTerms ||
          `Covers hardware and component defects for ${warrantyMonths} months from customer registration.`,
      });

      res.status(201).json({ product, state: getRegistryState() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create product' });
    }
  });

  app.post('/api/manufacturer/batches', (req, res) => {
    try {
      const {
        productName,
        brand,
        productType,
        sku,
        batchNumber,
        manufacturerName,
        manufacturingDate,
        expiryDate,
        initialQuantity,
        lowStockThreshold,
        unitLabel,
        generateUnitQrCount,
      } = req.body ?? {};

      if (!productName || !brand || !batchNumber || !manufacturingDate || !expiryDate || !initialQuantity) {
        res.status(400).json({ error: 'All required batch, manufacturing date, expiry date, and quantity fields must be provided.' });
        return;
      }

      const batch = createDurableBatch({
        productName,
        brand,
        productType: productType || 'Durable Consumer Goods',
        sku: sku || batchNumber,
        batchNumber,
        manufacturerName: manufacturerName || brand,
        manufacturingDate,
        expiryDate,
        initialQuantity: Number(initialQuantity),
        lowStockThreshold: Number(lowStockThreshold || Math.max(5, Math.round(Number(initialQuantity) * 0.2))),
        unitLabel: unitLabel || 'units',
        generateUnitQrCount: Number(generateUnitQrCount || 0),
      });

      res.status(201).json({ batch, state: getRegistryState() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create batch' });
    }
  });

  app.post('/api/manufacturer/batches/:batchId/unit-qr', (req, res) => {
    try {
      const { batchId } = req.params;
      const { count } = req.body ?? {};
      const batch = addUnitQrsToBatch(batchId, Number(count || 1));
      res.json({ batch, state: getRegistryState() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to generate unit QR codes' });
    }
  });

  app.post('/api/qr/lookup', (req, res) => {
    try {
      const { qrCode } = req.body ?? {};
      const result = lookupQrCode(String(qrCode ?? ''));
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'QR lookup failed' });
    }
  });

  app.post('/api/otp/request', (req, res) => {
    try {
      const { mobile, purpose, targetId, consentAccepted, consentText } = req.body ?? {};
      const challenge = requestOtpChallenge({
        mobile: String(mobile ?? ''),
        purpose,
        targetId: String(targetId ?? ''),
        consentAccepted: Boolean(consentAccepted),
        consentText: String(consentText ?? 'User consented to mobile number verification and product linking.'),
      });
      res.json({
        challengeId: challenge.challengeId,
        maskedMobile: maskMobile(challenge.mobile),
        expiresAt: challenge.expiresAt,
        demoOtp: challenge.code,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'OTP request failed' });
    }
  });

  app.post('/api/otp/verify-electronic', (req, res) => {
    try {
      const {
        challengeId,
        otpCode,
        productId,
        customerMobile,
        customerName,
        registeredVia,
        shopkeeperMobile,
        shopkeeperName,
      } = req.body ?? {};

      if (registeredVia && registeredVia !== 'shopkeeper_assisted') {
        res.status(400).json({ error: 'Customer self-registration is disabled. Please register via a shopkeeper.' });
        return;
      }

      const product = verifyOtpAndRegisterElectronic({
        challengeId: String(challengeId ?? ''),
        otpCode: String(otpCode ?? ''),
        productId: String(productId ?? ''),
        customerMobile: String(customerMobile ?? ''),
        customerName,
        registeredVia: 'shopkeeper_assisted',
        shopkeeperMobile,
        shopkeeperName,
      });

      res.json({ product, state: getRegistryState() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'OTP verification failed' });
    }
  });

  app.post('/api/otp/verify-batch', (req, res) => {
    try {
      const { challengeId, otpCode, batchId, shopkeeperMobile, shopkeeperName } = req.body ?? {};

      const batch = verifyOtpAndLinkBatch({
        challengeId: String(challengeId ?? ''),
        otpCode: String(otpCode ?? ''),
        batchId: String(batchId ?? ''),
        shopkeeperMobile: String(shopkeeperMobile ?? ''),
        shopkeeperName,
      });

      res.json({ batch, state: getRegistryState() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Batch OTP verification failed' });
    }
  });

  app.patch('/api/shopkeeper/batches/:batchId/stock', (req, res) => {
    try {
      const { batchId } = req.params;
      const { remainingQuantity } = req.body ?? {};
      if (remainingQuantity === undefined || Number.isNaN(Number(remainingQuantity))) {
        res.status(400).json({ error: 'A valid remaining quantity is required.' });
        return;
      }
      const batch = updateBatchStock(batchId, Number(remainingQuantity));
      res.json({ batch, state: getRegistryState() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update stock' });
    }
  });

  app.post('/api/notifications/:id/read', (req, res) => {
    try {
      markNotificationRead(req.params.id);
      res.json({ state: getRegistryState() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update notification' });
    }
  });

  app.post('/api/notifications/mark-all-read', (req, res) => {
    try {
      const { ids } = req.body ?? {};
      markAllNotificationsRead(Array.isArray(ids) ? ids.map(String) : []);
      res.json({ state: getRegistryState() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to mark notifications read' });
    }
  });

  app.post('/api/reset-demo', (_req, res) => {
    try {
      const state = resetDemoDatabase();
      res.json(state);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to reset data' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VeriChain Registry server listening on http://localhost:${PORT}`);
  });
}

startServer();
