export type CategoriaCorrida = 'MobiFé Moto' | 'MobiFé Pop' | 'MobiFé Confort' | 'MobiFé Entregas';

export type CorridaStatus =
  | 'Solicitada'
  | 'Motorista a Caminho'
  | 'Em Viagem'
  | 'Finalizada'
  | 'Cancelada';

export type FormaPagamentoCorrida = 'PIX' | 'Dinheiro' | 'Cartão' | 'Voucher Empresa';

export type VeiculoStatus = 'Disponível' | 'Em Corrida' | 'Manutenção' | 'Inativo';

export type MotoristaStatus = 'Online' | 'Em Corrida' | 'Offline';

export type TipoVeiculoMobi = 'Moto' | 'Hatch Pop' | 'Sedan Confort' | 'Utilitário';

export type PerfilUsuario = 'Master' | 'Despachante' | 'Atendente' | 'Motorista';

export interface BaseOperacao {
  id: string;
  nome: string;
  bairro: string;
  endereco: string;
  telefone: string;
}

export interface PontoSVF {
  id: string;
  nome: string;
  bairro: string;
  referencia: string;
  lat: number;
  lng: number;
  x?: number;
  y?: number;
  zona: 'Sede' | 'Distrito' | 'Povoado' | 'Zona Rural';
}

export interface Passageiro {
  id: string;
  nome_completo: string;
  telefone_whatsapp: string;
  cpf?: string;
  bairro_padrao: string;
  endereco_padrao: string;
  observacoes?: string;
  total_corridas: number;
  criado_em: string;
}

export interface Veiculo {
  id: string;
  placa: string;
  modelo: string;
  cor: string;
  ano: string;
  tipo_veiculo: TipoVeiculoMobi;
  categoria_padrao: CategoriaCorrida;
  capacidade: number;
  status: VeiculoStatus;
}

export interface Motorista {
  id: string;
  nome_completo: string;
  cpf: string;
  cnh: string;
  categoria_cnh: 'A' | 'B' | 'AB' | 'C' | 'D';
  celular_whatsapp: string;
  veiculo_id: string;
  status: MotoristaStatus;
  avaliacao_media: number;
  percentual_repasse: number; // Ex: 80 (%)
  lat?: number;
  lng?: number;
  pos_x: number;
  pos_y: number;
}

export interface Corrida {
  id: string;
  codigo_corrida: string; // Ex: MF-2026/0001
  passageiro_id: string;
  passageiro_nome: string;
  passageiro_telefone: string;
  categoria: CategoriaCorrida;
  origem_nome: string;
  origem_bairro: string;
  origem_lat?: number;
  origem_lng?: number;
  origem_x: number;
  origem_y: number;
  destino_nome: string;
  destino_bairro: string;
  destino_lat?: number;
  destino_lng?: number;
  destino_x: number;
  destino_y: number;
  distancia_km: number;
  tempo_estimado_min: number;
  valor_total: number;
  taxa_app: number;
  valor_motorista: number;
  forma_pagamento: FormaPagamentoCorrida;
  status_pagamento?: 'Pendente' | 'Pago' | 'Expirado';
  pix_txid?: string;
  status: CorridaStatus;
  motorista_id?: string;
  motorista_nome?: string;
  veiculo_id?: string;
  veiculo_info?: string;
  operador_emissor_id?: string;
  operador_emissor_nome?: string;
  voucher_token: string;
  codigo_embarque: string; // Código 4 dígitos estilo Uber (PIN)
  data_hora_solicitacao: string;
  data_corrida: string; // YYYY-MM-DD
  hora_corrida: string; // HH:MM
  observacoes?: string;
}

export interface RepasseFinanceiro {
  id: string;
  corrida_id: string;
  codigo_corrida: string;
  motorista_id: string;
  motorista_nome: string;
  valor_bruto: number;
  taxa_plataforma: number;
  valor_liquido_motorista: number;
  forma_pagamento: FormaPagamentoCorrida;
  status_repasse: 'Pendente' | 'Pago';
  data_pagamento: string;
  recibo_assinado: boolean;
  observacoes?: string;
}

export interface CategoriaTarifa {
  id: string;
  categoria: CategoriaCorrida;
  tarifa_base: number;
  valor_por_km: number;
  valor_minimo: number;
  tempo_medio_chegada_min: number;
  descricao: string;
}

export interface UsuarioSistema {
  id: string;
  cpf: string;
  senha?: string;
  senha_hash?: string;
  nome_completo: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  cargo: string;
  base_operacao?: string;
}

export interface MobiFeDatabase {
  bases_operacao: BaseOperacao[];
  pontos_svf: PontoSVF[];
  categorias_tarifas: CategoriaTarifa[];
  passageiros: Passageiro[];
  veiculos: Veiculo[];
  motoristas: Motorista[];
  corridas: Corrida[];
  repasses_financeiros: RepasseFinanceiro[];
  usuarios_sistema: UsuarioSistema[];
}
