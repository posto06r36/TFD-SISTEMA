import React, { useState } from 'react';
import {
  Search,
  Printer,
  Tag,
  Navigation,
  CheckCircle2,
  Play,
  XCircle,
  PlusCircle,
  MapPin,
  Clock,
  Car,
  QrCode,
} from 'lucide-react';
import {
  MobiFeDatabase,
  Corrida,
  CorridaStatus,
} from '../types/mobife';
import { formatBRL, formatDateBR } from '../utils/masks';

interface CorridasModuloProps {
  db: MobiFeDatabase;
  onUpdateDb: (updater: (prev: MobiFeDatabase) => MobiFeDatabase) => void;
  onOpenThermalVoucher: (corrida: Corrida) => void;
  onOpenOrdemCorrida: (corrida: Corrida) => void;
  onOpenPixModal: (corrida: Corrida) => void;
  onNovaCorrida: () => void;
}

export const CorridasModulo: React.FC<CorridasModuloProps> = ({
  db,
  onUpdateDb,
  onOpenThermalVoucher,
  onOpenOrdemCorrida,
  onOpenPixModal,
  onNovaCorrida,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ativas' | 'finalizadas' | 'canceladas'>('all');

  const filteredCorridas = db.corridas.filter((c) => {
    const term = searchTerm.toLowerCase().trim();
    const matchText =
      !term ||
      c.passageiro_nome.toLowerCase().includes(term) ||
      c.codigo_corrida.toLowerCase().includes(term) ||
      c.origem_nome.toLowerCase().includes(term) ||
      c.destino_nome.toLowerCase().includes(term) ||
      (c.motorista_nome && c.motorista_nome.toLowerCase().includes(term));

    if (!matchText) return false;

    if (statusFilter === 'ativas') {
      return (
        c.status === 'Solicitada' ||
        c.status === 'Motorista a Caminho' ||
        c.status === 'Em Viagem'
      );
    }
    if (statusFilter === 'finalizadas') return c.status === 'Finalizada';
    if (statusFilter === 'canceladas') return c.status === 'Cancelada';
    return true;
  });

  const handleUpdateStatus = (corrida: Corrida, newStatus: CorridaStatus) => {
    onUpdateDb((prev) => {
      const updatedCorridas = prev.corridas.map((c) =>
        c.id === corrida.id ? { ...c, status: newStatus } : c
      );

      // Update driver availability based on ride progress
      const updatedMotoristas = prev.motoristas.map((m) => {
        if (m.id === corrida.motorista_id) {
          if (newStatus === 'Motorista a Caminho' || newStatus === 'Em Viagem') {
            return { ...m, status: 'Em Corrida' as const };
          }
          if (newStatus === 'Finalizada' || newStatus === 'Cancelada') {
            return { ...m, status: 'Online' as const };
          }
        }
        return m;
      });

      return {
        ...prev,
        corridas: updatedCorridas,
        motoristas: updatedMotoristas,
      };
    });
  };

  const handleAssignDriver = (corridaId: string, motoristaId: string) => {
    const motorista = db.motoristas.find((m) => m.id === motoristaId);
    const veiculo = motorista
      ? db.veiculos.find((v) => v.id === motorista.veiculo_id)
      : undefined;

    onUpdateDb((prev) => ({
      ...prev,
      corridas: prev.corridas.map((c) => {
        if (c.id !== corridaId) return c;
        return {
          ...c,
          motorista_id: motorista?.id,
          motorista_nome: motorista?.nome_completo,
          veiculo_id: veiculo?.id,
          veiculo_info: veiculo
            ? `${veiculo.modelo} ${veiculo.cor} · ${veiculo.placa}`
            : undefined,
          status: motorista ? 'Motorista a Caminho' : 'Solicitada',
        };
      }),
      repasses_financeiros: prev.repasses_financeiros.map((r) => {
        if (r.corrida_id !== corridaId) return r;
        return {
          ...r,
          motorista_id: motorista?.id || 'sem-motorista',
          motorista_nome: motorista?.nome_completo || 'Aguardando Motorista',
        };
      }),
    }));
  };

  const activeCount = db.corridas.filter(
    (c) =>
      c.status === 'Solicitada' ||
      c.status === 'Motorista a Caminho' ||
      c.status === 'Em Viagem'
  ).length;

  const getStatusTextStyle = (status: CorridaStatus) => {
    switch (status) {
      case 'Solicitada':
        return 'text-amber-700 font-bold';
      case 'Motorista a Caminho':
        return 'text-blue-700 font-bold';
      case 'Em Viagem':
        return 'text-indigo-700 font-bold';
      case 'Finalizada':
        return 'text-emerald-700 font-bold';
      case 'Cancelada':
        return 'text-rose-700 font-bold';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Central de Corridas & Despacho SVF
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Acompanhe solicitações em andamento, atribua motoristas e imprima comprovantes térmicos 58mm ou guias A4.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="min-h-[42px] px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold border border-slate-700 transition inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Imprimir Relação</span>
          </button>

          <button
            onClick={onNovaCorrida}
            className="min-h-[42px] px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-extrabold transition inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Chamar Corrida</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar passageiro, motorista, código ou local..."
            className="w-full min-h-[40px] pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold w-full md:w-auto overflow-x-auto">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap ${
              statusFilter === 'all'
                ? 'bg-white text-slate-900 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todas ({db.corridas.length})
          </button>
          <button
            onClick={() => setStatusFilter('ativas')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap ${
              statusFilter === 'ativas'
                ? 'bg-white text-slate-900 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ativas ({activeCount})
          </button>
          <button
            onClick={() => setStatusFilter('finalizadas')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap ${
              statusFilter === 'finalizadas'
                ? 'bg-white text-slate-900 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Finalizadas
          </button>
          <button
            onClick={() => setStatusFilter('canceladas')}
            className={`px-3 py-1.5 rounded-md transition cursor-pointer whitespace-nowrap ${
              statusFilter === 'canceladas'
                ? 'bg-white text-slate-900 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Canceladas
          </button>
        </div>
      </div>

      {/* Rides List */}
      {filteredCorridas.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Navigation className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">Nenhuma corrida encontrada</h3>
          <p className="text-xs text-slate-500 mt-1">
            Chame uma nova corrida em SVF para acompanhar o despacho e imprimir comprovantes.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
          {filteredCorridas.map((c) => (
            <div
              key={c.id}
              className="p-5 hover:bg-slate-50/70 transition-colors flex flex-col xl:flex-row xl:items-center justify-between gap-4"
            >
              {/* Left: Passenger + Code + PIN */}
              <div className="space-y-1.5 min-w-[260px]">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-slate-900">
                    {c.codigo_corrida}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className={getStatusTextStyle(c.status)}>{c.status}</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-500">{c.categoria}</span>
                </div>

                <h3 className="text-base font-extrabold text-slate-900">
                  {c.passageiro_nome}
                </h3>

                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span>{c.passageiro_telefone}</span>
                  <span>·</span>
                  <span>PIN Embarque: <strong className="text-slate-900">{c.codigo_embarque}</strong></span>
                  <span>·</span>
                  <span>{formatDateBR(c.data_corrida)} {c.hora_corrida}</span>
                </div>
              </div>

              {/* Middle: Route & Driver */}
              <div className="space-y-2 text-xs flex-1 max-w-xl">
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 text-slate-800 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                    <span>{c.origem_nome}</span>
                  </span>
                  <span className="hidden sm:inline text-slate-400">➔</span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="font-bold">{c.destino_nome}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-slate-600">
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {formatBRL(c.valor_total)}
                  </span>
                  <span>·</span>
                  <span className="font-mono tabular-nums">
                    {c.distancia_km} km · {c.tempo_estimado_min} min
                  </span>
                  <span>·</span>
                  <span>{c.forma_pagamento}</span>
                  {c.forma_pagamento === 'PIX' && (
                    <>
                      <span>·</span>
                      <span
                        className={`font-bold ${
                          c.status_pagamento === 'Pago'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {c.status_pagamento === 'Pago' ? 'PIX Pago' : 'PIX Pendente'}
                      </span>
                    </>
                  )}
                </div>

                {/* Driver assign inline */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Car className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <select
                    value={c.motorista_id || ''}
                    onChange={(e) => handleAssignDriver(c.id, e.target.value)}
                    disabled={c.status === 'Finalizada' || c.status === 'Cancelada'}
                    className="min-h-[34px] px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 disabled:opacity-60"
                  >
                    <option value="">Sem motorista definido</option>
                    {db.motoristas.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nome_completo}
                      </option>
                    ))}
                  </select>
                  {c.veiculo_info && (
                    <span className="text-[11px] text-slate-500 font-mono">
                      {c.veiculo_info}
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Status & Print Actions */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {c.status === 'Solicitada' && (
                  <button
                    onClick={() => handleUpdateStatus(c, 'Motorista a Caminho')}
                    className="min-h-[40px] px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Aceitar</span>
                  </button>
                )}

                {c.status === 'Motorista a Caminho' && (
                  <button
                    onClick={() => handleUpdateStatus(c, 'Em Viagem')}
                    className="min-h-[40px] px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Iniciar</span>
                  </button>
                )}

                {(c.status === 'Motorista a Caminho' || c.status === 'Em Viagem') && (
                  <button
                    onClick={() => handleUpdateStatus(c, 'Finalizada')}
                    className="min-h-[40px] px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Finalizar</span>
                  </button>
                )}

                {c.status !== 'Finalizada' && c.status !== 'Cancelada' && (
                  <button
                    onClick={() => handleUpdateStatus(c, 'Cancelada')}
                    className="min-h-[40px] px-2.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold border border-rose-200 transition inline-flex items-center gap-1 cursor-pointer"
                    title="Cancelar corrida"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                  </button>
                )}

                {c.status !== 'Cancelada' && (
                  <button
                    onClick={() => onOpenPixModal(c)}
                    className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer ${
                      c.forma_pagamento === 'PIX' && c.status_pagamento !== 'Pago'
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>{c.status_pagamento === 'Pago' ? 'PIX Pago' : 'Cobrar PIX'}</span>
                  </button>
                )}

                <button
                  onClick={() => onOpenOrdemCorrida(c)}
                  className="min-h-[40px] px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>Ordem A4</span>
                </button>

                <button
                  onClick={() => onOpenThermalVoucher(c)}
                  className="min-h-[40px] px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl text-xs font-bold border border-slate-300 transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Tag className="w-3.5 h-3.5 text-slate-700" />
                  <span>Ticket 58mm</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Batch print report */}
      <div id="print-full-orders-list" className="hidden print:block p-6 bg-white text-black text-xs">
        <div className="text-center border-b-2 border-black pb-3 mb-4">
          <div className="font-bold text-sm uppercase">MOBIFÉ · MOBILIDADE URBANA SVF</div>
          <div className="text-xs mt-0.5">
            Relatório Operacional de Corridas · {new Date().toLocaleDateString('pt-BR')}
          </div>
        </div>
        <table className="w-full text-left border-collapse text-[11px]">
          <thead>
            <tr className="border-y border-black">
              <th className="p-2">Código</th>
              <th className="p-2">Passageiro</th>
              <th className="p-2">Origem ➔ Destino</th>
              <th className="p-2">Categoria</th>
              <th className="p-2">Motorista</th>
              <th className="p-2 text-right">Valor</th>
              <th className="p-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300">
            {filteredCorridas.map((c) => (
              <tr key={c.id}>
                <td className="p-2 font-mono">{c.codigo_corrida}</td>
                <td className="p-2 font-bold">{c.passageiro_nome}</td>
                <td className="p-2">{c.origem_nome} ➔ {c.destino_nome}</td>
                <td className="p-2">{c.categoria}</td>
                <td className="p-2">{c.motorista_nome || '—'}</td>
                <td className="p-2 text-right font-mono">{formatBRL(c.valor_total)}</td>
                <td className="p-2">{c.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
