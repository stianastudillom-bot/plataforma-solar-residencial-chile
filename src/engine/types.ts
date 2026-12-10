/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Plataforma para el dimensionamiento y evaluación de sistemas fotovoltaicos residenciales en Chile
 * Tipos de datos fundamentales del motor de cálculo y simulación energética
 */

export type DataOrigin = 'extraido_ia' | 'ingresado_manual' | 'estimado';

export interface ProvenanceField<T> {
  value: T;
  origin: DataOrigin;
  confidence?: 'alta' | 'media' | 'baja';
  notes?: string;
}

export interface MonthlyConsumptionRecord {
  monthIndex: number; // 0 = Enero, 11 = Diciembre
  monthName: string;
  year?: number; // Año calendario (ej. 2025, 2026)
  isCurrentBillingMonth?: boolean; // true para el mes actual facturado (último de la ventana de 13 meses)
  consumptionKWh: number;
  origin: DataOrigin;
}

export interface BillExtractedData {
  distributor: ProvenanceField<string>;
  supplyAddress: ProvenanceField<string>;
  comuna: ProvenanceField<string>;
  region: ProvenanceField<string>;
  billingPeriodStart: ProvenanceField<string>;
  billingPeriodEnd: ProvenanceField<string>;
  billedDays: ProvenanceField<number>;
  periodConsumptionKWh: ProvenanceField<number>;
  tariffType: ProvenanceField<string>;
  energyChargePerKWh: ProvenanceField<number>; // CLP/kWh
  fixedCharge: ProvenanceField<number>; // CLP
  totalAmountCLP: ProvenanceField<number>; // Total factura CLP
  monthlyHistory: MonthlyConsumptionRecord[];
  estimatedAnnualKWh: number;
  estimationMethodExplanation: string;
}

export interface GeoLocation {
  comuna: string;
  region: string;
  latitude: number;
  longitude: number;
  altitudeMeters?: number;
  isCustomCoordinates: boolean;
}

export interface RoofAndPVConfig {
  usefulRoofAreaM2: number; // m² de techo útil
  tiltDegrees: number; // Inclinación en grados (0° a 90°)
  azimuthDegrees: number; // Orientación: Norte=0°, Este=90°, Sur=180°, Oeste=270°
  shadingLossPercent: number; // % pérdidas por sombreado
  panelNominalPowerW: number; // Potencia del panel W (ej. 440W)
  panelSurfaceAreaM2: number; // Superficie de 1 panel m² (ej. 2.1 m²)
  systemLossPercent: number; // Pérdidas BOS (inversor, cableado, suciedad, temperatura)
  selectedPanelCount: number; // Paneles elegidos por el usuario
}

export interface SwitchboardReview {
  imageAttached: boolean;
  thermomagneticBreakers: {
    visible: boolean;
    ratings: string[];
    apparentState: string;
  };
  differentialProtections: {
    visible: boolean;
    rating30mA: boolean;
    apparentState: string;
  };
  groundBarVisible: boolean;
  labelingStatus: 'adecuada' | 'parcial' | 'ausente';
  generalApparentCondition: string;
  unidentifiableElements: string[];
  secNormativeReferences: string[];
  professionalInspectionRequired: string[];
}

export type ConsumptionProfileType = 'vespertino' | 'diurno' | 'plano' | 'personalizado_csv';

export interface SolarResourceMeta {
  source: string;
  apiVersion: string;
  database: string;
  latitude: number;
  longitude: number;
  tilt: number;
  azimuth: number;
  timezone: string;
  units: string;
  queryDate: string;
  economicEvaluationYear: number; // ej. 2026
  meteorologicalYearDescription: string; // ej. Año Meteorológico Típico (TMY)
  isOfflineBackup: boolean;
  notes: string;
}

export interface HourlyEnergyPoint {
  hourOfYear: number; // 0 a 8759
  monthIndex: number; // 0 a 11
  dayOfMonth: number; // 1 a 31
  hourOfDay: number; // 0 a 23
  generationKWh: number; // Generación FV en la hora
  consumptionKWh: number; // Consumo residencial en la hora
  selfConsumptionKWh: number; // Autoconsumo = min(gen, cons)
  surplusKWh: number; // Excedentes inyectados = max(gen - cons, 0)
  gridImportKWh: number; // Compra a la red = max(cons - gen, 0)
  // Campos de trazabilidad horaria (solo lectura para auditoría)
  poaIrradianceWPerM2?: number;
  ambientTempC?: number;
  cellTempC?: number;
  tempDerateFactor?: number;
  combinedDerateFactor?: number;
  powerW?: number;
}

