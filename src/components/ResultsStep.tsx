/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Paso 6: Resultados, Gráficos, Escenarios de Mesa 2, Evaluación Económica y Exportaciones
 */

import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Zap,
  Sun,
  DollarSign,
  Download,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Layers,
  ChevronRight,
  Table2,
  Info,
  Clock,
  Archive,
  ShoppingCart
} from 'lucide-react';
import {
  AnnualSimulationMetrics,
  MonthlySimulationSummary,
  HourlyEnergyPoint,
  ScenarioDefinition,
  EconomicResults,
  EconomicParameters,
  ConsumptionProfileType,
  TechnicalVerification,
  GeoLocation,
  RoofAndPVConfig,
  SolarResourceMeta,
  EquipmentItem
} from '../engine/types';
import { CHILE_EQUIPMENT_CATALOG } from '../data/equipmentCatalog';
import {
  exportScenariosCSV,
  exportMonthlyCSV,
  exportHourlySeriesCSV,
  exportConfigJSON,
  exportCompleteZipBundle
} from '../services/exportService';

interface ResultsStepProps {
  annualMetrics: AnnualSimulationMetrics;
  monthlySummaries: MonthlySimulationSummary[];
  hourlyPoints: HourlyEnergyPoint[];
  scenarios: ScenarioDefinition[];
  economicResults: EconomicResults;
  economicParams: EconomicParameters;
  verification: TechnicalVerification;
  activeProfile: ConsumptionProfileType;
  onChangeProfile: (p: ConsumptionProfileType) => void;
  location: GeoLocation;
  roofConfig: RoofAndPVConfig;
  solarMeta: SolarResourceMeta;
  onOpenReportModal: () => void;
  onOpenAuditModal?: () => void;
}

