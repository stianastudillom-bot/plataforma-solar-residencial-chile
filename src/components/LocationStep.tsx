/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Paso 2: Ubicación geográfica y coordenadas para consulta de radiación solar
 */

import React, { useState } from 'react';
import {
  MapPin,
  Navigation,
  CheckCircle2,
  AlertCircle,
  Sun,
  Compass,
  Building2,
  ChevronRight,
  Info
} from 'lucide-react';
import { GeoLocation } from '../engine/types';
import { CHILE_REGIONS, findClosestRegionByCoords, getRegionById } from '../data/chileRegions';

interface LocationStepProps {
  location: GeoLocation;
  onUpdateLocation: (loc: GeoLocation) => void;
  onProceedToNextStep: () => void;
}

export const LocationStep: React.FC<LocationStepProps> = ({
  location,
  onUpdateLocation,
  onProceedToNextStep,
}) => {
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const activeRegion = findClosestRegionByCoords(location.latitude, location.longitude);

  // Solicitud de geolocalización EXCLUSIVAMENTE al presionar el botón (cumple requerimiento formal)
  const handleRequestGeolocation = () => {
    if (!navigator.geolocation) {
      setGeoError('La geolocalización no es compatible con su navegador.');
      return;
    }

    setGeoLoading(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoLoading(false);
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const closest = findClosestRegionByCoords(lat, lon);

        onUpdateLocation({
          comuna: closest.defaultComuna,
          region: closest.name,
          latitude: Math.round(lat * 10000) / 10000,
          longitude: Math.round(lon * 10000) / 10000,
          altitudeMeters: position.coords.altitude || 500,
          isCustomCoordinates: true,
        });
      },
      (err) => {
        setGeoLoading(false);
        let msg = 'No se pudo obtener la ubicación automáticamente.';
        if (err.code === 1) msg = 'Permiso de geolocalización denegado por el usuario.';
        else if (err.code === 2) msg = 'Posición no disponible.';
        else if (err.code === 3) msg = 'Tiempo de espera agotado.';
        setGeoError(msg);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Cambio de región chilena preconfigurada
  const handleRegionSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const regId = e.target.value;
    const reg = getRegionById(regId);
    onUpdateLocation({
      comuna: reg.defaultComuna,
      region: reg.name,
      latitude: reg.latitude,
      longitude: reg.longitude,
      altitudeMeters: 520,
      isCustomCoordinates: false,
    });
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <h2 className="text-lg font-bold text-white flex items-center space-x-2">
          <MapPin className="w-5 h-5 text-amber-400" />
          <span>Paso 2: Ubicación Geográfica del Proyecto</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          La posición geográfica determina la radiación solar anual incidente, las temperaturas ambientales y la distribuidora eléctrica asignada.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Panel de selección y coordenadas */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Building2 className="w-4 h-4 text-blue-400" />
            <span>Región y Coordenadas Geográficas</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Selector de Región en Chile */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Región de Chile
              </label>
              <select
                value={activeRegion.id}
                onChange={handleRegionSelect}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                {CHILE_REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.number} - Región {r.name} ({r.capital})
                  </option>
                ))}
              </select>
            </div>

            {/* Comuna / Ciudad */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Comuna o Localidad
              </label>
              <input
                type="text"
                value={location.comuna}
                onChange={e =>
                  onUpdateLocation({
                    ...location,
                    comuna: e.target.value,
                  })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                placeholder="Ej. La Reina, Providencia, Concepción"
              />
            </div>

            {/* Latitud */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Latitud (° Sur, valor negativo)
              </label>
              <input
                type="number"
                step="0.0001"
                value={location.latitude}
                onChange={e =>
                  onUpdateLocation({
                    ...location,
                    latitude: Number(e.target.value),
                    isCustomCoordinates: true,
                  })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-amber-300 font-mono font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Longitud */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Longitud (° Oeste, valor negativo)
              </label>
              <input
                type="number"
                step="0.0001"
                value={location.longitude}
                onChange={e =>
                  onUpdateLocation({
                    ...location,
                    longitude: Number(e.target.value),
                    isCustomCoordinates: true,
                  })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-amber-300 font-mono font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Botón de geolocalización explícita */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleRequestGeolocation}
              disabled={geoLoading}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-blue-300 border border-blue-900/60 rounded-lg text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Navigation className={`w-3.5 h-3.5 ${geoLoading ? 'animate-spin' : ''}`} />
              <span>{geoLoading ? 'Obteniendo GPS del dispositivo...' : 'Obtener Coordenadas GPS del Dispositivo'}</span>
            </button>
            {geoError && (
              <p className="text-xs text-red-400 mt-2 flex items-center space-x-1">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{geoError} Puede ingresar la latitud y longitud manualmente en las casillas superiores.</span>
              </p>
            )}
          </div>
        </div>

        {/* Tarjeta de Recurso Solar de Referencia de la Zona */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-3">
              <Sun className="w-4 h-4 text-amber-400" />
              <span>Referencia Solar Regional</span>
            </h3>

            <div className="space-y-3 mt-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Irradiancia Global (GHI):</span>
                <span className="font-bold text-amber-400">
                  {activeRegion.typicalAnnualGHI_KWhPerM2.toLocaleString('es-CL')} kWh/m²/año
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Inclinación óptima anual:</span>
                <span className="font-semibold text-slate-200">
                  {activeRegion.optimalTiltDegrees}° (Hacia el Norte)
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Distribuidora representativa:</span>
                <span className="font-semibold text-slate-200">
                  {activeRegion.representativeDistributor}
                </span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Tarifa BT1 referencia CNE:</span>
                <span className="font-semibold text-emerald-400">
                  ~${activeRegion.typicalBT1PriceCLPPerKWh} CLP/kWh
                </span>
              </div>

              <div className="flex justify-between py-1">
                <span className="text-slate-400">Valor inyección excedentes:</span>
                <span className="font-semibold text-emerald-400">
                  ~${activeRegion.typicalInjectionPriceCLPPerKWh} CLP/kWh
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-lg text-[11px] text-slate-400">
            <Info className="w-3.5 h-3.5 text-blue-400 inline mr-1" />
            Fuente: Explorador Solar de Chile (MinEnergía / Depto. Geofísica U. de Chile).
          </div>
        </div>
      </div>

      {/* Botón de confirmación */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onProceedToNextStep}
          className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center space-x-2 cursor-pointer"
        >
          <span>Confirmar Coordenadas y Continuar a Techo</span>
          <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
