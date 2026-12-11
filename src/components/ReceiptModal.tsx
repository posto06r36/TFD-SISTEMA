import React from 'react';
import { X, Printer, Wallet } from 'lucide-react';
import { RepasseFinanceiro } from '../types/mobife';
import { formatBRL, formatDateBR } from '../utils/masks';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  repasse: RepasseFinanceiro | null;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  repasse,
}) => {
  if (!isOpen || !repasse) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 my-6">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm">Recibo de Repasse ao Motorista · A4</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 bg-slate-100 max-h-[75vh] overflow-y-auto">
          <div
            id="receipt-print-area"
            className="bg-white p-8 border border-slate-300 text-slate-900 text-xs leading-relaxed"
          >
            <div className="text-center border-b-2 border-slate-900 pb-4 mb-5">
              <div className="text-lg font-extrabold">MOBIFÉ SVF · MOBILIDADE URBANA</div>
              <div className="text-xs text-slate-600 mt-0.5">
                COMPROVANTE DE REPASSE FINANCEIRO AO MOTORISTA PARCEIRO
              </div>
            </div>

            <div className="space-y-2 mb-6">
              <div className="flex justify-between">
                <span className="text-slate-500">Código da Corrida:</span>
                <span className="font-mono font-bold">{repasse.codigo_corrida}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Motorista Parceiro:</span>
                <span className="font-bold">{repasse.motorista_nome}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Data do Pagamento:</span>
                <span className="font-mono">{formatDateBR(repasse.data_pagamento)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Forma de Pagamento:</span>
                <span>{repasse.forma_pagamento}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-500">Valor Bruto da Corrida:</span>
                <span className="font-mono">{formatBRL(repasse.valor_bruto)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Taxa da Plataforma MobiFé:</span>
                <span className="font-mono">- {formatBRL(repasse.taxa_plataforma)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold pt-2 border-t border-slate-900">
                <span>Valor Líquido Repassado:</span>
                <span className="font-mono">{formatBRL(repasse.valor_liquido_motorista)}</span>
              </div>
            </div>

            <div className="mt-12 grid grid-cols-2 gap-8 text-center text-[11px] text-slate-600">
              <div className="border-t border-slate-400 pt-1">
                Central MobiFé SVF
              </div>
              <div className="border-t border-slate-400 pt-1">
                {repasse.motorista_nome} (Motorista)
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-white border-t border-slate-200 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
          >
            Fechar
          </button>
          <button
            onClick={() => window.print()}
            className="min-h-[40px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Imprimir Recibo A4</span>
          </button>
        </div>
      </div>
    </div>
  );
};
