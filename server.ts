import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import QRCode from 'qrcode';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type PixGatewayMode = 'mercadopago' | 'bacen_direto' | 'demo';
type PixPaymentStatus = 'pending' | 'approved' | 'expired' | 'cancelled';

interface PixChargeRecord {
  id: string;
  corridaId: string;
  codigoCorrida: string;
  amount: number;
  description: string;
  payerName: string;
  gateway: PixGatewayMode;
  status: PixPaymentStatus;
  qrCodeText: string;
  qrCodeBase64: string;
  createdAt: string;
  expiresAt: string;
  mpPaymentId?: string;
}

const pixCharges = new Map<string, PixChargeRecord>();

function getActivePixConfig() {
  const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
  const pixKey = (process.env.PIX_KEY || '').trim();
  const bankName = (process.env.PIX_BANK || 'Nubank').trim();
  const receiverName = (process.env.PIX_RECEIVER_NAME || 'MOBIFE SVF').trim();
  const city = (process.env.PIX_CITY || 'SAO VICENTE FER').trim();

  if (mpToken) {
    return {
      mode: 'mercadopago' as PixGatewayMode,
      label: 'Mercado Pago PIX API',
      configured: true,
      bankName,
      receiverName,
      city,
      hasDirectKey: Boolean(pixKey),
    };
  }

  if (pixKey) {
    return {
      mode: 'bacen_direto' as PixGatewayMode,
      label: `PIX Direto · ${bankName}`,
      configured: true,
      bankName,
      receiverName,
      city,
      hasDirectKey: true,
    };
  }

  return {
    mode: 'demo' as PixGatewayMode,
    label: `PIX ${bankName} (Configure PIX_KEY ou MERCADOPAGO_ACCESS_TOKEN)`,
    configured: false,
    bankName,
    receiverName,
    city,
    hasDirectKey: false,
  };
}

function normalizePixKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  // Chave aleatória (UUID / EVP)
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  // E-mail
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  // Telefone internacional (+55...) ou formatado com parênteses (ex: (81) 99999-8888)
  if (trimmed.startsWith('+') || /^\(\d{2}\)/.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, '');
    if (trimmed.startsWith('+')) return `+${digits}`;
    return digits.startsWith('55') ? `+${digits}` : `+55${digits}`;
  }
  // CPF (11 dígitos) ou CNPJ (14 dígitos) com pontuação
  const onlyDigits = trimmed.replace(/\D/g, '');
  if ((onlyDigits.length === 11 || onlyDigits.length === 14) && /^[0-9.\-\/]+$/.test(trimmed)) {
    return onlyDigits;
  }
  return trimmed;
}

function sanitizeAscii(input: string, maxLen: number): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 .\-]/g, '')
    .trim()
    .slice(0, maxLen)
    .toUpperCase();
}

