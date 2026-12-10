/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Paso 1: Ingreso de consumo mediante análisis de boleta eléctrica (IA multimodal) o ingreso manual
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  FileCheck,
  FileText,
  AlertCircle,
  Info,
  Calendar,
  Zap,
  DollarSign,
  Building,
  CheckCircle2,
  RefreshCw,
  Edit3,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
  AlertTriangle
} from 'lucide-react';
import { BillExtractedData, DataOrigin, GeoLocation } from '../engine/types';
import {
  mapExtractedHistoryTo13Months,
  calculateAnnualConsumptionKWh,
} from '../engine/consumptionProfiles';
import { requestBillAnalysis } from '../services/apiClient';

interface BillStepProps {
  billData: BillExtractedData;
  onUpdateBillData: (data: BillExtractedData) => void;
  onUpdateLocation?: (location: GeoLocation) => void;
  onProceedToNextStep: () => void;
}

interface SelectedBillFile {
  id: string;
  file: File;
  previewUrl: string | null;
  isPdf: boolean;
}

const MAX_BILL_FILES = 10;
const MAX_SINGLE_FILE_MB = 10;
const MAX_TOTAL_FILES_MB = 30;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|pdf)$/i;

function isSupportedBillFile(file: File): boolean {
  if (file.type && ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) return true;
  return ALLOWED_EXTENSIONS.test(file.name || '');
}

