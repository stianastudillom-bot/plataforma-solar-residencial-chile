"use strict";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Evaluación económica bajo marco regulatorio chileno de Generación Distribuida (Net Billing Ley 20.571 / Ley 21.118)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateEconomicEvaluation = calculateEconomicEvaluation;
function calculateEconomicEvaluation(metrics, params) {
    const { avoidedPurchasePriceCLPPerKWh, surplusInjectionPriceCLPPerKWh, initialCapexCLP, annualOpexCLP, hasTariffData, hasCapexData, } = params;
    // Si faltan datos tarifarios o de inversión, la evaluación se marca formalmente como incompleta
    // sin inventar ceros fraudulentos
    if (!hasTariffData || avoidedPurchasePriceCLPPerKWh <= 0) {
        return {
            isComplete: false,
            incompletenessReason: 'Faltan parámetros tarifarios (cargo de energía BT1 y/o valorización de excedentes). El análisis energético sigue siendo 100% válido.',
            annualAvoidedPurchaseSavingsCLP: 0,
            annualSurplusIncomeCLP: 0,
            annualGrossSavingsCLP: 0,
            annualNetSavingsCLP: 0,
            simplePaybackYears: null,
            paybackStatus: 'incompleto',
            tenYearCumulativeCashFlowCLP: [],
            twentyYearCumulativeCashFlowCLP: [],
            limitationsDisclaimer: 'Evaluación incompleta por ausencia de tarifas verificadas.',
        };
    }
    if (!hasCapexData || initialCapexCLP <= 0) {
        // Calculamos ahorros pero sin payback
        const annualAvoidedPurchaseSavingsCLP = Math.round(metrics.annualSelfConsumptionKWh * avoidedPurchasePriceCLPPerKWh);
        const annualSurplusIncomeCLP = Math.round(metrics.annualSurplusKWh * surplusInjectionPriceCLPPerKWh);
        const annualGrossSavingsCLP = annualAvoidedPurchaseSavingsCLP + annualSurplusIncomeCLP;
        const annualNetSavingsCLP = Math.max(0, annualGrossSavingsCLP - (annualOpexCLP || 0));
        return {
            isComplete: false,
            incompletenessReason: 'Se calcularon los ahorros anuales, pero no se especificó la inversión inicial (CAPEX) para calcular el período de recuperación simple (Payback).',
            annualAvoidedPurchaseSavingsCLP,
            annualSurplusIncomeCLP,
            annualGrossSavingsCLP,
            annualNetSavingsCLP,
            simplePaybackYears: null,
            paybackStatus: 'incompleto',
            tenYearCumulativeCashFlowCLP: [],
            twentyYearCumulativeCashFlowCLP: [],
            limitationsDisclaimer: 'Falta ingresar el costo de inversión inicial (CAPEX) para computar el tiempo de retorno.',
        };
    }
    // CÁLCULO COMPLETO
    // Ahorro por compra evitada = Autoconsumo (kWh) × Precio de compra evitado (CLP/kWh)
    const annualAvoidedPurchaseSavingsCLP = Math.round(metrics.annualSelfConsumptionKWh * avoidedPurchasePriceCLPPerKWh);
    // Ingreso/abono por inyección de excedentes = Excedentes (kWh) × Precio de inyección (CLP/kWh)
    const annualSurplusIncomeCLP = Math.round(metrics.annualSurplusKWh * surplusInjectionPriceCLPPerKWh);
    // Ahorro bruto anual
    const annualGrossSavingsCLP = annualAvoidedPurchaseSavingsCLP + annualSurplusIncomeCLP;
    // Ahorro neto anual = Ahorro bruto - Costo de operación y mantenimiento anual
    const safeOpex = Math.max(0, annualOpexCLP || 0);
    const annualNetSavingsCLP = annualGrossSavingsCLP - safeOpex;
    let simplePaybackYears = null;
    let paybackStatus = 'recuperable';
    if (annualNetSavingsCLP <= 0) {
        simplePaybackYears = null;
        paybackStatus = 'no_recuperable';
    }
    else {
        const rawPayback = initialCapexCLP / annualNetSavingsCLP;
        simplePaybackYears = Math.round(rawPayback * 10) / 10;
    }
    // Flujos de caja acumulados considerando degradación típica de módulos (0.5%/año)
    const tenYearCumulativeCashFlowCLP = [];
    const twentyYearCumulativeCashFlowCLP = [];
    let cumFlow = -initialCapexCLP;
    for (let yr = 1; yr <= 20; yr++) {
        const degradationFactor = Math.pow(1 - 0.005, yr - 1);
        const yrSavings = annualNetSavingsCLP * degradationFactor;
        cumFlow += yrSavings;
        if (yr <= 10) {
            tenYearCumulativeCashFlowCLP.push(Math.round(cumFlow));
        }
        twentyYearCumulativeCashFlowCLP.push(Math.round(cumFlow));
    }
    const limitationsDisclaimer = 'Nota académica: La recuperación simple de la inversión (Payback) es un indicador estático que no incorpora tasa de descuento (WACC), costos de financiamiento, degradación gradual de módulos (~0.5%/año) ni reposición del inversor al año 10-12. Además, bajo Ley 20.571 los excedentes inyectados se descuentan de la facturación eléctrica mensual y su eventual pago en dinero está sujeto a las reglas de liquidación anual de la distribuidora.';
    return {
        isComplete: true,
        annualAvoidedPurchaseSavingsCLP,
        annualSurplusIncomeCLP,
        annualGrossSavingsCLP,
        annualNetSavingsCLP,
        simplePaybackYears,
        paybackStatus,
        tenYearCumulativeCashFlowCLP,
        twentyYearCumulativeCashFlowCLP,
        limitationsDisclaimer,
    };
}
