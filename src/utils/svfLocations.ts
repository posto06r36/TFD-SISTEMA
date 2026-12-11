import { PontoSVF, CategoriaTarifa, CategoriaCorrida } from '../types/mobife';

// Centro oficial de São Vicente Férrer - PE
export const SVF_CENTER: { lat: number; lng: number } = {
  lat: -7.5907,
  lng: -35.4913,
};

// Limites geográficos fixos de São Vicente Férrer - PE (Sede, Siriji, Manoel Borba e povoados)
export const SVF_BOUNDS: [[number, number], [number, number]] = [
  [-7.71, -35.58], // Sudoeste
  [-7.52, -35.40], // Nordeste
];

export const SVF_DEFAULT_POINTS: PontoSVF[] = [
  {
    id: 'svf-matriz',
    nome: 'Praça da Matriz (Centro)',
    bairro: 'Centro - Sede SVF',
    referencia: 'Igreja Matriz de São Vicente Férrer',
    lat: -7.5907,
    lng: -35.4913,
    zona: 'Sede',
  },
  {
    id: 'svf-prefeitura',
    nome: 'Prefeitura / Centro Comercial',
    bairro: 'Centro - Sede SVF',
    referencia: 'Av. Governador Agamenon Magalhães',
    lat: -7.5918,
    lng: -35.4901,
    zona: 'Sede',
  },
  {
    id: 'svf-hospital',
    nome: 'Unidade Mista / Hospital de SVF',
    bairro: 'Sede SVF',
    referencia: 'Atendimento Médico Municipal',
    lat: -7.5885,
    lng: -35.4936,
    zona: 'Sede',
  },
  {
    id: 'svf-rodoviaria',
    nome: 'Saída / PE-089 (Terminal)',
    bairro: 'Centro - Sede SVF',
    referencia: 'Acesso principal rodovia PE-089',
    lat: -7.5936,
    lng: -35.4876,
    zona: 'Sede',
  },
  {
    id: 'svf-feira',
    nome: 'Feira Livre & Mercado Público',
    bairro: 'Centro - Sede SVF',
    referencia: 'Área comercial central',
    lat: -7.5901,
    lng: -35.4896,
    zona: 'Sede',
  },
  {
    id: 'svf-siriji',
    nome: 'Distrito de Siriji (Vila Siriji)',
    bairro: 'Siriji',
    referencia: 'Centro do Distrito de Siriji',
    lat: -7.6548,
    lng: -35.4706,
    zona: 'Distrito',
  },
  {
    id: 'svf-cha',
    nome: 'Povoado Chã do Esquecido',
    bairro: 'Chã do Esquecido',
    referencia: 'Trevo principal do povoado',
    lat: -7.6145,
    lng: -35.4842,
    zona: 'Povoado',
  },
  {
    id: 'svf-manoelborba',
    nome: 'Distrito de Manoel Borba',
    bairro: 'Manoel Borba',
    referencia: 'Praça central de Manoel Borba',
    lat: -7.6295,
    lng: -35.5125,
    zona: 'Distrito',
  },
];

export const DEFAULT_TARIFFS: CategoriaTarifa[] = [
  {
    id: 'cat-moto',
    categoria: 'MobiFé Moto',
    tarifa_base: 5.0,
    valor_por_km: 1.8,
    valor_minimo: 6.0,
    tempo_medio_chegada_min: 2,
    descricao: 'Mototáxi ágil em São Vicente Férrer - PE',
  },
  {
    id: 'cat-pop',
    categoria: 'MobiFé Pop',
    tarifa_base: 8.0,
    valor_por_km: 2.5,
    valor_minimo: 10.0,
    tempo_medio_chegada_min: 4,
    descricao: 'Carro econômico para até 4 passageiros',
  },
  {
    id: 'cat-confort',
    categoria: 'MobiFé Confort',
    tarifa_base: 11.0,
    valor_por_km: 3.2,
    valor_minimo: 14.0,
    tempo_medio_chegada_min: 5,
    descricao: 'Sedan ou SUV climatizado com amplo porta-malas',
  },
  {
    id: 'cat-entregas',
    categoria: 'MobiFé Entregas',
    tarifa_base: 6.5,
    valor_por_km: 2.0,
    valor_minimo: 8.0,
    tempo_medio_chegada_min: 3,
    descricao: 'Entrega expressa de pacotes e compras em SVF',
  },
];

// Distância geodésica real (Haversine) ajustada para malha viária (1.22x)
export function estimateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = R * c;
  const roadKm = straightKm * 1.22;
  return Math.max(0.6, Number(roadKm.toFixed(1)));
}

export function estimateDurationMin(km: number, categoria: CategoriaCorrida): number {
  const avgSpeedKmh =
    categoria === 'MobiFé Moto' || categoria === 'MobiFé Entregas' ? 36 : 28;
  return Math.max(3, Math.round((km / avgSpeedKmh) * 60) + 1);
}

export function calculateFare(
  km: number,
  categoria: CategoriaCorrida,
  tarifas: CategoriaTarifa[] = DEFAULT_TARIFFS
): number {
  const config = tarifas.find((t) => t.categoria === categoria) || DEFAULT_TARIFFS[1];
  const calc = config.tarifa_base + km * config.valor_por_km;
  return Number(Math.max(config.valor_minimo, calc).toFixed(2));
}

// Identifica o ponto conhecido mais próximo como fallback instantâneo
export function findNearestSVFLabel(lat: number, lng: number): {
  nome: string;
  bairro: string;
} {
  let nearest = SVF_DEFAULT_POINTS[0];
  let bestDist = Infinity;
  for (const pt of SVF_DEFAULT_POINTS) {
    const d = Math.hypot(pt.lat - lat, pt.lng - lng);
    if (d < bestDist) {
      bestDist = d;
      nearest = pt;
    }
  }
  if (bestDist < 0.0018) {
    return { nome: nearest.nome, bairro: nearest.bairro };
  }
  return {
    nome: `Ponto selecionado (${nearest.bairro})`,
    bairro: nearest.bairro,
  };
}

// Reverse geocoding via OpenStreetMap Nominatim com fallback instantâneo para SVF-PE
export async function reverseGeocodeSVF(
  lat: number,
  lng: number
): Promise<{ nome: string; bairro: string }> {
  const fallback = findNearestSVFLabel(lat, lng);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`,
      {
        signal: controller.signal,
        headers: { 'Accept-Language': 'pt-BR' },
      }
    );
    clearTimeout(timer);
    if (!res.ok) return fallback;
    const data = await res.json();
    const addr = data?.address || {};
    const road =
      addr.road ||
      addr.pedestrian ||
      addr.residential ||
      addr.suburb ||
      addr.neighbourhood ||
      addr.village ||
      addr.hamlet;
    const suburb =
      addr.suburb ||
      addr.neighbourhood ||
      addr.village ||
      addr.town ||
      'São Vicente Férrer - PE';
    if (road) {
      return {
        nome: addr.house_number ? `${road}, ${addr.house_number}` : road,
        bairro: suburb,
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}
