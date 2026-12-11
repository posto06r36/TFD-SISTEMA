import React, { useState } from 'react';
import {
  Car,
  Users,
  Bike,
  PlusCircle,
  Star,
  Phone,
  CheckCircle2,
  Navigation,
  X,
} from 'lucide-react';
import {
  MobiFeDatabase,
  Motorista,
  Veiculo,
  TipoVeiculoMobi,
  CategoriaCorrida,
} from '../types/mobife';
import { maskCPF, maskPhone, maskPlaca } from '../utils/masks';

interface FrotaMotoristasModuloProps {
  db: MobiFeDatabase;
  onUpdateDb: (updater: (prev: MobiFeDatabase) => MobiFeDatabase) => void;
  onOpenCadastroPassageiro: () => void;
  onChamarParaPassageiro: (passageiroId: string) => void;
}

export const FrotaMotoristasModulo: React.FC<FrotaMotoristasModuloProps> = ({
  db,
  onUpdateDb,
  onOpenCadastroPassageiro,
  onChamarParaPassageiro,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'motoristas' | 'veiculos' | 'passageiros'>(
    'motoristas'
  );

  // Driver Modal
  const [showMotoristaModal, setShowMotoristaModal] = useState(false);
  const [motNome, setMotNome] = useState('');
  const [motCpf, setMotCpf] = useState('');
  const [motCnh, setMotCnh] = useState('');
  const [motCatCnh, setMotCatCnh] = useState<'A' | 'B' | 'AB' | 'C' | 'D'>('B');
  const [motCelular, setMotCelular] = useState('');
  const [motVeiculoId, setMotVeiculoId] = useState(db.veiculos[0]?.id || '');
  const [motRepasse, setMotRepasse] = useState('80');

  // Vehicle Modal
  const [showVeiculoModal, setShowVeiculoModal] = useState(false);
  const [veicPlaca, setVeicPlaca] = useState('');
  const [veicModelo, setVeicModelo] = useState('');
  const [veicCor, setVeicCor] = useState('Prata');
  const [veicAno, setVeicAno] = useState('2024');
  const [veicTipo, setVeicTipo] = useState<TipoVeiculoMobi>('Hatch Pop');
  const [veicCat, setVeicCat] = useState<CategoriaCorrida>('MobiFé Pop');

  const handleToggleDriverStatus = (motId: string) => {
    onUpdateDb((prev) => ({
      ...prev,
      motoristas: prev.motoristas.map((m) => {
        if (m.id !== motId) return m;
        const nextStatus = m.status === 'Offline' ? 'Online' : 'Offline';
        return { ...m, status: nextStatus };
      }),
    }));
  };

  const handleSaveMotorista = (e: React.FormEvent) => {
    e.preventDefault();
    if (!motNome.trim()) return;

    const novoMotorista: Motorista = {
      id: `mot-${Date.now().toString(36)}`,
      nome_completo: motNome.trim(),
      cpf: maskCPF(motCpf) || '000.000.000-00',
      cnh: motCnh.trim() || '00000000000',
      categoria_cnh: motCatCnh,
      celular_whatsapp: maskPhone(motCelular),
      veiculo_id: motVeiculoId || db.veiculos[0]?.id || '',
      status: 'Online',
      avaliacao_media: 5.0,
      percentual_repasse: Math.min(95, Math.max(50, Number(motRepasse) || 80)),
      lat: -7.5907 + (Math.random() - 0.5) * 0.005,
      lng: -35.4913 + (Math.random() - 0.5) * 0.005,
      pos_x: 35 + Math.floor(Math.random() * 35),
      pos_y: 35 + Math.floor(Math.random() * 35),
    };

    onUpdateDb((prev) => ({
      ...prev,
      motoristas: [novoMotorista, ...prev.motoristas],
    }));

    setMotNome('');
    setMotCpf('');
    setMotCnh('');
    setMotCelular('');
    setShowMotoristaModal(false);
  };

  const handleSaveVeiculo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!veicPlaca.trim() || !veicModelo.trim()) return;

    const novoVeiculo: Veiculo = {
      id: `veic-${Date.now().toString(36)}`,
      placa: maskPlaca(veicPlaca),
      modelo: veicModelo.trim(),
      cor: veicCor.trim() || 'Prata',
      ano: veicAno.trim() || '2024',
      tipo_veiculo: veicTipo,
      categoria_padrao: veicCat,
      capacidade: veicTipo === 'Moto' ? 1 : 4,
      status: 'Disponível',
    };

    onUpdateDb((prev) => ({
      ...prev,
      veiculos: [novoVeiculo, ...prev.veiculos],
    }));

    setVeicPlaca('');
    setVeicModelo('');
    setShowVeiculoModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Subtabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Frota, Motoristas & Passageiros SVF
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Gerencie motoristas parceiros, carros/motos cadastrados e base de passageiros em SVF.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveSubTab('motoristas')}
            className={`px-3.5 py-2 rounded-lg transition cursor-pointer whitespace-nowrap ${
              activeSubTab === 'motoristas'
                ? 'bg-slate-900 text-white font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Motoristas ({db.motoristas.length})
          </button>
          <button
            onClick={() => setActiveSubTab('veiculos')}
            className={`px-3.5 py-2 rounded-lg transition cursor-pointer whitespace-nowrap ${
              activeSubTab === 'veiculos'
                ? 'bg-slate-900 text-white font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Veículos ({db.veiculos.length})
          </button>
          <button
            onClick={() => setActiveSubTab('passageiros')}
            className={`px-3.5 py-2 rounded-lg transition cursor-pointer whitespace-nowrap ${
              activeSubTab === 'passageiros'
                ? 'bg-slate-900 text-white font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Passageiros ({db.passageiros.length})
          </button>
        </div>
      </div>

      {/* Tab: Motoristas */}
      {activeSubTab === 'motoristas' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowMotoristaModal(true)}
              className="min-h-[42px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-amber-400" />
              <span>Cadastrar Motorista Parceiro</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {db.motoristas.map((m) => {
              const veic = db.veiculos.find((v) => v.id === m.veiculo_id);
              return (
                <div
                  key={m.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">
                          {m.nome_completo}
                        </h3>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">
                          CNH {m.categoria_cnh} · Repasse {m.percentual_repasse}%
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 font-mono tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {m.avaliacao_media.toFixed(2)}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 flex items-center gap-1.5 font-mono">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{m.celular_whatsapp}</span>
                    </div>

                    {veic && (
                      <div className="text-xs text-slate-700 bg-slate-50 rounded-xl p-2.5 border border-slate-200 flex items-center gap-2">
                        {veic.tipo_veiculo === 'Moto' ? (
                          <Bike className="w-4 h-4 text-amber-600 shrink-0" />
                        ) : (
                          <Car className="w-4 h-4 text-slate-700 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{veic.modelo}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            Placa {veic.placa} · {veic.cor}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span
                      className={`text-xs font-bold ${
                        m.status === 'Online'
                          ? 'text-emerald-700'
                          : m.status === 'Em Corrida'
                          ? 'text-amber-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {m.status}
                    </span>

                    <button
                      onClick={() => handleToggleDriverStatus(m.id)}
                      className="min-h-[36px] px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition cursor-pointer"
                    >
                      {m.status === 'Offline' ? 'Ficar Online' : 'Ficar Offline'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab: Veículos */}
      {activeSubTab === 'veiculos' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowVeiculoModal(true)}
              className="min-h-[42px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-amber-400" />
              <span>Cadastrar Veículo / Moto</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Placa</th>
                    <th className="py-3 px-4">Modelo / Cor</th>
                    <th className="py-3 px-4">Categoria MobiFé</th>
                    <th className="py-3 px-4">Tipo</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {db.veiculos.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {v.placa}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        {v.modelo} · <span className="font-normal text-slate-500">{v.cor} ({v.ano})</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{v.categoria_padrao}</td>
                      <td className="py-3.5 px-4 text-slate-600">{v.tipo_veiculo}</td>
                      <td className="py-3.5 px-4 font-bold text-emerald-700">{v.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Passageiros */}
      {activeSubTab === 'passageiros' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={onOpenCadastroPassageiro}
              className="min-h-[42px] px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4 text-amber-400" />
              <span>Cadastrar Passageiro</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Passageiro</th>
                    <th className="py-3 px-4">WhatsApp</th>
                    <th className="py-3 px-4">Bairro / Endereço em SVF</th>
                    <th className="py-3 px-4 text-right">Corridas</th>
                    <th className="py-3 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {db.passageiros.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {p.nome_completo}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">
                        {p.telefone_whatsapp}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {p.bairro_padrao} · {p.endereco_padrao}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {p.total_corridas}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => onChamarParaPassageiro(p.id)}
                          className="min-h-[36px] px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Chamar Corrida</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Motorista */}
      {showMotoristaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Cadastrar Motorista Parceiro MobiFé</h3>
              <button
                onClick={() => setShowMotoristaModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveMotorista} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={motNome}
                  onChange={(e) => setMotNome(e.target.value)}
                  placeholder="Ex: Marcos Vinícius Santos"
                  className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    value={motCelular}
                    onChange={(e) => setMotCelular(maskPhone(e.target.value))}
                    placeholder="(98) 99100-0000"
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    CPF
                  </label>
                  <input
                    type="text"
                    value={motCpf}
                    onChange={(e) => setMotCpf(maskCPF(e.target.value))}
                    placeholder="000.000.000-00"
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    CNH
                  </label>
                  <input
                    type="text"
                    value={motCnh}
                    onChange={(e) => setMotCnh(e.target.value)}
                    placeholder="Número CNH"
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Categoria
                  </label>
                  <select
                    value={motCatCnh}
                    onChange={(e) => setMotCatCnh(e.target.value as any)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  >
                    <option value="A">A (Moto)</option>
                    <option value="B">B (Carro)</option>
                    <option value="AB">AB (Ambos)</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Repasse (%)
                  </label>
                  <input
                    type="number"
                    min="50"
                    max="95"
                    value={motRepasse}
                    onChange={(e) => setMotRepasse(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Veículo Vinculado
                </label>
                <select
                  value={motVeiculoId}
                  onChange={(e) => setMotVeiculoId(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                >
                  {db.veiculos.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.modelo} · {v.placa} ({v.categoria_padrao})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowMotoristaModal(false)}
                  className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-xl font-bold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-400" />
                  <span>Salvar Motorista</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Veículo */}
      {showVeiculoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Cadastrar Veículo / Motocicleta</h3>
              <button
                onClick={() => setShowVeiculoModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveVeiculo} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Placa *
                  </label>
                  <input
                    type="text"
                    required
                    value={veicPlaca}
                    onChange={(e) => setVeicPlaca(maskPlaca(e.target.value))}
                    placeholder="SVF-1A23"
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Ano
                  </label>
                  <input
                    type="text"
                    value={veicAno}
                    onChange={(e) => setVeicAno(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Modelo *
                  </label>
                  <input
                    type="text"
                    required
                    value={veicModelo}
                    onChange={(e) => setVeicModelo(e.target.value)}
                    placeholder="Ex: Honda CG 160 ou HB20"
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Cor
                  </label>
                  <input
                    type="text"
                    value={veicCor}
                    onChange={(e) => setVeicCor(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tipo de Veículo
                  </label>
                  <select
                    value={veicTipo}
                    onChange={(e) => setVeicTipo(e.target.value as TipoVeiculoMobi)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  >
                    <option value="Moto">Moto</option>
                    <option value="Hatch Pop">Hatch Pop</option>
                    <option value="Sedan Confort">Sedan Confort</option>
                    <option value="Utilitário">Utilitário</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Categoria Padrão MobiFé
                  </label>
                  <select
                    value={veicCat}
                    onChange={(e) => setVeicCat(e.target.value as CategoriaCorrida)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  >
                    <option value="MobiFé Moto">MobiFé Moto</option>
                    <option value="MobiFé Pop">MobiFé Pop</option>
                    <option value="MobiFé Confort">MobiFé Confort</option>
                    <option value="MobiFé Entregas">MobiFé Entregas</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowVeiculoModal(false)}
                  className="min-h-[40px] px-4 py-2 border border-slate-300 rounded-xl font-bold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-400" />
                  <span>Salvar Veículo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
