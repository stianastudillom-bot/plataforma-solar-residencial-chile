"use strict";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Generador y normalizador de perfiles horarios de consumo residencial (8760 horas)
 * Alineado con zona horaria de Chile Continental (America/Santiago)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CHILE_MONTHLY_SEASONAL_FACTORS = exports.MONTH_NAMES = exports.DAYS_IN_MONTH = void 0;
exports.getAnnual12Months = getAnnual12Months;
exports.calculateAnnualConsumptionKWh = calculateAnnualConsumptionKWh;
exports.generateHourlyConsumptionSeries = generateHourlyConsumptionSeries;
exports.parseMonthNameIndex = parseMonthNameIndex;
exports.parseBillingDate = parseBillingDate;
exports.build13MonthSlots = build13MonthSlots;
exports.mapExtractedHistoryTo13Months = mapExtractedHistoryTo13Months;
exports.estimate12MonthsFromSingleBill = estimate12MonthsFromSingleBill;
// Días por mes en año no bisiesto (365 días = 8760 horas)
exports.DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
exports.MONTH_NAMES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];
// Curvas típicas horarias normalizadas (24 horas, suma = 1.0)
// Vespertino: Típico hogar trabajador chileno (pico 19:00 - 23:00)
const HOURLY_WEIGHTS_VESPERTINO = [
    0.022, 0.018, 0.016, 0.015, 0.016, 0.020, // 00:00 - 05:00 (valle nocturno)
    0.035, 0.052, 0.048, 0.032, 0.028, 0.028, // 06:00 - 11:00 (mini pico matutino)
    0.032, 0.035, 0.030, 0.028, 0.032, 0.045, // 12:00 - 17:00 (media tarde)
    0.065, 0.088, 0.105, 0.102, 0.082, 0.046 // 18:00 - 23:00 (pico vespertino)
];
// Diurno: Hogar con teletrabajo, adultos mayores, climatización diurna
const HOURLY_WEIGHTS_DIURNO = [
    0.022, 0.018, 0.016, 0.016, 0.018, 0.025, // 00:00 - 05:00
    0.045, 0.065, 0.075, 0.078, 0.082, 0.085, // 06:00 - 11:00 (alta actividad)
    0.080, 0.078, 0.072, 0.068, 0.060, 0.050, // 12:00 - 17:00 (horario solar activo)
    0.045, 0.042, 0.040, 0.035, 0.030, 0.025 // 18:00 - 23:00
];
// Plano: Consumo uniforme / base constante
const HOURLY_WEIGHTS_PLANO = new Array(24).fill(1 / 24);
// Ponderación estacional mensual residencial en Chile (mayor consumo en invierno por calefacción/iluminación)
exports.CHILE_MONTHLY_SEASONAL_FACTORS = [
    0.075, // Ene (verano)
    0.072, // Feb
    0.078, // Mar
    0.085, // Abr (otoño)
    0.095, // May
    0.108, // Jun (invierno pico)
    0.106, // Jul
    0.096, // Ago
    0.082, // Sep (primavera)
    0.078, // Oct
    0.073, // Nov
    0.072 // Dic
]; // Suma = 1.0
/**
 * Devuelve exactamente los 12 meses correspondientes al consumo anual:
 * - Si el historial tiene 13 meses (ventana móvil: mismo mes año anterior + 12 meses hasta el mes actual),
 *   se toman los últimos 12 meses (excluyendo el mes 0 duplicado del año anterior e incluyendo el mes actual facturado).
 * - Si tiene 12 meses o menos, se devuelve tal cual.
 */
function getAnnual12Months(monthlyHistory) {
    if (monthlyHistory.length > 12) {
        return monthlyHistory.slice(-12);
    }
    return monthlyHistory;
}
/**
 * Calcula el consumo anual (12 meses) sin sumar por error el 13° mes histórico.
 */
function calculateAnnualConsumptionKWh(monthlyHistory) {
    const annual12 = getAnnual12Months(monthlyHistory);
    return Math.round(annual12.reduce((sum, item) => sum + (item.consumptionKWh || 0), 0));
}
/**
 * Genera la serie horaria completa de 8760 horas de consumo
 * Garantiza que la suma horaria mensual coincida exactamente con el consumo mensual asignado
 * Compatible con historiales de 12 meses (Ene-Dic) y ventanas móviles de 13 meses consecutivos
 */
