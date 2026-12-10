/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Modal de Auditoría Técnica y Trazabilidad de Generación Fotovoltaica (8.760 horas)
 * Permite exportar CSV horario real, tabla mensual y un informe técnico reproducible para tesis.
 */

import React from 'react';
import { X, Download, FileSpreadsheet, FileText, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  AnnualSimulationMetrics,
  GeoLocation,
  HourlyEnergyPoint,
  MonthlySimulationSummary,
  RoofAndPVConfig,
  SolarResourceMeta,
} from '../engine/types';
import { MONTH_NAMES } from '../engine/consumptionProfiles';

interface AuditTraceabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  location: GeoLocation;
  roofConfig: RoofAndPVConfig;
  solarMeta: SolarResourceMeta;
  annualMetrics: AnnualSimulationMetrics;
  monthlySummaries: MonthlySimulationSummary[];
  hourlyPoints: HourlyEnergyPoint[];
  activeRegionName: string;
  activeRegionAnnualGHI: number;
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const AuditTraceabilityModal: React.FC<AuditTraceabilityModalProps> = ({
  isOpen,
  onClose,
  location,
  roofConfig,
  solarMeta,
  annualMetrics,
  monthlySummaries,
  hourlyPoints,
  activeRegionName,
  activeRegionAnnualGHI,
}) => {
  if (!isOpen) return null;

  const bosLossRatio = (roofConfig.systemLossPercent || 14) / 100;
  const shadingLossRatio = (roofConfig.shadingLossPercent || 0) / 100;
  const combinedDerateFactor = (1 - bosLossRatio) * (1 - shadingLossRatio);

  // Suma exacta de las 8760 horas vs suma de los 12 meses redondeados
  const exactHourlyAnnualSum = hourlyPoints.reduce((acc, p) => acc + p.generationKWh, 0);
  const roundedMonthlySum = monthlySummaries.reduce((acc, m) => acc + m.generationKWh, 0);

  // Día representativo: 15 de Enero (monthIndex = 0, dayOfMonth = 15)
  const repDayHours = hourlyPoints.filter(p => p.monthIndex === 0 && p.dayOfMonth === 15);
  // Ejemplo numérico de una hora: 15 de Enero a las 13:00 h
  const sampleHour = repDayHours.find(p => p.hourOfDay === 13) || repDayHours[12] || hourlyPoints[0];

  // URL de consulta PVGIS construida con los parámetros actuales
  const aspectSentToPVGIS = roofConfig.azimuthDegrees === 0 ? 0 : roofConfig.azimuthDegrees;
  const pvgisUrl = `https://re.jrc.ec.europa.eu/api/v5_2/PVcalc?lat=${location.latitude.toFixed(4)}&lon=${location.longitude.toFixed(4)}&peakpower=${annualMetrics.installedCapacityKWp.toFixed(2)}&loss=${roofConfig.systemLossPercent.toFixed(1)}&angle=${roofConfig.tiltDegrees.toFixed(1)}&aspect=${aspectSentToPVGIS.toFixed(1)}&outputformat=json`;

  // Advertencias técnicas detectadas automáticamente
  const auditWarnings: string[] = [
    'Desacople PVGIS vs. motor 8.760 h: La consulta al endpoint /api/pvgis (PVcalc) actualiza los metadatos declarados en pantalla, pero App.tsx no pasa la serie horaria de PVGIS a runSolarSimulation(). El cálculo efectivo de 8.760 horas utiliza el modelo físico interno con la matriz regional sintética GHI (' +
      activeRegionName +
      ', ' +
      activeRegionAnnualGHI +
      ' kWh/m²/año) y temperaturas medias mensuales fijas de Chile Central.',
    'Convención de azimut en Hemisferio Sur: En solarCalculations.ts, la ecuación de Duffie & Beckman recibe gamma = 0° para Norte, pero dicha fórmula usa la convención estándar gamma = 0° hacia el Sur (y 180° hacia el Norte). Del mismo modo, la consulta a PVGIS envía aspect=0 (Sur en PVGIS v5.2) cuando la interfaz indica 0° (Norte).',
    'Posible solapamiento de pérdidas térmicas: El motor interno aplica explícitamente tempDerate = 1 - 0,0035·(Tcell - 25) y además multiplica por el factor BOS global de ' +
      roofConfig.systemLossPercent +
      '% (que en referencias estándar suele incluir pérdidas térmicas medias).',
  ];

  if (Math.abs(roundedMonthlySum - annualMetrics.annualGenerationKWh) > 0.05) {
    auditWarnings.push(
      `Diferencia de redondeo mensual: La suma de los 12 meses redondeados a 1 decimal (${roundedMonthlySum.toFixed(1)} kWh) difiere en ${(roundedMonthlySum - annualMetrics.annualGenerationKWh).toFixed(1)} kWh respecto a la suma horaria exacta (${annualMetrics.annualGenerationKWh.toFixed(1)} kWh).`
    );
  }

  // Exportar CSV con las 8.760 horas reales utilizadas por el motor
  const handleDownloadHourlyCSV = () => {
    const header = [
      'Hora_Ano',
      'Fecha_Hora_Simulada',
      'Mes',
      'Dia',
      'Hora',
      'Irradiancia_POA_Wm2',
      'Temp_Ambiente_C',
      'Temp_Celda_C',
      'Factor_Termico',
      'Factor_Perdidas_BOS_Sombra',
      'Potencia_FV_W',
      'Energia_Generada_kWh',
    ].join(',');

    const rows = hourlyPoints.map(p => {
      const mm = String(p.monthIndex + 1).padStart(2, '0');
      const dd = String(p.dayOfMonth).padStart(2, '0');
      const hh = String(p.hourOfDay).padStart(2, '0');
      const dateLabel = `TMY-${mm}-${dd} ${hh}:00`;
      return [
        p.hourOfYear + 1,
        dateLabel,
        MONTH_NAMES[p.monthIndex],
        p.dayOfMonth,
        `${hh}:00`,
        (p.poaIrradianceWPerM2 ?? 0).toFixed(2),
        (p.ambientTempC ?? 0).toFixed(1),
        (p.cellTempC ?? 0).toFixed(2),
        (p.tempDerateFactor ?? 1).toFixed(4),
        (p.combinedDerateFactor ?? combinedDerateFactor).toFixed(4),
        (p.powerW ?? p.generationKWh * 1000).toFixed(2),
        p.generationKWh.toFixed(4),
      ].join(',');
    });

    const csv = [header, ...rows].join('\n');
    downloadBlob(
      csv,
      `auditoria_horaria_8760h_${location.comuna.toLowerCase().replace(/\s+/g, '_')}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  // Exportar CSV de los 12 meses + fila total anual
  const handleDownloadMonthlyCSV = () => {
    const header = 'Mes,Dias,Generacion_FV_kWh,Consumo_kWh,Autoconsumo_kWh,Excedentes_kWh';
    const rows = monthlySummaries.map(m =>
      [m.monthName, m.daysInMonth, m.generationKWh.toFixed(1), m.consumptionKWh.toFixed(1), m.selfConsumptionKWh.toFixed(1), m.surplusKWh.toFixed(1)].join(',')
    );
    rows.push(
      `TOTAL ANUAL (Suma horaria exacta),365,${annualMetrics.annualGenerationKWh.toFixed(1)},${annualMetrics.annualConsumptionKWh.toFixed(1)},${annualMetrics.annualSelfConsumptionKWh.toFixed(1)},${annualMetrics.annualSurplusKWh.toFixed(1)}`
    );
    downloadBlob(
      [header, ...rows].join('\n'),
      `generacion_mensual_12m_${location.comuna.toLowerCase().replace(/\s+/g, '_')}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  // Exportar Informe Técnico completo en formato texto plano
  const handleDownloadTraceabilityReport = () => {
    const lines: string[] = [
      '========================================================================',
      'INFORME TÉCNICO DE AUDITORÍA Y TRAZABILIDAD DE GENERACIÓN FOTOVOLTAICA',
      '========================================================================',
      `Fecha de generación del informe: ${new Date().toISOString()}`,
      '',
      '1. DATOS DE ENTRADA DEL PROYECTO',
      `   - Ubicación: ${location.comuna}, ${location.region}`,
      `   - Coordenadas: Latitud ${location.latitude}°, Longitud ${location.longitude}°`,
      `   - Paneles: ${roofConfig.selectedPanelCount} x ${roofConfig.panelNominalPowerW} Wp = ${annualMetrics.installedCapacityKWp} kWp`,
      `   - Inclinación (beta): ${roofConfig.tiltDegrees}°`,
      `   - Orientación interfaz (acimut): ${roofConfig.azimuthDegrees}° (0° = Norte en interfaz)`,
      `   - Pérdidas BOS declaradas: ${roofConfig.systemLossPercent}%`,
      `   - Pérdidas por sombra: ${roofConfig.shadingLossPercent}%`,
      '',
      '2. FUENTE METEOROLÓGICA Y VERIFICACIÓN PVGIS',
      `   - Fuente declarada en interfaz: ${solarMeta.source} (v${solarMeta.apiVersion}, ${solarMeta.database})`,
      `   - URL de consulta PVGIS: ${pvgisUrl}`,
      `   - Fuente EFECTIVA usada en el cálculo horario (8.760 h): Modelo físico interno con matriz GHI regional (${activeRegionName}, ${activeRegionAnnualGHI} kWh/m²/año) y vector de temperatura ambiente mensual de Chile Central.`,
      '',
      '3. PARÁMETROS Y COEFICIENTES APLICADOS EN EL MOTOR HORARIO',
      `   - Fracción difusa horizontal fija: 0.22`,
      `   - Albedo del suelo/techo: 0.20`,
      `   - NOCT: 45 °C`,
      `   - Coeficiente térmico de potencia (gamma): -0.35 %/°C (cota mínima factor térmico: 0.70)`,
      `   - Factor combinado de pérdidas BOS + sombra: (1 - ${bosLossRatio.toFixed(2)}) * (1 - ${shadingLossRatio.toFixed(2)}) = ${combinedDerateFactor.toFixed(4)}`,
      '',
      '4. ECUACIONES MATEMÁTICAS IMPLEMENTADAS (src/engine/solarCalculations.ts)',
      '   - POA = GHI*(1-0.22)*Rb + GHI*0.22*(1+cos(beta))/2 + GHI*0.20*(1-cos(beta))/2',
      '   - Tcell = Tamb + ((45 - 20) / 800) * POA',
      '   - tempDerate = max(0.70, 1 - 0.0035 * (Tcell - 25))',
      '   - P_kW = P_stc_kWp * (POA / 1000) * tempDerate * combinedDerateFactor',
      '   - E_h (kWh) = P_kW * 1 hora',
      '',
      '5. EJEMPLO NUMÉRICO DE UNA HORA CALCULADA (15 de Enero, 13:00 h)',
      `   - Irradiancia POA: ${(sampleHour?.poaIrradianceWPerM2 ?? 0).toFixed(2)} W/m²`,
      `   - Temperatura ambiente (Tamb): ${(sampleHour?.ambientTempC ?? 0).toFixed(1)} °C`,
      `   - Temperatura de celda (Tcell): ${(sampleHour?.cellTempC ?? 0).toFixed(2)} °C`,
      `   - Factor térmico (tempDerate): ${(sampleHour?.tempDerateFactor ?? 1).toFixed(4)}`,
      `   - Factor pérdidas BOS+Sombra: ${combinedDerateFactor.toFixed(4)}`,
      `   - Potencia calculada: ${(sampleHour?.powerW ?? 0).toFixed(2)} W`,
      `   - Energía generada en el intervalo: ${(sampleHour?.generationKWh ?? 0).toFixed(4)} kWh`,
      '',
      '6. GENERACIÓN DE LAS 24 HORAS DE UN DÍA REPRESENTATIVO (15 de Enero)',
      ...repDayHours.map(
        h =>
          `   ${String(h.hourOfDay).padStart(2, '0')}:00 | POA: ${(h.poaIrradianceWPerM2 ?? 0).toFixed(1).padStart(6)} W/m² | Tcell: ${(h.cellTempC ?? 0).toFixed(1).padStart(5)} °C | P: ${(h.powerW ?? 0).toFixed(1).padStart(7)} W | E: ${h.generationKWh.toFixed(4)} kWh`
      ),
      '',
      '7. GENERACIÓN DE LOS 12 MESES',
      ...monthlySummaries.map(
        m => `   - ${m.monthName.padEnd(11)}: ${m.generationKWh.toFixed(1).padStart(7)} kWh (${m.daysInMonth} días)`
      ),
      '',
      '8. GENERACIÓN FOTOVOLTAICA ANUAL',
      `   - Suma horaria exacta (8.760 h): ${exactHourlyAnnualSum.toFixed(2)} kWh/año`,
      `   - Indicador anual plataforma (1 decimal): ${annualMetrics.annualGenerationKWh.toFixed(1)} kWh/año`,
      `   - Suma de los 12 meses redondeados: ${roundedMonthlySum.toFixed(1)} kWh/año`,
      '',
      '9. COMPARACIÓN CON REFERENCIA AUDITADA (3.874,1 kWh/año)',
      `   - Valor plataforma actual: ${annualMetrics.annualGenerationKWh.toFixed(1)} kWh/año`,
      `   - Diferencia respecto a 3.874,1 kWh/año: ${(annualMetrics.annualGenerationKWh - 3874.1).toFixed(1)} kWh/año`,
      '',
      '10. ADVERTENCIAS E INCONSISTENCIAS DETECTADAS',
      ...auditWarnings.map((w, i) => `   [${i + 1}] ${w}`),
    ];

    downloadBlob(
      lines.join('\n'),
      `informe_trazabilidad_fv_${location.comuna.toLowerCase().replace(/\s+/g, '_')}.txt`,
      'text/plain;charset=utf-8;'
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Encabezado */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <FileText className="w-5 h-5 text-amber-400" />
              <span>Auditoría Técnica y Trazabilidad de Generación Fotovoltaica</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Verificación matemática reproducible de las 8.760 horas reales del motor de cálculo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barra de acciones de exportación */}
        <div className="px-6 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadHourlyCSV}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold flex items-center space-x-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar CSV Horario (8.760 h)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMonthlyCSV}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40 rounded-lg text-xs font-semibold flex items-center space-x-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exportar CSV Mensual (12 meses)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadTraceabilityReport}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-blue-300 border border-blue-500/40 rounded-lg text-xs font-semibold flex items-center space-x-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Descargar Informe de Trazabilidad (.txt)</span>
          </button>
        </div>

        {/* Contenido scrollable */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-300">
          {/* 1. Datos de entrada y 2. Fuente */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-1.5">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">1. Datos de Entrada</h4>
              <p>Ubicación: <strong className="text-white">{location.comuna}, {location.region}</strong></p>
              <p>Coordenadas: <strong className="text-white">{location.latitude}°, {location.longitude}°</strong></p>
              <p>Sistema: <strong className="text-white">{roofConfig.selectedPanelCount} × {roofConfig.panelNominalPowerW} Wp = {annualMetrics.installedCapacityKWp} kWp</strong></p>
              <p>Geometría: <strong className="text-white">Inclinación {roofConfig.tiltDegrees}° | Azimut interfaz {roofConfig.azimuthDegrees}°</strong></p>
              <p>Pérdidas: <strong className="text-white">BOS {roofConfig.systemLossPercent}% | Sombra {roofConfig.shadingLossPercent}%</strong> (Factor: {combinedDerateFactor.toFixed(4)})</p>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-1.5">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">2. Fuente Meteorológica y PVGIS</h4>
              <p>Declarada en interfaz: <strong className="text-white">{solarMeta.source} ({solarMeta.database})</strong></p>
              <p>Efectiva en motor 8.760 h: <strong className="text-amber-300">Modelo físico interno ({activeRegionName}, {activeRegionAnnualGHI} kWh/m²/año)</strong></p>
              <p className="text-[11px] text-slate-400 break-all">URL PVGIS: {pvgisUrl}</p>
            </div>
          </div>

          {/* 5. Ejemplo numérico de una hora */}
          {sampleHour && (
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                5. Ejemplo Numérico Real de una Hora (15 de Enero, 13:00 h)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                  <span className="text-[10px] text-slate-400 block">Irradiancia POA</span>
                  <strong className="text-sm text-white">{(sampleHour.poaIrradianceWPerM2 ?? 0).toFixed(2)} W/m²</strong>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                  <span className="text-[10px] text-slate-400 block">Tamb / Tcelda</span>
                  <strong className="text-sm text-white">{(sampleHour.ambientTempC ?? 0).toFixed(1)}°C / {(sampleHour.cellTempC ?? 0).toFixed(2)}°C</strong>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                  <span className="text-[10px] text-slate-400 block">Factor Térmico</span>
                  <strong className="text-sm text-emerald-300">{(sampleHour.tempDerateFactor ?? 1).toFixed(4)}</strong>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-2">
                  <span className="text-[10px] text-slate-400 block">Potencia / Energía</span>
                  <strong className="text-sm text-amber-300">{(sampleHour.powerW ?? 0).toFixed(1)} W ({sampleHour.generationKWh.toFixed(4)} kWh)</strong>
                </div>
              </div>
            </div>
          )}

          {/* 7. Tabla de Generación Mensual (12 meses + Suma Anual) */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                7 y 8. Tabla de Generación Fotovoltaica Mensual (12 Meses) y Suma Anual
              </h4>
              <span className="text-[11px] text-emerald-400 flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Exacta 8.760 h: {exactHourlyAnnualSum.toFixed(2)} kWh/año</span>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                    <th className="py-1.5 px-2">Mes</th>
                    <th className="py-1.5 px-2 text-right">Días</th>
                    <th className="py-1.5 px-2 text-right">Generación FV (kWh)</th>
                    <th className="py-1.5 px-2 text-right">Consumo (kWh)</th>
                    <th className="py-1.5 px-2 text-right">Autoconsumo (kWh)</th>
                    <th className="py-1.5 px-2 text-right">Excedentes (kWh)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {monthlySummaries.map(m => (
                    <tr key={m.monthIndex} className="hover:bg-slate-900/50">
                      <td className="py-1.5 px-2 font-medium text-slate-200">{m.monthName}</td>
                      <td className="py-1.5 px-2 text-right text-slate-400">{m.daysInMonth}</td>
                      <td className="py-1.5 px-2 text-right font-semibold text-amber-300">{m.generationKWh.toFixed(1)}</td>
                      <td className="py-1.5 px-2 text-right">{m.consumptionKWh.toFixed(1)}</td>
                      <td className="py-1.5 px-2 text-right text-emerald-400">{m.selfConsumptionKWh.toFixed(1)}</td>
                      <td className="py-1.5 px-2 text-right text-blue-300">{m.surplusKWh.toFixed(1)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-900 font-bold text-white border-t-2 border-slate-700">
                    <td className="py-2 px-2">SUMA ANUAL (8.760 h exactas)</td>
                    <td className="py-2 px-2 text-right">365</td>
                    <td className="py-2 px-2 text-right text-amber-400">{annualMetrics.annualGenerationKWh.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right">{annualMetrics.annualConsumptionKWh.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right text-emerald-400">{annualMetrics.annualSelfConsumptionKWh.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right text-blue-400">{annualMetrics.annualSurplusKWh.toFixed(1)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 10. Advertencias técnicas */}
          <div className="bg-amber-950/30 border border-amber-800/70 rounded-xl p-4 space-y-2">
            <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center space-x-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>10. Hallazgos y Advertencias Técnicas de la Auditoría</span>
            </h4>
            <ul className="list-disc list-inside space-y-1.5 text-amber-100/90">
              {auditWarnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
