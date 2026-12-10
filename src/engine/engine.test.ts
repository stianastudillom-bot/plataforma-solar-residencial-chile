/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Pruebas unitarias para el motor de cálculo y simulación energética
 * Ejecución con tsx --test src/engine/engine.test.ts
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { CHILE_REGIONS } from '../data/chileRegions';
import {
  generateHourlyConsumptionSeries,
  estimate12MonthsFromSingleBill,
  mapExtractedHistoryTo13Months,
  calculateAnnualConsumptionKWh,
} from './consumptionProfiles';
import {
  runSolarSimulation,
  normalizeAzimuthForChile,
} from './solarCalculations';
import { calculateEconomicEvaluation } from './economicEvaluation';
import { generateMesa2Scenarios } from './scenarios';
import { RoofAndPVConfig, EconomicParameters, MonthlyConsumptionRecord } from './types';

test('normalización de acimut chileno respeta convención y orientación norte', () => {
  assert.equal(normalizeAzimuthForChile(0), 0); // Norte
  assert.equal(normalizeAzimuthForChile(90), 90); // Este
  assert.equal(normalizeAzimuthForChile(180), 180); // Sur
  assert.equal(normalizeAzimuthForChile(270), -90); // Oeste
  assert.equal(normalizeAzimuthForChile(360), 0);
});

test('perfil horario conserva exactamente la suma mensual de la boleta para los 12 meses', () => {
  const sampleMonthly: MonthlyConsumptionRecord[] = [
    { monthIndex: 0, monthName: 'Enero', consumptionKWh: 220, origin: 'extraido_ia' },
    { monthIndex: 1, monthName: 'Febrero', consumptionKWh: 210, origin: 'extraido_ia' },
    { monthIndex: 2, monthName: 'Marzo', consumptionKWh: 230, origin: 'extraido_ia' },
    { monthIndex: 3, monthName: 'Abril', consumptionKWh: 260, origin: 'extraido_ia' },
    { monthIndex: 4, monthName: 'Mayo', consumptionKWh: 310, origin: 'extraido_ia' },
    { monthIndex: 5, monthName: 'Junio', consumptionKWh: 350, origin: 'extraido_ia' },
    { monthIndex: 6, monthName: 'Julio', consumptionKWh: 340, origin: 'extraido_ia' },
    { monthIndex: 7, monthName: 'Agosto', consumptionKWh: 300, origin: 'extraido_ia' },
    { monthIndex: 8, monthName: 'Septiembre', consumptionKWh: 270, origin: 'extraido_ia' },
    { monthIndex: 9, monthName: 'Octubre', consumptionKWh: 250, origin: 'extraido_ia' },
    { monthIndex: 10, monthName: 'Noviembre', consumptionKWh: 230, origin: 'extraido_ia' },
    { monthIndex: 11, monthName: 'Diciembre', consumptionKWh: 220, origin: 'extraido_ia' },
  ];

  const series = generateHourlyConsumptionSeries(sampleMonthly, 'vespertino');
  assert.equal(series.length, 8760);

  // Verificamos suma mensual
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let ptr = 0;
  for (let m = 0; m < 12; m++) {
    const hours = days[m] * 24;
    let mSum = 0;
    for (let h = 0; h < hours; h++) {
      mSum += series[ptr + h];
    }
    assert.ok(
      Math.abs(mSum - sampleMonthly[m].consumptionKWh) < 1e-4,
      `Mes ${m} no coincide: obtenido ${mSum}, esperado ${sampleMonthly[m].consumptionKWh}`
    );
    ptr += hours;
  }
});

test('estimación anual desde 1 boleta genera 12 meses con estacionalidad chilena válida', () => {
  const records = estimate12MonthsFromSingleBill(280, 31, 2); // 280 kWh en Marzo
  assert.equal(records.length, 12);
  // Mes 2 (Marzo) debe tener procedencia extraido_ia
  assert.equal(records[2].origin, 'extraido_ia');
  // Otros meses deben ser estimados
  assert.equal(records[5].origin, 'estimado');
  // En Chile, Junio (invierno) debe tener mayor consumo estimado que Enero (verano)
  assert.ok(records[5].consumptionKWh > records[0].consumptionKWh);
});

