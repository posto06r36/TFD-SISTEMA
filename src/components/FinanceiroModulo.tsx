import React, { useState } from 'react';
import { Wallet, CheckCircle2, Printer, TrendingUp } from 'lucide-react';
import { MobiFeDatabase, RepasseFinanceiro } from '../types/mobife';
import { formatBRL, formatDateBR } from '../utils/masks';

interface FinanceiroModuloProps {
  db: MobiFeDatabase;
  onUpdateDb: (updater: (prev: MobiFeDatabase) => MobiFeDatabase) => void;
  onOpenReceiptModal: (repasse: RepasseFinanceiro) => void;
}

export const FinanceiroModulo: React.FC<FinanceiroModuloProps> = ({
  db,
  onUpdateDb,
  onOpenReceiptModal,
}) => {
  const [filterStatus, setFilterStatus] = useState<'all' | 'Pendente' | 'Pago'>('all');

  const totalBruto = db.repasses_financeiros.reduce((sum, r) => sum + r.valor_bruto, 0);
  const totalTaxaApp = db.repasses_financeiros.reduce((sum, r) => sum + r.taxa_plataforma, 0);
  const totalMotoristas = db.repasses_financeiros.reduce(
    (sum, r) => sum + r.valor_liquido_motorista,
    0
  );
  const totalPendente = db.repasses_financeiros
    .filter((r) => r.status_repasse === 'Pendente')
    .reduce((sum, r) => sum + r.valor_liquido_motorista, 0);

  const filtered = db.repasses_financeiros.filter((r) => {
    if (filterStatus === 'all') return true;
    return r.status_repasse === filterStatus;
  });

  const handleMarcarPago = (repasseId: string) => {
    onUpdateDb((prev) => ({
      ...prev,
      repasses_financeiros: prev.repasses_financeiros.map((r) =>
        r.id === repasseId
          ? {
              ...r,
              status_repasse: 'Pago',
              recibo_assinado: true,
              data_pagamento: new Date().toISOString().split('T')[0],
            }
          : r
      ),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-amber-600" />
            <span>Financeiro & Repasses MobiFé SVF</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Controle de faturamento bruto, taxa do aplicativo, repasse líquido aos motoristas e emissão de recibos.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              filterStatus === 'all' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setFilterStatus('Pendente')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              filterStatus === 'Pendente' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
            }`}
          >
            Pendentes
          </button>
          <button
            onClick={() => setFilterStatus('Pago')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
              filterStatus === 'Pago' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
            }`}
          >
            Pagos
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500">Faturamento Bruto</div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums mt-1">
            {formatBRL(totalBruto)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>{db.repasses_financeiros.length} corridas registradas</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500">Receita Plataforma MobiFé</div>
          <div className="text-2xl font-extrabold text-emerald-700 font-mono tabular-nums mt-1">
            {formatBRL(totalTaxaApp)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Comissão operacional do app</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500">Total Motoristas Parceiros</div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums mt-1">
            {formatBRL(totalMotoristas)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Valor líquido dos condutores</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-semibold text-slate-500">Repasse Pendente</div>
          <div className="text-2xl font-extrabold text-amber-600 font-mono tabular-nums mt-1">
            {formatBRL(totalPendente)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Aguardando acerto</div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Corrida</th>
                <th className="py-3 px-4">Motorista</th>
                <th className="py-3 px-4">Pagamento</th>
                <th className="py-3 px-4 text-right">Bruto</th>
                <th className="py-3 px-4 text-right">Taxa App</th>
                <th className="py-3 px-4 text-right">Líquido Motorista</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                    <div>{r.codigo_corrida}</div>
                    <div className="text-[11px] font-normal text-slate-500">
                      {formatDateBR(r.data_pagamento)}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">
                    {r.motorista_nome}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{r.forma_pagamento}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {formatBRL(r.valor_bruto)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                    {formatBRL(r.taxa_plataforma)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                    {formatBRL(r.valor_liquido_motorista)}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`font-bold ${
                        r.status_repasse === 'Pago' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {r.status_repasse}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      {r.status_repasse === 'Pendente' && (
                        <button
                          onClick={() => handleMarcarPago(r.id)}
                          className="min-h-[34px] px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Pagar</span>
                        </button>
                      )}
                      <button
                        onClick={() => onOpenReceiptModal(r)}
                        className="min-h-[34px] px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Recibo</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