function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const BillStep: React.FC<BillStepProps> = ({
  billData,
  onUpdateBillData,
  onUpdateLocation,
  onProceedToNextStep,
}) => {
  const [selectedFiles, setSelectedFiles] = useState<SelectedBillFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileValidationMsg, setFileValidationMsg] = useState<string | null>(null);
  const [analysisWarnings, setAnalysisWarnings] = useState<string[]>([]);
  const [requiresConfig, setRequiresConfig] = useState<string | null>(null);
  const [manualMode, setManualMode] = useState(false);
  const [singleBillEstimationMethod, setSingleBillEstimationMethod] = useState(false);
  const [replacingFileId, setReplacingFileId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const selectedFilesRef = useRef<SelectedBillFile[]>([]);

  useEffect(() => {
    selectedFilesRef.current = selectedFiles;
  }, [selectedFiles]);

  // Liberar URLs de vista previa al desmontar el componente
  useEffect(() => {
    return () => {
      selectedFilesRef.current.forEach(item => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  // Agregar uno o múltiples archivos validando formato, duplicados y límites de tamaño/cantidad
  const addFilesToSelection = (incomingFiles: FileList | File[]) => {
    const incoming = Array.from(incomingFiles);
    if (incoming.length === 0) return;

    const messages: string[] = [];
    const nextList = [...selectedFiles];
    let currentTotalBytes = nextList.reduce((acc, item) => acc + item.file.size, 0);

    for (const file of incoming) {
      if (!isSupportedBillFile(file)) {
        messages.push(`"${file.name}" tiene un formato no compatible (use JPG, PNG, WEBP o PDF).`);
        continue;
      }

      if (file.size > MAX_SINGLE_FILE_MB * 1024 * 1024) {
        messages.push(`"${file.name}" supera el límite de ${MAX_SINGLE_FILE_MB} MB por archivo.`);
        continue;
      }

      const isDuplicate = nextList.some(
        existing =>
          existing.file.name === file.name &&
          existing.file.size === file.size &&
          existing.file.lastModified === file.lastModified
      );
      if (isDuplicate) {
        messages.push(`"${file.name}" ya se encontraba seleccionado y se omitió como duplicado.`);
        continue;
      }

      if (nextList.length >= MAX_BILL_FILES) {
        messages.push(`Se alcanzó el máximo de ${MAX_BILL_FILES} archivos por boleta.`);
        break;
      }

      if (currentTotalBytes + file.size > MAX_TOTAL_FILES_MB * 1024 * 1024) {
        messages.push(`Agregar "${file.name}" supera el límite total de ${MAX_TOTAL_FILES_MB} MB.`);
        continue;
      }

      const pdf = isPdfFile(file);
      nextList.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: pdf ? null : URL.createObjectURL(file),
        isPdf: pdf,
      });
      currentTotalBytes += file.size;
    }

    setSelectedFiles(nextList);
    setFileValidationMsg(messages.length > 0 ? messages.join(' ') : null);
    setUploadError(null);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFilesToSelection(e.target.files);
    }
    // Resetear input para permitir volver a seleccionar el mismo archivo si fue eliminado
    e.target.value = '';
  };

  const handleReplaceInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const replacement = e.target.files?.[0];
    if (!replacement || !replacingFileId) {
      setReplacingFileId(null);
      e.target.value = '';
      return;
    }

    if (!isSupportedBillFile(replacement)) {
      setFileValidationMsg(`"${replacement.name}" tiene un formato no compatible (use JPG, PNG, WEBP o PDF).`);
      setReplacingFileId(null);
      e.target.value = '';
      return;
    }

    if (replacement.size > MAX_SINGLE_FILE_MB * 1024 * 1024) {
      setFileValidationMsg(`"${replacement.name}" supera el límite de ${MAX_SINGLE_FILE_MB} MB por archivo.`);
      setReplacingFileId(null);
      e.target.value = '';
      return;
    }

    setSelectedFiles(prev =>
      prev.map(item => {
        if (item.id !== replacingFileId) return item;
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
        const pdf = isPdfFile(replacement);
        return {
          ...item,
          file: replacement,
          previewUrl: pdf ? null : URL.createObjectURL(replacement),
          isPdf: pdf,
        };
      })
    );
    setFileValidationMsg(null);
    setUploadError(null);
    setReplacingFileId(null);
    e.target.value = '';
  };

  const handleRemoveFile = (id: string) => {
    setSelectedFiles(prev => {
      const target = prev.find(item => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter(item => item.id !== id);
    });
    setFileValidationMsg(null);
  };

  const handleMoveFile = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= selectedFiles.length) return;
    setSelectedFiles(prev => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUploading) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isUploading) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFilesToSelection(e.dataTransfer.files);
    }
  };

  // Análisis conjunto de todos los archivos seleccionados como una sola boleta eléctrica
  const handleAnalyzeSelectedFiles = async () => {
    if (selectedFiles.length === 0 || isUploading) return;

    setIsUploading(true);
    setUploadError(null);
    setRequiresConfig(null);
    setAnalysisWarnings([]);

    const result = await requestBillAnalysis(selectedFiles.map(item => item.file));
    setIsUploading(false);

    if (!result.success || !result.data) {
      // Mantener los archivos seleccionados para permitir reintentar o reemplazar páginas borrosas
      setUploadError(result.error || 'No fue posible extraer los datos de la boleta.');
      if (result.requiresConfig) {
        setRequiresConfig(result.requiresConfig);
      }
      return;
    }

    const data = result.data;
    if (Array.isArray(data.warnings) && data.warnings.length > 0) {
      setAnalysisWarnings(data.warnings);
    }

    // Mapear el historial extraído a la ventana móvil cronológica de 13 meses consecutivos
    const { history, usedSingleBillEstimation } = mapExtractedHistoryTo13Months({
      extractedHistory: data.monthlyHistory,
      billingPeriodEnd: data.billingPeriodEnd,
      periodConsumptionKWh: data.periodConsumptionKWh !== undefined ? Number(data.periodConsumptionKWh) : null,
      billedDays: data.billedDays !== undefined ? Number(data.billedDays) : null,
    });
    setSingleBillEstimationMethod(usedSingleBillEstimation);

    // Calcular consumo anual usando únicamente los 12 meses correspondientes (sin duplicar el mes 13)
    const annualTotal = calculateAnnualConsumptionKWh(history);

    const updated: BillExtractedData = {
      distributor: {
        value: data.distributor || billData.distributor.value || 'Chilquinta Distribución S.A.',
        origin: data.distributor ? 'extraido_ia' : 'estimado',
        confidence: data.distributor ? 'alta' : 'media',
      },
      supplyAddress: {
        value: data.supplyAddress || 'Dirección de suministro',
        origin: data.supplyAddress ? 'extraido_ia' : 'ingresado_manual',
      },
      comuna: {
        value: data.comuna || billData.comuna.value || 'Quilpué',
        origin: data.comuna ? 'extraido_ia' : 'estimado',
      },
      region: {
        value: data.region || billData.region.value || 'Valparaíso',
        origin: data.region ? 'extraido_ia' : 'estimado',
      },
      billingPeriodStart: {
        value: data.billingPeriodStart || '2026-08-17',
        origin: data.billingPeriodStart ? 'extraido_ia' : 'estimado',
      },
      billingPeriodEnd: {
        value: data.billingPeriodEnd || '2026-09-15',
        origin: data.billingPeriodEnd ? 'extraido_ia' : 'estimado',
      },
      billedDays: {
        value: data.billedDays ? Number(data.billedDays) : 30,
        origin: data.billedDays ? 'extraido_ia' : 'estimado',
      },
      periodConsumptionKWh: {
        value: data.periodConsumptionKWh ? Number(data.periodConsumptionKWh) : 131,
        origin: data.periodConsumptionKWh ? 'extraido_ia' : 'estimado',
      },
      tariffType: {
        value: data.tariffType || 'BT-1A',
        origin: data.tariffType ? 'extraido_ia' : 'estimado',
      },
      energyChargePerKWh: {
        value: data.energyChargePerKWh ? Number(data.energyChargePerKWh) : 253.17,
        origin: data.energyChargePerKWh ? 'extraido_ia' : 'estimado',
      },
      fixedCharge: {
        value: data.fixedCharge ? Number(data.fixedCharge) : 1244,
        origin: data.fixedCharge ? 'extraido_ia' : 'estimado',
      },
      totalAmountCLP: {
        value: data.totalAmountCLP ? Number(data.totalAmountCLP) : 107521,
        origin: data.totalAmountCLP ? 'extraido_ia' : 'estimado',
      },
      monthlyHistory: history,
      estimatedAnnualKWh: Math.round(annualTotal),
      estimationMethodExplanation:
        data.monthlyHistory && data.monthlyHistory.length >= 6
          ? 'Historial mensual extraído directamente de la boleta de luz.'
          : 'Consumo anual estimado a partir de los días facturados y la estacionalidad residencial típica chilena.',
    };

    onUpdateBillData(updated);

    // Si se extrajo Quilpué / Valparaíso, sincronizar automáticamente la ubicación geográfica
    if (onUpdateLocation) {
      const comunaLower = (data.comuna || '').toLowerCase();
      const regionLower = (data.region || '').toLowerCase();
      if (comunaLower.includes('quilpu') || regionLower.includes('valpara')) {
        onUpdateLocation({
          address: data.supplyAddress || 'Peru N 795, Quilpué',
          comuna: data.comuna || 'Quilpué',
          region: 'Valparaíso',
          latitude: -33.0489,
          longitude: -71.4428,
          altitudeMeters: 120,
          isCustomCoordinates: false,
        });
      }
    }
  };

  // Helper para insignia de procedencia
  const renderOriginBadge = (origin: DataOrigin) => {
    switch (origin) {
      case 'extraido_ia':
        return (
          <span className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded font-medium bg-emerald-950 text-emerald-400 border border-emerald-800">
            Extraído por IA
          </span>
        );
      case 'ingresado_manual':
        return (
          <span className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded font-medium bg-blue-950 text-blue-300 border border-blue-800">
            Ingresado Manual
          </span>
        );
      case 'estimado':
      default:
        return (
          <span className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded font-medium bg-amber-950 text-amber-300 border border-amber-800">
            Estimado
          </span>
        );
    }
  };

  // Actualización de un valor mensual individual por índice cronológico en el historial
  const handleMonthlyChange = (recordIdx: number, val: number) => {
    const safeVal = Math.max(0, val || 0);
    const newHistory = [...billData.monthlyHistory];
    newHistory[recordIdx] = {
      ...newHistory[recordIdx],
      consumptionKWh: safeVal,
      origin: 'ingresado_manual',
    };
    const newAnnual = calculateAnnualConsumptionKWh(newHistory);

    onUpdateBillData({
      ...billData,
      monthlyHistory: newHistory,
      estimatedAnnualKWh: newAnnual,
    });
  };

  return (
    <div className="space-y-6">
      {/* Encabezado del paso */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <Zap className="w-5 h-5 text-amber-400" />
              <span>Paso 1: Ingreso de Consumo y Datos de la Boleta</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Suba una fotografía o documento PDF de su boleta de luz chilena (Enel, CGE, Chilquinta, Saesa, etc.) o ingrese los valores manualmente.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setManualMode(!manualMode)}
            className="self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center space-x-1.5"
          >
            <Edit3 className="w-3.5 h-3.5 text-blue-400" />
            <span>{manualMode ? 'Volver a Subir Boleta' : 'Ingreso Manual Directo'}</span>
          </button>
        </div>
      </div>

      {/* Alerta de advertencia tarifaria metodológica */}
      <div className="bg-amber-950/40 border border-amber-800/60 rounded-xl p-4 flex items-start space-x-3 text-amber-200 text-xs">
        <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-300">Rigor metodológico sobre tarifas:</span> El monto total a pagar dividido por los kWh consumidos{' '}
          <strong className="text-amber-100">NO</strong> representa la tarifa marginal exacta ($/kWh) de energía evitada, ya que incluye cargo fijo mensual, arriendo de medidor, cargos por transmisión troncal, intereses o saldos anteriores. Esta plataforma separa el cargo de energía del total facturado.
        </div>
      </div>

      {/* Zona de subida múltiple de archivos (cuando no está en modo manual puro) */}
      {!manualMode && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`bg-slate-900 border border-dashed transition-colors rounded-xl p-6 text-center ${
            isDragging
              ? 'border-amber-400 bg-amber-950/20'
              : 'border-slate-700 hover:border-amber-500/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
            onChange={handleFileInputChange}
            className="hidden"
            id="bill-file-input"
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
            onChange={handleReplaceInputChange}
            className="hidden"
            id="bill-file-replace-input"
          />

          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400">
              {isUploading ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Upload className="w-6 h-6" />}
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-200">
                {isUploading
                  ? `Analizando conjuntamente ${selectedFiles.length} archivo${selectedFiles.length === 1 ? '' : 's'} como una sola boleta...`
                  : 'Seleccione o arrastre una o varias páginas de su boleta eléctrica'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Puede subir múltiples fotografías (JPG, PNG, WEBP) y/o documentos PDF de la misma boleta. Máx. {MAX_BILL_FILES} archivos ({MAX_TOTAL_FILES_MB} MB total).
              </p>
            </div>

            {/* Botones de selección cuando aún no hay archivos */}
            {selectedFiles.length === 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  Seleccionar Archivos (PDF / Imágenes)
                </button>
              </div>
            )}
          </div>

          {/* Lista y vista previa de archivos seleccionados */}
          {selectedFiles.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-800 text-left space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-semibold text-slate-200">
                    Páginas de la boleta seleccionadas
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    {selectedFiles.length} {selectedFiles.length === 1 ? 'archivo' : 'archivos'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isUploading || selectedFiles.length >= MAX_BILL_FILES}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>Agregar más archivos</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {selectedFiles.map((item, idx) => (
                  <div
                    key={item.id}
                    className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 flex items-center space-x-3"
                  >
                    {/* Miniatura o ícono PDF */}
                    <div className="w-12 h-12 rounded-md bg-slate-900 border border-slate-700 flex-shrink-0 overflow-hidden flex items-center justify-center">
                      {item.isPdf || !item.previewUrl ? (
                        <FileText className="w-6 h-6 text-amber-400" />
                      ) : (
                        <img
                          src={item.previewUrl}
                          alt={`Página ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>

                    {/* Información del archivo */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700">
                          Pág. {idx + 1}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatFileSize(item.file.size)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 font-medium truncate mt-1" title={item.file.name}>
                        {item.file.name}
                      </p>
                    </div>

                    {/* Controles de orden, reemplazo y eliminación */}
                    <div className="flex flex-col space-y-1 flex-shrink-0">
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          disabled={isUploading || idx === 0}
                          onClick={() => handleMoveFile(idx, -1)}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="Mover arriba"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={isUploading || idx === selectedFiles.length - 1}
                          onClick={() => handleMoveFile(idx, 1)}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer"
                          title="Mover abajo"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => {
                            setReplacingFileId(item.id);
                            replaceInputRef.current?.click();
                          }}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-blue-300 disabled:opacity-30 cursor-pointer"
                          title="Reemplazar archivo"
                        >
                          <RefreshCw className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => handleRemoveFile(item.id)}
                          className="p-1 rounded bg-slate-800 hover:bg-red-950 text-red-400 disabled:opacity-30 cursor-pointer"
                          title="Eliminar archivo"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Botón único de análisis conjunto */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2">
                <p className="text-[11px] text-slate-400">
                  Todos los archivos se procesarán juntos como una sola boleta eléctrica.
                </p>
                <button
                  type="button"
                  disabled={isUploading || selectedFiles.length === 0}
                  onClick={handleAnalyzeSelectedFiles}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-2"
                >
                  {isUploading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Analizando con IA...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        Analizar Boleta ({selectedFiles.length} {selectedFiles.length === 1 ? 'archivo' : 'archivos'})
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Avisos de validación de archivos (duplicados, formato, tamaño) */}
          {fileValidationMsg && (
            <div className="mt-4 p-3 bg-amber-950/40 border border-amber-800/70 rounded-lg text-amber-200 text-xs text-left flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <p>{fileValidationMsg}</p>
            </div>
          )}

          {/* Advertencias de la IA (páginas borrosas, datos faltantes o contradictorios) */}
          {analysisWarnings.length > 0 && (
            <div className="mt-4 p-3 bg-amber-950/40 border border-amber-700/80 rounded-lg text-amber-200 text-xs text-left space-y-1">
              <p className="font-semibold text-amber-300 flex items-center space-x-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Observaciones del análisis conjunto (revise los campos extraídos):</span>
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-amber-100/90">
                {analysisWarnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Mensajes de error o credencial */}
          {uploadError && (
            <div className="mt-4 p-3 bg-red-950/50 border border-red-800/80 rounded-lg text-red-200 text-xs text-left">
              <p className="font-semibold text-red-300">Aviso del sistema:</p>
              <p className="mt-0.5">{uploadError}</p>
              <p className="mt-1 text-red-300/80">
                Sus archivos seleccionados se mantienen cargados para que pueda reintentar o reemplazar alguna imagen.
              </p>
              {requiresConfig && (
                <p className="mt-2 text-slate-300 bg-slate-900/80 p-2 rounded border border-slate-800">
                  Puede continuar completando los campos manualmente en el formulario a continuación sin necesidad de configurar claves.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Formulario de confirmación y edición de datos extraídos */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <FileCheck className="w-4 h-4 text-emerald-400" />
            <span>Datos Técnicos y Tarifarios Confirmados</span>
          </h3>
          <span className="text-xs text-slate-400">
            Total anual estimado: <strong className="text-amber-400">{billData.estimatedAnnualKWh.toLocaleString('es-CL')} kWh/año</strong>
          </span>
        </div>

        {/* Grilla de campos principales con trazabilidad */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Distribuidora */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-slate-400 flex items-center space-x-1">
                <Building className="w-3.5 h-3.5 text-slate-500" />
                <span>Empresa Distribuidora</span>
              </label>
              {renderOriginBadge(billData.distributor.origin)}
            </div>
            <input
              type="text"
              value={billData.distributor.value}
              onChange={e =>
                onUpdateBillData({
                  ...billData,
                  distributor: { value: e.target.value, origin: 'ingresado_manual' },
                })
              }
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
              placeholder="Ej. Enel Distribución Chile, CGE"
            />
          </div>

          {/* Tarifa Eléctrica */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-slate-400 flex items-center space-x-1">
                <Info className="w-3.5 h-3.5 text-slate-500" />
                <span>Tipo de Tarifa</span>
              </label>
              {renderOriginBadge(billData.tariffType.origin)}
            </div>
            <input
              type="text"
              value={billData.tariffType.value}
              onChange={e =>
                onUpdateBillData({
                  ...billData,
                  tariffType: { value: e.target.value, origin: 'ingresado_manual' },
                })
              }
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
              placeholder="Ej. BT1 (Baja Tensión Residencial)"
            />
          </div>

          {/* Consumo del Período en kWh */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-slate-400 flex items-center space-x-1">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Consumo del Período (kWh)</span>
              </label>
              {renderOriginBadge(billData.periodConsumptionKWh.origin)}
            </div>
            <input
              type="number"
              value={billData.periodConsumptionKWh.value}
              onChange={e =>
                onUpdateBillData({
                  ...billData,
                  periodConsumptionKWh: { value: Number(e.target.value), origin: 'ingresado_manual' },
                })
              }
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Días Facturados */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-slate-400 flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>Días Facturados</span>
              </label>
              {renderOriginBadge(billData.billedDays.origin)}
            </div>
            <input
              type="number"
              value={billData.billedDays.value}
              onChange={e =>
                onUpdateBillData({
                  ...billData,
                  billedDays: { value: Number(e.target.value), origin: 'ingresado_manual' },
                })
              }
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Monto Total Facturado */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-slate-400 flex items-center space-x-1">
                <DollarSign className="w-3.5 h-3.5 text-slate-500" />
                <span>Total Factura Boleta (CLP $)</span>
              </label>
              {renderOriginBadge(billData.totalAmountCLP.origin)}
            </div>
            <input
              type="number"
              value={billData.totalAmountCLP.value}
              onChange={e =>
                onUpdateBillData({
                  ...billData,
                  totalAmountCLP: { value: Number(e.target.value), origin: 'ingresado_manual' },
                })
              }
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Explicación de procedimiento en caso de boleta única */}
        {singleBillEstimationMethod && (
          <div className="bg-blue-950/30 border border-blue-800/40 rounded-lg p-3 text-xs text-blue-200">
            <p className="font-semibold text-blue-300">Estimación estacional a partir de 1 boleta:</p>
            <p className="mt-1 text-slate-300">
              Al contar con una única boleta de {billData.billedDays.value} días y {billData.periodConsumptionKWh.value} kWh, la plataforma proyectó los meses restantes mediante la ponderación estacional residencial de Chile (mayor demanda en meses invernales por iluminación y calefacción). Puede ajustar cualquier mes en la tabla inferior.
            </p>
          </div>
        )}

        {/* Tabla editable de los 13 meses consecutivos de consumo */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Historial Mensual de Consumo (kWh)
            </h4>
            <span className="text-[11px] text-slate-400">
              Haga clic sobre cualquier mes para corregir valores
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {billData.monthlyHistory.map((rec, idx) => {
              const isCurrent = Boolean(rec.isCurrentBillingMonth);
              return (
                <div
                  key={`${rec.monthIndex}-${rec.year ?? idx}-${idx}`}
                  className={`rounded-lg p-2.5 flex flex-col justify-between border ${
                    isCurrent
                      ? 'bg-amber-950/25 border-amber-500/60'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                    <span className="text-xs font-bold text-slate-200 leading-tight">
                      {rec.monthName}
                      {rec.year ? <span className="text-slate-400 font-semibold"> {rec.year}</span> : null}
                    </span>
                    {renderOriginBadge(rec.origin)}
                  </div>
                  {isCurrent && (
                    <div className="mb-1.5">
                      <span className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        Mes actual
                      </span>
                    </div>
                  )}
                  <div className="flex items-center space-x-1 mt-1">
                    <input
                      type="number"
                      min="0"
                      value={rec.consumptionKWh}
                      onChange={e => handleMonthlyChange(idx, Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-amber-300 font-semibold focus:outline-none focus:border-amber-500 text-right"
                    />
                    <span className="text-[10px] text-slate-400">kWh</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Botón de confirmación y avance */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onProceedToNextStep}
          className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center space-x-2 cursor-pointer"
        >
          <span>Confirmar Datos y Continuar a Ubicación</span>
          <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
