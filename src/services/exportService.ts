/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Servicio de exportaciones académicas para tesis de pregrado (CSV, JSON, ZIP, HTML/PDF)
 */

import JSZip from 'jszip';
import {
  HourlyEnergyPoint,
  MonthlySimulationSummary,
  ScenarioDefinition,
  AnnualSimulationMetrics,
  EconomicResults,
  SolarResourceMeta,
  RoofAndPVConfig,
  GeoLocation,
  EconomicParameters,
} from '../engine/types';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 1. Exporta tabla comparativa de escenarios a CSV
 */
export function exportScenariosCSV(scenarios: ScenarioDefinition[]): void {
  const headers = [
    'ID',
    'Escenario',
    'Viabilidad',
    'Motivo Inviabilidad',
    'Variable Modificada',
    'N° Paneles',
    'Potencia kWp',
    'Perfil Consumo',
    'Inclinacion Grados',
    'Acimut Grados',
    'Generacion Anual kWh',
    'Consumo Anual kWh',
    'Autoconsumo Anual kWh',
    'Excedentes Anuales kWh',
    'Compra Red kWh',
    'Autosuficiencia %',
    'Autoconsumo %',
    'Ahorro Neto Anual CLP',
    'Delta Generacion vs E0 kWh',
    'Delta Autosuficiencia vs E0 %',
    'Delta Ahorro vs E0 CLP',
  ];

  const rows = scenarios.map(sc => [
    sc.id,
    `"${sc.name.replace(/"/g, '""')}"`,
    sc.isViable ? 'Viable' : 'No Viable',
    `"${(sc.inviabilityReason || '').replace(/"/g, '""')}"`,
    `"${sc.modifiedVariable.replace(/"/g, '""')}"`,
    sc.panelCount,
    sc.capacityKWp.toFixed(2),
    sc.profileType,
    sc.tilt,
    sc.azimuth,
    sc.annualGenerationKWh.toFixed(1),
    sc.annualConsumptionKWh.toFixed(1),
    sc.annualSelfConsumptionKWh.toFixed(1),
    sc.annualSurplusKWh.toFixed(1),
    sc.annualGridImportKWh.toFixed(1),
    sc.selfSufficiencyPercent.toFixed(1),
    sc.selfConsumptionPercent.toFixed(1),
    sc.annualNetSavingsCLP !== null ? sc.annualNetSavingsCLP : 'Incompleto',
    sc.deltaGenerationVsE0KWh.toFixed(1),
    sc.deltaSelfSufficiencyVsE0Percent.toFixed(1),
    sc.deltaSavingsVsE0CLP !== null ? sc.deltaSavingsVsE0CLP : 'N/A',
  ]);

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, 'escenarios_fotovoltaicos_mesa2.csv');
}

/**
 * 2. Exporta resultados mensuales a CSV
 */
export function exportMonthlyCSV(monthly: MonthlySimulationSummary[]): void {
  const headers = [
    'Mes',
    'Dias',
    'Consumo kWh',
    'Generacion FV kWh',
    'Autoconsumo kWh',
    'Excedentes Inyectados kWh',
    'Compra a la Red kWh',
    'Autosuficiencia %',
    'Autoconsumo %',
  ];

  const rows = monthly.map(m => [
    m.monthName,
    m.daysInMonth,
    m.consumptionKWh.toFixed(1),
    m.generationKWh.toFixed(1),
    m.selfConsumptionKWh.toFixed(1),
    m.surplusKWh.toFixed(1),
    m.gridImportKWh.toFixed(1),
    m.selfSufficiencyPercent.toFixed(1),
    m.selfConsumptionPercent.toFixed(1),
  ]);

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, 'resultados_mensuales_fotovoltaicos.csv');
}

/**
 * 3. Exporta la serie temporal de 8760 horas a CSV
 */
export function exportHourlySeriesCSV(hourly: HourlyEnergyPoint[]): void {
  const headers = [
    'Hora_del_Ano',
    'Mes',
    'Dia',
    'Hora',
    'Generacion_FV_kWh',
    'Consumo_kWh',
    'Autoconsumo_kWh',
    'Excedentes_Inyectados_kWh',
    'Compra_Red_kWh',
  ];

  const rows = hourly.map(h => [
    h.hourOfYear,
    h.monthIndex + 1,
    h.dayOfMonth,
    h.hourOfDay,
    h.generationKWh.toFixed(4),
    h.consumptionKWh.toFixed(4),
    h.selfConsumptionKWh.toFixed(4),
    h.surplusKWh.toFixed(4),
    h.gridImportKWh.toFixed(4),
  ]);

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, 'serie_horaria_8760_simulacion.csv');
}

/**
 * 4. Exporta la configuración completa y metadatos a JSON
 */