export interface MonthlySimulationSummary {
  monthIndex: number;
  monthName: string;
  daysInMonth: number;
  consumptionKWh: number;
  generationKWh: number;
  selfConsumptionKWh: number;
  surplusKWh: number;
  gridImportKWh: number;
  selfSufficiencyPercent: number; // Autosuficiencia % = selfConsumption / consumption * 100
  selfConsumptionPercent: number; // % Autoconsumo = selfConsumption / generation * 100
}

export interface AnnualSimulationMetrics {
  installedCapacityKWp: number;
  panelCount: number;
  requiredRoofAreaM2: number;
  maxPanelsFit: number;
  recommendedPanelsTarget: number;
  annualConsumptionKWh: number;
  annualGenerationKWh: number;
  annualSelfConsumptionKWh: number;
  annualSurplusKWh: number;
  annualGridImportKWh: number;
  selfSufficiencyPercent: number;
  selfConsumptionPercent: number;
  specificYieldKWhPerKWp: number; // kWh/kWp/año
  performanceRatioPR: number; // Rendimiento global
}

export interface EconomicParameters {
  avoidedPurchasePriceCLPPerKWh: number; // Tarifa BT1 (cargo energía evitado)
  surplusInjectionPriceCLPPerKWh: number; // Precio valorización de inyección de excedentes
  initialCapexCLP: number; // Inversión inicial total en CLP
  annualOpexCLP: number; // O&M anual en CLP
  hasTariffData: boolean;
  hasCapexData: boolean;
  tariffSourceNote: string;
}

export interface EconomicResults {
  isComplete: boolean;
  incompletenessReason?: string;
  annualAvoidedPurchaseSavingsCLP: number;
  annualSurplusIncomeCLP: number;
  annualGrossSavingsCLP: number;
  annualNetSavingsCLP: number; // Bruto - OPEX
  simplePaybackYears: number | null; // null si no recupera o incompleto
  paybackStatus: 'recuperable' | 'no_recuperable' | 'incompleto';
  tenYearCumulativeCashFlowCLP: number[];
  twentyYearCumulativeCashFlowCLP: number[];
  limitationsDisclaimer: string;
}

export interface ScenarioDefinition {
  id: string; // 'E0', 'E1', 'E2', 'E3', 'E_custom'
  name: string;
  isViable: boolean;
  inviabilityReason?: string;
  modifiedVariable: string;
  constantConditions: string;
  justification: string;
  panelCount: number;
  capacityKWp: number;
  profileType: ConsumptionProfileType;
  tilt: number;
  azimuth: number;
  annualGenerationKWh: number;
  annualConsumptionKWh: number;
  annualSelfConsumptionKWh: number;
  annualSurplusKWh: number;
  annualGridImportKWh: number;
  selfSufficiencyPercent: number;
  selfConsumptionPercent: number;
  annualNetSavingsCLP: number | null;
  deltaGenerationVsE0KWh: number;
  deltaSelfConsumptionVsE0Percent: number;
  deltaSelfSufficiencyVsE0Percent: number;
  deltaSurplusVsE0KWh: number;
  deltaSavingsVsE0CLP: number | null;
}

export interface TechnicalVerification {
  generationBalanceOk: boolean; // |Gen - (AC + EX)| < 1e-5
  consumptionBalanceOk: boolean; // |Cons - (AC + IM)| < 1e-5
  surfaceAreaOk: boolean; // areaRequerida <= areaUtil
  timeIntegrityHoursCount: number; // 8760
  nonNegativeValuesOk: boolean;
  unitConsistencyConfirmed: boolean;
  noDoubleLossesApplied: boolean;
  observations: string[];
}

export interface EquipmentItem {
  id: string;
  provider: string;
  location: string;
  equipmentType: 'panel' | 'inversor' | 'kit_completo';
  brandModel: string;
  powerW: number;
  priceCLP: number;
  currency: 'CLP';
  pricePerWpCLP: number;
  inStock: boolean;
  shippingCostCLP?: number;
  installationIncluded: boolean;
  queryDate: string;
  referenceUrlOrDoc: string;
  distanceKmApprox?: number;
}
