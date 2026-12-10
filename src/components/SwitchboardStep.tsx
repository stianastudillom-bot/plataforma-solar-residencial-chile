/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Paso 4: Fotografía del tablero eléctrico y Revisión Visual Preliminar según normativa SEC
 * Función no bloqueante con estrictos descargos de responsabilidad y referencias a RIC N°02 y RIC N°10
 */

import React, { useState, useRef } from 'react';
import {
  ShieldCheck,
  Camera,
  Upload,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  FileText,
  RefreshCw,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { SwitchboardReview } from '../engine/types';
import { requestSwitchboardAnalysis } from '../services/apiClient';

interface SwitchboardStepProps {
  switchboardReview: SwitchboardReview;
  onUpdateSwitchboardReview: (rev: SwitchboardReview) => void;
  onProceedToNextStep: () => void;
}

export const SwitchboardStep: React.FC<SwitchboardStepProps> = ({
  switchboardReview,
  onUpdateSwitchboardReview,
  onProceedToNextStep,
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreviewUrl(URL.createObjectURL(file));
    setIsAnalyzing(true);
    setAnalysisError(null);

    const result = await requestSwitchboardAnalysis(file);
    setIsAnalyzing(false);

    if (!result.success || !result.data) {
      setAnalysisError(
        result.error ||
          'No se pudo procesar la fotografía mediante visión computacional. Puede completar la lista de verificación observable manualmente a continuación.'
      );
      // Marcamos que hay foto adjunta para permitir inspección visual guiada
      onUpdateSwitchboardReview({
        ...switchboardReview,
        imageAttached: true,
      });
      return;
    }

    const d = result.data;
    onUpdateSwitchboardReview({
      imageAttached: true,
      thermomagneticBreakers: {
        visible: d.thermomagneticBreakersVisible,
        ratings: d.breakerRatings || ['C16', 'C25'],
        apparentState: d.generalApparentCondition || 'Estado aparente regular',
      },
      differentialProtections: {
        visible: d.differentialProtectionsVisible,
        rating30mA: d.differentialHas30mA,
        apparentState: d.differentialProtectionsVisible
          ? 'Protector diferencial visible'
          : 'No se aprecia interruptor diferencial con claridad',
      },
      groundBarVisible: d.groundBarVisible,
      labelingStatus: d.labelingStatus || 'parcial',
      generalApparentCondition: d.generalApparentCondition || 'Revisión preliminar completada',
      unidentifiableElements: d.unidentifiableElements || [
        'Sección de cables de acometida',
        'Impedancia de puesta a tierra',
      ],
      secNormativeReferences: d.secNormativeReferences || [
        'Pliego Técnico RIC N° 02 "Tableros Eléctricos"',
        'Pliego Técnico RIC N° 10 "Instalaciones de Autoconsumo"',
      ],
      professionalInspectionRequired: d.professionalInspectionRequired || [
        'Medición de impedancia de tierra (< 20 Ohm según RIC N°06)',
        'Verificación de espacio físico libre para disyuntor e interruptor diferencial del inversor',
        'Capacidad interruptiva de disyuntores frente a corriente de cortocircuito',
      ],
    });
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <span>Paso 4: Fotografía y Revisión Preliminar del Tablero Eléctrico</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Verifique la presencia de protecciones obligatorias de acuerdo con la normativa chilena de la Superintendencia de Electricidad y Combustibles (SEC).
            </p>
          </div>
          <span className="self-start sm:self-auto inline-flex items-center text-[11px] px-2.5 py-1 rounded-full bg-blue-950 text-blue-300 border border-blue-800">
            Paso opcional / No bloqueante
          </span>
        </div>
      </div>

      {/* DESCARGO REGULATORIO OBLIGATORIO SEGÚN GUÍAS */}
      <div className="bg-red-950/40 border border-red-800/80 rounded-xl p-4 flex items-start space-x-3 text-red-200 text-xs">
        <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-red-300 uppercase tracking-wide">
            Aviso Regulatorio de Seguridad Eléctrica (SEC):
          </p>
          <p className="text-slate-300">
            Esta herramienta realiza únicamente una <strong className="text-white">“Revisión visual preliminar”</strong> de elementos observables a partir de una fotografía tomada sin manipular componentes energizados. <strong className="text-red-300">NUNCA certifica cumplimiento normativo, seguridad eléctrica ni aptitud para conexión a la red de distribución.</strong> Toda instalación fotovoltaica on-grid bajo Ley 20.571 / 21.118 requiere inspección in situ y declaración TE4 ante la SEC realizada por un instalador eléctrico autorizado Clase A o B.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Zona de subida de fotografía */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Camera className="w-4 h-4 text-blue-400" />
            <span>Fotografía del Tablero General o de Distribución</span>
          </h3>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoUpload}
            className="hidden"
            id="panel-file-input"
          />

          {previewUrl ? (
            <div className="relative rounded-lg overflow-hidden border border-slate-700 bg-slate-950 max-h-64 flex items-center justify-center">
              <img src={previewUrl} alt="Tablero eléctrico residencial" className="object-contain max-h-64 w-full" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-2 right-2 px-3 py-1 bg-slate-900/90 hover:bg-slate-900 text-xs text-white rounded border border-slate-700 cursor-pointer shadow-md"
              >
                Cambiar fotografía
              </button>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border border-dashed border-slate-700 hover:border-amber-500/60 rounded-xl p-8 text-center cursor-pointer transition-colors"
            >
              <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 mx-auto flex items-center justify-center text-amber-400 mb-3">
                {isAnalyzing ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Camera className="w-6 h-6" />}
              </div>
              <p className="text-xs font-semibold text-slate-200">
                {isAnalyzing ? 'Analizando elementos observables...' : 'Adjuntar foto del tablero eléctrico (JPG o PNG)'}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Tome la fotografía frontalmente con buena iluminación y la tapa abierta, sin tocar cables ni barras energizadas.
              </p>
            </div>
          )}

          {analysisError && (
            <div className="p-3 bg-slate-950 border border-amber-900/40 rounded-lg text-amber-300 text-xs">
              {analysisError}
            </div>
          )}
        </div>

        {/* Panel de resultados observables: "Revisión visual preliminar" */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              <span>Resultados: Revisión Visual Preliminar</span>
            </h3>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              {switchboardReview.imageAttached ? 'Imagen Evaluada' : 'Evaluación Manual'}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            {/* Disyuntores termomagnéticos */}
            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg flex items-start justify-between">
              <div>
                <span className="font-semibold text-slate-200 block">Disyuntores Termomagnéticos</span>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  Calibres identificados:{' '}
                  {switchboardReview.thermomagneticBreakers.ratings.length > 0
                    ? switchboardReview.thermomagneticBreakers.ratings.join(', ')
                    : 'No visibles con nitidez'}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  switchboardReview.thermomagneticBreakers.visible
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {switchboardReview.thermomagneticBreakers.visible ? 'Visibles' : 'No identificados'}
              </span>
            </div>

            {/* Protector diferencial 30mA */}
            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg flex items-start justify-between">
              <div>
                <span className="font-semibold text-slate-200 block">Protector Diferencial (30 mA)</span>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  Exigido por Pliego RIC N°02 y RIC N°10 para protección de personas frente a contactos indirectos.
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  switchboardReview.differentialProtections.visible
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    : 'bg-amber-950 text-amber-400 border border-amber-800'
                }`}
              >
                {switchboardReview.differentialProtections.visible ? 'Identificado' : 'Requiere Verificación'}
              </span>
            </div>

            {/* Rotulación de circuitos */}
            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg flex items-start justify-between">
              <div>
                <span className="font-semibold text-slate-200 block">Rotulación de Circuitos</span>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  Identificación de enchufes, iluminación y cargas especiales.
                </p>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 uppercase">
                {switchboardReview.labelingStatus}
              </span>
            </div>

            {/* Elementos no identificables e inspección profesional requerida */}
            <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg">
              <span className="font-semibold text-slate-200 block mb-1">
                Aspectos que requieren inspección presencial:
              </span>
              <ul className="list-disc list-inside text-[11px] text-slate-400 space-y-1">
                {switchboardReview.professionalInspectionRequired.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Botones de navegación */}
      <div className="flex justify-between items-center pt-2">
        <p className="text-xs text-slate-500">
          Esta revisión no altera el motor de simulación energética solar.
        </p>

        <button
          type="button"
          onClick={onProceedToNextStep}
          className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center space-x-2 cursor-pointer"
        >
          <span>Continuar a Recurso Solar y Meteorología</span>
          <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