export function exportConfigJSON(payload: {
  location: GeoLocation;
  roofConfig: RoofAndPVConfig;
  economicParams: EconomicParameters;
  solarMeta: SolarResourceMeta;
  annualMetrics: AnnualSimulationMetrics;
  economicResults: EconomicResults;
}): void {
  const jsonContent = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  downloadBlob(blob, 'configuracion_simulacion_fotovoltaica.json');
}

/**
 * 5. Genera y descarga el paquete ZIP completo con todos los datos y respaldos
 */
export async function exportCompleteZipBundle(params: {
  scenarios: ScenarioDefinition[];
  monthly: MonthlySimulationSummary[];
  hourly: HourlyEnergyPoint[];
  location: GeoLocation;
  roofConfig: RoofAndPVConfig;
  economicParams: EconomicParameters;
  solarMeta: SolarResourceMeta;
  annualMetrics: AnnualSimulationMetrics;
  economicResults: EconomicResults;
}): Promise<void> {
  const zip = new JSZip();

  // Readme explicativo para reproducibilidad
  const readmeText = `PLATAFORMA PARA EL DIMENSIONAMIENTO Y EVALUACION DE SISTEMAS FOTOVOLTAICOS RESIDENCIALES EN CHILE
Tesis de Ingenieria Electrica - Mesa 2
Fecha de generacion: ${new Date().toISOString()}

CONTENIDO DEL PAQUETE:
1. escenarios_mesa2.csv: Comparativa completa de escenarios E0, E1, E2, E3 y deltas.
2. balance_mensual.csv: Balances mensuales de generacion, autoconsumo, inyeccion y compra.
3. serie_horaria_8760.csv: Datos horarios continuos para analisis de despacho y coincidencia de carga.
4. configuracion_simulacion.json: Parametros de entrada, ubicacion, equipos, supuestos economicos y metadatos solares.
5. metadatos_recurso_solar.json: Registro de la fuente meteorologica (PVGIS / Explorador Solar) y coordenadas.

REPRODUCIBILIDAD:
Los calculos incorporan las identidades de conservacion energetica:
Generacion = Autoconsumo + Excedentes
Consumo = Autoconsumo + Compra a la Red
Marco regulatorio: Ley 20.571 / 21.118 (Net Billing Chile), Pliego SEC RIC N°10.
`;

  zip.file('LEAME_REPRODUCIBILIDAD.txt', readmeText);

  // Escenarios CSV
  const scHeaders = ['ID;Escenario;Viabilidad;Potencia_kWp;Generacion_kWh;Autoconsumo_%;Autosuficiencia_%;Ahorro_CLP'];
  const scRows = params.scenarios.map(
    s => `${s.id};"${s.name}";${s.isViable ? 'Viable' : 'No Viable'};${s.capacityKWp};${s.annualGenerationKWh};${s.selfConsumptionPercent};${s.selfSufficiencyPercent};${s.annualNetSavingsCLP || 'N/A'}`
  );
  zip.file('escenarios_mesa2.csv', '\uFEFF' + [scHeaders, ...scRows].join('\r\n'));

  // Mensual CSV
  const mHeaders = ['Mes;Dias;Consumo_kWh;Generacion_kWh;Autoconsumo_kWh;Excedentes_kWh;Compra_kWh;Autosuficiencia_%'];
  const mRows = params.monthly.map(
    m => `${m.monthName};${m.daysInMonth};${m.consumptionKWh};${m.generationKWh};${m.selfConsumptionKWh};${m.surplusKWh};${m.gridImportKWh};${m.selfSufficiencyPercent}`
  );
  zip.file('balance_mensual.csv', '\uFEFF' + [mHeaders, ...mRows].join('\r\n'));

  // Serie horaria CSV (muestra comprimida completa)
  const hHeaders = ['Hora_Ano;Mes;Dia;Hora;Generacion_kWh;Consumo_kWh;Autoconsumo_kWh;Excedentes_kWh;Compra_kWh'];
  const hRows = params.hourly.map(
    h => `${h.hourOfYear};${h.monthIndex + 1};${h.dayOfMonth};${h.hourOfDay};${h.generationKWh.toFixed(3)};${h.consumptionKWh.toFixed(3)};${h.selfConsumptionKWh.toFixed(3)};${h.surplusKWh.toFixed(3)};${h.gridImportKWh.toFixed(3)}`
  );
  zip.file('serie_horaria_8760.csv', '\uFEFF' + [hHeaders, ...hRows].join('\r\n'));

  // JSONs
  zip.file(
    'configuracion_simulacion.json',
    JSON.stringify(
      {
        ubicacion: params.location,
        techo_y_sistema: params.roofConfig,
        parametros_economicos: params.economicParams,
        metricas_anuales_base: params.annualMetrics,
        evaluacion_economica: params.economicResults,
      },
      null,
      2
    )
  );

  zip.file('metadatos_recurso_solar.json', JSON.stringify(params.solarMeta, null, 2));

  const content = await zip.generateAsync({ type: 'blob' });
  downloadBlob(content, 'simulacion_fotovoltaica_completa_chile.zip');
}
