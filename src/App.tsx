/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Plataforma para el dimensionamiento y evaluación de sistemas fotovoltaicos residenciales en Chile
 * Tesis de Ingeniería Eléctrica - Mesa 2
 */

import React, { useState, useMemo } from 'react';
import { Header } from './components/Header';
import { StepperNav } from './components/StepperNav';
import { BillStep } from './components/BillStep';
import { LocationStep } from './components/LocationStep';
import { RoofConfigStep } from './components/RoofConfigStep';
import { SwitchboardStep } from './components/SwitchboardStep';
import { SolarResourceStep } from './components/SolarResourceStep';
import { ResultsStep } from './components/ResultsStep';
import { AcademicReportModal } from './components/AcademicReportModal';
import { AuditTraceabilityModal } from './components/AuditTraceabilityModal';

import {
  BillExtractedData,
  GeoLocation,
  RoofAndPVConfig,
  SwitchboardReview,
  SolarResourceMeta,
  ConsumptionProfileType,
  EconomicParameters,
} from './engine/types';

import {
  SAMPLE_CASE_BILL_DATA,
  SAMPLE_CASE_LOCATION,
  SAMPLE_CASE_ROOF_CONFIG,
  SAMPLE_CASE_ECONOMIC_PARAMS,
  SAMPLE_CASE_SWITCHBOARD_REVIEW,
} from './data/sampleCase';

import { CHILE_REGIONS, findClosestRegionByCoords } from './data/chileRegions';
import { generateHourlyConsumptionSeries } from './engine/consumptionProfiles';
import { runSolarSimulation } from './engine/solarCalculations';
import { generateMesa2Scenarios } from './engine/scenarios';
import { calculateEconomicEvaluation } from './engine/economicEvaluation';