function emvField(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function buildPixBrCode(params: {
  pixKey: string;
  merchantName: string;
  merchantCity: string;
  amount: number;
  txid: string;
}): string {
  const key = normalizePixKey(params.pixKey);
  const name = sanitizeAscii(params.merchantName, 25) || 'MOBIFE SVF';
  const city = sanitizeAscii(params.merchantCity, 15) || 'SAO VICENTE FER';
  const amountStr = params.amount.toFixed(2);
  const txid =
    params.txid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || 'MOBIFESVF';

  const merchantAccount =
    emvField('00', 'br.gov.bcb.pix') + emvField('01', key);
  const additionalData = emvField('05', txid);

  const withoutCrc =
    emvField('00', '01') +
    emvField('26', merchantAccount) +
    emvField('52', '0000') +
    emvField('53', '986') +
    emvField('54', amountStr) +
    emvField('58', 'BR') +
    emvField('59', name) +
    emvField('60', city) +
    emvField('62', additionalData) +
    '6304';

  return `${withoutCrc}${crc16Ccitt(withoutCrc)}`;
}

async function qrTextToBase64(text: string): Promise<string> {
  const dataUrl = await QRCode.toDataURL(text, {
    width: 280,
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' },
  });
  return dataUrl.replace(/^data:image\/png;base64,/, '');
}

async function createMercadoPagoPix(params: {
  token: string;
  amount: number;
  description: string;
  externalReference: string;
  payerEmail: string;
  payerName: string;
}) {
  const idempotencyKey = crypto.randomUUID();
  const res = await fetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.token}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      transaction_amount: Number(params.amount.toFixed(2)),
      description: params.description.slice(0, 200),
      payment_method_id: 'pix',
      external_reference: params.externalReference,
      payer: {
        email: params.payerEmail,
        first_name: params.payerName.split(' ')[0] || 'Passageiro',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Erro Mercado Pago (${res.status}): ${errText}`);
  }

  return res.json();
}

async function fetchMercadoPagoStatus(token: string, mpPaymentId: string) {
  const res = await fetch(
    `https://api.mercadopago.com/v1/payments/${encodeURIComponent(mpPaymentId)}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) return null;
  return res.json();
}

function verifyMercadoPagoSignature(req: Request, secret: string): boolean {
  const xSignature = req.headers['x-signature'];
  const xRequestId = req.headers['x-request-id'];
  if (typeof xSignature !== 'string' || typeof xRequestId !== 'string') {
    return false;
  }

  const parts = Object.fromEntries(
    xSignature.split(',').map((kv) => {
      const [k, v] = kv.trim().split('=');
      return [k, v];
    })
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  const dataId =
    (req.query['data.id'] as string) ||
    (req.body?.data?.id ? String(req.body.data.id) : '');

  if (!ts || !v1 || !dataId) return false;

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const computed = crypto
    .createHmac('sha256', secret)
    .update(manifest)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(computed, 'hex'),
      Buffer.from(v1, 'hex')
    );
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // 1. PIX Config Status
  app.get('/api/pix/config', (_req: Request, res: Response) => {
    const cfg = getActivePixConfig();
    res.json(cfg);
  });

  // 2. Create PIX Charge (Mercado Pago API or BACEN Direct BR Code)
  app.post('/api/pix/create', async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const corridaId = typeof body.corridaId === 'string' ? body.corridaId.trim() : '';
      const codigoCorrida =
        typeof body.codigoCorrida === 'string' ? body.codigoCorrida.trim() : '';
      const payerName =
        typeof body.payerName === 'string' && body.payerName.trim()
          ? body.payerName.trim().slice(0, 80)
          : 'Passageiro MobiFé SVF';
      const payerEmail =
        typeof body.payerEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.payerEmail)
          ? body.payerEmail.trim()
          : 'pagamentos@mobife.app';
      const amount = Number(body.amount);

      if (!corridaId || !/^[a-zA-Z0-9_-]{2,64}$/.test(corridaId)) {
        res.status(400).json({ error: 'ID da corrida inválido.' });
        return;
      }

      if (!Number.isFinite(amount) || amount <= 0 || amount > 50000) {
        res.status(400).json({ error: 'Valor do PIX inválido (deve ser maior que R$ 0,00).' });
        return;
      }

      const description = `Corrida MobiFe SVF ${codigoCorrida || corridaId}`;
      const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
      const cfg = getActivePixConfig();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();

      if (mpToken) {
        const mpData = await createMercadoPagoPix({
          token: mpToken,
          amount,
          description,
          externalReference: corridaId,
          payerEmail,
          payerName,
        });

        const txData = mpData?.point_of_interaction?.transaction_data || {};
        const qrCodeText = String(txData.qr_code || '');
        const qrCodeBase64 =
          String(txData.qr_code_base64 || '') || (await qrTextToBase64(qrCodeText));

        const record: PixChargeRecord = {
          id: String(mpData.id),
          corridaId,
          codigoCorrida: codigoCorrida || corridaId,
          amount: Number(amount.toFixed(2)),
          description,
          payerName,
          gateway: 'mercadopago',
          status: mpData.status === 'approved' ? 'approved' : 'pending',
          qrCodeText,
          qrCodeBase64,
          createdAt: now.toISOString(),
          expiresAt: mpData.date_of_expiration || expiresAt,
          mpPaymentId: String(mpData.id),
        };

        pixCharges.set(record.id, record);
        res.json(record);
        return;
      }

      // Direct BACEN EMV BR Code fallback / direct PIX key mode
      const pixKey = (process.env.PIX_KEY || 'mobife.svf@pix.demo').trim();
      const txid = `MF${Date.now().toString(36).toUpperCase()}`.slice(0, 25);
      const qrCodeText = buildPixBrCode({
        pixKey,
        merchantName: cfg.receiverName,
        merchantCity: cfg.city,
        amount,
        txid,
      });
      const qrCodeBase64 = await qrTextToBase64(qrCodeText);

      const record: PixChargeRecord = {
        id: txid,
        corridaId,
        codigoCorrida: codigoCorrida || corridaId,
        amount: Number(amount.toFixed(2)),
        description,
        payerName,
        gateway: cfg.mode,
        status: 'pending',
        qrCodeText,
        qrCodeBase64,
        createdAt: now.toISOString(),
        expiresAt,
      };

      pixCharges.set(record.id, record);
      res.json(record);
    } catch (err: any) {
      console.error('PIX create error:', err);
      res.status(502).json({
        error: err?.message || 'Não foi possível gerar a cobrança PIX.',
      });
    }
  });

  // 3. Check PIX Payment Status
  app.get('/api/pix/status/:id', async (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
      res.status(400).json({ error: 'ID de transação inválido.' });
      return;
    }

    const record = pixCharges.get(id);
    if (!record) {
      res.status(404).json({ error: 'Cobrança PIX não encontrada.' });
      return;
    }

    const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
    if (record.gateway === 'mercadopago' && mpToken && record.mpPaymentId) {
      const mpPayment = await fetchMercadoPagoStatus(mpToken, record.mpPaymentId);
      if (mpPayment?.status) {
        if (mpPayment.status === 'approved') record.status = 'approved';
        else if (mpPayment.status === 'cancelled' || mpPayment.status === 'rejected') {
          record.status = 'cancelled';
        }
        pixCharges.set(id, record);
      }
    }

    res.json({
      id: record.id,
      status: record.status,
      amount: record.amount,
      gateway: record.gateway,
    });
  });

  // 4. Manual Confirmation for Direct BACEN Key PIX
  app.post('/api/pix/confirm/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
      res.status(400).json({ error: 'ID de transação inválido.' });
      return;
    }

    const record = pixCharges.get(id);
    if (!record) {
      res.status(404).json({ error: 'Cobrança PIX não encontrada.' });
      return;
    }

    if (record.gateway === 'mercadopago') {
      res.status(403).json({
        error: 'Pagamentos via Mercado Pago devem ser confirmados pelo gateway.',
      });
      return;
    }

    record.status = 'approved';
    pixCharges.set(id, record);
    res.json({ id: record.id, status: record.status });
  });

  // 5. Mercado Pago Webhook Receiver
  app.post('/api/pix/webhook', async (req: Request, res: Response) => {
    try {
      const webhookSecret = (process.env.MERCADOPAGO_WEBHOOK_SECRET || '').trim();
      if (webhookSecret && !verifyMercadoPagoSignature(req, webhookSecret)) {
        res.status(401).json({ error: 'Assinatura inválida.' });
        return;
      }

      const dataId = req.body?.data?.id ? String(req.body.data.id) : '';
      const mpToken = (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
      if (dataId && /^[0-9]{4,32}$/.test(dataId) && mpToken) {
        const mpPayment = await fetchMercadoPagoStatus(mpToken, dataId);
        const existing = pixCharges.get(dataId);
        if (existing && mpPayment?.status === 'approved') {
          existing.status = 'approved';
          pixCharges.set(dataId, existing);
        }
      }

      res.status(200).json({ received: true });
    } catch (err) {
      console.error('Webhook error:', err);
      res.status(200).json({ received: true });
    }
  });

  // Vite dev middleware vs Production static dist
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MobiFé SVF + API PIX rodando na porta ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Erro ao iniciar servidor MobiFé:', err);
  process.exit(1);
});
