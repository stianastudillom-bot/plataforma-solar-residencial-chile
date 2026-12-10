/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Paso 3: Techo y configuración fotovoltaica
 * Modo simple y avanzado con distinción rigurosa de paneles requeridos vs que caben vs seleccionados
 */

import React, { useState } from 'react';
import {
  Home,
  Compass,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Info,
  Maximize2,
  Cpu,
  Layers,
  Sparkles
} from 'lucide-react';
import { RoofAndPVConfig } from '../engine/types';

interface RoofConfigStepProps {
  roofConfig: RoofAndPVConfig;
  annualConsumptionKWh: number;
  latitude: number;
  onUpdateRoofConfig: (cfg: RoofAndPVConfig) => void;
  onProceedToNextStep: () => void;
}

export const RoofConfigStep: React.FC<RoofConfigStepProps> = ({
  roofConfig,
  annualConsumptionKWh,
  latitude,
  onUpdateRoofConfig,
  onProceedToNextStep,
}) => {
  const [isAdvancedMode, setIsAdvancedMode] = useState(false);

  const panelW = roofConfig.panelNominalPowerW || 440;
  const panelArea = roofConfig.panelSurfaceAreaM2 || 2.1;
  const usefulArea = roofConfig.usefulRoofAreaM2 || 35;

  // 1. Paneles que caben físicamente en el techo útil (aproximación geométrica plana)
  const maxPanelsFit = Math.max(1, Math.floor(usefulArea / panelArea));

  // 2. Paneles requeridos por criterio energético (balance anual 100% en Chile Central ~1500 kWh/kWp)
  // Generación aprox por panel de 440W: (0.44 kWp) * 1500 kWh/kWp = 660 kWh/panel/año
  const approxGenPerPanel = (panelW / 1000) * 1500;
  const requiredPanelsEnergyTarget = Math.max(1, Math.round(annualConsumptionKWh / (approxGenPerPanel || 660)));

  // Superficie requerida por los paneles seleccionados
  const requiredSurfaceSelected = Math.round(roofConfig.selectedPanelCount * panelArea * 10) / 10;
  const exceedsRoofArea = requiredSurfaceSelected > usefulArea;

  // Sugerencia de inclinación basada en latitud (|latitud| en grados)
  const suggestedTilt = Math.round(Math.abs(latitude));

  const handleApplyOptimalTilt = () => {
    onUpdateRoofConfig({
      ...roofConfig,
      tiltDegrees: suggestedTilt,
    });
  };

  const handleApplyNorthOrientation = () => {
    onUpdateRoofConfig({
      ...roofConfig,
      azimuthDegrees: 0, // Norte exacto en convención chilena
    });
  };

  return (
    <div className="space-y-6">
      {/* Encabezado con selector de Modo Simple / Avanzado */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <Home className="w-5 h-5 text-amber-400" />
              <span>Paso 3: Características del Techo y Configuración Fotovoltaica</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Defina las dimensiones del tejado, orientación, inclinación y tecnología de módulos fotovoltaicos.
            </p>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-auto bg-slate-950 p-1 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => setIsAdvancedMode(false)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                !isAdvancedMode ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Modo Simple
            </button>
            <button
              type="button"
              onClick={() => setIsAdvancedMode(true)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                isAdvancedMode ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Modo Avanzado
            </button>
          </div>
        </div>
      </div>

      {/* Tarjeta distintiva obligatoria: Requeridos vs Caben vs Seleccionados */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Requeridos por Energía */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
              Criterio Energético
            </span>
            <p className="text-xs text-slate-300 mt-0.5">
              Paneles requeridos para igualar generación anual con consumo ({annualConsumptionKWh.toLocaleString('es-CL')} kWh/año)
            </p>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-blue-400">{requiredPanelsEnergyTarget}</span>
            <span className="text-xs text-slate-400">paneles (~{((requiredPanelsEnergyTarget * panelW) / 1000).toFixed(2)} kWp)</span>
          </div>
          <button
            type="button"
            onClick={() => onUpdateRoofConfig({ ...roofConfig, selectedPanelCount: requiredPanelsEnergyTarget })}
            className="mt-2 text-[11px] text-blue-400 hover:text-blue-300 font-semibold text-left underline cursor-pointer"
          >
            Seleccionar esta cantidad
          </button>
        </div>

        {/* Máximos que caben en el techo */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
              Capacidad Física del Techo
            </span>
            <p className="text-xs text-slate-300 mt-0.5">
              Máximo número de paneles que caben geométricamente en {usefulArea} m² útiles
            </p>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-emerald-400">{maxPanelsFit}</span>
            <span className="text-xs text-slate-400">paneles (~{((maxPanelsFit * panelW) / 1000).toFixed(2)} kWp)</span>
          </div>
          <button
            type="button"
            onClick={() => onUpdateRoofConfig({ ...roofConfig, selectedPanelCount: maxPanelsFit })}
            className="mt-2 text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold text-left underline cursor-pointer"
          >
            Llenar techo disponible ({maxPanelsFit} paneles)
          </button>
        </div>

        {/* Paneles Seleccionados (E0 Base) */}
        <div className={`rounded-xl p-4 border flex flex-col justify-between ${
          exceedsRoofArea
            ? 'bg-red-950/40 border-red-700/80 text-red-200'
            : 'bg-amber-500/10 border-amber-500/40 text-amber-300'
        }`}>
          <div>
            <span className="text-[11px] uppercase tracking-wider font-semibold block">
              Configuración Seleccionada (E0)
            </span>
            <p className="text-xs opacity-90 mt-0.5">
              Número de paneles para la simulación base actual
            </p>
          </div>
          <div className="mt-3 flex items-center space-x-3">
            <input
              type="number"
              min="1"
              max="100"
              value={roofConfig.selectedPanelCount}
              onChange={e =>
                onUpdateRoofConfig({
                  ...roofConfig,
                  selectedPanelCount: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xl font-bold text-white text-center focus:outline-none focus:border-amber-400"
            />
            <span className="text-xs opacity-90">
              = {((roofConfig.selectedPanelCount * panelW) / 1000).toFixed(2)} kWp ({requiredSurfaceSelected} m²)
            </span>
          </div>
          {exceedsRoofArea && (
            <p className="text-[11px] text-red-400 font-semibold mt-2 flex items-center space-x-1">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>Supera los {usefulArea} m² útiles disponibles del tejado.</span>
            </p>
          )}
        </div>
      </div>

      {/* Nota metodológica obligatoria sobre aproximación constructiva */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-400 flex items-start space-x-2">
        <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-300">Aclaración de ingeniería eléctrica:</strong> Dividir la superficie útil del techo por el área de cada panel entrega una aproximación de predimensionamiento preliminar y <em>no</em> constituye un plano constructivo ni un diseño de distribución de rieles en tejado (no contempla pasillos de mantenimiento, obstáculos de chimeneas, cumbreras ni zonas perimetrales de viento).
        </div>
      </div>

      {/* Formulario de Parámetros Geométricos y Físicos */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-5">
        <h3 className="text-sm font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-3">
          <Sliders className="w-4 h-4 text-amber-400" />
          <span>Parámetros Físicos del Tejado y Módulos</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Superficie útil del techo */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Superficie Útil del Techo (m²)
            </label>
            <input
              type="number"
              min="5"
              max="500"
              value={roofConfig.usefulRoofAreaM2}
              onChange={e =>
                onUpdateRoofConfig({
                  ...roofConfig,
                  usefulRoofAreaM2: Math.max(5, Number(e.target.value) || 35),
                })
              }
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 font-semibold"
            />
            <p className="text-[11px] text-slate-500 mt-1">Área real disponible sin sombras continuas.</p>
          </div>

          {/* Inclinación */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-300">
                Inclinación del Tejado (grados)
              </label>
              <button
                type="button"
                onClick={handleApplyOptimalTilt}
                className="text-[11px] text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
                title="Ajusta la inclinación a la latitud geográfica local"
              >
                Sugerir {suggestedTilt}° (|Lat|)
              </button>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="range"
                min="0"
                max="60"
                step="1"
                value={roofConfig.tiltDegrees}
                onChange={e =>
                  onUpdateRoofConfig({
                    ...roofConfig,
                    tiltDegrees: Number(e.target.value),
                  })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
              <span className="w-12 text-center text-xs font-bold text-amber-400 bg-slate-950 px-2 py-1.5 rounded border border-slate-700">
                {roofConfig.tiltDegrees}°
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              0° = Horizontal plano; 30° = Tejado tradicional chileno.
            </p>
          </div>

          {/* Orientación / Acimut */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-300">
                Orientación / Acimut (grados)
              </label>
              <button
                type="button"
                onClick={handleApplyNorthOrientation}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium cursor-pointer"
              >
                Norte (0°)
              </button>
            </div>
            <select
              value={roofConfig.azimuthDegrees}
              onChange={e =>
                onUpdateRoofConfig({
                  ...roofConfig,
                  azimuthDegrees: Number(e.target.value),
                })
              }
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 font-semibold"
            >
              <option value="0">Norte: 0° (Orientación óptima en Chile)</option>
              <option value="45">Nor-Este: 45°</option>
              <option value="90">Este: 90° (Sol de mañana)</option>
              <option value="135">Sur-Este: 135°</option>
              <option value="180">Sur: 180° (Menor rendimiento en hemisferio sur)</option>
              <option value="225">Sur-Oeste: 225°</option>
              <option value="270">Oeste: 270° (Sol de tarde)</option>
              <option value="315">Nor-Oeste: 315°</option>
            </select>
            <p className="text-[11px] text-slate-500 mt-1">
              Convención visible: Norte = 0°, Este = 90°, Sur = 180°, Oeste = 270°.
            </p>
          </div>

          {/* Sombreado */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Restricciones de Sombra (%)
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="range"
                min="0"
                max="30"
                step="1"
                value={roofConfig.shadingLossPercent}
                onChange={e =>
                  onUpdateRoofConfig({
                    ...roofConfig,
                    shadingLossPercent: Number(e.target.value),
                  })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
              <span className="w-12 text-center text-xs font-bold text-amber-400 bg-slate-950 px-2 py-1.5 rounded border border-slate-700">
                {roofConfig.shadingLossPercent}%
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Árboles cercanos, chimeneas o muros colindantes.</p>
          </div>

          {/* Potencia del Panel */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Potencia Nominal del Panel (Wp)
            </label>
            <input
              type="number"
              step="5"
              value={roofConfig.panelNominalPowerW}
              onChange={e =>
                onUpdateRoofConfig({
                  ...roofConfig,
                  panelNominalPowerW: Number(e.target.value) || 440,
                })
              }
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 font-semibold"
            />
            <p className="text-[11px] text-slate-500 mt-1">Estándar chileno actual: 440W - 550W monocristalino.</p>
          </div>

          {/* Superficie del Panel */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Superficie de Cada Panel (m²)
            </label>
            <input
              type="number"
              step="0.05"
              value={roofConfig.panelSurfaceAreaM2}
              onChange={e =>
                onUpdateRoofConfig({
                  ...roofConfig,
                  panelSurfaceAreaM2: Number(e.target.value) || 2.1,
                })
              }
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 font-semibold"
            />
            <p className="text-[11px] text-slate-500 mt-1">Típico: 1.76m x 1.13m = ~2.0 - 2.2 m².</p>
          </div>
        </div>

        {/* Parámetros Avanzados Adicionales */}
        {isAdvancedMode && (
          <div className="pt-4 border-t border-slate-800 space-y-4">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
              <Cpu className="w-3.5 h-3.5 text-blue-400" />
              <span>Pérdidas del Sistema (BOS - Balance of System)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Pérdidas Globales del Sistema (%)
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="range"
                    min="8"
                    max="25"
                    step="0.5"
                    value={roofConfig.systemLossPercent}
                    onChange={e =>
                      onUpdateRoofConfig({
                        ...roofConfig,
                        systemLossPercent: Number(e.target.value),
                      })
                    }
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <span className="w-14 text-center text-xs font-bold text-blue-400 bg-slate-950 px-2 py-1.5 rounded border border-slate-700">
                    {roofConfig.systemLossPercent}%
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Incluye eficiencia del inversor on-grid (~97.5%), caída de tensión en cables DC/AC (1.5%), suciedad y polvo (~3-4%) y coeficiente térmico medio.
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs text-slate-400">
                <span className="font-semibold text-slate-300 block mb-1">Garantía contra doble aplicación de pérdidas:</span>
                Si la simulación obtiene la producción generada directamente desde la API PVGIS, las pérdidas internas ya calculadas por PVGIS no se vuelven a aplicar en el motor local para evitar subestimaciones artificiales.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Botón de avance */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onProceedToNextStep}
          className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center space-x-2 cursor-pointer"
        >
          <span>Confirmar Techo y Continuar a Tablero Eléctrico</span>
          <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
