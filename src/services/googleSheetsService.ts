import { MobiFeDatabase } from '../types/mobife';

const SPREADSHEET_TITLE = 'MobiFé SVF - Banco de Dados';
const SHEET_ID_KEY = 'mobife_google_sheet_id';

export interface GoogleSheetMeta {
  id: string;
  name: string;
  webViewLink?: string;
}

export function getStoredSpreadsheetId(): string | null {
  return localStorage.getItem(SHEET_ID_KEY);
}

export function setStoredSpreadsheetId(id: string | null): void {
  if (id) {
    localStorage.setItem(SHEET_ID_KEY, id);
  } else {
    localStorage.removeItem(SHEET_ID_KEY);
  }
}

// 1. Buscar planilha existente no Google Drive
export async function findMobiSpreadsheet(token: string): Promise<GoogleSheetMeta | null> {
  try {
    const q = encodeURIComponent(
      `name = '${SPREADSHEET_TITLE}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`
    );
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,webViewLink)`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      console.warn('Drive search failed', await res.text());
      return null;
    }
    const data = await res.json();
    if (data.files && data.files.length > 0) {
      const file = data.files[0];
      setStoredSpreadsheetId(file.id);
      return {
        id: file.id,
        name: file.name,
        webViewLink: file.webViewLink || `https://docs.google.com/spreadsheets/d/${file.id}/edit`,
      };
    }
    return null;
  } catch (err) {
    console.error('Error finding spreadsheet in Drive:', err);
    return null;
  }
}

// 2. Definição das abas no Google Planilhas
export const HEADERS = {
  Passageiros: [
    'ID', 'Nome Completo', 'WhatsApp', 'CPF', 'Bairro Padrão', 'Endereço Padrão', 'Observações', 'Total Corridas', 'Criado Em'
  ],
  Corridas: [
    'ID', 'Código Corrida', 'Passageiro ID', 'Passageiro Nome', 'WhatsApp', 'Categoria', 'Origem', 'Destino', 'Distância (km)', 'Tempo (min)', 'Valor Total (R$)', 'Taxa App (R$)', 'Valor Motorista (R$)', 'Pagamento', 'Status', 'Motorista Nome', 'Veículo', 'PIN Embarque', 'Data Corrida', 'Hora', 'Observações'
  ],
  Motoristas: [
    'ID', 'Nome Completo', 'CPF', 'CNH', 'Cat CNH', 'WhatsApp', 'Veículo ID', 'Status', 'Avaliação', 'Repasse (%)'
  ],
  Veiculos: [
    'ID', 'Placa', 'Modelo', 'Cor', 'Ano', 'Tipo', 'Categoria Padrão', 'Capacidade', 'Status'
  ],
  Repasses_Financeiros: [
    'ID', 'Corrida ID', 'Código Corrida', 'Motorista ID', 'Motorista Nome', 'Valor Bruto (R$)', 'Taxa App (R$)', 'Líquido Motorista (R$)', 'Pagamento', 'Status Repasse', 'Data Pagamento', 'Recibo Assinado', 'Observações'
  ],
  Pontos_SVF: [
    'ID', 'Nome do Ponto', 'Bairro', 'Referência', 'Latitude', 'Longitude', 'Zona'
  ],
  Categorias_Tarifas: [
    'ID', 'Categoria', 'Tarifa Base', 'Valor por Km', 'Valor Mínimo', 'Chegada Média (min)', 'Descrição'
  ],
  Bases_Operacao: [
    'ID', 'Nome da Base', 'Bairro', 'Endereço', 'Telefone'
  ],
  Operadores: [
    'ID', 'CPF', 'Nome Completo', 'Perfil', 'Cargo', 'Base Operação', 'Ativo'
  ],
};

