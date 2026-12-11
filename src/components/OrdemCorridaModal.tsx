import React from 'react';
import { X, Printer, Navigation } from 'lucide-react';
import { Corrida } from '../types/mobife';
import { formatBRL, formatDateBR } from '../utils/masks';

interface OrdemCorridaModalProps {
  isOpen: boolean;
  onClose: () => void;
  corrida: Corrida | null;
}

export const OrdemCorridaModal: React.FC<OrdemCorridaModalProps> = ({
  isOpen,
  onClose,
  corrida,
}) => {
  if (!isOpen || !corrida) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200 my-6">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <Navigation className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-sm">Ordem de Corrida & Comprovante A4</h3>
              <p className="text-[11px] text-slate-400">MobiFé Mobilidade Urbana · SVF</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 bg-slate-100 flex flex-col items-center max-h-[75vh] overflow-y-auto">
          <div
            id="receipt-print-area"
            className="w-full bg-white p-8 border border-slate-300 text-slate-900 text-xs leading-relaxed"
          >
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-5">
              <div>
                <div className="text-xl font-extrabold tracking-tight text-slate-900">
                  MobiFé SVF
                </div>
                <div className="text-xs text-slate-600">
                  Plataforma Municipal de Mobilidade Urbana · SVF
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="text-sm font-bold">{corrida.codigo_corrida}</div>
                <div className="text-[11px] text-slate-600">
                  {formatDateBR(corrida.data_corrida)} às {corrida.hora_corrida}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-5 bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Passageiro
                </div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {corrida.passageiro_nome}
                </div>
                <div className="text-xs font-mono text-slate-600">
                  {corrida.passageiro_telefone}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Motorista & Veículo
                </div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {corrida.motorista_nome || 'Aguardando motorista'}
                </div>
                <div className="text-xs font-mono text-slate-600">
                  {corrida.veiculo_info || corrida.categoria}
                </div>
              </div>
            </div>

            <div className="space-y-2 border border-slate-200 rounded-lg p-4 mb-5">
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Origem (Embarque):</span>
                <span className="font-bold text-slate-900">{corrida.origem_nome}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Destino Final:</span>
                <span className="font-bold text-slate-900">{corrida.destino_nome}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Categoria / Trajeto:</span>
                <span className="font-mono text-slate-900">
                  {corrida.categoria} · {corrida.distancia_km} km · {corrida.tempo_estimado_min} min
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Código PIN Embarque:</span>
                <span className="font-mono font-extrabold text-slate-900">
                  {corrida.codigo_embarque}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 mt-2 text-sm">
                <span className="font-bold text-slate-900">
                  Valor Total ({corrida.forma_pagamento}):
                </span>
                <span className="font-mono font-extrabold text-slate-900">
                  {formatBRL(corrida.valor_total)}
                </span>
              </div>
            </div>

            {corrida.observacoes && (
              <div className="text-xs text-slate-600 mb-6">
                <strong>Observações:</strong> {corrida.observacoes}
              </div>
            )}

            <div className="mt-10 pt-4 border-t border-slate-300 grid grid-cols-2 gap-8 text-center text-[11px] text-slate-600">
              <div>
                <div className="border-t border-slate-400 pt-1">
                  Assinatura do Passageiro
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-1">
                  Central / Motorista MobiFé SVF ({corrida.operador_emissor_nome || 'Master'})
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-white border-t border-slate-200 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Fechar
          </button>
          <button
            onClick={() => window.print()}
            className="min-h-[40px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Imprimir Ordem A4</span>
          </button>
        </div>
      </div>
    </div>
  );
};