function generateHourlyConsumptionSeries(monthlyHistory, profileType, customHourly24) {
    // Selección de pesos horarios de 24 horas
    let baseWeights = HOURLY_WEIGHTS_VESPERTINO;
    if (profileType === 'diurno') {
        baseWeights = HOURLY_WEIGHTS_DIURNO;
    }
    else if (profileType === 'plano') {
        baseWeights = HOURLY_WEIGHTS_PLANO;
    }
    else if (profileType === 'personalizado_csv' && customHourly24 && customHourly24.length === 24) {
        const sum = customHourly24.reduce((a, b) => a + b, 0);
        baseWeights = sum > 0 ? customHourly24.map(v => v / sum) : HOURLY_WEIGHTS_VESPERTINO;
    }
    // Normalizar los pesos de 24h para que sumen exactamente 1.0
    const weightsSum = baseWeights.reduce((a, b) => a + b, 0);
    const normalized24 = baseWeights.map(w => w / weightsSum);
    // Tomar únicamente los 12 meses correspondientes al año (incluyendo el mes actual facturado)
    const annual12 = getAnnual12Months(monthlyHistory);
    const getTargetMonthKWh = (calendarMonthIdx) => {
        const byCalendar = annual12.find(rec => rec.monthIndex === calendarMonthIdx);
        if (byCalendar !== undefined)
            return byCalendar.consumptionKWh;
        return annual12[calendarMonthIdx]?.consumptionKWh ?? 250;
    };
    const series8760 = [];
    for (let m = 0; m < 12; m++) {
        const days = exports.DAYS_IN_MONTH[m];
        const targetMonthTotalKWh = getTargetMonthKWh(m);
        const dailyTargetKWh = targetMonthTotalKWh / days;
        for (let d = 0; d < days; d++) {
            // Pequeña variación de fin de semana (sábado y domingo desplazan un poco el consumo)
            const dayOfWeek = (d + 2) % 7; // aproximación de calendario
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
            const dayFactor = isWeekend ? 1.05 : 0.98;
            for (let h = 0; h < 24; h++) {
                const hourKWh = dailyTargetKWh * normalized24[h] * dayFactor;
                series8760.push(Math.max(0, hourKWh));
            }
        }
    }
    // Re-normalización estricta por mes para garantizar conservación exacta
    let hourPointer = 0;
    for (let m = 0; m < 12; m++) {
        const monthHours = exports.DAYS_IN_MONTH[m] * 24;
        let actualMonthSum = 0;
        for (let i = 0; i < monthHours; i++) {
            actualMonthSum += series8760[hourPointer + i];
        }
        const targetKWh = getTargetMonthKWh(m);
        if (actualMonthSum > 0) {
            const correctionRatio = targetKWh / actualMonthSum;
            for (let i = 0; i < monthHours; i++) {
                series8760[hourPointer + i] *= correctionRatio;
            }
        }
        hourPointer += monthHours;
    }
    return series8760;
}
const MONTH_NAME_PATTERNS = [
    /ene|jan/i,
    /feb/i,
    /mar/i,
    /abr|apr/i,
    /may/i,
    /jun/i,
    /jul/i,
    /ago|aug/i,
    /sep|set/i,
    /oct/i,
    /nov/i,
    /dic|dec/i,
];
/**
 * Identifica el índice de mes (0..11) a partir de un nombre abreviado o completo en español/inglés
 */
function parseMonthNameIndex(name) {
    if (!name)
        return null;
    for (let i = 0; i < MONTH_NAME_PATTERNS.length; i++) {
        if (MONTH_NAME_PATTERNS[i].test(name))
            return i;
    }
    return null;
}
/**
 * Extrae mes (0..11) y año (YYYY) desde una fecha de facturación en formato ISO, DD-MM-YYYY, DD/MM/YYYY o texto (ej. "15 sep 2026")
 */
function parseBillingDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string')
        return null;
    const trimmed = dateStr.trim();
    // YYYY-MM-DD o YYYY/MM/DD
    const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?/);
    if (isoMatch) {
        const year = parseInt(isoMatch[1], 10);
        const month = parseInt(isoMatch[2], 10) - 1;
        if (year >= 2000 && year <= 2100 && month >= 0 && month <= 11) {
            return { monthIndex: month, year };
        }
    }
    // DD-MM-YYYY o DD/MM/YYYY
    const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (dmyMatch) {
        const month = parseInt(dmyMatch[2], 10) - 1;
        const year = parseInt(dmyMatch[3], 10);
        if (year >= 2000 && year <= 2100 && month >= 0 && month <= 11) {
            return { monthIndex: month, year };
        }
    }
    // Texto con nombre de mes y año (ej. "15 sep 2026", "Septiembre 2026")
    const monthIndex = parseMonthNameIndex(trimmed);
    const yearMatch = trimmed.match(/\b(20\d{2})\b/);
    if (monthIndex !== null && yearMatch) {
        return { monthIndex, year: parseInt(yearMatch[1], 10) };
    }
    return null;
}
/**
 * Genera los 13 slots cronológicos consecutivos que terminan en (endMonthIndex, endYear),
 * comenzando en el mismo mes del año anterior (endMonthIndex, endYear - 1).
 */
function build13MonthSlots(endMonthIndex, endYear) {
    const slots = [];
    const startTotalMonths = (endYear - 1) * 12 + endMonthIndex;
    for (let offset = 0; offset < 13; offset++) {
        const total = startTotalMonths + offset;
        const year = Math.floor(total / 12);
        const monthIndex = ((total % 12) + 12) % 12;
        slots.push({
            monthIndex,
            monthName: exports.MONTH_NAMES[monthIndex],
            year,
            isCurrentBillingMonth: offset === 12,
        });
    }
    return slots;
}
function parseKWhValue(val) {
    if (typeof val === 'number' && !isNaN(val))
        return val;
    if (typeof val === 'string') {
        const cleaned = val.replace(/\./g, '').replace(/,/g, '.');
        const match = cleaned.match(/(\d+(?:\.\d+)?)/);
        if (match)
            return parseFloat(match[1]);
    }
    return null;
}
/**
 * Mapea los consumos extraídos de la boleta a una ventana móvil exacta de 13 meses consecutivos,
 * usando la fecha de término de facturación como referencia (nunca el reloj del sistema).
 */
