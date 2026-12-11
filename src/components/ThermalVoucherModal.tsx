import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { X, Printer, Navigation } from 'lucide-react';
import { Corrida } from '../types/mobife';
import { formatBRL, formatDateBR } from '../utils/masks';

interface ThermalVoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  corrida: Corrida | null;
}

export const ThermalVoucherModal: React.FC<ThermalVoucherModalProps> = ({
  isOpen,
  onClose,
  corrida,
}) => {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');

  useEffect(() => {
    if (corrida) {
      const payload = JSON.stringify({
        app: 'MobiFé SVF',
        codigo: corrida.codigo_corrida,
        pin: corrida.codigo_embarque,
        passageiro: corrida.passageiro_nome,
        valor: corrida.valor_total,
        token: corrida.voucher_token,
      });

      QRCode.toDataURL(payload, {
        width: 140,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' },
      })
        .then((url) => setQrCodeUrl(url))
        .catch((err) => console.error(err));
    }
  }, [corrida]);

  if (!isOpen || !corrida) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 my-6">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <Navigation className="w-4 h-4 text-amber-400" />
            <h3 className="font-bold text-sm">Comprovante Térmico 58mm · MobiFé</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 bg-slate-100 flex justify-center max-h-[70vh] overflow-y-auto">
          <div
            id="thermal-voucher-print-area"
            className="w-[58mm] bg-white p-3 shadow-sm border border-slate-300 text-black font-mono text-[11px] leading-tight"
          >
            <div className="text-center border-b border-dashed border-black pb-2 mb-2">
              <div className="font-extrabold text-sm tracking-tight">MOBIFÉ SVF</div>
              <div className="text-[10px]">MOBILIDADE URBANA</div>
              <div className="text-[10px] mt-0.5">{corrida.codigo_corrida}</div>
            </div>

            <div className="space-y-1 border-b border-dashed border-black pb-2 mb-2">
              <div>
                <strong>PASSAGEIRO:</strong> {corrida.passageiro_nome}
              </div>
              <div>
                <strong>FONE:</strong> {corrida.passageiro_telefone}
              </div>
              <div>
                <strong>CATEGORIA:</strong> {corrida.categoria}
              </div>
              <div>
                <strong>DATA/HORA:</strong> {formatDateBR(corrida.data_corrida)} {corrida.hora_corrida}
              </div>
            </div>

            <div className="space-y-1 border-b border-dashed border-black pb-2 mb-2">
              <div>
                <strong>ORIGEM:</strong> {corrida.origem_nome}
              </div>
              <div>
                <strong>DESTINO:</strong> {corrida.destino_nome}
              </div>
              <div>
                <strong>DISTÂNCIA:</strong> {corrida.distancia_km} km ({corrida.tempo_estimado_min} min)
              </div>
            </div>

            <div className="space-y-1 border-b border-dashed border-black pb-2 mb-2">
              <div>
                <strong>MOTORISTA:</strong> {corrida.motorista_nome || 'Aguardando'}
              </div>
              {corrida.veiculo_info && (
                <div>
                  <strong>VEÍCULO:</strong> {corrida.veiculo_info}
                </div>
              )}
              <div className="text-center pt-1">
                <span className="text-[10px] block">CÓDIGO PIN DE EMBARQUE</span>
                <span className="text-lg font-extrabold tracking-widest">
                  {corrida.codigo_embarque}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between font-bold text-xs border-b border-dashed border-black pb-2 mb-2">
              <span>TOTAL ({corrida.forma_pagamento}):</span>
              <span>{formatBRL(corrida.valor_total)}</span>
            </div>

            {qrCodeUrl && (
              <div className="flex flex-col items-center py-1">
                <img
                  src={qrCodeUrl}
                  alt="QR Code Corrida MobiFé"
                  className="w-24 h-24"
                  referrerPolicy="no-referrer"
                />
                <span className="text-[9px] mt-1">{corrida.voucher_token}</span>
              </div>
            )}

            <div className="text-center text-[9px] mt-2 pt-1 border-t border-dashed border-black">
              Obrigado por viajar com o MobiFé SVF!
            </div>
          </div>
        </div>

        <div className="px-5 py-4 bg-white border-t border-slate-200 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Fechar
          </button>
          <button
            onClick={() => window.print()}
            className="min-h-[40px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Imprimir 58mm</span>
          </button>
        </div>
      </div>
    </div>
  );
};
