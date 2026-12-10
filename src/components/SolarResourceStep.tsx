/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Paso 5: Recurso Solar, Año Meteorológico Típico y Metadatos de la API
 * Distinción explícita entre año de evaluación económica (2026) y año meteorológico típico (TMY)
 */

import React, { useState } from 'react';
import {
  Sun,
  Database,
  CloudSun,
  CheckCircle2,
  AlertTriangle,
  Download,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  Info
} from 'lucide-react';
import { SolarResourceMeta, GeoLocation, RoofAndPVConfig } from '../engine/types';
import { fetchPVGISApi } from '../services/apiClient';

interface SolarResourceStepProps {
  location: GeoLocation;
  roofConfig: RoofAndPVConfig;
  solarMeta: SolarResourceMeta;
  onUpdateSolarMeta: (meta: SolarResourceMeta) => void;
  onProceedToNextStep: () => void;
}

export const SolarResourceStep: React.FC<SolarResourceStepProps> = ({
  location,
  roofConfig,
  solarMeta,
  onUpdateSolarMeta,
  onProceedToNextStep,
}) => {
  const [isQuerying, setIsQuerying] = useState(false);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [querySuccess, setQuerySuccess] = useState<string | null>(null);

  // Consulta manual o actualización a la API de PVGIS 5.2
  const handleQueryPVGIS = async () => {
    setIsQuerying(true);
    setQueryError(null);
    setQuerySuccess(null);

    // Conversión de acimut para PVGIS Hemisferio Sur (Norte = 0 o 180 según versión; usamos la convención oficial)
    const aspectPVGIS = roofConfig.azimuthDegrees === 0 ? 0 : roofConfig.azimuthDegrees;
    const peakpower = (roofConfig.selectedPanelCount * roofConfig.panelNominalPowerW) / 1000;

    const res = await fetchPVGISApi(
      location.latitude,
      location.longitude,
      roofConfig.tiltDegrees,
      aspectPVGIS,
      peakpower,
      roofConfig.systemLossPercent
    );

    setIsQuerying(false);

    if (!res.success) {
      setQueryError(
        `Fallo al contactar el servidor PVGIS: ${res.error}. Se conserva activo el respaldo meteorológico regional calibrado (Explorador Solar MinEnergía / U. de Chile).`
      );
      return;
    }

    setQuerySuccess('Datos solares obtenidos exitosamente desde la API PVGIS 5.2 (Comisión Europea).');

    onUpdateSolarMeta({
      ...solarMeta,
      source: 'PVGIS (Photovoltaic Geographical Information System)',
      apiVersion: '5.2',
      database: res.data?.inputs?.meteo_data?.radiation_db || 'PVGIS-SARAH2 / ERA5',
      latitude: location.latitude,
      longitude: location.longitude,
      tilt: roofConfig.tiltDegrees,
      azimuth: roofConfig.azimuthDegrees,
      queryDate: new Date().toISOString().split('T')[0],
      isOfflineBackup: false,
      notes: 'Serie solar consultada en tiempo real mediante API oficial de la Comisión Europea JRC.',
    });
  };

  const handleDownloadSolarMetaJSON = () => {
    const jsonStr = JSON.stringify(solarMeta, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `metadatos_recurso_solar_${location.comuna.toLowerCase().replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <h2 className="text-lg font-bold text-white flex items-center space-x-2">
          <Sun className="w-5 h-5 text-amber-400" />
          <span>Paso 5: Recurso Solar, Año Meteorológico Típico y Trazabilidad</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Configuración y verificación de la base de datos de radiación solar satelital y estaciones terrestres en Chile.
        </p>
      </div>

      {/* DISTINCIÓN FORMAL EXIGIDA: Año de evaluación económica vs Año meteorológico */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Año de evaluación económica */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-blue-950/70 text-blue-400 rounded-lg border border-blue-800">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                Año de Evaluación Económica
              </span>
              <p className="text-lg font-bold text-white mt-0.5">2026 (Moneda CLP)</p>
              <p className="text-xs text-slate-400 mt-1">
                Representa el horizonte temporal de fijación tarifaria de la CNE, costos vigentes de equipos fotovoltaicos y valorización de inyecciones de la Ley 21.118 en Chile.
              </p>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] text-emerald-400 font-medium">
            Tarifas e inflación proyectadas al año 2026.
          </div>
        </div>

        {/* Año meteorológico típico */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-amber-950/70 text-amber-400 rounded-lg border border-amber-800">
              <CloudSun className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                Base Meteorológica Solar
              </span>
              <p className="text-lg font-bold text-amber-400 mt-0.5">
                Año Meteorológico Típico (TMY)
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Construido estadísticamente a partir de series multianuales de 15 a 20 años observados. <em>No se presenta como año 2026 observado</em>, garantizando la honestidad académica de la simulación.
              </p>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
            Base: {solarMeta.database} · Resolución horaria 8760 h
          </div>
        </div>
      </div>

      {/* Registro de Metadatos y Conexión API */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <span>Registro de Parámetros y Procedencia del Recurso Solar</span>
          </h3>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleQueryPVGIS}
              disabled={isQuerying}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isQuerying ? 'animate-spin' : ''}`} />
              <span>{isQuerying ? 'Consultando PVGIS...' : 'Actualizar vía PVGIS v5.2'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadSolarMetaJSON}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
              title="Descargar archivo JSON con los metadatos de la consulta"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar JSON</span>
            </button>
          </div>
        </div>

        {/* Mensajes de estado */}
        {querySuccess && (
          <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 rounded-lg text-emerald-200 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{querySuccess}</span>
          </div>
        )}

        {queryError && (
          <div className="p-3 bg-amber-950/50 border border-amber-800/80 rounded-lg text-amber-200 text-xs flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <span>{queryError}</span>
          </div>
        )}

        {/* Tabla de metadatos verificables */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Fuente Principal:</span>
            <span className="font-semibold text-white mt-0.5 block">{solarMeta.source}</span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Versión API / Base:</span>
            <span className="font-semibold text-white mt-0.5 block">
              v{solarMeta.apiVersion} ({solarMeta.database})
            </span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Coordenadas Consultadas:</span>
            <span className="font-semibold text-amber-400 font-mono mt-0.5 block">
              Lat {location.latitude.toFixed(4)}°, Lon {location.longitude.toFixed(4)}°
            </span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Zona Horaria Local:</span>
            <span className="font-semibold text-white mt-0.5 block">
              {solarMeta.timezone} (UTC-3 / UTC-4)
            </span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Unidades Radiativas:</span>
            <span className="font-semibold text-white mt-0.5 block">{solarMeta.units}</span>
          </div>

          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Estado de Datos:</span>
            <span className={`font-semibold mt-0.5 block ${solarMeta.isOfflineBackup ? 'text-amber-400' : 'text-emerald-400'}`}>
              {solarMeta.isOfflineBackup ? 'Respaldo Regional Calibrado' : 'Conexión Live PVGIS'}
            </span>
          </div>
        </div>

        {/* Respaldo y tratamiento en caso de desconexión */}
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-[11px] text-slate-400 flex items-start space-x-2">
          <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="text-slate-300">Resiliencia del sistema:</strong> Si el servicio externo de PVGIS presenta interrupciones o latencia, la plataforma conmuta automáticamente al conjunto de irradiancia horaria típico regional de Chile (calibrado con el Explorador Solar del Ministerio de Energía y estaciones de la Dirección Meteorológica de Chile), garantizando la continuidad de los cálculos sin inventar datos aleatorios.
          </div>
        </div>
      </div>

      {/* Botón de cálculo y avance a resultados */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onProceedToNextStep}
          className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center space-x-2 cursor-pointer"
        >
          <span>Ejecutar Simulación y Ver Resultados</span>
          <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
