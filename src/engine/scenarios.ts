/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Generador y comparador de escenarios para la evaluación de Mesa 2
 * Escenarios canónicos: E0 (base), E1 (N-1), E2 (N+1), E3 (perfil diurno) y alternativos
 */

import { generateHourlyConsumptionSeries } from './consumptionProfiles';
import { calculateEconomicEvaluation } from './economicEvaluation';
import { runSolarSimulation } from './solarCalculations';
import {
  ConsumptionProfileType,
  EconomicParameters,
  MonthlyConsumptionRecord,
  RoofAndPVConfig,
  ScenarioDefinition
} from './types';

export interface ScenariosRunInput {
  latitude: number;
  longitude: number;
  roofConfig: RoofAndPVConfig;
  monthlyHistory: MonthlyConsumptionRecord[];
  activeProfileType: ConsumptionProfileType;
  monthlyHourlyGHI_W_m2: number[][];
  economicParams: EconomicParameters;
  customProfile24?: number[];
  alternativeTilt?: number;
  alternativeAzimuth?: number;
}

export function generateMesa2Scenarios(input: ScenariosRunInput): ScenarioDefinition[] {
  const {
    latitude,
    longitude,
    roofConfig,
    monthlyHistory,
    activeProfileType,
    monthlyHourlyGHI_W_m2,
    economicParams,
    customProfile24,
    alternativeTilt,
    alternativeAzimuth,
  } = input;

  const N = Math.max(1, roofConfig.selectedPanelCount);
  const panelArea = roofConfig.panelSurfaceAreaM2 || 2.1;
  const usefulArea = roofConfig.usefulRoofAreaM2 || 40;
  const maxPanelsFit = Math.max(1, Math.floor(usefulArea / panelArea));

  const scenarios: ScenarioDefinition[] = [];

  // Helper para simular un escenario
  function simulateScenario(
    id: string,
    name: string,
    panels: number,
    profileType: ConsumptionProfileType,
    tilt: number,
    azimuth: number,
    modifiedVar: string,
    constantCond: string,
    justification: string,
    isViable: boolean = true,
    inviabilityReason?: string
  ): ScenarioDefinition {
    if (!isViable || panels <= 0) {
      return {
        id,
        name,
        isViable: false,
        inviabilityReason: inviabilityReason || 'Configuración técnicamente no viable.',
        modifiedVariable: modifiedVar,
        constantConditions: constantCond,
        justification,
        panelCount: panels,
        capacityKWp: (panels * roofConfig.panelNominalPowerW) / 1000,
        profileType,
        tilt,
        azimuth,
        annualGenerationKWh: 0,
        annualConsumptionKWh: 0,
        annualSelfConsumptionKWh: 0,
        annualSurplusKWh: 0,
        annualGridImportKWh: 0,
        selfSufficiencyPercent: 0,
        selfConsumptionPercent: 0,
        annualNetSavingsCLP: null,
        deltaGenerationVsE0KWh: 0,
        deltaSelfConsumptionVsE0Percent: 0,
        deltaSelfSufficiencyVsE0Percent: 0,
        deltaSurplusVsE0KWh: 0,
        deltaSavingsVsE0CLP: null,
      };
    }

    const modifiedRoofConfig: RoofAndPVConfig = {
      ...roofConfig,
      selectedPanelCount: panels,
      tiltDegrees: tilt,
      azimuthDegrees: azimuth,
    };

    const hourlyCons = generateHourlyConsumptionSeries(monthlyHistory, profileType, customProfile24);

    const sim = runSolarSimulation({
      latitude,
      longitude,
      roofConfig: modifiedRoofConfig,
      hourlyConsumption8760: hourlyCons,
      monthlyHourlyGHI_W_m2,
    });

    const econ = calculateEconomicEvaluation(sim.annualMetrics, economicParams);

    return {
      id,
      name,
      isViable: true,
      modifiedVariable: modifiedVar,
      constantConditions: constantCond,
      justification,
      panelCount: panels,
      capacityKWp: sim.annualMetrics.installedCapacityKWp,
      profileType,
      tilt,
      azimuth,
      annualGenerationKWh: sim.annualMetrics.annualGenerationKWh,
      annualConsumptionKWh: sim.annualMetrics.annualConsumptionKWh,
      annualSelfConsumptionKWh: sim.annualMetrics.annualSelfConsumptionKWh,
      annualSurplusKWh: sim.annualMetrics.annualSurplusKWh,
      annualGridImportKWh: sim.annualMetrics.annualGridImportKWh,
      selfSufficiencyPercent: sim.annualMetrics.selfSufficiencyPercent,
      selfConsumptionPercent: sim.annualMetrics.selfConsumptionPercent,
      annualNetSavingsCLP: econ.isComplete ? econ.annualNetSavingsCLP : null,
      deltaGenerationVsE0KWh: 0,
      deltaSelfConsumptionVsE0Percent: 0,
      deltaSelfSufficiencyVsE0Percent: 0,
      deltaSurplusVsE0KWh: 0,
      deltaSavingsVsE0CLP: null,
    };
  }

  // E0: Configuración base
  const e0 = simulateScenario(
    'E0',
    `E0: Base (${N} paneles)`,
    N,
    activeProfileType,
    roofConfig.tiltDegrees,
    roofConfig.azimuthDegrees,
    'Ninguna (Caso de referencia base)',
    `Techo: ${roofConfig.usefulRoofAreaM2} m², Inclinación: ${roofConfig.tiltDegrees}°, Orientación: ${roofConfig.azimuthDegrees}°, Perfil: ${activeProfileType}`,
    'Punto de partida del dimensionamiento según selección inicial del usuario.'
  );
  scenarios.push(e0);

  // E1: N - 1 paneles
  const e1Panels = N - 1;
  const isE1Viable = e1Panels >= 1;
  const e1 = simulateScenario(
    'E1',
    `E1: Reducción (${e1Panels} paneles)`,
    e1Panels,
    activeProfileType,
    roofConfig.tiltDegrees,
    roofConfig.azimuthDegrees,
    `Potencia instalada: N - 1 = ${e1Panels} paneles`,
    `Techo, inclinación, orientación y perfil de consumo idénticos a E0`,
    'Evalúa si un sistema menor reduce la inyección de excedentes y optimiza la fracción de autoconsumo directo.',
    isE1Viable,
    isE1Viable ? undefined : 'No es viable simular N-1 paneles porque el caso base tiene únicamente 1 panel (N-1 = 0).'
  );
  scenarios.push(e1);

  // E2: N + 1 paneles
  const e2Panels = N + 1;
  const requiredAreaE2 = e2Panels * panelArea;
  const isE2Viable = requiredAreaE2 <= usefulArea;
  const e2 = simulateScenario(
    'E2',
    `E2: Ampliación (${e2Panels} paneles)`,
    e2Panels,
    activeProfileType,
    roofConfig.tiltDegrees,
    roofConfig.azimuthDegrees,
    `Potencia instalada: N + 1 = ${e2Panels} paneles`,
    `Techo, inclinación, orientación y perfil de consumo idénticos a E0`,
    'Analiza el incremento de autosuficiencia y el impacto del incremento de excedentes inyectados a la red.',
    isE2Viable,
    isE2Viable ? undefined : `No es viable: ${e2Panels} paneles requieren ${requiredAreaE2.toFixed(1)} m², superando los ${usefulArea} m² de techo disponible.`
  );
  scenarios.push(e2);

  // E3: Misma potencia E0 con perfil de consumo más diurno
  const e3Profile: ConsumptionProfileType = activeProfileType === 'diurno' ? 'vespertino' : 'diurno';
  const e3ProfileLabel = e3Profile === 'diurno' ? 'Diurno (Teletrabajo / Climatización)' : 'Vespertino (Típico laboral)';
  const e3 = simulateScenario(
    'E3',
    `E3: Gestión de Demanda (${e3ProfileLabel})`,
    N,
    e3Profile,
    roofConfig.tiltDegrees,
    roofConfig.azimuthDegrees,
    `Perfil de consumo: cambio a ${e3Profile}`,
    `Potencia (${N} paneles), área de techo, inclinación y orientación idénticos a E0`,
    'Demuestra cuantitativamente el valor del desplazamiento de cargas al horario de generación solar (coincidencia horaria).'
  );
  scenarios.push(e3);

  // Escenario adicional si el usuario definió inclinación/orientación alternativa
  if (alternativeTilt !== undefined || alternativeAzimuth !== undefined) {
    const altTilt = alternativeTilt !== undefined ? alternativeTilt : roofConfig.tiltDegrees;
    const altAz = alternativeAzimuth !== undefined ? alternativeAzimuth : roofConfig.azimuthDegrees;
    const eAlt = simulateScenario(
      'E_alt',
      `E_alt: Variación Geométrica (${altTilt}°, Az ${altAz}°)`,
      N,
      activeProfileType,
      altTilt,
      altAz,
      `Geometría: Inclinación ${altTilt}° / Acimut ${altAz}°`,
      `Potencia (${N} paneles) y perfil de consumo idénticos a E0`,
      'Evalúa la sensibilidad de la generación anual y estacional frente a cambios de inclinación o acimut del tejado.'
    );
    scenarios.push(eAlt);
  }

  // Cómputo de Deltas relativos respecto a E0
  for (const sc of scenarios) {
    if (sc.id === 'E0' || !sc.isViable) continue;

    sc.deltaGenerationVsE0KWh = Math.round((sc.annualGenerationKWh - e0.annualGenerationKWh) * 10) / 10;
    sc.deltaSelfConsumptionVsE0Percent = Math.round((sc.selfConsumptionPercent - e0.selfConsumptionPercent) * 10) / 10;
    sc.deltaSelfSufficiencyVsE0Percent = Math.round((sc.selfSufficiencyPercent - e0.selfSufficiencyPercent) * 10) / 10;
    sc.deltaSurplusVsE0KWh = Math.round((sc.annualSurplusKWh - e0.annualSurplusKWh) * 10) / 10;
    if (sc.annualNetSavingsCLP !== null && e0.annualNetSavingsCLP !== null) {
      sc.deltaSavingsVsE0CLP = sc.annualNetSavingsCLP - e0.annualNetSavingsCLP;
    }
  }

  return scenarios;
}
