import React, { useState, useMemo, useRef } from 'react';
import {
  MapPin,
  Navigation,
  UserPlus,
  Car,
  Bike,
  Package,
  ShieldCheck,
  CreditCard,
  Clock,
  CheckCircle2,
  Search,
} from 'lucide-react';
import {
  MobiFeDatabase,
  UsuarioSistema,
  CategoriaCorrida,
  FormaPagamentoCorrida,
  Corrida,
  PontoSVF,
  RepasseFinanceiro,
} from '../types/mobife';
import { SVFMap, MapLocationSelection } from './SVFMap';
import { formatBRL } from '../utils/masks';
import {
  SVF_CENTER,
  estimateDistanceKm,
  estimateDurationMin,
  calculateFare,
  reverseGeocodeSVF,
} from '../utils/svfLocations';

interface SolicitarCorridaModuloProps {
  db: MobiFeDatabase;
  activeUser: UsuarioSistema;
  onCreateCorrida: (corrida: Corrida, repasse: RepasseFinanceiro) => void;
  onOpenCadastroPassageiro: () => void;
  preSelectedPassageiroId?: string | null;
}

export const SolicitarCorridaModulo: React.FC<SolicitarCorridaModuloProps> = ({
  db,
  activeUser,
  onCreateCorrida,
  onOpenCadastroPassageiro,
  preSelectedPassageiroId,
}) => {
  const [selectedPassageiroId, setSelectedPassageiroId] = useState<string>(
    preSelectedPassageiroId || db.passageiros[0]?.id || ''
  );
  const [searchPassageiro, setSearchPassageiro] = useState('');

  React.useEffect(() => {
    if (preSelectedPassageiroId) {
      setSelectedPassageiroId(preSelectedPassageiroId);
    }
  }, [preSelectedPassageiroId]);

  const defaultOrigem = db.pontos_svf[0] || {
    id: 'svf-matriz',
    nome: 'Praça da Matriz (Centro)',
    bairro: 'Centro - Sede SVF',
    referencia: 'Igreja Matriz de São Vicente Férrer',
    lat: SVF_CENTER.lat,
    lng: SVF_CENTER.lng,
    zona: 'Sede' as const,
  };

  const defaultDestino = db.pontos_svf[2] || db.pontos_svf[1] || defaultOrigem;

  const [origemId, setOrigemId] = useState<string>(defaultOrigem.id);
  const [origemPoint, setOrigemPoint] = useState<MapLocationSelection>({
    nome: defaultOrigem.nome,
    bairro: defaultOrigem.bairro,
    lat: defaultOrigem.lat ?? SVF_CENTER.lat,
    lng: defaultOrigem.lng ?? SVF_CENTER.lng,
  });

  const [destinoId, setDestinoId] = useState<string>(defaultDestino.id);
  const [destinoPoint, setDestinoPoint] = useState<MapLocationSelection>({
    nome: defaultDestino.nome,
    bairro: defaultDestino.bairro,
    lat: defaultDestino.lat ?? SVF_CENTER.lat - 0.002,
    lng: defaultDestino.lng ?? SVF_CENTER.lng + 0.002,
  });

  const [selectingMode, setSelectingMode] = useState<'origem' | 'destino'>('destino');
  const selectingModeRef = useRef<'origem' | 'destino'>('destino');
  const handleChangeSelectingMode = (mode: 'origem' | 'destino') => {
    selectingModeRef.current = mode;
    setSelectingMode(mode);
  };

  const [resolvingAddress, setResolvingAddress] = useState(false);

  const [categoria, setCategoria] = useState<CategoriaCorrida>('MobiFé Pop');
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamentoCorrida>('PIX');
  const [selectedMotoristaId, setSelectedMotoristaId] = useState<string>(
    db.motoristas.find((m) => m.status === 'Online')?.id || db.motoristas[0]?.id || ''
  );
  const [observacoes, setObservacoes] = useState('');

  const distanciaKm = useMemo(
    () =>
      estimateDistanceKm(
        origemPoint.lat,
        origemPoint.lng,
        destinoPoint.lat,
        destinoPoint.lng
      ),
    [origemPoint, destinoPoint]
  );

  const tempoMin = useMemo(
    () => estimateDurationMin(distanciaKm, categoria),
    [distanciaKm, categoria]
  );

  const valorCalculado = useMemo(
    () => calculateFare(distanciaKm, categoria, db.categorias_tarifas),
    [distanciaKm, categoria, db.categorias_tarifas]
  );

  const [valorPersonalizado, setValorPersonalizado] = useState<string>('');
  const valorFinal = valorPersonalizado.trim()
    ? Math.max(1, Number(valorPersonalizado.replace(',', '.')) || valorCalculado)
    : valorCalculado;

  const handleSelectOrigemPreset = (id: string) => {
    setOrigemId(id);
    if (id === 'custom') return;
    const pt = db.pontos_svf.find((p) => p.id === id);
    if (pt) {
      setOrigemPoint({
        nome: pt.nome,
        bairro: pt.bairro,
        lat: pt.lat ?? SVF_CENTER.lat,
        lng: pt.lng ?? SVF_CENTER.lng,
      });
    }
  };

  const handleSelectDestinoPreset = (id: string) => {
    setDestinoId(id);
    if (id === 'custom') return;
    const pt = db.pontos_svf.find((p) => p.id === id);
    if (pt) {
      setDestinoPoint({
        nome: pt.nome,
        bairro: pt.bairro,
        lat: pt.lat ?? SVF_CENTER.lat,
        lng: pt.lng ?? SVF_CENTER.lng,
      });
    }
  };

  const handleMapClickLocation = async (
    lat: number,
    lng: number,
    presetPonto?: PontoSVF
  ) => {
    const mode = selectingModeRef.current;

    if (presetPonto) {
      const sel: MapLocationSelection = {
        nome: presetPonto.nome,
        bairro: presetPonto.bairro,
        lat: presetPonto.lat,
        lng: presetPonto.lng,
      };
      if (mode === 'origem') {
        setOrigemId(presetPonto.id);
        setOrigemPoint(sel);
        handleChangeSelectingMode('destino');
      } else {
        setDestinoId(presetPonto.id);
        setDestinoPoint(sel);
      }
      return;
    }

    // Immediate pin placement at clicked coordinates
    const coordLabel = `Ponto no mapa (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    if (mode === 'origem') {
      setOrigemId('custom');
      setOrigemPoint({ nome: coordLabel, bairro: 'São Vicente Férrer - PE', lat, lng });
    } else {
      setDestinoId('custom');
      setDestinoPoint({ nome: coordLabel, bairro: 'São Vicente Férrer - PE', lat, lng });
    }

    setResolvingAddress(true);
    const resolved = await reverseGeocodeSVF(lat, lng);
    setResolvingAddress(false);

    if (mode === 'origem') {
      setOrigemPoint({ nome: resolved.nome, bairro: resolved.bairro, lat, lng });
      handleChangeSelectingMode('destino');
    } else {
      setDestinoPoint({ nome: resolved.nome, bairro: resolved.bairro, lat, lng });
    }
  };

  const filteredPassageiros = db.passageiros.filter(
    (p) =>
      p.nome_completo.toLowerCase().includes(searchPassageiro.toLowerCase()) ||
      p.telefone_whatsapp.includes(searchPassageiro) ||
      p.bairro_padrao.toLowerCase().includes(searchPassageiro.toLowerCase())
  );

  const selectedPassageiro =
    db.passageiros.find((p) => p.id === selectedPassageiroId) || db.passageiros[0];

  const handleConfirmRide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPassageiro) return;

    const motorista = db.motoristas.find((m) => m.id === selectedMotoristaId);
    const veiculo = motorista
      ? db.veiculos.find((v) => v.id === motorista.veiculo_id)
      : undefined;

    const now = new Date();
    const seq = String(db.corridas.length + 1).padStart(4, '0');
    const codigoCorrida = `MF-${now.getFullYear()}/${seq}`;
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    const repassePct = motorista?.percentual_repasse ?? 80;
    const valorMotorista = Number(((valorFinal * repassePct) / 100).toFixed(2));
    const taxaApp = Number((valorFinal - valorMotorista).toFixed(2));

    const newCorridaId = `cor-${Date.now().toString(36)}`;
    const novaCorrida: Corrida = {
      id: newCorridaId,
      codigo_corrida: codigoCorrida,
      passageiro_id: selectedPassageiro.id,
      passageiro_nome: selectedPassageiro.nome_completo,
      passageiro_telefone: selectedPassageiro.telefone_whatsapp,
      categoria,
      origem_nome: origemPoint.nome,
      origem_bairro: origemPoint.bairro,
      origem_lat: origemPoint.lat,
      origem_lng: origemPoint.lng,
      origem_x: 48,
      origem_y: 48,
      destino_nome: destinoPoint.nome,
      destino_bairro: destinoPoint.bairro,
      destino_lat: destinoPoint.lat,
      destino_lng: destinoPoint.lng,
      destino_x: 72,
      destino_y: 35,
      distancia_km: distanciaKm,
      tempo_estimado_min: tempoMin,
      valor_total: valorFinal,
      taxa_app: taxaApp,
      valor_motorista: valorMotorista,
      forma_pagamento: formaPagamento,
      status_pagamento: formaPagamento === 'PIX' ? 'Pendente' : undefined,
      status: motorista ? 'Motorista a Caminho' : 'Solicitada',
      motorista_id: motorista?.id,
      motorista_nome: motorista?.nome_completo,
      veiculo_id: veiculo?.id,
      veiculo_info: veiculo ? `${veiculo.modelo} ${veiculo.cor} · ${veiculo.placa}` : undefined,
      operador_emissor_id: activeUser.id,
      operador_emissor_nome: activeUser.nome_completo,
      voucher_token: `MF-${now.getTime().toString(36).toUpperCase()}`,
      codigo_embarque: pin,
      data_hora_solicitacao: now.toISOString(),
      data_corrida: now.toISOString().split('T')[0],
      hora_corrida: now.toTimeString().slice(0, 5),
      observacoes: observacoes.trim() || undefined,
    };

    const novoRepasse: RepasseFinanceiro = {
      id: `rep-${Date.now().toString(36)}`,
      corrida_id: newCorridaId,
      codigo_corrida: codigoCorrida,
      motorista_id: motorista?.id || 'sem-motorista',
      motorista_nome: motorista?.nome_completo || 'Aguardando Motorista',
      valor_bruto: valorFinal,
      taxa_plataforma: taxaApp,
      valor_liquido_motorista: valorMotorista,
      forma_pagamento: formaPagamento,
      status_repasse: 'Pendente',
      data_pagamento: now.toISOString().split('T')[0],
      recibo_assinado: false,
      observacoes: `${categoria} · ${novaCorrida.origem_nome} ➔ ${novaCorrida.destino_nome}`,
    };

    onCreateCorrida(novaCorrida, novoRepasse);
    setObservacoes('');
    setValorPersonalizado('');
  };

  const getCategoryIcon = (cat: CategoriaCorrida) => {
    switch (cat) {
      case 'MobiFé Moto':
        return <Bike className="w-5 h-5" />;
      case 'MobiFé Entregas':
        return <Package className="w-5 h-5" />;
      case 'MobiFé Confort':
        return <ShieldCheck className="w-5 h-5" />;
      default:
        return <Car className="w-5 h-5" />;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left: Uber/99 Ride Request Form */}
      <form
        onSubmit={handleConfirmRide}
        className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col justify-between space-y-5"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">
                Chamar Corrida · São Vicente Férrer
              </h1>
              <p className="text-xs text-slate-500">
                Selecione na lista ou clique direto no mapa satélite
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCadastroPassageiro}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ Passageiro</span>
            </button>
          </div>

          {/* Passageiro Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Passageiro
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchPassageiro}
                onChange={(e) => setSearchPassageiro(e.target.value)}
                placeholder="Filtrar passageiro por nome ou bairro..."
                className="w-full min-h-[38px] pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <select
              value={selectedPassageiroId}
              onChange={(e) => setSelectedPassageiroId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {filteredPassageiros.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome_completo} · {p.telefone_whatsapp} ({p.bairro_padrao})
                </option>
              ))}
            </select>
          </div>

          {/* Origem & Destino */}
          <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                  Embarque (Origem A)
                </label>
                <button
                  type="button"
                  onClick={() => handleChangeSelectingMode('origem')}
                  className={`text-[11px] font-bold underline cursor-pointer ${
                    selectingMode === 'origem' ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {selectingMode === 'origem' ? 'Selecionando no mapa...' : 'Marcar no mapa'}
                </button>
              </div>
              <select
                value={origemId}
                onChange={(e) => handleSelectOrigemPreset(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 mb-1.5"
              >
                <option value="custom">Local selecionado no mapa satélite</option>
                {db.pontos_svf.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.nome} · {pt.bairro}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={origemPoint.nome}
                onChange={(e) =>
                  setOrigemPoint((prev) => ({ ...prev, nome: e.target.value }))
                }
                placeholder="Endereço ou ponto de referência em SVF-PE"
                className="w-full min-h-[38px] px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 font-medium"
              />
            </div>

            <div className="border-t border-slate-200 pt-2.5">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-600" />
                  Destino Final (B)
                </label>
                <button
                  type="button"
                  onClick={() => handleChangeSelectingMode('destino')}
                  className={`text-[11px] font-bold underline cursor-pointer ${
                    selectingMode === 'destino' ? 'text-amber-700' : 'text-slate-500'
                  }`}
                >
                  {selectingMode === 'destino' ? 'Selecionando no mapa...' : 'Marcar no mapa'}
                </button>
              </div>
              <select
                value={destinoId}
                onChange={(e) => handleSelectDestinoPreset(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 mb-1.5"
              >
                <option value="custom">Local selecionado no mapa satélite</option>
                {db.pontos_svf.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.nome} · {pt.bairro}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={destinoPoint.nome}
                onChange={(e) =>
                  setDestinoPoint((prev) => ({ ...prev, nome: e.target.value }))
                }
                placeholder="Destino selecionado em São Vicente Férrer - PE"
                className="w-full min-h-[38px] px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 font-medium"
              />
            </div>
          </div>

          {/* Categorias estilo Uber/99 */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Escolha a Categoria MobiFé
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {db.categorias_tarifas.map((tarifa) => {
                const price = calculateFare(
                  distanciaKm,
                  tarifa.categoria,
                  db.categorias_tarifas
                );
                const isSelected = categoria === tarifa.categoria;
                return (
                  <button
                    key={tarifa.id}
                    type="button"
                    onClick={() => setCategoria(tarifa.categoria)}
                    className={`p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer min-h-[58px] ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`p-2 rounded-lg shrink-0 ${
                          isSelected
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {getCategoryIcon(tarifa.categoria)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {tarifa.categoria}
                        </div>
                        <div
                          className={`text-[11px] flex items-center gap-1 ${
                            isSelected ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          <span>{tarifa.tempo_medio_chegada_min} min</span>
                        </div>
                      </div>
                    </div>
                    <div className="font-mono tabular-nums text-xs font-extrabold shrink-0">
                      {formatBRL(price)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Motorista, Pagamento e Ajuste */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Motorista Parceiro
              </label>
              <select
                value={selectedMotoristaId}
                onChange={(e) => setSelectedMotoristaId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
              >
                <option value="">Enviar p/ fila (Buscando)</option>
                {db.motoristas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome_completo} ({m.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Forma de Pagamento
              </label>
              <div className="relative">
                <CreditCard className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={formaPagamento}
                  onChange={(e) =>
                    setFormaPagamento(e.target.value as FormaPagamentoCorrida)
                  }
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                >
                  <option value="PIX">PIX Direto</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Cartão">Cartão na Maquininha</option>
                  <option value="Voucher Empresa">Voucher Empresa</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Valor Combinado (opcional)
              </label>
              <input
                type="text"
                value={valorPersonalizado}
                onChange={(e) => setValorPersonalizado(e.target.value)}
                placeholder={`Padrão: ${formatBRL(valorCalculado)}`}
                className="w-full min-h-[40px] px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Observação (opcional)
              </label>
              <input
                type="text"
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Ex: Casa de esquina, perto do mercado..."
                className="w-full min-h-[40px] px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
              />
            </div>
          </div>
        </div>

        {/* Submit CTA */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Estimativa: <strong className="text-slate-900 font-mono">{distanciaKm} km</strong> ·{' '}
              <strong className="text-slate-900 font-mono">{tempoMin} min</strong>
            </span>
            <span className="text-base font-extrabold text-slate-900 font-mono tabular-nums">
              {formatBRL(valorFinal)}
            </span>
          </div>

          <button
            type="submit"
            disabled={!selectedPassageiro}
            className="w-full min-h-[48px] py-3 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl font-extrabold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Navigation className="w-4 h-4 fill-slate-950" />
            <span>Confirmar & Chamar MobiFé</span>
            <CheckCircle2 className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Right: Interactive Satellite Map of São Vicente Férrer - PE */}
      <div className="lg:col-span-7 flex flex-col">
        <SVFMap
          pontos={db.pontos_svf}
          motoristas={db.motoristas}
          veiculos={db.veiculos}
          origemPoint={origemPoint}
          destinoPoint={destinoPoint}
          selectingMode={selectingMode}
          onSelectMode={handleChangeSelectingMode}
          onMapClickLocation={handleMapClickLocation}
          distanciaKm={distanciaKm}
          tempoMin={tempoMin}
          resolvingAddress={resolvingAddress}
        />
      </div>
    </div>
  );
};