test('motor solar cumple rigurosamente los balances de conservación energética hora a hora', () => {
  const rm = CHILE_REGIONS[6]; // Santiago RM
  const sampleMonthly: MonthlyConsumptionRecord[] = Array.from({ length: 12 }, (_, i) => ({
    monthIndex: i,
    monthName: `Mes ${i}`,
    consumptionKWh: 250,
    origin: 'ingresado_manual',
  }));

  const hourlyCons = generateHourlyConsumptionSeries(sampleMonthly, 'vespertino');

  const roofConfig: RoofAndPVConfig = {
    usefulRoofAreaM2: 35,
    tiltDegrees: 30,
    azimuthDegrees: 0, // Norte
    shadingLossPercent: 2,
    panelNominalPowerW: 440,
    panelSurfaceAreaM2: 2.1,
    systemLossPercent: 14,
    selectedPanelCount: 8,
  };

  const sim = runSolarSimulation({
    latitude: rm.latitude,
    longitude: rm.longitude,
    roofConfig,
    hourlyConsumption8760: hourlyCons,
    monthlyHourlyGHI_W_m2: rm.typicalHourlyGHI_W_m2,
  });

  // Verificaciones técnicas
  assert.equal(sim.verification.timeIntegrityHoursCount, 8760);
  assert.equal(sim.verification.generationBalanceOk, true);
  assert.equal(sim.verification.consumptionBalanceOk, true);
  assert.equal(sim.verification.nonNegativeValuesOk, true);
  assert.equal(sim.verification.surfaceAreaOk, true);

  // Verificación directa en el primer mes y acumulado
  assert.ok(sim.annualMetrics.annualGenerationKWh > 2000, 'Generación debe ser positiva y realista');
  assert.ok(sim.annualMetrics.annualSelfConsumptionKWh > 0);
  assert.ok(sim.annualMetrics.selfSufficiencyPercent > 0 && sim.annualMetrics.selfSufficiencyPercent <= 100);
  assert.ok(sim.annualMetrics.selfConsumptionPercent > 0 && sim.annualMetrics.selfConsumptionPercent <= 100);

  // Identidad de suma
  const genSum = sim.annualMetrics.annualSelfConsumptionKWh + sim.annualMetrics.annualSurplusKWh;
  assert.ok(Math.abs(genSum - sim.annualMetrics.annualGenerationKWh) < 0.2);

  const consSum = sim.annualMetrics.annualSelfConsumptionKWh + sim.annualMetrics.annualGridImportKWh;
  assert.ok(Math.abs(consSum - sim.annualMetrics.annualConsumptionKWh) < 0.2);
});

test('evaluación económica maneja casos incompletos y calcula Payback bajo Net Billing', () => {
  const metrics = {
    installedCapacityKWp: 3.52,
    panelCount: 8,
    requiredRoofAreaM2: 16.8,
    maxPanelsFit: 16,
    recommendedPanelsTarget: 8,
    annualConsumptionKWh: 3000,
    annualGenerationKWh: 4800,
    annualSelfConsumptionKWh: 1800,
    annualSurplusKWh: 3000,
    annualGridImportKWh: 1200,
    selfSufficiencyPercent: 60,
    selfConsumptionPercent: 37.5,
    specificYieldKWhPerKWp: 1363,
    performanceRatioPR: 84.3,
  };

  // Caso 1: Falta tarifa -> incompleto
  const econIncomplete = calculateEconomicEvaluation(metrics, {
    avoidedPurchasePriceCLPPerKWh: 0,
    surplusInjectionPriceCLPPerKWh: 0,
    initialCapexCLP: 3500000,
    annualOpexCLP: 30000,
    hasTariffData: false,
    hasCapexData: true,
    tariffSourceNote: '',
  });
  assert.equal(econIncomplete.isComplete, false);
  assert.equal(econIncomplete.paybackStatus, 'incompleto');

  // Caso 2: Completo con datos reales chilenos
  const econComplete = calculateEconomicEvaluation(metrics, {
    avoidedPurchasePriceCLPPerKWh: 200, // CLP/kWh
    surplusInjectionPriceCLPPerKWh: 110, // CLP/kWh
    initialCapexCLP: 3500000,
    annualOpexCLP: 35000,
    hasTariffData: true,
    hasCapexData: true,
    tariffSourceNote: 'CNE 2026',
  });

  assert.equal(econComplete.isComplete, true);
  assert.equal(econComplete.paybackStatus, 'recuperable');
  // Ahorro compra evitada: 1800 * 200 = 360,000 CLP
  assert.equal(econComplete.annualAvoidedPurchaseSavingsCLP, 360000);
  // Ingreso excedentes: 3000 * 110 = 330,000 CLP
  assert.equal(econComplete.annualSurplusIncomeCLP, 330000);
  // Bruto: 690,000 CLP
  assert.equal(econComplete.annualGrossSavingsCLP, 690000);
  // Neto: 690,000 - 35,000 = 655,000 CLP
  assert.equal(econComplete.annualNetSavingsCLP, 655000);
  // Payback: 3,500,000 / 655,000 = ~5.34 años
  assert.ok(econComplete.simplePaybackYears !== null && econComplete.simplePaybackYears > 4 && econComplete.simplePaybackYears < 7);
});

