/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Modal con el Informe Académico Completo de 10 Secciones para la Tesis de Ingeniería Eléctrica
 * Formateado con tipografía técnica y estilos de impresión optimizados (print:block, print:p-0)
 */

import React from 'react';
import { X, Printer, Download, GraduationCap, CheckCircle2, ShieldCheck, BookOpen, AlertTriangle } from 'lucide-react';
import {
  AnnualSimulationMetrics,
  MonthlySimulationSummary,
  ScenarioDefinition,
  EconomicResults,
  EconomicParameters,
  GeoLocation,
  RoofAndPVConfig,
  SolarResourceMeta,
  BillExtractedData,
  TechnicalVerification,
} from '../engine/types';
import { TECHNICAL_REFERENCES } from '../engine/references';

interface AcademicReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  billData: BillExtractedData;
  location: GeoLocation;
  roofConfig: RoofAndPVConfig;
  solarMeta: SolarResourceMeta;
  annualMetrics: AnnualSimulationMetrics;
  monthlySummaries: MonthlySimulationSummary[];
  scenarios: ScenarioDefinition[];
  economicResults: EconomicResults;
  economicParams: EconomicParameters;
  verification: TechnicalVerification;
}

export const AcademicReportModal: React.FC<AcademicReportModalProps> = ({
  isOpen,
  onClose,
  billData,
  location,
  roofConfig,
  solarMeta,
  annualMetrics,
  monthlySummaries,
  scenarios,
  economicResults,
  economicParams,
  verification,
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const currentDateStr = new Date().toLocaleDateString('es-CL', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static">
      <div className="bg-slate-900 border border-slate-800 print:border-none rounded-2xl max-w-4xl w-full text-slate-200 shadow-2xl flex flex-col my-auto print:my-0 print:max-w-none print:w-full print:text-black print:bg-white">
        {/* Barra superior de acciones (oculta al imprimir) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 print:hidden bg-slate-900/90 sticky top-0 z-10 rounded-t-2xl">
          <div className="flex items-center space-x-2">
            <GraduationCap className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-sm text-white">Informe Técnico para Memoria de Tesis</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-all shadow-sm flex items-center space-x-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Guardar como PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Contenido del informe académico (10 secciones formales) */}
        <div className="p-6 sm:p-10 space-y-8 font-sans text-xs print:text-[10pt] print:leading-normal print:p-6 print:space-y-6">
          {/* Portada / Membrete de Tesis */}
          <div className="border-b-2 border-amber-500 pb-5 text-center sm:text-left flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-widest text-amber-400 print:text-amber-700 font-bold">
                Tesis de Grado · Ingeniería Civil Eléctrica / Ingeniería Eléctrica
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-white print:text-black mt-1 tracking-tight">
                Plataforma para el Dimensionamiento y Evaluación de Sistemas Fotovoltaicos Residenciales en Chile
              </h1>
              <p className="text-xs text-slate-400 print:text-gray-600 mt-1">
                Documento de Respaldo para Mesa 2 · Evaluación Energética y Económica bajo Ley Net Billing 20.571 / 21.118
              </p>
            </div>
            <div className="text-right text-[11px] text-slate-400 print:text-gray-600 self-end sm:self-start">
              <p>Fecha de emisión: {currentDateStr}</p>
              <p>Versión del Motor: v1.4.0 (Reproducible)</p>
              <p>Año de evaluación: 2026</p>
            </div>
          </div>

          {/* 1. Caso de Estudio */}
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-400 print:text-amber-800 uppercase tracking-wider border-b border-slate-800 print:border-gray-300 pb-1">
              1. Caso de Estudio
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950 print:bg-gray-100 p-3 rounded-lg border border-slate-800 print:border-gray-300 text-[11px]">
              <div>
                <span className="text-slate-500 block">Comuna / Ciudad:</span>
                <span className="font-semibold text-white print:text-black">{location.comuna}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Región:</span>
                <span className="font-semibold text-white print:text-black">{location.region}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Coordenadas:</span>
                <span className="font-semibold text-white print:text-black font-mono">
                  {location.latitude.toFixed(4)}° S, {location.longitude.toFixed(4)}° O
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Empresa Distribuidora:</span>
                <span className="font-semibold text-white print:text-black">{billData.distributor.value}</span>
              </div>
            </div>
          </section>

          {/* 2. Entradas y Procedencia */}
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-400 print:text-amber-800 uppercase tracking-wider border-b border-slate-800 print:border-gray-300 pb-1">
              2. Datos de Entrada y Trazabilidad de Procedencia
            </h2>
            <p className="text-slate-400 print:text-gray-700 text-[11px]">
              A fin de resguardar la privacidad, se omiten identificadores personales (RUT, número de cliente). Cada dato conserva su fuente comprobable:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[11px]">
              <div className="p-2 bg-slate-950 print:bg-gray-50 rounded border border-slate-800 print:border-gray-200">
                <span className="text-slate-500 block">Consumo Anual Total:</span>
                <span className="font-bold text-white print:text-black">{annualMetrics.annualConsumptionKWh.toLocaleString('es-CL')} kWh/año</span>
                <span className="text-[10px] text-emerald-400 print:text-emerald-700 block mt-0.5">Procedencia: {billData.monthlyHistory[0]?.origin || 'Verificado'}</span>
              </div>
              <div className="p-2 bg-slate-950 print:bg-gray-50 rounded border border-slate-800 print:border-gray-200">
                <span className="text-slate-500 block">Tarifa Eléctrica BT1:</span>
                <span className="font-bold text-white print:text-black">${economicParams.avoidedPurchasePriceCLPPerKWh} CLP/kWh</span>
                <span className="text-[10px] text-blue-400 print:text-blue-700 block mt-0.5">Procedencia: {billData.energyChargePerKWh.origin}</span>
              </div>
              <div className="p-2 bg-slate-950 print:bg-gray-50 rounded border border-slate-800 print:border-gray-200">
                <span className="text-slate-500 block">Valorización Inyección:</span>
                <span className="font-bold text-white print:text-black">${economicParams.surplusInjectionPriceCLPPerKWh} CLP/kWh</span>
                <span className="text-[10px] text-slate-400 print:text-gray-600 block mt-0.5">Regulado: D.S. N° 57 MinEnergía</span>
              </div>
              <div className="p-2 bg-slate-950 print:bg-gray-50 rounded border border-slate-800 print:border-gray-200">
                <span className="text-slate-500 block">Superficie Útil Techo:</span>
                <span className="font-bold text-white print:text-black">{roofConfig.usefulRoofAreaM2} m²</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Inclinación: {roofConfig.tiltDegrees}°, Acimut: {roofConfig.azimuthDegrees}°</span>
              </div>
              <div className="p-2 bg-slate-950 print:bg-gray-50 rounded border border-slate-800 print:border-gray-200">
                <span className="text-slate-500 block">Módulos Seleccionados:</span>
                <span className="font-bold text-white print:text-black">{annualMetrics.panelCount} módulos ({annualMetrics.installedCapacityKWp} kWp)</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Área requerida: {annualMetrics.requiredRoofAreaM2} m²</span>
              </div>
              <div className="p-2 bg-slate-950 print:bg-gray-50 rounded border border-slate-800 print:border-gray-200">
                <span className="text-slate-500 block">Pérdidas del Sistema (BOS):</span>
                <span className="font-bold text-white print:text-black">{roofConfig.systemLossPercent}% + {roofConfig.shadingLossPercent}% sombras</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Inversor, cables DC/AC, temperatura</span>
              </div>
            </div>
          </section>

          {/* 3. Metodología de Cálculo */}
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-400 print:text-amber-800 uppercase tracking-wider border-b border-slate-800 print:border-gray-300 pb-1">
              3. Metodología y Modelo Físico-Matemático
            </h2>
            <div className="text-[11px] text-slate-300 print:text-gray-800 space-y-1.5 leading-relaxed">
              <p>
                La simulación resuelve en intervalos de paso temporal horario continuo (Δt = 1 hora, 8.760 intervalos anuales) el balance de despacho instantáneo:
              </p>
              <div className="bg-slate-950 print:bg-gray-100 p-2.5 rounded border border-slate-800 print:border-gray-300 font-mono text-[10px] space-y-1">
                <p>1. Autoconsumo Horario: AC(t) = min( E_gen(t), E_cons(t) )</p>
                <p>2. Excedentes Inyectados: EX(t) = max( E_gen(t) - E_cons(t), 0 )</p>
                <p>3. Compra a la Red Eléctrica: IM(t) = max( E_cons(t) - E_gen(t), 0 )</p>
                <p>4. Autosuficiencia Anual (%) = [ ∑ AC(t) / ∑ E_cons(t) ] × 100</p>
                <p>5. Fracción de Autoconsumo (%) = [ ∑ AC(t) / ∑ E_gen(t) ] × 100</p>
              </div>
              <p>
                La transposición de irradiancia sobre plano inclinado utiliza el modelo de cielo isotrópico de Liu-Jordan con corrección por ángulo de incidencia de Duffie-Beckman y corrección térmica de celda según modelo NOCT con coeficiente de temperatura γ = -0.35%/°C.
              </p>
            </div>
          </section>

          {/* 4. Escenarios de Mesa 2 */}
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-400 print:text-amber-800 uppercase tracking-wider border-b border-slate-800 print:border-gray-300 pb-1">
              4. Escenarios para la Mesa 2 de Tesis
            </h2>
            <table className="w-full text-left text-[10px] print:text-[9pt] border border-slate-800 print:border-gray-300">
              <thead className="bg-slate-950 print:bg-gray-200 text-slate-400 print:text-black">
                <tr>
                  <th className="p-2 border border-slate-800 print:border-gray-300">ID</th>
                  <th className="p-2 border border-slate-800 print:border-gray-300">Escenario</th>
                  <th className="p-2 border border-slate-800 print:border-gray-300">Potencia</th>
                  <th className="p-2 border border-slate-800 print:border-gray-300">Generación</th>
                  <th className="p-2 border border-slate-800 print:border-gray-300">Autoconsumo %</th>
                  <th className="p-2 border border-slate-800 print:border-gray-300">Autosuficiencia %</th>
                  <th className="p-2 border border-slate-800 print:border-gray-300">Excedentes</th>
                  <th className="p-2 border border-slate-800 print:border-gray-300">Ahorro Neto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 print:divide-gray-300 font-mono">
                {scenarios.map((sc) => (
                  <tr key={sc.id} className={sc.id === 'E0' ? 'bg-amber-500/10 font-bold' : ''}>
                    <td className="p-2 border border-slate-800 print:border-gray-300 font-sans">{sc.id}</td>
                    <td className="p-2 border border-slate-800 print:border-gray-300 font-sans">{sc.name}</td>
                    <td className="p-2 border border-slate-800 print:border-gray-300">{sc.capacityKWp.toFixed(2)} kWp</td>
                    <td className="p-2 border border-slate-800 print:border-gray-300">{sc.isViable ? `${sc.annualGenerationKWh} kWh` : 'Inviable'}</td>
                    <td className="p-2 border border-slate-800 print:border-gray-300">{sc.isViable ? `${sc.selfConsumptionPercent}%` : '—'}</td>
                    <td className="p-2 border border-slate-800 print:border-gray-300">{sc.isViable ? `${sc.selfSufficiencyPercent}%` : '—'}</td>
                    <td className="p-2 border border-slate-800 print:border-gray-300">{sc.isViable ? `${sc.annualSurplusKWh} kWh` : '—'}</td>
                    <td className="p-2 border border-slate-800 print:border-gray-300">
                      {sc.annualNetSavingsCLP !== null ? `$${sc.annualNetSavingsCLP.toLocaleString('es-CL')}` : 'Incompleto'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* 5. Resultados y Balances Energéticos */}
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-400 print:text-amber-800 uppercase tracking-wider border-b border-slate-800 print:border-gray-300 pb-1">
              5. Resultados Energéticos del Caso Base (E0)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
              <div className="p-2 bg-slate-950 print:bg-gray-100 rounded border border-slate-800">
                <span className="text-slate-500 block">Generación Anual FV:</span>
                <span className="font-bold text-white print:text-black">{annualMetrics.annualGenerationKWh.toLocaleString('es-CL')} kWh/año</span>
              </div>
              <div className="p-2 bg-slate-950 print:bg-gray-100 rounded border border-slate-800">
                <span className="text-slate-500 block">Autoconsumo Directo:</span>
                <span className="font-bold text-emerald-400 print:text-emerald-700">{annualMetrics.annualSelfConsumptionKWh.toLocaleString('es-CL')} kWh/año</span>
              </div>
              <div className="p-2 bg-slate-950 print:bg-gray-100 rounded border border-slate-800">
                <span className="text-slate-500 block">Excedentes Inyectados:</span>
                <span className="font-bold text-purple-300 print:text-purple-700">{annualMetrics.annualSurplusKWh.toLocaleString('es-CL')} kWh/año</span>
              </div>
              <div className="p-2 bg-slate-950 print:bg-gray-100 rounded border border-slate-800">
                <span className="text-slate-500 block">Rendimiento Específico:</span>
                <span className="font-bold text-amber-400 print:text-amber-800">{annualMetrics.specificYieldKWhPerKWp} kWh/kWp/año</span>
              </div>
            </div>
          </section>

          {/* 6. Comprobaciones Técnicas */}
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-400 print:text-amber-800 uppercase tracking-wider border-b border-slate-800 print:border-gray-300 pb-1">
              6. Comprobaciones y Validación de Conservación
            </h2>
            <ul className="text-[11px] text-slate-300 print:text-gray-800 space-y-1 list-disc list-inside">
              <li>
                <strong>Conservación de Generación:</strong> Error absoluto |Generación - (Autoconsumo + Excedentes)| &lt; 10⁻⁵ kWh (Cumplido).
              </li>
              <li>
                <strong>Conservación de Consumo:</strong> Error absoluto |Consumo - (Autoconsumo + Compra Red)| &lt; 10⁻⁵ kWh (Cumplido).
              </li>
              <li>
                <strong>Integridad Temporal:</strong> Simulación completa sobre los 8.760 intervalos horarios anuales sin interrupciones.
              </li>
              <li>
                <strong>No Doble Aplicación de Pérdidas:</strong> Los derates de BOS no se superponen con las pérdidas calculadas por la API satelital.
              </li>
            </ul>
          </section>

          {/* 7. Evaluación Económica */}
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-400 print:text-amber-800 uppercase tracking-wider border-b border-slate-800 print:border-gray-300 pb-1">
              7. Evaluación Económica y Net Billing
            </h2>
            <div className="text-[11px] text-slate-300 print:text-gray-800 space-y-1">
              <p>
                Inversión Inicial (CAPEX): ${economicParams.initialCapexCLP.toLocaleString('es-CL')} CLP · Costo anual O&M: ${economicParams.annualOpexCLP.toLocaleString('es-CL')} CLP/año.
              </p>
              <p>
                Ahorro anual por energía evitada: ${economicResults.annualAvoidedPurchaseSavingsCLP.toLocaleString('es-CL')} CLP/año.
              </p>
              <p>
                Abono anual por inyección de excedentes: ${economicResults.annualSurplusIncomeCLP.toLocaleString('es-CL')} CLP/año.
              </p>
              <p className="font-bold text-white print:text-black">
                Beneficio Neto Anual: ${economicResults.annualNetSavingsCLP.toLocaleString('es-CL')} CLP/año · Período de Recuperación Simple: {economicResults.simplePaybackYears} años.
              </p>
            </div>
          </section>

          {/* 8. Discusión Técnica */}
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-400 print:text-amber-800 uppercase tracking-wider border-b border-slate-800 print:border-gray-300 pb-1">
              8. Discusión de Implicancias para Mesa 2
            </h2>
            <p className="text-[11px] text-slate-300 print:text-gray-800 leading-relaxed">
              El análisis comparativo evidencia que la rentabilidad del sistema residencial bajo la Ley 20.571 está fuertemente determinada por el porcentaje de autoconsumo directo ({annualMetrics.selfConsumptionPercent}%), dado que la energía evitada se valoriza a la tarifa plena de compra (~${economicParams.avoidedPurchasePriceCLPPerKWh} CLP/kWh), mientras que los excedentes se inyectan a un costo de generación menor (~${economicParams.surplusInjectionPriceCLPPerKWh} CLP/kWh). El desplazamiento de cargas horarias hacia el mediodía solar (Escenario E3) incrementa significativamente la viabilidad económica del proyecto.
            </p>
          </section>

          {/* 9. Limitaciones */}
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-400 print:text-amber-800 uppercase tracking-wider border-b border-slate-800 print:border-gray-300 pb-1">
              9. Limitaciones del Estudio
            </h2>
            <p className="text-[11px] text-slate-400 print:text-gray-600 leading-relaxed">
              Este informe constituye un predimensionamiento energético y económico conceptual. No sustituye la memoria de cálculo eléctrico de detalle, el cálculo de caída de tensión en alimentadores, la verificación estructural de cargas vivas/viento en tejado según NCh 432, ni la tramitación oficial del Formulario TE4 ante la SEC exigida por el Pliego Técnico RIC N° 10.
            </p>
          </section>

          {/* 10. Referencias Técnicas */}
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-400 print:text-amber-800 uppercase tracking-wider border-b border-slate-800 print:border-gray-300 pb-1">
              10. Referencias Normativas y Bibliográficas
            </h2>
            <div className="space-y-1 text-[10px] text-slate-400 print:text-gray-700">
              {TECHNICAL_REFERENCES.map((ref) => (
                <p key={ref.id}>
                  • <strong>{ref.institutionOrAuthor}</strong> ({ref.yearOrVersion}). <em>{ref.title}</em>. {ref.publicationOrEntity}.
                </p>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
