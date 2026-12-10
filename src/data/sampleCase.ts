/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Caso Demostrativo Académico para Mesa 2
 * Marcado permanentemente como "Datos de ejemplo"
 * Vivienda residencial unifamiliar en Santiago Oriente (La Reina) - Tarifa BT1 Enel Distribución
 */

import {
  BillExtractedData,
  GeoLocation,
  RoofAndPVConfig,
  EconomicParameters,
  SwitchboardReview,
} from '../engine/types';

export const SAMPLE_CASE_BILL_DATA: BillExtractedData = {
  distributor: { value: 'Enel Distribución Chile', origin: 'extraido_ia', confidence: 'alta' },
  supplyAddress: { value: 'Av. Larraín N° 7500', origin: 'extraido_ia', confidence: 'alta' },
  comuna: { value: 'La Reina', origin: 'extraido_ia', confidence: 'alta' },
  region: { value: 'Metropolitana de Santiago', origin: 'extraido_ia', confidence: 'alta' },
  billingPeriodStart: { value: '2026-02-01', origin: 'extraido_ia', confidence: 'alta' },
  billingPeriodEnd: { value: '2026-03-03', origin: 'extraido_ia', confidence: 'alta' },
  billedDays: { value: 31, origin: 'extraido_ia', confidence: 'alta' },
  periodConsumptionKWh: { value: 245, origin: 'extraido_ia', confidence: 'alta' },
  tariffType: { value: 'BT1 (Baja Tensión Residencial)', origin: 'extraido_ia', confidence: 'alta' },
  energyChargePerKWh: { value: 195.0, origin: 'extraido_ia', confidence: 'alta' },
  fixedCharge: { value: 1250, origin: 'extraido_ia', confidence: 'alta' },
  totalAmountCLP: { value: 49025, origin: 'extraido_ia', confidence: 'alta' },
  monthlyHistory: [
    { monthIndex: 0, monthName: 'Enero', consumptionKWh: 235, origin: 'extraido_ia' },
    { monthIndex: 1, monthName: 'Febrero', consumptionKWh: 220, origin: 'extraido_ia' },
    { monthIndex: 2, monthName: 'Marzo', consumptionKWh: 245, origin: 'extraido_ia' },
    { monthIndex: 3, monthName: 'Abril', consumptionKWh: 265, origin: 'extraido_ia' },
    { monthIndex: 4, monthName: 'Mayo', consumptionKWh: 310, origin: 'extraido_ia' },
    { monthIndex: 5, monthName: 'Junio', consumptionKWh: 360, origin: 'extraido_ia' },
    { monthIndex: 6, monthName: 'Julio', consumptionKWh: 350, origin: 'extraido_ia' },
    { monthIndex: 7, monthName: 'Agosto', consumptionKWh: 305, origin: 'extraido_ia' },
    { monthIndex: 8, monthName: 'Septiembre', consumptionKWh: 275, origin: 'extraido_ia' },
    { monthIndex: 9, monthName: 'Octubre', consumptionKWh: 250, origin: 'extraido_ia' },
    { monthIndex: 10, monthName: 'Noviembre', consumptionKWh: 230, origin: 'extraido_ia' },
    { monthIndex: 11, monthName: 'Diciembre', consumptionKWh: 225, origin: 'extraido_ia' },
  ],
  estimatedAnnualKWh: 3270,
  estimationMethodExplanation: 'Historial completo de 12 meses extraído de la boleta real de Enel Distribución.',
};

export const SAMPLE_CASE_LOCATION: GeoLocation = {
  comuna: 'La Reina',
  region: 'Metropolitana de Santiago',
  latitude: -33.4428,
  longitude: -70.5367,
  altitudeMeters: 680,
  isCustomCoordinates: false,
};

export const SAMPLE_CASE_ROOF_CONFIG: RoofAndPVConfig = {
  usefulRoofAreaM2: 36.0,
  tiltDegrees: 30, // Inclinación óptima cercana a latitud en Santiago
  azimuthDegrees: 0, // Norte exacto (0°)
  shadingLossPercent: 2.0, // Pérdida leve por árbol en colindancia poniente
  panelNominalPowerW: 440, // Trina Solar Vertex S+ 440W
  panelSurfaceAreaM2: 2.1,
  systemLossPercent: 14.0, // Inversor + cableado DC/AC + temperatura media
  selectedPanelCount: 8, // 8 paneles = 3.52 kWp (ocupa 16.8 m² de 36 m²)
};

export const SAMPLE_CASE_ECONOMIC_PARAMS: EconomicParameters = {
  avoidedPurchasePriceCLPPerKWh: 195.0, // CLP/kWh BT1 Enel RM
  surplusInjectionPriceCLPPerKWh: 110.5, // CLP/kWh Inyección Ley 20.571
  initialCapexCLP: 3650000, // Kit 3.08-3.52 kWp instalado con tramitación TE4 SEC
  annualOpexCLP: 35000, // Limpieza semestral e inspección
  hasTariffData: true,
  hasCapexData: true,
  tariffSourceNote: 'CNE 2026 - Tarifa BT1 Enel Distribución y Costo de Energía de Inyección Decreto Supremo N° 57',
};

