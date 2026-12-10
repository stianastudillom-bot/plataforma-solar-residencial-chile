/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Barra de navegación por etapas numeradas del predimensionamiento
 */

import React from 'react';
import { Check, Receipt, MapPin, Home, ShieldCheck, Sun, BarChart3 } from 'lucide-react';

interface StepperNavProps {
  currentStep: number;
  onSelectStep: (step: number) => void;
  maxVisitedStep: number;
}

export const STEPS = [
  { id: 1, title: 'Consumo y Boleta', short: 'Consumo', icon: Receipt },
  { id: 2, title: 'Ubicación y Mapa', short: 'Ubicación', icon: MapPin },
  { id: 3, title: 'Techo y Configuración', short: 'Techo', icon: Home },
  { id: 4, title: 'Tablero Eléctrico', short: 'Tablero (SEC)', icon: ShieldCheck },
  { id: 5, title: 'Recurso Solar', short: 'Meteorología', icon: Sun },
  { id: 6, title: 'Resultados y Escenarios', short: 'Resultados', icon: BarChart3 },
];

export const StepperNav: React.FC<StepperNavProps> = ({
  currentStep,
  onSelectStep,
  maxVisitedStep,
}) => {
  return (
    <nav aria-label="Progreso del dimensionamiento" className="bg-slate-900/60 border-b border-slate-800 px-4 py-3">
      <div className="max-w-7xl mx-auto">
        <ol className="flex items-center justify-between overflow-x-auto no-scrollbar py-1 gap-2">
          {STEPS.map((step) => {
            const Icon = step.icon;
            const isCompleted = step.id < currentStep;
            const isCurrent = step.id === currentStep;
            const isAccessible = step.id <= Math.max(maxVisitedStep, currentStep);

            return (
              <li key={step.id} className="flex-1 min-w-[130px] first:min-w-[120px]">
                <button
                  type="button"
                  onClick={() => onSelectStep(step.id)}
                  disabled={!isAccessible}
                  className={`w-full flex items-center space-x-2.5 p-2 rounded-lg text-left transition-all ${
                    isCurrent
                      ? 'bg-amber-500/15 border border-amber-500/40 text-amber-300 font-semibold shadow-sm'
                      : isCompleted
                      ? 'text-slate-300 hover:bg-slate-800/80 cursor-pointer'
                      : isAccessible
                      ? 'text-slate-400 hover:bg-slate-800/50 cursor-pointer'
                      : 'text-slate-600 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-colors ${
                      isCurrent
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : step.id}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400 font-medium leading-none">
                      Paso {step.id}
                    </p>
                    <p className="text-xs truncate font-medium mt-1 text-slate-200">
                      {step.short}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
};
