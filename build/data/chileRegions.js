"use strict";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Datos geográficos, solares y tarifarios de referencia para las 16 regiones de Chile
 * Fuentes: Explorador Solar de Chile (MinEnergía / Depto. Geofísica U. de Chile), PVGIS-SARAH2, CNE.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CHILE_REGIONS = void 0;
exports.getRegionById = getRegionById;
exports.findClosestRegionByCoords = findClosestRegionByCoords;
// Generador riguroso de campana solar horaria según mes y latitud
function generateTypicalGHIProfile(lat, annualGHI) {
    const profile = [];
    const daysInMonths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    // Declinación solar aproximada para el día medio de cada mes (grados)
    const declInMonth = [-20.9, -13.0, -2.4, 9.4, 18.8, 23.1, 21.2, 13.5, 2.2, -9.6, -18.9, -23.0];
    const rad = Math.PI / 180;
    const phi = lat * rad;
    // Calculamos la energía horaria teórica extraterrestre para cada mes
    const monthlyTheoreticalDaily = [];
    const monthlyCurves = [];
    for (let m = 0; m < 12; m++) {
        const delta = declInMonth[m] * rad;
        // Ángulo horario de salida del sol: cos(ws) = -tan(phi)*tan(delta)
        const cosWs = -Math.tan(phi) * Math.tan(delta);
        const ws = Math.acos(Math.max(-1, Math.min(1, cosWs))); // radianes
        const hourlyGHI = new Array(24).fill(0);
        let dailySum = 0;
        for (let h = 0; h < 24; h++) {
            // Ángulo horario en la mitad de la hora (solar noon aprox h = 12.5 en horario estándar)
            // En Chile (UTC-3 / UTC-4), mediodía solar local ocurre entre 12:45 y 13:40 según longitud
            const omega = (h + 0.5 - 13.0) * 15 * rad;
            if (Math.abs(omega) <= ws) {
                // Altura solar: sin(alpha) = sin(phi)*sin(delta) + cos(phi)*cos(delta)*cos(omega)
                const sinAlpha = Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(omega);
                if (sinAlpha > 0) {
                    // Irradiancia horaria base
                    const baseIntensity = sinAlpha;
                    hourlyGHI[h] = baseIntensity;
                    dailySum += baseIntensity;
                }
            }
        }
        monthlyTheoreticalDaily.push(dailySum);
        monthlyCurves.push(hourlyGHI);
    }
    // Estimación de factor de nubosidad según mes (en Chile central/norte invierno tiene menos horas de sol,
    // en el norte es casi despejado todo el año, en el sur llueve en invierno)
    let totalWeighted = 0;
    for (let m = 0; m < 12; m++) {
        totalWeighted += monthlyTheoreticalDaily[m] * daysInMonths[m];
    }
    // Escalar para que el total anual coincida con annualGHI (kWh/m²/año) -> Wh/m²/año
    const scale = (annualGHI * 1000) / totalWeighted;
    for (let m = 0; m < 12; m++) {
        const scaledHours = monthlyCurves[m].map(val => Math.round(val * scale));
        profile.push(scaledHours);
    }
    return profile;
}
exports.CHILE_REGIONS = [
    {
        id: 'XV',
        number: 'XV',
        name: 'Arica y Parinacota',
        capital: 'Arica',
        defaultComuna: 'Arica',
        latitude: -18.4783,
        longitude: -70.3126,
        optimalTiltDegrees: 18,
        typicalAnnualGHI_KWhPerM2: 2420,
        representativeDistributor: 'CGE',
        typicalBT1PriceCLPPerKWh: 188.5,
        typicalInjectionPriceCLPPerKWh: 104.2,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-18.48, 2420),
    },
    {
        id: 'I',
        number: 'I',
        name: 'Tarapacá',
        capital: 'Iquique',
        defaultComuna: 'Iquique',
        latitude: -20.2141,
        longitude: -70.1525,
        optimalTiltDegrees: 20,
        typicalAnnualGHI_KWhPerM2: 2480,
        representativeDistributor: 'CGE',
        typicalBT1PriceCLPPerKWh: 186.2,
        typicalInjectionPriceCLPPerKWh: 103.0,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-20.21, 2480),
    },
    {
        id: 'II',
        number: 'II',
        name: 'Antofagasta',
        capital: 'Antofagasta',
        defaultComuna: 'Antofagasta',
        latitude: -23.6509,
        longitude: -70.3975,
        optimalTiltDegrees: 23,
        typicalAnnualGHI_KWhPerM2: 2580,
        representativeDistributor: 'CGE',
        typicalBT1PriceCLPPerKWh: 184.0,
        typicalInjectionPriceCLPPerKWh: 102.5,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-23.65, 2580),
    },
    {
        id: 'III',
        number: 'III',
        name: 'Atacama',
        capital: 'Copiapó',
        defaultComuna: 'Copiapó',
        latitude: -27.3668,
        longitude: -70.3323,
        optimalTiltDegrees: 26,
        typicalAnnualGHI_KWhPerM2: 2450,
        representativeDistributor: 'CGE',
        typicalBT1PriceCLPPerKWh: 189.4,
        typicalInjectionPriceCLPPerKWh: 105.1,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-27.37, 2450),
    },
    {
        id: 'IV',
        number: 'IV',
        name: 'Coquimbo',
        capital: 'La Serena',
        defaultComuna: 'La Serena',
        latitude: -29.9027,
        longitude: -71.2519,
        optimalTiltDegrees: 28,
        typicalAnnualGHI_KWhPerM2: 2200,
        representativeDistributor: 'CGE',
        typicalBT1PriceCLPPerKWh: 194.8,
        typicalInjectionPriceCLPPerKWh: 108.5,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-29.90, 2200),
    },
    {
        id: 'V',
        number: 'V',
        name: 'Valparaíso',
        capital: 'Valparaíso',
        defaultComuna: 'Viña del Mar',
        latitude: -33.0245,
        longitude: -71.5518,
        optimalTiltDegrees: 31,
        typicalAnnualGHI_KWhPerM2: 1950,
        representativeDistributor: 'Chilquinta',
        typicalBT1PriceCLPPerKWh: 199.3,
        typicalInjectionPriceCLPPerKWh: 112.0,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-33.02, 1950),
    },
    {
        id: 'RM',
        number: 'XIII',
        name: 'Metropolitana de Santiago',
        capital: 'Santiago',
        defaultComuna: 'Santiago',
        latitude: -33.4489,
        longitude: -70.6693,
        optimalTiltDegrees: 32,
        typicalAnnualGHI_KWhPerM2: 1980,
        representativeDistributor: 'Enel Distribución',
        typicalBT1PriceCLPPerKWh: 195.0,
        typicalInjectionPriceCLPPerKWh: 110.5,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-33.45, 1980),
    },
    {
        id: 'VI',
        number: 'VI',
        name: "Libertador General Bernardo O'Higgins",
        capital: 'Rancagua',
        defaultComuna: 'Rancagua',
        latitude: -34.1708,
        longitude: -70.7444,
        optimalTiltDegrees: 32,
        typicalAnnualGHI_KWhPerM2: 1920,
        representativeDistributor: 'CGE',
        typicalBT1PriceCLPPerKWh: 197.6,
        typicalInjectionPriceCLPPerKWh: 111.2,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-34.17, 1920),
    },
    {
        id: 'VII',
        number: 'VII',
        name: 'Maule',
        capital: 'Talca',
        defaultComuna: 'Talca',
        latitude: -35.4264,
        longitude: -71.6554,
        optimalTiltDegrees: 33,
        typicalAnnualGHI_KWhPerM2: 1850,
        representativeDistributor: 'CGE',
        typicalBT1PriceCLPPerKWh: 198.4,
        typicalInjectionPriceCLPPerKWh: 112.8,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-35.43, 1850),
    },
    {
        id: 'XVI',
        number: 'XVI',
        name: 'Ñuble',
        capital: 'Chillán',
        defaultComuna: 'Chillán',
        latitude: -36.6063,
        longitude: -72.1034,
        optimalTiltDegrees: 34,
        typicalAnnualGHI_KWhPerM2: 1780,
        representativeDistributor: 'CGE',
        typicalBT1PriceCLPPerKWh: 202.1,
        typicalInjectionPriceCLPPerKWh: 115.0,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-36.61, 1780),
    },
    {
        id: 'VIII',
        number: 'VIII',
        name: 'Biobío',
        capital: 'Concepción',
        defaultComuna: 'Concepción',
        latitude: -36.8270,
        longitude: -73.0503,
        optimalTiltDegrees: 35,
        typicalAnnualGHI_KWhPerM2: 1720,
        representativeDistributor: 'CGE',
        typicalBT1PriceCLPPerKWh: 204.5,
        typicalInjectionPriceCLPPerKWh: 116.3,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-36.83, 1720),
    },
    {
        id: 'IX',
        number: 'IX',
        name: 'La Araucanía',
        capital: 'Temuco',
        defaultComuna: 'Temuco',
        latitude: -38.7359,
        longitude: -72.5904,
        optimalTiltDegrees: 36,
        typicalAnnualGHI_KWhPerM2: 1620,
        representativeDistributor: 'Frontel / Saesa',
        typicalBT1PriceCLPPerKWh: 212.0,
        typicalInjectionPriceCLPPerKWh: 119.5,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-38.74, 1620),
    },
    {
        id: 'XIV',
        number: 'XIV',
        name: 'Los Ríos',
        capital: 'Valdivia',
        defaultComuna: 'Valdivia',
        latitude: -39.8142,
        longitude: -73.2459,
        optimalTiltDegrees: 37,
        typicalAnnualGHI_KWhPerM2: 1510,
        representativeDistributor: 'Saesa',
        typicalBT1PriceCLPPerKWh: 215.4,
        typicalInjectionPriceCLPPerKWh: 121.0,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-39.81, 1510),
    },
    {
        id: 'X',
        number: 'X',
        name: 'Los Lagos',
        capital: 'Puerto Montt',
        defaultComuna: 'Puerto Montt',
        latitude: -41.4693,
        longitude: -72.9424,
        optimalTiltDegrees: 38,
        typicalAnnualGHI_KWhPerM2: 1420,
        representativeDistributor: 'Saesa',
        typicalBT1PriceCLPPerKWh: 218.0,
        typicalInjectionPriceCLPPerKWh: 122.8,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-41.47, 1420),
    },
    {
        id: 'XI',
        number: 'XI',
        name: 'Aysén del General Carlos Ibáñez del Campo',
        capital: 'Coyhaique',
        defaultComuna: 'Coyhaique',
        latitude: -45.5752,
        longitude: -72.0662,
        optimalTiltDegrees: 42,
        typicalAnnualGHI_KWhPerM2: 1280,
        representativeDistributor: 'Edelaysen',
        typicalBT1PriceCLPPerKWh: 228.6,
        typicalInjectionPriceCLPPerKWh: 126.0,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-45.58, 1280),
    },
    {
        id: 'XII',
        number: 'XII',
        name: 'Magallanes y de la Antártica Chilena',
        capital: 'Punta Arenas',
        defaultComuna: 'Punta Arenas',
        latitude: -53.1638,
        longitude: -70.9171,
        optimalTiltDegrees: 48,
        typicalAnnualGHI_KWhPerM2: 1150,
        representativeDistributor: 'Edelmag',
        typicalBT1PriceCLPPerKWh: 172.5,
        typicalInjectionPriceCLPPerKWh: 98.0,
        typicalHourlyGHI_W_m2: generateTypicalGHIProfile(-53.16, 1150),
    },
];
function getRegionById(id) {
    const match = exports.CHILE_REGIONS.find(r => r.id === id || r.number === id || r.name.toLowerCase().includes(id.toLowerCase()));
    return match || exports.CHILE_REGIONS[6]; // default RM
}
function findClosestRegionByCoords(lat, lon) {
    let closest = exports.CHILE_REGIONS[0];
    let minDistance = Infinity;
    for (const reg of exports.CHILE_REGIONS) {
        const dLat = reg.latitude - lat;
        const dLon = reg.longitude - lon;
        const dist = Math.sqrt(dLat * dLat + dLon * dLon);
        if (dist < minDistance) {
            minDistance = dist;
            closest = reg;
        }
    }
    return closest;
}