function mapExtractedHistoryTo13Months(params) {
    const { extractedHistory, billingPeriodEnd, periodConsumptionKWh, billedDays } = params;
    // 1. Determinar mes y año de término a partir de la boleta
    let endRef = parseBillingDate(billingPeriodEnd);
    if (!endRef && extractedHistory && extractedHistory.length > 0) {
        const lastItem = extractedHistory[extractedHistory.length - 1];
        const lastMonthIdx = parseMonthNameIndex(lastItem.monthName);
        const lastYear = lastItem.year || parseBillingDate(lastItem.monthName)?.year;
        if (lastMonthIdx !== null && lastYear) {
            endRef = { monthIndex: lastMonthIdx, year: lastYear };
        }
    }
    // Respaldo determinista si la boleta no trae fecha legible
    const endMonthIndex = endRef ? endRef.monthIndex : 8; // Septiembre
    const endYear = endRef ? endRef.year : 2026;
    const slots = build13MonthSlots(endMonthIndex, endYear);
    // 2. Caso con historial extraído de la boleta
    if (extractedHistory && extractedHistory.length > 0) {
        const matchedValues = new Array(13).fill(null);
        const usedExtractedIndices = new Set();
        // Normalizar entradas extraídas
        const normalizedItems = extractedHistory.map((item, idx) => {
            const mIdx = parseMonthNameIndex(item.monthName);
            const explicitYear = typeof item.year === 'number' && item.year >= 2000 && item.year <= 2100
                ? item.year
                : parseBillingDate(item.monthName)?.year;
            const kwh = parseKWhValue(item.consumptionKWh);
            return { idx, mIdx, year: explicitYear, kwh };
        });
        // Pasada 1: Coincidencia exacta por (monthIndex, year)
        for (let s = 0; s < 13; s++) {
            const slot = slots[s];
            const exact = normalizedItems.find(it => !usedExtractedIndices.has(it.idx) && it.mIdx === slot.monthIndex && it.year === slot.year && it.kwh !== null);
            if (exact && exact.kwh !== null) {
                matchedValues[s] = exact.kwh;
                usedExtractedIndices.add(exact.idx);
            }
        }
        // Pasada 2: Coincidencia cronológica secuencial para entradas sin año explícito
        // Esto garantiza que la primera aparición del mes repetido vaya al slot 0 (año anterior)
        // y la segunda aparición vaya al slot 12 (mes actual facturado).
        let searchFromExtractedIdx = 0;
        for (let s = 0; s < 13; s++) {
            if (matchedValues[s] !== null)
                continue;
            const slot = slots[s];
            const found = normalizedItems.find(it => it.idx >= searchFromExtractedIdx &&
                !usedExtractedIndices.has(it.idx) &&
                it.mIdx === slot.monthIndex &&
                it.kwh !== null);
            if (found && found.kwh !== null) {
                matchedValues[s] = found.kwh;
                usedExtractedIndices.add(found.idx);
                searchFromExtractedIdx = found.idx + 1;
            }
        }
        // Si el mes actual (slot 12) no vino en el gráfico pero sí existe periodConsumptionKWh, usarlo
        if (matchedValues[12] === null && typeof periodConsumptionKWh === 'number' && !isNaN(periodConsumptionKWh)) {
            matchedValues[12] = periodConsumptionKWh;
        }
        const history = slots.map((slot, idx) => {
            const val = matchedValues[idx];
            return {
                monthIndex: slot.monthIndex,
                monthName: slot.monthName,
                year: slot.year,
                isCurrentBillingMonth: slot.isCurrentBillingMonth,
                consumptionKWh: val !== null ? val : 0,
                origin: val !== null ? 'extraido_ia' : 'estimado',
            };
        });
        return { history, usedSingleBillEstimation: false };
    }
    // 3. Caso sin gráfico histórico: estimar a partir de boleta única proyectada a los 13 slots
    if (typeof periodConsumptionKWh === 'number' && periodConsumptionKWh > 0 && billedDays) {
        const est12 = estimate12MonthsFromSingleBill(periodConsumptionKWh, billedDays, endMonthIndex);
        const history = slots.map((slot) => {
            if (slot.isCurrentBillingMonth) {
                return {
                    monthIndex: slot.monthIndex,
                    monthName: slot.monthName,
                    year: slot.year,
                    isCurrentBillingMonth: true,
                    consumptionKWh: Math.round(periodConsumptionKWh * 10) / 10,
                    origin: 'extraido_ia',
                };
            }
            const match = est12.find(e => e.monthIndex === slot.monthIndex);
            return {
                monthIndex: slot.monthIndex,
                monthName: slot.monthName,
                year: slot.year,
                isCurrentBillingMonth: false,
                consumptionKWh: match ? match.consumptionKWh : 0,
                origin: 'estimado',
            };
        });
        return { history, usedSingleBillEstimation: true };
    }
    // 4. Caso sin datos suficientes: no inventar consumos
    const emptyHistory = slots.map((slot) => ({
        monthIndex: slot.monthIndex,
        monthName: slot.monthName,
        year: slot.year,
        isCurrentBillingMonth: slot.isCurrentBillingMonth,
        consumptionKWh: slot.isCurrentBillingMonth && typeof periodConsumptionKWh === 'number' ? periodConsumptionKWh : 0,
        origin: slot.isCurrentBillingMonth && typeof periodConsumptionKWh === 'number' ? 'extraido_ia' : 'estimado',
    }));
    return { history: emptyHistory, usedSingleBillEstimation: false };
}
/**
 * Si el usuario solo tiene una boleta con un período y consumo (ej. 280 kWh en 31 días),
 * estima los 12 meses respetando la estacionalidad residencial chilena
 */
function estimate12MonthsFromSingleBill(periodKWh, billedDays, billingMonthIndex = 2 // ej. Marzo por defecto
) {
    const safeDays = Math.max(15, Math.min(60, billedDays || 30));
    const dailyAvg = periodKWh / safeDays;
    const standardMonthKWh = dailyAvg * 30.416; // promedio mensual base
    // El mes de la boleta tiene un factor estacional F_base
    const baseFactor = exports.CHILE_MONTHLY_SEASONAL_FACTORS[billingMonthIndex] || (1 / 12);
    const estimatedAnnualKWh = standardMonthKWh / (baseFactor * 12) * 12;
    const records = [];
    for (let m = 0; m < 12; m++) {
        if (m === billingMonthIndex) {
            records.push({
                monthIndex: m,
                monthName: exports.MONTH_NAMES[m],
                consumptionKWh: Math.round(standardMonthKWh * 10) / 10,
                origin: 'extraido_ia',
            });
        }
        else {
            const estimatedMonthKWh = estimatedAnnualKWh * exports.CHILE_MONTHLY_SEASONAL_FACTORS[m];
            records.push({
                monthIndex: m,
                monthName: exports.MONTH_NAMES[m],
                consumptionKWh: Math.round(estimatedMonthKWh * 10) / 10,
                origin: 'estimado',
            });
        }
    }
    return records;
}