export default function App() {
  // Estado de Caso Demostrativo (activo por defecto para permitir exploración inmediata en Mesa 2)
  const [isSampleCase, setIsSampleCase] = useState<boolean>(true);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [maxVisitedStep, setMaxVisitedStep] = useState<number>(6);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState<boolean>(false);

  // Datos principales
  const [billData, setBillData] = useState<BillExtractedData>(SAMPLE_CASE_BILL_DATA);
  const [location, setLocation] = useState<GeoLocation>(SAMPLE_CASE_LOCATION);
  const [roofConfig, setRoofConfig] = useState<RoofAndPVConfig>(SAMPLE_CASE_ROOF_CONFIG);
  const [switchboardReview, setSwitchboardReview] = useState<SwitchboardReview>(SAMPLE_CASE_SWITCHBOARD_REVIEW);
  const [activeProfile, setActiveProfile] = useState<ConsumptionProfileType>('vespertino');
  const [economicParams, setEconomicParams] = useState<EconomicParameters>(SAMPLE_CASE_ECONOMIC_PARAMS);

  // Metadatos de recurso solar
  const [solarMeta, setSolarMeta] = useState<SolarResourceMeta>({
    source: 'Explorador Solar MinEnergía / PVGIS-SARAH2',
    apiVersion: '5.2',
    database: 'SARAH2 / ERA5 Calibrado Chile',
    latitude: SAMPLE_CASE_LOCATION.latitude,
    longitude: SAMPLE_CASE_LOCATION.longitude,
    tilt: SAMPLE_CASE_ROOF_CONFIG.tiltDegrees,
    azimuth: SAMPLE_CASE_ROOF_CONFIG.azimuthDegrees,
    timezone: 'America/Santiago',
    units: 'W/m², kWh/m², °C',
    queryDate: new Date().toISOString().split('T')[0],
    economicEvaluationYear: 2026,
    meteorologicalYearDescription: 'Año Meteorológico Típico (TMY) Calibrado',
    isOfflineBackup: false,
    notes: 'Datos de radiación satelital validados con estaciones de la Dirección Meteorológica de Chile.',
  });

  // Región más cercana a las coordenadas actuales
  const activeRegion = useMemo(() => {
    return findClosestRegionByCoords(location.latitude, location.longitude);
  }, [location.latitude, location.longitude]);

  // Actualiza tarifas sugeridas cuando cambia la región si el usuario no ha puesto una personalizada
  const handleUpdateLocation = (newLoc: GeoLocation) => {
    setLocation(newLoc);
    const closest = findClosestRegionByCoords(newLoc.latitude, newLoc.longitude);
    if (!economicParams.hasTariffData || isSampleCase) {
      setEconomicParams(prev => ({
        ...prev,
        avoidedPurchasePriceCLPPerKWh: closest.typicalBT1PriceCLPPerKWh,
        surplusInjectionPriceCLPPerKWh: closest.typicalInjectionPriceCLPPerKWh,
        tariffSourceNote: `Referencia CNE 2026 para ${closest.representativeDistributor}`,
      }));
    }
  };

  // Motor de simulación en tiempo real (recalcula ante cualquier cambio paramétrico)
  const simulationResults = useMemo(() => {
    // 1. Serie horaria de consumo normalizada (8760 horas)
    const hourlyCons = generateHourlyConsumptionSeries(billData.monthlyHistory, activeProfile);

    // 2. Simulación solar horaria y balances de despacho
    const sim = runSolarSimulation({
      latitude: location.latitude,
      longitude: location.longitude,
      roofConfig,
      hourlyConsumption8760: hourlyCons,
      monthlyHourlyGHI_W_m2: activeRegion.typicalHourlyGHI_W_m2,
    });

    // 3. Evaluación económica Net Billing Ley 20.571
    const econ = calculateEconomicEvaluation(sim.annualMetrics, economicParams);

    // 4. Escenarios para Mesa 2
    const scenarios = generateMesa2Scenarios({
      latitude: location.latitude,
      longitude: location.longitude,
      roofConfig,
      monthlyHistory: billData.monthlyHistory,
      activeProfileType: activeProfile,
      monthlyHourlyGHI_W_m2: activeRegion.typicalHourlyGHI_W_m2,
      economicParams,
    });

    return {
      annualMetrics: sim.annualMetrics,
      monthlySummaries: sim.monthlySummaries,
      hourlyPoints: sim.hourlyPoints,
      verification: sim.verification,
      economicResults: econ,
      scenarios,
    };
  }, [billData.monthlyHistory, activeProfile, location, roofConfig, activeRegion, economicParams]);

  // Navegación entre pasos
  const handleSelectStep = (step: number) => {
    setCurrentStep(step);
    if (step > maxVisitedStep) {
      setMaxVisitedStep(step);
    }
  };

  const handleProceedNext = () => {
    if (currentStep < 6) {
      handleSelectStep(currentStep + 1);
    }
  };

  // Cargar caso de ejemplo demostrativo
  const handleToggleSampleCase = () => {
    if (isSampleCase) {
      handleResetToBlank();
    } else {
      setIsSampleCase(true);
      setBillData(SAMPLE_CASE_BILL_DATA);
      setLocation(SAMPLE_CASE_LOCATION);
      setRoofConfig(SAMPLE_CASE_ROOF_CONFIG);
      setSwitchboardReview(SAMPLE_CASE_SWITCHBOARD_REVIEW);
      setEconomicParams(SAMPLE_CASE_ECONOMIC_PARAMS);
      setMaxVisitedStep(6);
      setCurrentStep(1);
    }
  };

  // Limpiar a formulario en blanco
  const handleResetToBlank = () => {
    setIsSampleCase(false);
    const blankRegion = CHILE_REGIONS[6]; // Santiago default
    setBillData({
      distributor: { value: 'Enel Distribución', origin: 'ingresado_manual' },
      supplyAddress: { value: '', origin: 'ingresado_manual' },
      comuna: { value: 'Santiago', origin: 'ingresado_manual' },
      region: { value: 'Metropolitana de Santiago', origin: 'ingresado_manual' },
      billingPeriodStart: { value: '2026-02-01', origin: 'ingresado_manual' },
      billingPeriodEnd: { value: '2026-03-03', origin: 'ingresado_manual' },
      billedDays: { value: 30, origin: 'ingresado_manual' },
      periodConsumptionKWh: { value: 250, origin: 'ingresado_manual' },
      tariffType: { value: 'BT1', origin: 'ingresado_manual' },
      energyChargePerKWh: { value: 195.0, origin: 'ingresado_manual' },
      fixedCharge: { value: 1200, origin: 'ingresado_manual' },
      totalAmountCLP: { value: 48500, origin: 'ingresado_manual' },
      monthlyHistory: [
        { monthIndex: 0, monthName: 'Enero', consumptionKWh: 220, origin: 'ingresado_manual' },
        { monthIndex: 1, monthName: 'Febrero', consumptionKWh: 210, origin: 'ingresado_manual' },
        { monthIndex: 2, monthName: 'Marzo', consumptionKWh: 230, origin: 'ingresado_manual' },
        { monthIndex: 3, monthName: 'Abril', consumptionKWh: 250, origin: 'ingresado_manual' },
        { monthIndex: 4, monthName: 'Mayo', consumptionKWh: 290, origin: 'ingresado_manual' },
        { monthIndex: 5, monthName: 'Junio', consumptionKWh: 330, origin: 'ingresado_manual' },
        { monthIndex: 6, monthName: 'Julio', consumptionKWh: 320, origin: 'ingresado_manual' },
        { monthIndex: 7, monthName: 'Agosto', consumptionKWh: 280, origin: 'ingresado_manual' },
        { monthIndex: 8, monthName: 'Septiembre', consumptionKWh: 260, origin: 'ingresado_manual' },
        { monthIndex: 9, monthName: 'Octubre', consumptionKWh: 240, origin: 'ingresado_manual' },
        { monthIndex: 10, monthName: 'Noviembre', consumptionKWh: 220, origin: 'ingresado_manual' },
        { monthIndex: 11, monthName: 'Diciembre', consumptionKWh: 210, origin: 'ingresado_manual' },
      ],
      estimatedAnnualKWh: 3060,
      estimationMethodExplanation: 'Ingreso manual directo de usuario.',
    });
    setLocation({
      comuna: 'Santiago',
      region: 'Metropolitana de Santiago',
      latitude: -33.4489,
      longitude: -70.6693,
      isCustomCoordinates: false,
    });
    setRoofConfig({
      usefulRoofAreaM2: 30,
      tiltDegrees: 30,
      azimuthDegrees: 0,
      shadingLossPercent: 0,
      panelNominalPowerW: 440,
      panelSurfaceAreaM2: 2.1,
      systemLossPercent: 14,
      selectedPanelCount: 6,
    });
    setEconomicParams({
      avoidedPurchasePriceCLPPerKWh: blankRegion.typicalBT1PriceCLPPerKWh,
      surplusInjectionPriceCLPPerKWh: blankRegion.typicalInjectionPriceCLPPerKWh,
      initialCapexCLP: 2900000,
      annualOpexCLP: 30000,
      hasTariffData: true,
      hasCapexData: true,
      tariffSourceNote: 'Valores promedio CNE 2026',
    });
    setCurrentStep(1);
    setMaxVisitedStep(1);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* Encabezado Principal */}
      <Header
        isSampleCase={isSampleCase}
        onToggleSampleCase={handleToggleSampleCase}
        onResetToBlank={handleResetToBlank}
        onOpenReportModal={() => setIsReportModalOpen(true)}
        currentStep={currentStep}
      />

      {/* Barra de Etapas Numeradas */}
      <StepperNav
        currentStep={currentStep}
        onSelectStep={handleSelectStep}
        maxVisitedStep={maxVisitedStep}
      />

      {/* Contenido Principal según el paso activo */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentStep === 1 && (
          <BillStep
            billData={billData}
            onUpdateBillData={setBillData}
            onUpdateLocation={handleUpdateLocation}
            onProceedToNextStep={handleProceedNext}
          />
        )}

        {currentStep === 2 && (
          <LocationStep
            location={location}
            onUpdateLocation={handleUpdateLocation}
            onProceedToNextStep={handleProceedNext}
          />
        )}

        {currentStep === 3 && (
          <RoofConfigStep
            roofConfig={roofConfig}
            annualConsumptionKWh={billData.estimatedAnnualKWh}
            latitude={location.latitude}
            onUpdateRoofConfig={setRoofConfig}
            onProceedToNextStep={handleProceedNext}
          />
        )}

        {currentStep === 4 && (
          <SwitchboardStep
            switchboardReview={switchboardReview}
            onUpdateSwitchboardReview={setSwitchboardReview}
            onProceedToNextStep={handleProceedNext}
          />
        )}

        {currentStep === 5 && (
          <SolarResourceStep
            location={location}
            roofConfig={roofConfig}
            solarMeta={solarMeta}
            onUpdateSolarMeta={setSolarMeta}
            onProceedToNextStep={handleProceedNext}
          />
        )}

        {currentStep === 6 && (
          <ResultsStep
            annualMetrics={simulationResults.annualMetrics}
            monthlySummaries={simulationResults.monthlySummaries}
            hourlyPoints={simulationResults.hourlyPoints}
            scenarios={simulationResults.scenarios}
            economicResults={simulationResults.economicResults}
            economicParams={economicParams}
            verification={simulationResults.verification}
            activeProfile={activeProfile}
            onChangeProfile={setActiveProfile}
            location={location}
            roofConfig={roofConfig}
            solarMeta={solarMeta}
            onOpenReportModal={() => setIsReportModalOpen(true)}
            onOpenAuditModal={() => setIsAuditModalOpen(true)}
          />
        )}
      </main>

      {/* Modal de Informe Académico de Tesis (10 secciones) */}
      <AcademicReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        billData={billData}
        location={location}
        roofConfig={roofConfig}
        solarMeta={solarMeta}
        annualMetrics={simulationResults.annualMetrics}
        monthlySummaries={simulationResults.monthlySummaries}
        scenarios={simulationResults.scenarios}
        economicResults={simulationResults.economicResults}
        economicParams={economicParams}
        verification={simulationResults.verification}
      />

      {/* Modal de Auditoría Técnica y Trazabilidad Horaria (8.760 h) */}
      <AuditTraceabilityModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        location={location}
        roofConfig={roofConfig}
        solarMeta={solarMeta}
        annualMetrics={simulationResults.annualMetrics}
        monthlySummaries={simulationResults.monthlySummaries}
        hourlyPoints={simulationResults.hourlyPoints}
        activeRegionName={activeRegion.name}
        activeRegionAnnualGHI={activeRegion.typicalAnnualGHI_KWhPerM2}
      />

      {/* Pie de página con rigor normativo chileno */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-500 py-6 text-xs print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div>
            <p className="text-slate-400 font-medium">
              Plataforma para el dimensionamiento y evaluación de sistemas fotovoltaicos residenciales en Chile
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Tesis de Ingeniería Eléctrica · Evaluación Mesa 2 · Marco Regulatorio: Ley 20.571 y Ley 21.118 (Net Billing)
            </p>
          </div>
          <div className="text-[11px] text-slate-500 text-center sm:text-right">
            <span>Superintendencia de Electricidad y Combustibles (SEC) · RIC N° 10 / RIC N° 02</span>
            <p className="text-slate-600 mt-0.5">Cálculos reproducibles con PVGIS 5.2 & Explorador Solar MinEnergía</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
