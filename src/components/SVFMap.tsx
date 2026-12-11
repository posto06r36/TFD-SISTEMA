import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Car, Bike, Crosshair, Navigation } from 'lucide-react';
import { PontoSVF, Motorista, Veiculo } from '../types/mobife';
import { SVF_CENTER, SVF_BOUNDS } from '../utils/svfLocations';

export interface MapLocationSelection {
  nome: string;
  bairro: string;
  lat: number;
  lng: number;
}

interface SVFMapProps {
  pontos: PontoSVF[];
  motoristas: Motorista[];
  veiculos: Veiculo[];
  origemPoint: MapLocationSelection;
  destinoPoint: MapLocationSelection;
  selectingMode: 'origem' | 'destino';
  onSelectMode: (mode: 'origem' | 'destino') => void;
  onMapClickLocation: (lat: number, lng: number, presetPonto?: PontoSVF) => void;
  distanciaKm?: number;
  tempoMin?: number;
  resolvingAddress?: boolean;
}

export const SVFMap: React.FC<SVFMapProps> = ({
  pontos,
  motoristas,
  veiculos,
  origemPoint,
  destinoPoint,
  selectingMode,
  onSelectMode,
  onMapClickLocation,
  distanciaKm,
  tempoMin,
  resolvingAddress = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<{
    origemMarker?: L.Marker;
    destinoMarker?: L.Marker;
    routeLine?: L.Polyline;
    presetsGroup?: L.LayerGroup;
    driversGroup?: L.LayerGroup;
  }>({});

  // Keep latest callback/mode in refs so map click listener stays fresh
  const callbackRef = useRef(onMapClickLocation);
  callbackRef.current = onMapClickLocation;

  const onlineDrivers = motoristas.filter((m) => m.status !== 'Offline');

  // Initialize Leaflet Satellite Map locked on São Vicente Férrer - PE
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [SVF_CENTER.lat, SVF_CENTER.lng],
      zoom: 15,
      minZoom: 12,
      maxZoom: 18,
      maxBounds: SVF_BOUNDS,
      maxBoundsViscosity: 1.0,
      zoomControl: true,
    });

    // 1. Satellite Imagery (Esri World Imagery - São Vicente Férrer - PE)
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Satélite Esri · São Vicente Férrer - PE',
        maxZoom: 19,
      }
    ).addTo(map);

    // 2. Streets & Places Labels Overlay on top of Satellite
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        opacity: 0.75,
      }
    ).addTo(map);

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        opacity: 0.9,
      }
    ).addTo(map);

    layersRef.current.presetsGroup = L.layerGroup().addTo(map);
    layersRef.current.driversGroup = L.layerGroup().addTo(map);

    // Click anywhere on the satellite map to pick location
    map.on('click', (e: L.LeafletMouseEvent) => {
      callbackRef.current(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;

    // Ensure proper sizing after mount
    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = {};
    };
  }, []);

  // Render Preset SVF Landmarks
  useEffect(() => {
    const map = mapRef.current;
    const presetsGroup = layersRef.current.presetsGroup;
    if (!map || !presetsGroup) return;

    presetsGroup.clearLayers();

    pontos.forEach((pt) => {
      const icon = L.divIcon({
        className: 'mobife-preset-pin',
        html: `<div style="display:flex;align-items:center;gap:4px;transform:translate(-50%,-50%);pointer-events:auto;cursor:pointer;">
          <span style="width:10px;height:10px;border-radius:9999px;background:#ffffff;border:2px solid #0f172a;box-shadow:0 1px 4px rgba(0,0,0,0.6);display:inline-block;"></span>
          <span style="background:rgba(15,23,42,0.82);color:#f8fafc;font-size:10px;font-weight:700;padding:2px 6px;border-radius:6px;white-space:nowrap;border:1px solid rgba(255,255,255,0.2);">${pt.nome.split('(')[0].trim()}</span>
        </div>`,
        iconSize: [0, 0],
      });

      const marker = L.marker([pt.lat, pt.lng], { icon });
      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        callbackRef.current(pt.lat, pt.lng, pt);
      });
      marker.addTo(presetsGroup);
    });
  }, [pontos]);

  // Render Online Drivers on Satellite Map
  useEffect(() => {
    const driversGroup = layersRef.current.driversGroup;
    if (!driversGroup) return;

    driversGroup.clearLayers();

    onlineDrivers.forEach((mot, idx) => {
      const veic = veiculos.find((v) => v.id === mot.veiculo_id);
      const isMoto = veic?.tipo_veiculo === 'Moto';
      const lat = mot.lat ?? SVF_CENTER.lat + (idx * 0.0012 - 0.0005);
      const lng = mot.lng ?? SVF_CENTER.lng + (idx * 0.001 - 0.0008);

      const driverIcon = L.divIcon({
        className: 'mobife-driver-pin',
        html: `<div style="transform:translate(-50%,-50%);background:#f59e0b;color:#0f172a;font-weight:800;font-size:10px;padding:3px 7px;border-radius:9999px;border:2px solid #0f172a;box-shadow:0 2px 8px rgba(0,0,0,0.55);white-space:nowrap;">
          ${isMoto ? 'MOTO' : 'CARRO'} · ${mot.nome_completo.split(' ')[0]}
        </div>`,
        iconSize: [0, 0],
      });

      L.marker([lat, lng], { icon: driverIcon }).addTo(driversGroup);
    });
  }, [onlineDrivers, veiculos]);

  // Render Origin (A), Destination (B) & Route Polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove previous A/B/line
    if (layersRef.current.origemMarker) {
      map.removeLayer(layersRef.current.origemMarker);
    }
    if (layersRef.current.destinoMarker) {
      map.removeLayer(layersRef.current.destinoMarker);
    }
    if (layersRef.current.routeLine) {
      map.removeLayer(layersRef.current.routeLine);
    }

    const origemIcon = L.divIcon({
      className: 'mobife-origem-pin',
      html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;">
        <div style="background:#059669;color:#ffffff;font-weight:800;font-size:11px;padding:3px 8px;border-radius:8px;border:2px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.55);white-space:nowrap;">
          A · Origem
        </div>
        <div style="width:3px;height:8px;background:#ffffff;box-shadow:0 1px 3px rgba(0,0,0,0.6);"></div>
      </div>`,
      iconSize: [0, 0],
    });

    const destinoIcon = L.divIcon({
      className: 'mobife-destino-pin',
      html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;">
        <div style="background:#f59e0b;color:#0f172a;font-weight:800;font-size:11px;padding:3px 8px;border-radius:8px;border:2px solid #0f172a;box-shadow:0 3px 10px rgba(0,0,0,0.55);white-space:nowrap;">
          B · Destino
        </div>
        <div style="width:3px;height:8px;background:#0f172a;box-shadow:0 1px 3px rgba(0,0,0,0.6);"></div>
      </div>`,
      iconSize: [0, 0],
    });

    const origemMarker = L.marker([origemPoint.lat, origemPoint.lng], {
      icon: origemIcon,
      draggable: true,
    }).addTo(map);

    origemMarker.on('dragend', () => {
      const pos = origemMarker.getLatLng();
      onSelectMode('origem');
      callbackRef.current(pos.lat, pos.lng);
    });

    const destinoMarker = L.marker([destinoPoint.lat, destinoPoint.lng], {
      icon: destinoIcon,
      draggable: true,
    }).addTo(map);

    destinoMarker.on('dragend', () => {
      const pos = destinoMarker.getLatLng();
      onSelectMode('destino');
      callbackRef.current(pos.lat, pos.lng);
    });

    const routeLine = L.polyline(
      [
        [origemPoint.lat, origemPoint.lng],
        [destinoPoint.lat, destinoPoint.lng],
      ],
      {
        color: '#fbbf24',
        weight: 4,
        dashArray: '8, 6',
        opacity: 0.95,
      }
    ).addTo(map);

    layersRef.current.origemMarker = origemMarker;
    layersRef.current.destinoMarker = destinoMarker;
    layersRef.current.routeLine = routeLine;
  }, [origemPoint, destinoPoint, onSelectMode]);

  const handleRecenterSVF = () => {
    if (mapRef.current) {
      mapRef.current.setView([SVF_CENTER.lat, SVF_CENTER.lng], 15, {
        animate: true,
      });
    }
  };

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col h-full min-h-[480px]">
      {/* Map Top Controls */}
      <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-200 font-semibold">
          <MapPin className="w-4 h-4 text-amber-400" />
          <span>Satélite Fixo · São Vicente Férrer - PE</span>
          <span className="text-slate-600">·</span>
          <span className="text-emerald-400 font-mono tabular-nums">
            {onlineDrivers.length} online
          </span>
        </div>

        {/* Mode toggle + Recenter */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => onSelectMode('origem')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                selectingMode === 'origem'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Marcar Origem (A)
            </button>
            <button
              type="button"
              onClick={() => onSelectMode('destino')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                selectingMode === 'destino'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Marcar Destino (B)
            </button>
          </div>

          <button
            type="button"
            onClick={handleRecenterSVF}
            className="min-h-[34px] px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Voltar para o centro de São Vicente Férrer - PE"
          >
            <Crosshair className="w-3.5 h-3.5 text-amber-400" />
            <span>Sede SVF-PE</span>
          </button>
        </div>
      </div>

      {/* Real Satellite Map Container */}
      <div className="relative flex-1 min-h-[380px] bg-slate-950">
        <div ref={mapContainerRef} className="w-full h-full min-h-[380px] z-10" />

        {/* Click Hint Banner */}
        <div className="absolute top-3 left-14 right-3 pointer-events-none z-20 flex justify-end">
          <div className="bg-slate-950/85 backdrop-blur-md text-white border border-slate-700/80 rounded-lg px-3 py-1.5 text-[11px] font-medium shadow-md">
            {resolvingAddress ? (
              <span className="text-amber-300">Identificando rua em São Vicente Férrer - PE...</span>
            ) : selectingMode === 'origem' ? (
              <span>
                Clique em qualquer rua no satélite para marcar a <strong className="text-emerald-400">Origem (A)</strong>
              </span>
            ) : (
              <span>
                Clique em qualquer rua no satélite para marcar o <strong className="text-amber-400">Destino (B)</strong>
              </span>
            )}
          </div>
        </div>

        {/* Bottom Map Route Summary Overlay */}
        <div className="absolute bottom-3 left-3 right-3 z-20 bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs pointer-events-none">
          <div className="flex items-center gap-2.5 text-slate-200 min-w-0">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="truncate max-w-[160px] font-semibold">
                {origemPoint.nome}
              </span>
            </span>
            <span className="text-slate-500 shrink-0">➔</span>
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
              <span className="truncate max-w-[160px] font-semibold">
                {destinoPoint.nome}
              </span>
            </span>
          </div>

          {distanciaKm !== undefined && tempoMin !== undefined && (
            <div className="flex items-center gap-3 font-mono tabular-nums text-white font-bold shrink-0">
              <span>{distanciaKm.toFixed(1)} km</span>
              <span className="text-slate-600">·</span>
              <span className="text-amber-400">{tempoMin} min</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>
          Toque ou arraste os pinos A e B sobre a imagem de satélite de São Vicente Férrer - PE
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Car className="w-3.5 h-3.5 text-amber-400" />
            <span>Carro</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Bike className="w-3.5 h-3.5 text-amber-400" />
            <span>Moto</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Navigation className="w-3.5 h-3.5 text-emerald-400" />
            <span>SVF-PE</span>
          </span>
        </div>
      </div>
    </div>
  );
};
