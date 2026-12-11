import { MobiFeDatabase, UsuarioSistema } from '../types/mobife';
import { SVF_DEFAULT_POINTS, DEFAULT_TARIFFS } from '../utils/svfLocations';

const STORAGE_KEY = 'mobife_svf_database_v1';
const ACTIVE_USER_KEY = 'mobife_svf_active_user_v1';

// Base de dados inicial com EXATAMENTE 1 EXEMPLO DE CADA SERVIÇO
// e APENAS o usuário MASTER solicitado: CPF 13012994483, Senha 1234
export const INITIAL_DATABASE: MobiFeDatabase = {
  bases_operacao: [
    {
      id: 'base-svf-01',
      nome: 'Central MobiFé SVF - Sede',
      bairro: 'Centro',
      endereco: 'Praça da Matriz, 100 - São Vicente Férrer - PE',
      telefone: '(81) 98844-0001',
    },
  ],

  pontos_svf: SVF_DEFAULT_POINTS,

  categorias_tarifas: DEFAULT_TARIFFS,

  // 1 Exemplo de Passageiro
  passageiros: [
    {
      id: 'pas-01',
      nome_completo: 'Maria Clara dos Santos',
      telefone_whatsapp: '(81) 98844-1234',
      cpf: '702.481.932-15',
      bairro_padrao: 'Centro - Sede SVF',
      endereco_padrao: 'Rua da Matriz, 142 - São Vicente Férrer - PE',
      observacoes: 'Passageira frequente (embarque na Praça da Matriz)',
      total_corridas: 1,
      criado_em: '2026-12-10T10:00:00Z',
    },
  ],

  // 1 Exemplo de Veículo
  veiculos: [
    {
      id: 'veic-01',
      placa: 'SVF-4G21',
      modelo: 'Fiat Argo 1.0 Drive (Ar-condicionado)',
      cor: 'Prata',
      ano: '2024',
      tipo_veiculo: 'Hatch Pop',
      categoria_padrao: 'MobiFé Pop',
      capacidade: 4,
      status: 'Disponível',
    },
  ],

  // 1 Exemplo de Motorista Parceiro
  motoristas: [
    {
      id: 'mot-01',
      nome_completo: 'Carlos Eduardo Silva (Dudu)',
      cpf: '402.193.882-01',
      cnh: '04829103991',
      categoria_cnh: 'B',
      celular_whatsapp: '(81) 99188-4422',
      veiculo_id: 'veic-01',
      status: 'Online',
      avaliacao_media: 4.95,
      percentual_repasse: 80,
      lat: -7.5912,
      lng: -35.4905,
      pos_x: 52,
      pos_y: 44,
    },
  ],

  // 1 Exemplo de Corrida MobiFé
  corridas: [
    {
      id: 'cor-01',
      codigo_corrida: 'MF-2026/0001',
      passageiro_id: 'pas-01',
      passageiro_nome: 'Maria Clara dos Santos',
      passageiro_telefone: '(81) 98844-1234',
      categoria: 'MobiFé Pop',
      origem_nome: 'Praça da Matriz (Centro)',
      origem_bairro: 'Centro - Sede SVF',
      origem_lat: -7.5907,
      origem_lng: -35.4913,
      origem_x: 48,
      origem_y: 48,
      destino_nome: 'Unidade Mista / Hospital de SVF',
      destino_bairro: 'Sede SVF',
      destino_lat: -7.5885,
      destino_lng: -35.4936,
      destino_x: 72,
      destino_y: 35,
      distancia_km: 1.1,
      tempo_estimado_min: 4,
      valor_total: 10.75,
      taxa_app: 2.15,
      valor_motorista: 8.6,
      forma_pagamento: 'PIX',
      status_pagamento: 'Pago',
      status: 'Finalizada',
      motorista_id: 'mot-01',
      motorista_nome: 'Carlos Eduardo Silva (Dudu)',
      veiculo_id: 'veic-01',
      veiculo_info: 'Fiat Argo Prata · SVF-4G21',
      operador_emissor_id: 'usr-master',
      operador_emissor_nome: 'Administrador Master MobiFé',
      voucher_token: 'MF-SVF-0001',
      codigo_embarque: '4829',
      data_hora_solicitacao: new Date().toISOString(),
      data_corrida: new Date().toISOString().split('T')[0],
      hora_corrida: '09:30',
      observacoes: 'Corrida exemplo em São Vicente Férrer - PE.',
    },
  ],

  // 1 Exemplo de Repasse Financeiro
  repasses_financeiros: [
    {
      id: 'rep-01',
      corrida_id: 'cor-01',
      codigo_corrida: 'MF-2026/0001',
      motorista_id: 'mot-01',
      motorista_nome: 'Carlos Eduardo Silva (Dudu)',
      valor_bruto: 16.5,
      taxa_plataforma: 3.3,
      valor_liquido_motorista: 13.2,
      forma_pagamento: 'PIX',
      status_repasse: 'Pago',
      data_pagamento: new Date().toISOString().split('T')[0],
      recibo_assinado: true,
      observacoes: 'Repasse inicial de corrida concluída em SVF.',
    },
  ],

  // APENAS O USUÁRIO MASTER SOLICITADO (13012994483 / 1234)
  usuarios_sistema: [
    {
      id: 'usr-master',
      cpf: '130.129.944-83', // 13012994483
      senha: '1234',
      senha_hash: '1234',
      nome_completo: 'Administrador Master MobiFé',
      perfil: 'Master',
      cargo: 'Gestor Geral Master MobiFé SVF',
      base_operacao: 'Central MobiFé SVF - Sede',
      ativo: true,
    },
  ],
};

export function getMobiDatabase(): MobiFeDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATABASE));
      return INITIAL_DATABASE;
    }
    const parsed = JSON.parse(raw);
    if (!parsed.passageiros || !parsed.usuarios_sistema || parsed.usuarios_sistema.length === 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATABASE));
      return INITIAL_DATABASE;
    }
    if (!parsed.pontos_svf || !parsed.pontos_svf[0]?.lat) {
      parsed.pontos_svf = SVF_DEFAULT_POINTS;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch (err) {
    console.error('Error reading MobiFé Database from localStorage:', err);
    return INITIAL_DATABASE;
  }
}

export function saveMobiDatabase(db: MobiFeDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Error saving MobiFé Database to localStorage:', err);
  }
}

export function resetMobiDatabase(): MobiFeDatabase {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATABASE));
  return INITIAL_DATABASE;
}

export function getActiveUser(): UsuarioSistema | null {
  try {
    const raw = localStorage.getItem(ACTIVE_USER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.id) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function setActiveUser(user: UsuarioSistema | null): void {
  if (user) {
    localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(ACTIVE_USER_KEY);
  }
}