export const SAMPLE_CASE_SWITCHBOARD_REVIEW: SwitchboardReview = {
  imageAttached: true,
  thermomagneticBreakers: {
    visible: true,
    ratings: ['C25 (General)', 'C16 (Enchufes)', 'C10 (Iluminación)', 'C16 (Cocina)'],
    apparentState: 'Buen estado, riel DIN estándar, disyuntores marca Legrand y Schneider.',
  },
  differentialProtections: {
    visible: true,
    rating30mA: true,
    apparentState: 'Protector diferencial bipolar 25A 30mA visible y operativo.',
  },
  groundBarVisible: true,
  labelingStatus: 'adecuada',
  generalApparentCondition: 'Tablero embutido en muro de albañilería, espacio disponible de 4 módulos libres para protecciones FV.',
  unidentifiableElements: ['Sección exacta del conductor de la acometida exterior'],
  secNormativeReferences: [
    'Pliego Técnico RIC N° 02 "Tableros Eléctricos"',
    'Pliego Técnico RIC N° 10 "Instalaciones de Autoconsumo"',
  ],
  professionalInspectionRequired: [
    'Medición de impedancia de la malla de puesta a tierra (requisito SEC < 20 Ohm).',
    'Verificación de sección del alimentador principal y capacidad interruptiva (Icu >= 6 kA).',
  ],
};

export const CHILQUINTA_QUILPUE_BILL_DATA: BillExtractedData = {
  distributor: { value: 'Chilquinta Distribución S.A.', origin: 'extraido_ia', confidence: 'alta' },
  supplyAddress: { value: 'Peru N 795 Edificio J D 301 N, Quilpué', origin: 'extraido_ia', confidence: 'alta' },
  comuna: { value: 'Quilpué', origin: 'extraido_ia', confidence: 'alta' },
  region: { value: 'Valparaíso', origin: 'extraido_ia', confidence: 'alta' },
  billingPeriodStart: { value: '2026-08-17', origin: 'extraido_ia', confidence: 'alta' },
  billingPeriodEnd: { value: '2026-09-15', origin: 'extraido_ia', confidence: 'alta' },
  billedDays: { value: 30, origin: 'extraido_ia', confidence: 'alta' },
  periodConsumptionKWh: { value: 131, origin: 'extraido_ia', confidence: 'alta' },
  tariffType: { value: 'BT-1A Residencial', origin: 'extraido_ia', confidence: 'alta' },
  energyChargePerKWh: { value: 253.17, origin: 'extraido_ia', confidence: 'alta' }, // 33.165 CLP / 131 kWh
  fixedCharge: { value: 1244, origin: 'extraido_ia', confidence: 'alta' },
  totalAmountCLP: { value: 107521, origin: 'extraido_ia', confidence: 'alta' }, // Total a pagar incluye saldo anterior $66.517
  monthlyHistory: [
    { monthIndex: 0, monthName: 'Enero', consumptionKWh: 123, origin: 'extraido_ia' },
    { monthIndex: 1, monthName: 'Febrero', consumptionKWh: 132, origin: 'extraido_ia' },
    { monthIndex: 2, monthName: 'Marzo', consumptionKWh: 146, origin: 'extraido_ia' },
    { monthIndex: 3, monthName: 'Abril', consumptionKWh: 144, origin: 'extraido_ia' },
    { monthIndex: 4, monthName: 'Mayo', consumptionKWh: 146, origin: 'extraido_ia' },
    { monthIndex: 5, monthName: 'Junio', consumptionKWh: 222, origin: 'extraido_ia' },
    { monthIndex: 6, monthName: 'Julio', consumptionKWh: 196, origin: 'extraido_ia' },
    { monthIndex: 7, monthName: 'Agosto', consumptionKWh: 222, origin: 'extraido_ia' },
    { monthIndex: 8, monthName: 'Septiembre', consumptionKWh: 131, origin: 'extraido_ia' },
    { monthIndex: 9, monthName: 'Octubre', consumptionKWh: 148, origin: 'extraido_ia' },
    { monthIndex: 10, monthName: 'Noviembre', consumptionKWh: 159, origin: 'extraido_ia' },
    { monthIndex: 11, monthName: 'Diciembre', consumptionKWh: 138, origin: 'extraido_ia' },
  ],
  estimatedAnnualKWh: 1907,
  estimationMethodExplanation: 'Historial real completo de 12 meses extraído de la boleta de Chilquinta Distribución S.A. (Quilpué). Total: 1.907 kWh/año.',
};

export const CHILQUINTA_QUILPUE_LOCATION: GeoLocation = {
  address: 'Peru N 795 Edificio J D 301 N, Quilpué',
  comuna: 'Quilpué',
  region: 'Valparaíso',
  latitude: -33.0489,
  longitude: -71.4428,
  altitudeMeters: 120,
  isCustomCoordinates: false,
};

export const CHILQUINTA_QUILPUE_ECONOMIC_PARAMS: EconomicParameters = {
  avoidedPurchasePriceCLPPerKWh: 253.17, // Tarifa marginal real calculada de la boleta ($33.165 / 131 kWh)
  surplusInjectionPriceCLPPerKWh: 112.0, // CNE Valparaíso
  initialCapexCLP: 2850000,
  annualOpexCLP: 30000,
  hasTariffData: true,
  hasCapexData: true,
  tariffSourceNote: 'Tarifa marginal extraída directamente de la boleta Chilquinta ($33.165 / 131 kWh = 253,17 $/kWh) e inyección CNE Región V.',
};