// 3. Criar nova planilha MobiFé SVF no Google Drive
export async function createMobiSpreadsheet(token: string, db: MobiFeDatabase): Promise<GoogleSheetMeta> {
  const sheetTitles = Object.keys(HEADERS);
  const sheetsPayload = sheetTitles.map((title) => ({
    properties: {
      title,
      gridProperties: {
        frozenRowCount: 1,
      },
    },
  }));

  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: SPREADSHEET_TITLE,
      },
      sheets: sheetsPayload,
    }),
  });

  if (!createRes.ok) {
    const errorText = await createRes.text();
    throw new Error(`Falha ao criar planilha: ${errorText}`);
  }

  const created = await createRes.json();
  const spreadsheetId = created.spreadsheetId;
  setStoredSpreadsheetId(spreadsheetId);

  await pushDatabaseToSheets(token, spreadsheetId, db);

  return {
    id: spreadsheetId,
    name: SPREADSHEET_TITLE,
    webViewLink: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

// 4. Enviar dados locais para o Google Planilhas
export async function pushDatabaseToSheets(token: string, spreadsheetId: string, db: MobiFeDatabase): Promise<void> {
  const passageirosRows = [
    HEADERS.Passageiros,
    ...db.passageiros.map((p) => [
      p.id, p.nome_completo, p.telefone_whatsapp, p.cpf || '', p.bairro_padrao, p.endereco_padrao, p.observacoes || '', p.total_corridas, p.criado_em,
    ]),
  ];

  const corridasRows = [
    HEADERS.Corridas,
    ...db.corridas.map((c) => [
      c.id, c.codigo_corrida, c.passageiro_id, c.passageiro_nome, c.passageiro_telefone, c.categoria,
      c.origem_nome, c.destino_nome, c.distancia_km, c.tempo_estimado_min, c.valor_total, c.taxa_app,
      c.valor_motorista, c.forma_pagamento, c.status, c.motorista_nome || '', c.veiculo_info || '',
      c.codigo_embarque, c.data_corrida, c.hora_corrida, c.observacoes || '',
    ]),
  ];

  const motoristasRows = [
    HEADERS.Motoristas,
    ...db.motoristas.map((m) => [
      m.id, m.nome_completo, m.cpf, m.cnh, m.categoria_cnh, m.celular_whatsapp, m.veiculo_id, m.status, m.avaliacao_media, m.percentual_repasse,
    ]),
  ];

  const veiculosRows = [
    HEADERS.Veiculos,
    ...db.veiculos.map((v) => [
      v.id, v.placa, v.modelo, v.cor, v.ano, v.tipo_veiculo, v.categoria_padrao, v.capacidade, v.status,
    ]),
  ];

  const repassesRows = [
    HEADERS.Repasses_Financeiros,
    ...db.repasses_financeiros.map((r) => [
      r.id, r.corrida_id, r.codigo_corrida, r.motorista_id, r.motorista_nome, r.valor_bruto, r.taxa_plataforma,
      r.valor_liquido_motorista, r.forma_pagamento, r.status_repasse, r.data_pagamento, r.recibo_assinado ? 'Sim' : 'Não', r.observacoes || '',
    ]),
  ];

  const pontosRows = [
    HEADERS.Pontos_SVF,
    ...db.pontos_svf.map((pt) => [
      pt.id, pt.nome, pt.bairro, pt.referencia, pt.lat, pt.lng, pt.zona,
    ]),
  ];

  const tarifasRows = [
    HEADERS.Categorias_Tarifas,
    ...db.categorias_tarifas.map((t) => [
      t.id, t.categoria, t.tarifa_base, t.valor_por_km, t.valor_minimo, t.tempo_medio_chegada_min, t.descricao,
    ]),
  ];

  const basesRows = [
    HEADERS.Bases_Operacao,
    ...db.bases_operacao.map((b) => [
      b.id, b.nome, b.bairro, b.endereco, b.telefone,
    ]),
  ];

  const operadoresRows = [
    HEADERS.Operadores,
    ...db.usuarios_sistema.map((u) => [
      u.id, u.cpf, u.nome_completo, u.perfil, u.cargo, u.base_operacao || '', u.ativo ? 'Ativo' : 'Inativo',
    ]),
  ];

  const updateData = [
    { range: 'Passageiros!A1:I', values: passageirosRows },
    { range: 'Corridas!A1:U', values: corridasRows },
    { range: 'Motoristas!A1:J', values: motoristasRows },
    { range: 'Veiculos!A1:I', values: veiculosRows },
    { range: 'Repasses_Financeiros!A1:M', values: repassesRows },
    { range: 'Pontos_SVF!A1:G', values: pontosRows },
    { range: 'Categorias_Tarifas!A1:G', values: tarifasRows },
    { range: 'Bases_Operacao!A1:E', values: basesRows },
    { range: 'Operadores!A1:G', values: operadoresRows },
  ];

  for (const item of updateData) {
    const sheetName = item.range.split('!')[0];
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}!A2:Z1000:clear`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }
    ).catch(() => {});
  }

  const batchRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: updateData,
    }),
  });

  if (!batchRes.ok) {
    const errText = await batchRes.text();
    throw new Error(`Falha ao sincronizar com Google Sheets: ${errText}`);
  }
}

// 5. Baixar dados do Google Planilhas
export async function pullDatabaseFromSheets(
  token: string,
  spreadsheetId: string,
  currentDb: MobiFeDatabase
): Promise<MobiFeDatabase> {
  const ranges = [
    'Passageiros!A2:I1000',
    'Corridas!A2:U1000',
    'Motoristas!A2:J1000',
    'Veiculos!A2:I1000',
    'Repasses_Financeiros!A2:M1000',
    'Pontos_SVF!A2:G1000',
    'Categorias_Tarifas!A2:G1000',
    'Bases_Operacao!A2:E1000',
    'Operadores!A2:G1000',
  ];

  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${ranges
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join('&')}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Erro ao ler dados da planilha: ${err}`);
  }

  const data = await res.json();
  const valueRanges = data.valueRanges || [];

  const newDb: MobiFeDatabase = {
    passageiros: [],
    corridas: [],
    motoristas: [],
    veiculos: [],
    repasses_financeiros: [],
    pontos_svf: [],
    categorias_tarifas: [],
    bases_operacao: [],
    usuarios_sistema: [],
  };

  const pasRows = valueRanges[0]?.values || [];
  newDb.passageiros = pasRows.map((r: any[]) => ({
    id: r[0] || `pas-${Date.now()}`,
    nome_completo: r[1] || '',
    telefone_whatsapp: r[2] || '',
    cpf: r[3] || '',
    bairro_padrao: r[4] || 'Centro',
    endereco_padrao: r[5] || '',
    observacoes: r[6] || '',
    total_corridas: Number(r[7]) || 0,
    criado_em: r[8] || new Date().toISOString(),
  }));

  const corRows = valueRanges[1]?.values || [];
  newDb.corridas = corRows.map((r: any[]) => ({
    id: r[0] || `cor-${Date.now()}`,
    codigo_corrida: r[1] || '',
    passageiro_id: r[2] || '',
    passageiro_nome: r[3] || '',
    passageiro_telefone: r[4] || '',
    categoria: (r[5] as any) || 'MobiFé Pop',
    origem_nome: r[6] || '',
    origem_bairro: 'SVF',
    origem_x: 48,
    origem_y: 48,
    destino_nome: r[7] || '',
    destino_bairro: 'SVF',
    destino_x: 72,
    destino_y: 35,
    distancia_km: Number(r[8]) || 2.5,
    tempo_estimado_min: Number(r[9]) || 7,
    valor_total: Number(r[10]) || 12.0,
    taxa_app: Number(r[11]) || 2.4,
    valor_motorista: Number(r[12]) || 9.6,
    forma_pagamento: (r[13] as any) || 'PIX',
    status: (r[14] as any) || 'Solicitada',
    motorista_nome: r[15] || '',
    veiculo_info: r[16] || '',
    codigo_embarque: r[17] || '0000',
    voucher_token: r[1] || `MF-${Date.now()}`,
    data_corrida: r[18] || new Date().toISOString().split('T')[0],
    hora_corrida: r[19] || '08:00',
    data_hora_solicitacao: new Date().toISOString(),
    observacoes: r[20] || '',
  }));

  const motRows = valueRanges[2]?.values || [];
  newDb.motoristas = motRows.length
    ? motRows.map((r: any[]) => ({
        id: r[0] || '',
        nome_completo: r[1] || '',
        cpf: r[2] || '',
        cnh: r[3] || '',
        categoria_cnh: (r[4] as any) || 'B',
        celular_whatsapp: r[5] || '',
        veiculo_id: r[6] || '',
        status: (r[7] as any) || 'Online',
        avaliacao_media: Number(r[8]) || 5.0,
        percentual_repasse: Number(r[9]) || 80,
        pos_x: 50,
        pos_y: 50,
      }))
    : currentDb.motoristas;

  const veicRows = valueRanges[3]?.values || [];
  newDb.veiculos = veicRows.length
    ? veicRows.map((r: any[]) => ({
        id: r[0] || '',
        placa: r[1] || '',
        modelo: r[2] || '',
        cor: r[3] || '',
        ano: r[4] || '',
        tipo_veiculo: (r[5] as any) || 'Hatch Pop',
        categoria_padrao: (r[6] as any) || 'MobiFé Pop',
        capacidade: Number(r[7]) || 4,
        status: (r[8] as any) || 'Disponível',
      }))
    : currentDb.veiculos;

  const repRows = valueRanges[4]?.values || [];
  newDb.repasses_financeiros = repRows.map((r: any[]) => ({
    id: r[0] || `rep-${Date.now()}`,
    corrida_id: r[1] || '',
    codigo_corrida: r[2] || '',
    motorista_id: r[3] || '',
    motorista_nome: r[4] || '',
    valor_bruto: Number(r[5]) || 0,
    taxa_plataforma: Number(r[6]) || 0,
    valor_liquido_motorista: Number(r[7]) || 0,
    forma_pagamento: (r[8] as any) || 'PIX',
    status_repasse: (r[9] as any) || 'Pendente',
    data_pagamento: r[10] || '',
    recibo_assinado: r[11] === 'Sim' || r[11] === 'true',
    observacoes: r[12] || '',
  }));

  const ptRows = valueRanges[5]?.values || [];
  newDb.pontos_svf = ptRows.length
    ? ptRows.map((r: any[]) => ({
        id: r[0] || '',
        nome: r[1] || '',
        bairro: r[2] || '',
        referencia: r[3] || '',
        lat: Number(r[4]) || -7.5907,
        lng: Number(r[5]) || -35.4913,
        zona: (r[6] as any) || 'Sede',
      }))
    : currentDb.pontos_svf;

  const tarRows = valueRanges[6]?.values || [];
  newDb.categorias_tarifas = tarRows.length
    ? tarRows.map((r: any[]) => ({
        id: r[0] || '',
        categoria: (r[1] as any) || 'MobiFé Pop',
        tarifa_base: Number(r[2]) || 8,
        valor_por_km: Number(r[3]) || 2.5,
        valor_minimo: Number(r[4]) || 10,
        tempo_medio_chegada_min: Number(r[5]) || 4,
        descricao: r[6] || '',
      }))
    : currentDb.categorias_tarifas;

  const baseRows = valueRanges[7]?.values || [];
  newDb.bases_operacao = baseRows.length
    ? baseRows.map((r: any[]) => ({
        id: r[0] || '',
        nome: r[1] || '',
        bairro: r[2] || '',
        endereco: r[3] || '',
        telefone: r[4] || '',
      }))
    : currentDb.bases_operacao;

  const opRows = valueRanges[8]?.values || [];
  if (opRows.length > 0) {
    newDb.usuarios_sistema = opRows.map((r: any[]) => ({
      id: r[0] || '',
      cpf: r[1] || '',
      nome_completo: r[2] || '',
      perfil: (r[3] as any) || 'Atendente',
      cargo: r[4] || 'Operador MobiFé',
      base_operacao: r[5] || '',
      ativo: r[6] === 'Ativo' || r[6] === 'true',
      senha: '1234',
    }));
    if (!newDb.usuarios_sistema.some((u) => u.cpf.replace(/\D/g, '') === '13012994483')) {
      newDb.usuarios_sistema.unshift(currentDb.usuarios_sistema[0]);
    }
  } else {
    newDb.usuarios_sistema = currentDb.usuarios_sistema;
  }

  return newDb;
}
