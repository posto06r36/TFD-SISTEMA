import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  QrCode,
  Copy,
  Check,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Tag,
  Clock,
} from 'lucide-react';
import { Corrida } from '../types/mobife';
import { formatBRL } from '../utils/masks';

interface PixConfigInfo {
  mode: 'mercadopago' | 'bacen_direto' | 'demo';
  label: string;
  configured: boolean;
  bankName?: string;
  receiverName: string;
  city: string;
}

interface PixChargeResponse {
  id: string;
  corridaId: string;
  codigoCorrida: string;
  amount: number;
  description: string;
  payerName: string;
  gateway: 'mercadopago' | 'bacen_direto' | 'demo';
  status: 'pending' | 'approved' | 'expired' | 'cancelled';
  qrCodeText: string;
  qrCodeBase64: string;
  createdAt: string;
  expiresAt: string;
}

interface PixPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  corrida: Corrida | null;
  onPaymentConfirmed: (corridaId: string, txid: string) => void;
  onOpenThermalVoucher?: (corrida: Corrida) => void;
}

export const PixPaymentModal: React.FC<PixPaymentModalProps> = ({
  isOpen,
  onClose,
  corrida,
  onPaymentConfirmed,
  onOpenThermalVoucher,
}) => {
  const [config, setConfig] = useState<PixConfigInfo | null>(null);
  const [charge, setCharge] = useState<PixChargeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const notifiedApprovalRef = useRef<string | null>(null);
  const onPaymentConfirmedRef = useRef(onPaymentConfirmed);
  onPaymentConfirmedRef.current = onPaymentConfirmed;

  const createCharge = async (targetCorrida: Corrida) => {
    setLoading(true);
    setError(null);
    setCopied(false);

    try {
      const [cfgRes, chargeRes] = await Promise.all([
        fetch('/api/pix/config'),
        fetch('/api/pix/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            corridaId: targetCorrida.id,
            codigoCorrida: targetCorrida.codigo_corrida,
            amount: targetCorrida.valor_total,
            payerName: targetCorrida.passageiro_nome,
          }),
        }),
      ]);

      if (cfgRes.ok) {
        const cfgData = (await cfgRes.json()) as PixConfigInfo;
        setConfig(cfgData);
      }

      if (!chargeRes.ok) {
        const errPayload = await chargeRes.json().catch(() => ({}));
        throw new Error(errPayload.error || 'Falha ao gerar cobrança PIX no servidor.');
      }

      const data = (await chargeRes.json()) as PixChargeResponse;
      setCharge(data);

      if (data.status === 'approved' && notifiedApprovalRef.current !== targetCorrida.id) {
        notifiedApprovalRef.current = targetCorrida.id;
        onPaymentConfirmedRef.current(targetCorrida.id, data.id);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Erro de comunicação com a API PIX.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !corrida) {
      setCharge(null);
      setError(null);
      setCopied(false);
      notifiedApprovalRef.current = null;
      return;
    }

    if (corrida.status_pagamento === 'Pago') {
      fetch('/api/pix/config')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) setConfig(data);
        })
        .catch(() => {});
      return;
    }

    createCharge(corrida);
  }, [isOpen, corrida?.id]);

  // Automatic 5-second status polling while payment is pending
  useEffect(() => {
    if (!isOpen || !corrida || !charge || charge.status !== 'pending') {
      return;
    }

    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/pix/status/${encodeURIComponent(charge.id)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.status && data.status !== charge.status) {
          setCharge((prev) => (prev ? { ...prev, status: data.status } : prev));
          if (data.status === 'approved' && notifiedApprovalRef.current !== corrida.id) {
            notifiedApprovalRef.current = corrida.id;
            onPaymentConfirmedRef.current(corrida.id, charge.id);
          }
        }
      } catch {
        // Silent background retry
      }
    }, 5000);

    return () => window.clearInterval(timer);
  }, [isOpen, corrida?.id, charge?.id, charge?.status]);

  if (!isOpen || !corrida) return null;

  const isAlreadyPaid =
    corrida.status_pagamento === 'Pago' || charge?.status === 'approved';

  const handleCheckStatus = async () => {
    if (!charge) return;
    setChecking(true);
    setError(null);
    try {
      const res = await fetch(`/api/pix/status/${encodeURIComponent(charge.id)}`);
      if (!res.ok) {
        const errPayload = await res.json().catch(() => ({}));
        throw new Error(errPayload.error || 'Não foi possível consultar o status do PIX.');
      }
      const data = await res.json();
      setCharge((prev) => (prev ? { ...prev, status: data.status } : prev));
      if (data.status === 'approved' && notifiedApprovalRef.current !== corrida.id) {
        notifiedApprovalRef.current = corrida.id;
        onPaymentConfirmed(corrida.id, charge.id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao verificar pagamento.');
    } finally {
      setChecking(false);
    }
  };

  const handleManualConfirm = async () => {
    if (!charge) return;
    setConfirming(true);
    setError(null);
    try {
      const res = await fetch(`/api/pix/confirm/${encodeURIComponent(charge.id)}`, {
        method: 'POST',
      });
      if (!res.ok) {
        const errPayload = await res.json().catch(() => ({}));
        throw new Error(errPayload.error || 'Não foi possível confirmar o recebimento PIX.');
      }
      const data = await res.json();
      setCharge((prev) => (prev ? { ...prev, status: data.status } : prev));
      if (data.status === 'approved' && notifiedApprovalRef.current !== corrida.id) {
        notifiedApprovalRef.current = corrida.id;
        onPaymentConfirmed(corrida.id, charge.id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao confirmar PIX.');
    } finally {
      setConfirming(false);
    }
  };

  const handleCopyCode = async () => {
    if (!charge?.qrCodeText) return;
    try {
      await navigator.clipboard.writeText(charge.qrCodeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Não foi possível copiar automaticamente. Selecione o código manualmente.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold tracking-tight">
                Cobrança PIX · MobiFé SVF
              </h2>
              <p className="text-[11px] text-slate-300 font-mono">
                {corrida.codigo_corrida} · {corrida.passageiro_nome}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="Fechar janela PIX"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Amount & Gateway Bar */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Valor da Corrida
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono tabular-nums">
                {formatBRL(corrida.valor_total)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-semibold text-slate-500">
                Gateway Ativo
              </div>
              <div className="text-xs font-bold text-slate-800">
                {config ? config.label : 'Verificando...'}
              </div>
            </div>
          </div>

          {/* Demo mode notice */}
          {config && config.mode === 'demo' && !isAlreadyPaid && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Modo Demonstração Ativo</p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Para receber direto no <strong>{config.bankName || 'Nubank'}</strong> sem taxas, adicione sua chave PIX na variável{' '}
                  <code className="font-mono font-bold">PIX_KEY</code>. Para baixa automática, use{' '}
                  <code className="font-mono font-bold">MERCADOPAGO_ACCESS_TOKEN</code>.
                </p>
              </div>
            </div>
          )}

          {config && config.mode === 'bacen_direto' && !isAlreadyPaid && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-950 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  Recebimento Direto · {config.bankName || 'Nubank'}
                </p>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  O valor cai direto na sua conta {config.bankName || 'Nubank'} sem taxas. Após conferir a notificação no aplicativo, clique em <strong>Confirmar Recebimento PIX</strong>.
                </p>
              </div>
            </div>
          )}

          {/* Error banner */}
          {error && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Paid State */}
          {isAlreadyPaid ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-emerald-950">
                  Pagamento PIX Confirmado
                </h3>
                <p className="text-xs text-emerald-800 mt-1">
                  Corrida {corrida.codigo_corrida} quitada com sucesso via PIX.
                </p>
                {(charge?.id || corrida.pix_txid) && (
                  <p className="text-[11px] font-mono text-emerald-700 mt-2">
                    TXID: {charge?.id || corrida.pix_txid}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {onOpenThermalVoucher && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenThermalVoucher(corrida);
                    }}
                    className="min-h-[42px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Tag className="w-3.5 h-3.5 text-amber-400" />
                    <span>Imprimir Ticket 58mm</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Concluir
                </button>
              </div>
            </div>
          ) : loading ? (
            <div className="py-10 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-amber-500 animate-spin mx-auto" />
              <p className="text-xs font-semibold text-slate-600">
                Gerando QR Code PIX oficial...
              </p>
            </div>
          ) : charge ? (
            <div className="space-y-4">
              {/* Status Line */}
              <div className="flex items-center justify-between text-xs px-1">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-700">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Aguardando Pagamento</span>
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  TXID: {charge.id}
                </span>
              </div>

              {/* QR Code */}
              <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 flex flex-col items-center">
                {charge.qrCodeBase64 ? (
                  <img
                    src={`data:image/png;base64,${charge.qrCodeBase64}`}
                    alt={`QR Code PIX da corrida ${corrida.codigo_corrida}`}
                    className="w-52 h-52 object-contain"
                  />
                ) : (
                  <div className="w-52 h-52 flex items-center justify-center text-xs text-slate-400">
                    QR Code indisponível
                  </div>
                )}
                <p className="text-[11px] text-slate-500 mt-2 text-center">
                  Peça ao passageiro para apontar a câmera no app do banco ou copiar o código abaixo.
                </p>
              </div>

              {/* Copia e Cola */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  PIX Copia e Cola
                </label>
                <div className="flex items-stretch gap-2">
                  <input
                    type="text"
                    readOnly
                    value={charge.qrCodeText}
                    onFocus={(e) => e.target.select()}
                    className="flex-1 min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-[11px] font-mono text-slate-700 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
                      copied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-amber-400" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCheckStatus}
                  disabled={checking}
                  className="flex-1 min-h-[42px] px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl text-xs font-bold border border-slate-300 inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
                  <span>Verificar Pagamento</span>
                </button>

                {charge.gateway !== 'mercadopago' && (
                  <button
                    type="button"
                    onClick={handleManualConfirm}
                    disabled={confirming}
                    className="flex-1 min-h-[42px] px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {confirming ? 'Confirmando...' : 'Confirmar Recebimento PIX'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-6">
              <button
                type="button"
                onClick={() => createCharge(corrida)}
                className="min-h-[42px] px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                Tentar Gerar PIX Novamente
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