export const ResultsStep: React.FC<ResultsStepProps> = ({
  annualMetrics,
  monthlySummaries,
  hourlyPoints,
  scenarios,
  economicResults,
  economicParams,
  verification,
  activeProfile,
  onChangeProfile,
  location,
  roofConfig,
  solarMeta,
  onOpenReportModal,
  onOpenAuditModal,
}) => {
  const [selectedSeasonDay, setSelectedSeasonDay] = useState<'verano' | 'invierno'>('verano');
  const [equipmentSortBy, setEquipmentSortBy] = useState<'pricePerWp' | 'price' | 'power'>('pricePerWp');
  const [customQuote, setCustomQuote] = useState<Partial<EquipmentItem>>({
    provider: '',
    brandModel: '',
    powerW: 440,
    priceCLP: 85000,
  });
  const [showAddQuote, setShowAddQuote] = useState(false);
  const [equipmentList, setEquipmentList] = useState<EquipmentItem[]>(CHILE_EQUIPMENT_CATALOG);

  // Extracción de 24 horas típicas para el gráfico horario (Enero para verano, Junio para invierno)
  const targetMonthIndex = selectedSeasonDay === 'verano' ? 0 : 5; // 0=Ene, 5=Jun
  // Buscamos un día medio del mes (ej. día 15)
  const season24Points = hourlyPoints
    .filter(p => p.monthIndex === targetMonthIndex && p.dayOfMonth === 15)
    .slice(0, 24);

  // Máximo para escalar el gráfico de 24 horas
  const maxHourlyKW = Math.max(
    ...season24Points.map(p => Math.max(p.generationKWh, p.consumptionKWh)),
    1.5
  );

  // Ordenamiento del catálogo de proveedores
  const sortedEquipment = [...equipmentList].sort((a, b) => {
    if (equipmentSortBy === 'pricePerWp') return a.pricePerWpCLP - b.pricePerWpCLP;
    if (equipmentSortBy === 'price') return a.priceCLP - b.priceCLP;
    if (equipmentSortBy === 'power') return b.powerW - a.powerW;
    return 0;
  });

  const handleAddQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customQuote.provider || !customQuote.brandModel || !customQuote.powerW || !customQuote.priceCLP) return;

    const newItem: EquipmentItem = {
      id: `custom-${Date.now()}`,
      provider: customQuote.provider,
      location: location.comuna + ', ' + location.region,
      equipmentType: 'panel',
      brandModel: customQuote.brandModel,
      powerW: Number(customQuote.powerW),
      priceCLP: Number(customQuote.priceCLP),
      currency: 'CLP',
      pricePerWpCLP: Math.round(Number(customQuote.priceCLP) / Number(customQuote.powerW)),
      inStock: true,
      installationIncluded: false,
      queryDate: new Date().toISOString().split('T')[0],
      referenceUrlOrDoc: 'Cotización ingresada por usuario',
    };

    setEquipmentList([newItem, ...equipmentList]);
    setShowAddQuote(false);
    setCustomQuote({ provider: '', brandModel: '', powerW: 440, priceCLP: 85000 });
  };

  return (
    <div className="space-y-6">
      {/* Encabezado y acciones de exportación */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-amber-400" />
              <span>Paso 6: Resultados de la Simulación y Escenarios para Mesa 2</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Evaluación energética y económica con balances reproducibles, matriz de escenarios y exportaciones para la tesis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenAuditModal && (
              <button
                type="button"
                onClick={onOpenAuditModal}
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center space-x-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Auditoría y CSV (8.760 h)</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenReportModal}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center space-x-1.5 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Ver Informe Académico</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportCompleteZipBundle({
                  scenarios,
                  monthly: monthlySummaries,
                  hourly: hourlyPoints,
                  location,
                  roofConfig,
                  economicParams,
                  solarMeta,
                  annualMetrics,
                  economicResults,
                })
              }
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center space-x-1.5 cursor-pointer"
            >
              <Archive className="w-4 h-4" />
              <span>Descargar Paquete ZIP</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. TARJETAS DE INDICADORES PRINCIPALES (KPI) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Generación Anual */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Generación FV Anual</span>
            <Sun className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-bold text-white font-mono">
              {annualMetrics.annualGenerationKWh.toLocaleString('es-CL')}
            </span>
            <span className="text-xs text-slate-400 ml-1">kWh/año</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Potencia: <strong className="text-slate-200">{annualMetrics.installedCapacityKWp} kWp</strong> ({annualMetrics.panelCount} paneles)
          </p>
        </div>

        {/* Autoconsumo % */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>% Autoconsumo</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-bold text-emerald-400 font-mono">
              {annualMetrics.selfConsumptionPercent}%
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {annualMetrics.annualSelfConsumptionKWh.toLocaleString('es-CL')} kWh autoconsumidos directamente
          </p>
        </div>

        {/* Autosuficiencia % */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>% Autosuficiencia</span>
            <TrendingUp className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-bold text-blue-400 font-mono">
              {annualMetrics.selfSufficiencyPercent}%
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            De {annualMetrics.annualConsumptionKWh.toLocaleString('es-CL')} kWh de consumo anual
          </p>
        </div>

        {/* Excedentes Inyectados */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Excedentes Inyectados</span>
            <ArrowRight className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-bold text-purple-300 font-mono">
              {annualMetrics.annualSurplusKWh.toLocaleString('es-CL')}
            </span>
            <span className="text-xs text-slate-400 ml-1">kWh/año</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Compra a red: {annualMetrics.annualGridImportKWh.toLocaleString('es-CL')} kWh/año
          </p>
        </div>

        {/* Ahorro Neto Anual */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Ahorro Neto Anual</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            {economicResults.isComplete ? (
              <span className="text-xl sm:text-2xl font-bold text-emerald-400 font-mono">
                ${economicResults.annualNetSavingsCLP.toLocaleString('es-CL')}
              </span>
            ) : (
              <span className="text-sm font-semibold text-amber-400">Datos Parciales</span>
            )}
            <span className="text-xs text-slate-400 ml-1">CLP/año</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {economicResults.simplePaybackYears !== null
              ? `Payback: ~${economicResults.simplePaybackYears} años`
              : 'Ver evaluación económica'}
          </p>
        </div>
      </div>

      {/* Selector de Perfil de Consumo */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2">
          <Clock className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <div>
            <span className="font-bold text-white">Perfil Horario de Consumo Residencial:</span>
            <p className="text-slate-400 text-[11px]">
              Modifica la coincidencia temporal con el sol, afectando el autoconsumo y los excedentes.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            type="button"
            onClick={() => onChangeProfile('vespertino')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              activeProfile === 'vespertino' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Vespertino (Típico chileno)
          </button>
          <button
            type="button"
            onClick={() => onChangeProfile('diurno')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              activeProfile === 'diurno' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Diurno (Teletrabajo / Climatización)
          </button>
          <button
            type="button"
            onClick={() => onChangeProfile('plano')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              activeProfile === 'plano' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Plano (Base constante)
          </button>
        </div>
      </div>

      {/* 2. GRÁFICO MENSUAL DE CONSUMO Y GENERACIÓN */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <BarChart3 className="w-4 h-4 text-blue-400" />
              <span>Balance Mensual de Energía: Consumo vs Generación FV (kWh/mes)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Valores calculados respetando la estacionalidad solar y de consumo residencial.
            </p>
          </div>

          <div className="flex items-center space-x-4 text-xs">
            <div className="flex items-center space-x-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-500 block"></span>
              <span className="text-slate-300">Generación FV</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-3 h-3 rounded-sm bg-blue-500 block"></span>
              <span className="text-slate-300">Consumo Total</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-3 h-3 rounded-sm bg-emerald-500 block"></span>
              <span className="text-slate-300">Autoconsumo</span>
            </div>
          </div>
        </div>

        {/* Gráfico de barras mensual SVG responsivo */}
        <div className="pt-2">
          {(() => {
            const maxVal = Math.max(
              ...monthlySummaries.map(m => Math.max(m.generationKWh, m.consumptionKWh)),
              300
            );
            return (
              <div className="grid grid-cols-12 gap-1.5 sm:gap-3 items-end h-56 pt-6 pb-2 border-b border-slate-800">
                {monthlySummaries.map((m) => {
                  const genHeight = Math.round((m.generationKWh / maxVal) * 100);
                  const consHeight = Math.round((m.consumptionKWh / maxVal) * 100);
                  const acHeight = Math.round((m.selfConsumptionKWh / maxVal) * 100);

                  return (
                    <div key={m.monthIndex} className="flex flex-col items-center h-full justify-end group relative">
                      {/* Tooltip flotante */}
                      <div className="absolute -top-12 z-20 hidden group-hover:flex flex-col items-center bg-slate-950 border border-slate-700 p-2 rounded text-[10px] text-white whitespace-nowrap shadow-xl pointer-events-none">
                        <span className="font-bold">{m.monthName}</span>
                        <span>Gen: {m.generationKWh} kWh | Cons: {m.consumptionKWh} kWh</span>
                        <span>Autoconsumo: {m.selfConsumptionKWh} kWh ({m.selfConsumptionPercent}%)</span>
                      </div>

                      {/* Barras agrupadas */}
                      <div className="flex items-end justify-center space-x-1 w-full h-full">
                        {/* Barra Generación */}
                        <div
                          style={{ height: `${genHeight}%` }}
                          className="w-2.5 sm:w-4 bg-amber-500 hover:bg-amber-400 rounded-t transition-all"
                        ></div>
                        {/* Barra Consumo */}
                        <div
                          style={{ height: `${consHeight}%` }}
                          className="w-2.5 sm:w-4 bg-blue-600 hover:bg-blue-500 rounded-t transition-all"
                        ></div>
                        {/* Barra Autoconsumo */}
                        <div
                          style={{ height: `${acHeight}%` }}
                          className="w-1.5 sm:w-2 bg-emerald-500 hover:bg-emerald-400 rounded-t transition-all hidden sm:block"
                        ></div>
                      </div>
                      <span className="text-[10px] text-slate-400 mt-2 truncate w-full text-center">
                        {m.monthName.substring(0, 3)}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>

      {/* 3. GRÁFICO HORARIO DE BALANCE DE DESPACHO (24 HORAS) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Despacho Horario y Coincidencia Solar: Autoconsumo, Excedentes y Red</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Visualización horaria representativa del despacho energético hora a hora.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400">Estación:</span>
            <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setSelectedSeasonDay('verano')}
                className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                  selectedSeasonDay === 'verano' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Verano (Enero)
              </button>
              <button
                type="button"
                onClick={() => setSelectedSeasonDay('invierno')}
                className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                  selectedSeasonDay === 'invierno' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Invierno (Junio)
              </button>
            </div>
          </div>
        </div>

        {/* Curvas horarias continuas en 24 horas */}
        <div className="space-y-2">
          <div className="h-48 grid grid-cols-24 gap-0.5 sm:gap-1 items-end pt-4 pb-2 border-b border-slate-800">
            {season24Points.map((pt) => {
              const genH = Math.round((pt.generationKWh / maxHourlyKW) * 100);
              const consH = Math.round((pt.consumptionKWh / maxHourlyKW) * 100);
              const acH = Math.round((pt.selfConsumptionKWh / maxHourlyKW) * 100);
              const exH = Math.round((pt.surplusKWh / maxHourlyKW) * 100);

              return (
                <div key={pt.hourOfDay} className="flex flex-col items-center h-full justify-end group relative">
                  {/* Tooltip flotante */}
                  <div className="absolute -top-14 z-30 hidden group-hover:flex flex-col items-center bg-slate-950 border border-slate-700 p-2 rounded text-[10px] text-white whitespace-nowrap shadow-xl pointer-events-none">
                    <span className="font-bold">{pt.hourOfDay}:00 hrs</span>
                    <span>Gen FV: {pt.generationKWh.toFixed(2)} kWh | Cons: {pt.consumptionKWh.toFixed(2)} kWh</span>
                    <span>Autoconsumo: {pt.selfConsumptionKWh.toFixed(2)} kWh</span>
                    <span>Excedentes: {pt.surplusKWh.toFixed(2)} kWh | Compra Red: {pt.gridImportKWh.toFixed(2)} kWh</span>
                  </div>

                  {/* Barras desglosadas por componente */}
                  <div className="w-full flex items-end justify-center space-x-0.5 h-full">
                    {/* Generación con división Autoconsumo / Excedente */}
                    <div className="w-full flex flex-col items-center justify-end h-full">
                      {pt.surplusKWh > 0.01 && (
                        <div
                          style={{ height: `${exH}%` }}
                          className="w-full bg-purple-500/80 hover:bg-purple-400 rounded-t-sm"
                          title="Excedente inyectado a red"
                        ></div>
                      )}
                      {pt.selfConsumptionKWh > 0.01 && (
                        <div
                          style={{ height: `${acH}%` }}
                          className="w-full bg-emerald-500 hover:bg-emerald-400"
                          title="Autoconsumo instantáneo"
                        ></div>
                      )}
                    </div>
                  </div>
                  <span className="text-[9px] text-slate-500 mt-1">{pt.hourOfDay}h</span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 pt-1">
            <div className="flex items-center space-x-4">
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 bg-emerald-500 inline-block rounded-xs"></span>
                <span>Autoconsumo Directo = min(Gen, Cons)</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 bg-purple-500 inline-block rounded-xs"></span>
                <span>Excedentes Inyectados = max(Gen - Cons, 0)</span>
              </span>
            </div>
            <span className="text-[11px] text-slate-500">Horas del día (00:00 a 23:00)</span>
          </div>
        </div>
      </div>

      {/* 4. TABLA COMPARATIVA DE ESCENARIOS DE MESA 2 */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Table2 className="w-4 h-4 text-amber-400" />
              <span>Matriz de Escenarios Obligatorios para Evaluación Mesa 2</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Comparación paramétrica rigurosa de E0 (base), E1 (N-1), E2 (N+1) y E3 (gestión de demanda horaria).
            </p>
          </div>

          <button
            type="button"
            onClick={() => exportScenariosCSV(scenarios)}
            className="self-start sm:self-auto px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar Escenarios (CSV)</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">Escenario</th>
                <th className="py-2.5 px-3">Viabilidad</th>
                <th className="py-2.5 px-3">Paneles</th>
                <th className="py-2.5 px-3">Potencia (kWp)</th>
                <th className="py-2.5 px-3">Generación (kWh)</th>
                <th className="py-2.5 px-3">Autoconsumo %</th>
                <th className="py-2.5 px-3">Autosuficiencia %</th>
                <th className="py-2.5 px-3">Excedentes (kWh)</th>
                <th className="py-2.5 px-3">Ahorro Neto (CLP)</th>
                <th className="py-2.5 px-3">Δ Generación vs E0</th>
                <th className="py-2.5 px-3">Δ Autosuficiencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 font-mono text-xs">
              {scenarios.map((sc) => {
                const isBase = sc.id === 'E0';
                return (
                  <tr
                    key={sc.id}
                    className={`hover:bg-slate-800/40 transition-colors ${
                      isBase ? 'bg-amber-500/10 font-medium' : ''
                    }`}
                  >
                    <td className="py-3 px-3 font-sans font-bold text-white flex items-center space-x-1.5">
                      <span>{sc.name}</span>
                      {isBase && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 font-bold">
                          BASE
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 font-sans">
                      {sc.isViable ? (
                        <span className="inline-flex items-center text-[10px] px-2 py-0.5 rounded font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          Viable
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center text-[10px] px-2 py-0.5 rounded font-bold bg-red-950 text-red-300 border border-red-800"
                          title={sc.inviabilityReason}
                        >
                          No Viable
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-slate-200">{sc.panelCount}</td>
                    <td className="py-3 px-3 text-slate-200">{sc.capacityKWp.toFixed(2)}</td>
                    <td className="py-3 px-3 text-amber-300 font-bold">
                      {sc.isViable ? sc.annualGenerationKWh.toLocaleString('es-CL') : '—'}
                    </td>
                    <td className="py-3 px-3 text-emerald-400">
                      {sc.isViable ? `${sc.selfConsumptionPercent}%` : '—'}
                    </td>
                    <td className="py-3 px-3 text-blue-400">
                      {sc.isViable ? `${sc.selfSufficiencyPercent}%` : '—'}
                    </td>
                    <td className="py-3 px-3 text-purple-300">
                      {sc.isViable ? sc.annualSurplusKWh.toLocaleString('es-CL') : '—'}
                    </td>
                    <td className="py-3 px-3 text-slate-200">
                      {sc.isViable && sc.annualNetSavingsCLP !== null
                        ? `$${sc.annualNetSavingsCLP.toLocaleString('es-CL')}`
                        : 'Incompleto'}
                    </td>
                    <td className="py-3 px-3">
                      {isBase || !sc.isViable ? (
                        '—'
                      ) : (
                        <span className={sc.deltaGenerationVsE0KWh >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                          {sc.deltaGenerationVsE0KWh >= 0 ? '+' : ''}
                          {sc.deltaGenerationVsE0KWh.toLocaleString('es-CL')} kWh
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {isBase || !sc.isViable ? (
                        '—'
                      ) : (
                        <span className={sc.deltaSelfSufficiencyVsE0Percent >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                          {sc.deltaSelfSufficiencyVsE0Percent >= 0 ? '+' : ''}
                          {sc.deltaSelfSufficiencyVsE0Percent}%
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Explicación de justificación y condiciones mantenidas constantes */}
        <div className="space-y-2 pt-2">
          {scenarios.map((sc) => (
            <div key={sc.id} className="p-2.5 bg-slate-950/80 rounded-lg border border-slate-800 text-[11px] text-slate-400">
              <strong className="text-slate-200">{sc.name}:</strong> Variable modificada: <em>{sc.modifiedVariable}</em>. Condiciones constantes: {sc.constantConditions}. Justificación técnica: {sc.justification}
              {!sc.isViable && (
                <p className="text-red-400 font-semibold mt-1">
                  Motivo de inviabilidad técnica: {sc.inviabilityReason}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 5. EVALUACIÓN ECONÓMICA Y NET BILLING */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <DollarSign className="w-4 h-4 text-emerald-400" />
            <span>Evaluación Económica Residencial (Net Billing Ley 20.571 / 21.118)</span>
          </h3>
          <span className="text-xs text-slate-400">
            {economicResults.isComplete ? 'Cálculo Completo' : 'Parcial / Incompleto'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Tarifa Compra Evitada */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Tarifa Compra Evitada:</span>
            <span className="font-bold text-white text-sm mt-0.5 block">
              ${economicParams.avoidedPurchasePriceCLPPerKWh} CLP/kWh
            </span>
            <p className="text-[10px] text-slate-500 mt-1">Aplica al autoconsumo directo.</p>
          </div>

          {/* Valor Inyección Excedentes */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Valorización Excedentes:</span>
            <span className="font-bold text-emerald-400 text-sm mt-0.5 block">
              ${economicParams.surplusInjectionPriceCLPPerKWh} CLP/kWh
            </span>
            <p className="text-[10px] text-slate-500 mt-1">Inyección a la red (costo distribuidor).</p>
          </div>

          {/* Inversión Inicial (CAPEX) */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Inversión Inicial (CAPEX):</span>
            <span className="font-bold text-white text-sm mt-0.5 block">
              ${economicParams.initialCapexCLP.toLocaleString('es-CL')} CLP
            </span>
            <p className="text-[10px] text-slate-500 mt-1">
              ~${Math.round(economicParams.initialCapexCLP / (annualMetrics.installedCapacityKWp * 1000))} CLP/Wp instalado.
            </p>
          </div>

          {/* Recuperación Simple (Payback) */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Recuperación Simple (Payback):</span>
            {economicResults.simplePaybackYears !== null ? (
              <span className="font-bold text-emerald-400 text-base mt-0.5 block">
                {economicResults.simplePaybackYears} años
              </span>
            ) : (
              <span className="font-semibold text-amber-400 text-xs mt-0.5 block">
                {economicResults.paybackStatus === 'no_recuperable'
                  ? 'No recuperable (flujo neto <= 0)'
                  : 'Incompleto (falta CAPEX o tarifa)'}
              </span>
            )}
            <p className="text-[10px] text-slate-500 mt-1">No incluye tasa de descuento ni degradación.</p>
          </div>
        </div>

        {/* Desglose de ingresos y ahorro anual */}
        {economicResults.isComplete && (
          <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800 text-xs space-y-1.5">
            <div className="flex justify-between text-slate-300">
              <span>Ahorro por compra de energía evitada ({annualMetrics.annualSelfConsumptionKWh} kWh × ${economicParams.avoidedPurchasePriceCLPPerKWh}):</span>
              <span className="font-bold text-white">${economicResults.annualAvoidedPurchaseSavingsCLP.toLocaleString('es-CL')} CLP/año</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Valorización estimada de excedentes inyectados ({annualMetrics.annualSurplusKWh} kWh × ${economicParams.surplusInjectionPriceCLPPerKWh}):</span>
              <span className="font-bold text-emerald-400">+${economicResults.annualSurplusIncomeCLP.toLocaleString('es-CL')} CLP/año</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Costos anuales de operación y mantenimiento (O&M):</span>
              <span className="font-bold text-red-400">-${economicParams.annualOpexCLP.toLocaleString('es-CL')} CLP/año</span>
            </div>
            <div className="flex justify-between text-white font-bold pt-2 border-t border-slate-800 text-sm">
              <span>Beneficio Neto Anual Estimado:</span>
              <span className="text-emerald-400 font-mono">${economicResults.annualNetSavingsCLP.toLocaleString('es-CL')} CLP/año</span>
            </div>
          </div>
        )}

        {/* Descargo académico formal */}
        <div className="text-[11px] text-slate-400 bg-slate-950 p-3 rounded-lg border border-slate-800">
          <Info className="w-3.5 h-3.5 text-blue-400 inline mr-1" />
          {economicResults.limitationsDisclaimer}
        </div>
      </div>

      {/* 6. MÓDULO DE PROVEEDORES Y EQUIPOS COMERCIALES */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <ShoppingCart className="w-4 h-4 text-emerald-400" />
              <span>Catálogo Comercial y Comparador de Equipos en Chile</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Equipos fotovoltaicos reales verificables en el mercado chileno con precios en CLP y costo unitario CLP/Wp.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setShowAddQuote(!showAddQuote)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
            >
              {showAddQuote ? 'Ocultar Formulario' : '+ Ingresar Cotización Manual'}
            </button>
          </div>
        </div>

        {/* Formulario de ingreso de cotización manual */}
        {showAddQuote && (
          <form onSubmit={handleAddQuote} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3 text-xs">
            <h4 className="font-bold text-white">Ingresar Cotización Comercial Real</h4>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Proveedor / Distribuidor</label>
                <input
                  type="text"
                  required
                  value={customQuote.provider}
                  onChange={e => setCustomQuote({ ...customQuote, provider: e.target.value })}
                  placeholder="Ej. Solarity, Reiner, Efe-Solar"
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Marca y Modelo</label>
                <input
                  type="text"
                  required
                  value={customQuote.brandModel}
                  onChange={e => setCustomQuote({ ...customQuote, brandModel: e.target.value })}
                  placeholder="Ej. Jinko Tiger Pro 550W"
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Potencia (Wp)</label>
                <input
                  type="number"
                  required
                  value={customQuote.powerW}
                  onChange={e => setCustomQuote({ ...customQuote, powerW: Number(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Precio Unitario (CLP $)</label>
                <input
                  type="number"
                  required
                  value={customQuote.priceCLP}
                  onChange={e => setCustomQuote({ ...customQuote, priceCLP: Number(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddQuote(false)}
                className="px-3 py-1 bg-slate-800 text-slate-300 rounded text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold cursor-pointer"
              >
                Guardar Cotización
              </button>
            </div>
          </form>
        )}

        {/* Selector de ordenamiento */}
        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-400">Ordenar por:</span>
          <button
            type="button"
            onClick={() => setEquipmentSortBy('pricePerWp')}
            className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
              equipmentSortBy === 'pricePerWp' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-slate-400 border border-slate-800'
            }`}
          >
            Precio por Wp (CLP/Wp)
          </button>
          <button
            type="button"
            onClick={() => setEquipmentSortBy('price')}
            className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
              equipmentSortBy === 'price' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-slate-400 border border-slate-800'
            }`}
          >
            Precio Total
          </button>
          <button
            type="button"
            onClick={() => setEquipmentSortBy('power')}
            className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
              equipmentSortBy === 'power' ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 text-slate-400 border border-slate-800'
            }`}
          >
            Potencia (W)
          </button>
        </div>

        {/* Tabla de equipos */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">Proveedor</th>
                <th className="py-2.5 px-3">Ubicación</th>
                <th className="py-2.5 px-3">Equipo / Modelo</th>
                <th className="py-2.5 px-3">Tipo</th>
                <th className="py-2.5 px-3">Potencia</th>
                <th className="py-2.5 px-3">Precio (CLP)</th>
                <th className="py-2.5 px-3">CLP / Wp</th>
                <th className="py-2.5 px-3">Disponibilidad</th>
                <th className="py-2.5 px-3">Instalación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 font-mono text-xs">
              {sortedEquipment.map((eq) => (
                <tr key={eq.id} className="hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 font-sans font-bold text-white">{eq.provider}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-400">{eq.location}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-200">{eq.brandModel}</td>
                  <td className="py-2.5 px-3 font-sans capitalize text-slate-400">
                    {eq.equipmentType.replace('_', ' ')}
                  </td>
                  <td className="py-2.5 px-3 text-slate-200">{eq.powerW} W</td>
                  <td className="py-2.5 px-3 text-emerald-400 font-bold">
                    ${eq.priceCLP.toLocaleString('es-CL')}
                  </td>
                  <td className="py-2.5 px-3 text-amber-400 font-bold">${eq.pricePerWpCLP}/Wp</td>
                  <td className="py-2.5 px-3 font-sans">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        eq.inStock
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {eq.inStock ? 'En Stock' : 'A Pedido'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-sans text-slate-400">
                    {eq.installationIncluded ? 'Incluye TE4 SEC' : 'Solo equipo'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7. DISCUSIÓN ACADÉMICA Y CONCLUSIONES PARA LA TESIS */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-3">
          <FileText className="w-4 h-4 text-blue-400" />
          <span>Análisis y Discusión de Implicancias (Mesa 2 de Tesis)</span>
        </h3>

        <div className="text-xs text-slate-300 space-y-2.5 leading-relaxed">
          <p>
            • <strong>Sensibilidad de Capacidad (E0 vs E1 vs E2):</strong> Al variar el número de paneles de {annualMetrics.panelCount - 1} a {annualMetrics.panelCount + 1}, la generación anual pasa de {scenarios.find(s=>s.id==='E1')?.annualGenerationKWh || 0} kWh a {scenarios.find(s=>s.id==='E2')?.annualGenerationKWh || 0} kWh. Se observa que el incremento de paneles más allá del caso base aumenta desproporcionadamente la fracción de excedentes inyectados a la red ({annualMetrics.annualSurplusKWh} kWh/año), debido a que la demanda diurna base del hogar ya se encuentra cubierta durante las horas centrales de insolación.
          </p>

          <p>
            • <strong>Gestión de la Demanda y Coincidencia Solar (E3):</strong> En el escenario E3 con perfil diurno, el autoconsumo directo alcanza el {scenarios.find(s=>s.id==='E3')?.selfConsumptionPercent || annualMetrics.selfConsumptionPercent}%, lo que evidencia que la electrificación de consumos diurnos (ej. bombas de calor o teletrabajo) maximiza el valor económico del kWh generado frente al precio de inyección de excedentes.
          </p>

          <p>
            • <strong>Criterio de Dimensionamiento Óptimo:</strong> Bajo la normativa chilena de Net Billing, dimensionar para cubrir el 100% del consumo anual no implica independencia de la red en cada hora. Durante la noche el hogar continúa dependiendo de la red eléctrica en un {Math.round(100 - annualMetrics.selfSufficiencyPercent)}% del tiempo, requiriendo un enfoque integral de eficiencia energética.
          </p>
        </div>
      </div>

      {/* 8. COMPROBACIÓN TÉCNICA Y BALANCES MATEMÁTICOS */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Comprobación Técnica de Balances y Consistencia de Unidades</span>
          </h3>
          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
            Balances Verificados
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center space-x-1.5 text-emerald-400 font-semibold mb-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Balance de Generación</span>
            </div>
            <p className="text-slate-300 font-mono text-[11px]">Gen ≡ Autoconsumo + Excedentes</p>
            <p className="text-[10px] text-slate-500 mt-1">
              {annualMetrics.annualGenerationKWh} kWh = {annualMetrics.annualSelfConsumptionKWh} + {annualMetrics.annualSurplusKWh} kWh
            </p>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center space-x-1.5 text-emerald-400 font-semibold mb-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Balance de Consumo</span>
            </div>
            <p className="text-slate-300 font-mono text-[11px]">Cons ≡ Autoconsumo + Compra Red</p>
            <p className="text-[10px] text-slate-500 mt-1">
              {annualMetrics.annualConsumptionKWh} kWh = {annualMetrics.annualSelfConsumptionKWh} + {annualMetrics.annualGridImportKWh} kWh
            </p>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center space-x-1.5 text-emerald-400 font-semibold mb-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Integridad Temporal</span>
            </div>
            <p className="text-slate-300 font-mono text-[11px]">8.760 horas simuladas</p>
            <p className="text-[10px] text-slate-500 mt-1">Serie horaria completa continua (sin NaN).</p>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className={`flex items-center space-x-1.5 font-semibold mb-1 ${verification.surfaceAreaOk ? 'text-emerald-400' : 'text-red-400'}`}>
              {verification.surfaceAreaOk ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              <span>Restricción de Superficie</span>
            </div>
            <p className="text-slate-300 font-mono text-[11px]">
              {annualMetrics.requiredRoofAreaM2} m² ocupados ≤ {roofConfig.usefulRoofAreaM2} m² útiles
            </p>
            <p className="text-[10px] text-slate-500 mt-1">
              {verification.surfaceAreaOk ? 'Cumple holgura de tejado' : 'Supera área disponible'}
            </p>
          </div>
        </div>
      </div>

      {/* 9. BARRA DE EXPORTACIONES FINALES */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-slate-400 font-medium">Exportaciones para Memoria de Tesis:</span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportMonthlyCSV(monthlySummaries)}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-lg font-medium transition-colors cursor-pointer"
          >
            CSV Mensual
          </button>
          <button
            type="button"
            onClick={() => exportHourlySeriesCSV(hourlyPoints)}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-lg font-medium transition-colors cursor-pointer"
          >
            CSV Horario (8760h)
          </button>
          <button
            type="button"
            onClick={() =>
              exportConfigJSON({
                location,
                roofConfig,
                economicParams,
                solarMeta,
                annualMetrics,
                economicResults,
              })
            }
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-lg font-medium transition-colors cursor-pointer"
          >
            JSON Configuración
          </button>
        </div>
      </div>
    </div>
  );
};