test('generador de escenarios para Mesa 2 maneja restricciones de viabilidad y deltas', () => {
  const rm = CHILE_REGIONS[6];
  const sampleMonthly: MonthlyConsumptionRecord[] = Array.from({ length: 12 }, (_, i) => ({
    monthIndex: i,
    monthName: `Mes ${i}`,
    consumptionKWh: 250,
    origin: 'ingresado_manual',
  }));

  const roofConfig: RoofAndPVConfig = {
    usefulRoofAreaM2: 18, // Área ajustada
    tiltDegrees: 30,
    azimuthDegrees: 0,
    shadingLossPercent: 0,
    panelNominalPowerW: 440,
    panelSurfaceAreaM2: 2.1,
    systemLossPercent: 14,
    selectedPanelCount: 8, // 8 * 2.1 = 16.8 m² cabe
  };

  const econParams: EconomicParameters = {
    avoidedPurchasePriceCLPPerKWh: 200,
    surplusInjectionPriceCLPPerKWh: 110,
    initialCapexCLP: 3500000,
    annualOpexCLP: 30000,
    hasTariffData: true,
    hasCapexData: true,
    tariffSourceNote: '',
  };

  const scenarios = generateMesa2Scenarios({
    latitude: rm.latitude,
    longitude: rm.longitude,
    roofConfig,
    monthlyHistory: sampleMonthly,
    activeProfileType: 'vespertino',
    monthlyHourlyGHI_W_m2: rm.typicalHourlyGHI_W_m2,
    economicParams: econParams,
  });

  assert.equal(scenarios.length, 4); // E0, E1, E2, E3
  const [e0, e1, e2, e3] = scenarios;

  assert.equal(e0.id, 'E0');
  assert.equal(e0.panelCount, 8);
  assert.equal(e0.isViable, true);

  assert.equal(e1.id, 'E1');
  assert.equal(e1.panelCount, 7);
  assert.equal(e1.isViable, true);
  // E1 tiene menos paneles, por tanto menor generación que E0
  assert.ok(e1.annualGenerationKWh < e0.annualGenerationKWh);
  assert.ok(e1.deltaGenerationVsE0KWh < 0);

  assert.equal(e2.id, 'E2');
  assert.equal(e2.panelCount, 9);
  // 9 * 2.1 = 18.9 m² > 18 m², debe ser inviable por restricción de área útil!
  assert.equal(e2.isViable, false);
  assert.ok(e2.inviabilityReason?.includes('techo'));

  assert.equal(e3.id, 'E3');
  assert.equal(e3.panelCount, 8);
  assert.equal(e3.profileType, 'diurno');
  assert.equal(e3.isViable, true);
  // Con perfil diurno y misma potencia, el autoconsumo debe aumentar respecto a perfil vespertino!
  assert.ok(e3.annualSelfConsumptionKWh >= e0.annualSelfConsumptionKWh);
  assert.ok(e3.selfSufficiencyPercent >= e0.selfSufficiencyPercent);
});

test('Ventana móvil de 13 meses: mapeo cronológico, diferenciación de mes repetido y suma anual exacta de 12 meses', () => {
  const { history, usedSingleBillEstimation } = mapExtractedHistoryTo13Months({
    billingPeriodEnd: '2026-09-15',
    periodConsumptionKWh: 131,
    billedDays: 30,
    extractedHistory: [
      { monthName: 'Septiembre', year: 2025, consumptionKWh: 153 },
      { monthName: 'Octubre', year: 2025, consumptionKWh: 148 },
      { monthName: 'Noviembre', year: 2025, consumptionKWh: 159 },
      { monthName: 'Diciembre', year: 2025, consumptionKWh: 138 },
      { monthName: 'Enero', year: 2026, consumptionKWh: 123 },
      { monthName: 'Febrero', year: 2026, consumptionKWh: 132 },
      { monthName: 'Marzo', year: 2026, consumptionKWh: 146 },
      { monthName: 'Abril', year: 2026, consumptionKWh: 144 },
      { monthName: 'Mayo', year: 2026, consumptionKWh: 146 },
      { monthName: 'Junio', year: 2026, consumptionKWh: 222 },
      { monthName: 'Julio', year: 2026, consumptionKWh: 196 },
      { monthName: 'Agosto', year: 2026, consumptionKWh: 222 },
      { monthName: 'Septiembre', year: 2026, consumptionKWh: 131 },
    ],
  });

  assert.equal(usedSingleBillEstimation, false);
  assert.equal(history.length, 13);

  // Primero: Septiembre 2025 (153 kWh, no actual)
  assert.equal(history[0].monthName, 'Septiembre');
  assert.equal(history[0].year, 2025);
  assert.equal(history[0].consumptionKWh, 153);
  assert.equal(history[0].isCurrentBillingMonth, false);

  // Último: Septiembre 2026 (131 kWh, mes actual)
  assert.equal(history[12].monthName, 'Septiembre');
  assert.equal(history[12].year, 2026);
  assert.equal(history[12].consumptionKWh, 131);
  assert.equal(history[12].isCurrentBillingMonth, true);

  // Suma anual debe ser exactamente los 12 meses (Oct 2025 .. Sep 2026 = 1907 kWh), NO 2060 kWh
  const annualKWh = calculateAnnualConsumptionKWh(history);
  assert.equal(annualKWh, 1907);

  // La serie de 8760 horas debe conservar exactamente 1907 kWh (usando 131 kWh para Septiembre)
  const series8760 = generateHourlyConsumptionSeries(history, 'vespertino');
  assert.equal(series8760.length, 8760);
  const total8760 = series8760.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(total8760 - 1907) < 0.01, `Se esperaba 1907 kWh, se obtuvo ${total8760}`);
});

