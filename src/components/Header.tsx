/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Encabezado de la plataforma con contexto académico de tesis de Ingeniería Eléctrica
 */

import React from 'react';
import { Sun, GraduationCap, RefreshCw, FileText, CheckCircle2, AlertTriangle } from 'lucide-react';

interface HeaderProps {
  isSampleCase: boolean;
  onToggleSampleCase: () => void;
  onResetToBlank: () => void;
  onOpenReportModal: () => void;
  currentStep: number;
}

export const Header: React.FC<HeaderProps> = ({
  isSampleCase,
  onToggleSampleCase,
  onResetToBlank,
  onOpenReportModal,
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Marca y Contexto Académico */}
        <div className="flex items-start sm:items-center space-x-3.5">
          <div className="bg-gradient-to-br from-amber-500 to-amber-600 p-2.5 rounded-xl text-slate-950 shadow-inner flex-shrink-0">
            <Sun className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center space-x-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold text-white tracking-tight leading-tight">
                Plataforma Solar Residencial Chile
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800">
                Ley 20.571 / 21.118
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center space-x-1.5 mt-0.5">
              <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
              <span>Tesis de Ingeniería Eléctrica · Evaluación Mesa 2</span>
            </p>
          </div>
        </div>

        {/* Acciones principales y estado de datos */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          {/* Badge de Caso Demostrativo */}
          {isSampleCase ? (
            <div className="inline-flex items-center space-x-1.5 bg-amber-500/15 border border-amber-500/40 text-amber-300 px-3 py-1.5 rounded-lg font-medium">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Datos de ejemplo (Santiago Oriente)</span>
            </div>
          ) : (
            <div className="inline-flex items-center space-x-1.5 bg-slate-800 border border-slate-700 text-slate-300 px-3 py-1.5 rounded-lg font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
              <span>Datos de usuario</span>
            </div>
          )}

          {/* Botón Cargar/Alternar Caso Demostrativo */}
          <button
            type="button"
            onClick={onToggleSampleCase}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer flex items-center space-x-1.5 ${
              isSampleCase
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                : 'bg-amber-600 hover:bg-amber-500 text-slate-950 font-semibold shadow-sm'
            }`}
            title="Carga una vivienda real en La Reina con 12 meses de boleta para demostración inmediata"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isSampleCase ? 'Limpiar Ejemplo' : 'Cargar Caso de Ejemplo'}</span>
          </button>

          {/* Botón Informe Académico */}
          <button
            type="button"
            onClick={onOpenReportModal}
            className="px-3 py-1.5 rounded-lg font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer flex items-center space-x-1.5 shadow-sm"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Informe Tesis</span>
          </button>

          {/* Reiniciar */}
          <button
            type="button"
            onClick={onResetToBlank}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors"
            title="Restablecer formulario a valores iniciales"
            aria-label="Restablecer formulario"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
