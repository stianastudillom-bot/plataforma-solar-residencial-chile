/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Cliente HTTP para comunicarse con las rutas del servidor /api/*
 */

export interface BillAnalysisResult {
  distributor?: string;
  supplyAddress?: string;
  comuna?: string;
  region?: string;
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  billedDays?: number;
  periodConsumptionKWh?: number;
  tariffType?: string;
  energyChargePerKWh?: number;
  fixedCharge?: number;
  totalAmountCLP?: number;
  monthlyHistory?: Array<{ monthName: string; year?: number; consumptionKWh: number }>;
  warnings?: string[];
  confidenceNotes?: string;
}

export interface PanelAnalysisResult {
  thermomagneticBreakersVisible: boolean;
  breakerRatings: string[];
  differentialProtectionsVisible: boolean;
  differentialHas30mA: boolean;
  groundBarVisible: boolean;
  labelingStatus: 'adecuada' | 'parcial' | 'ausente';
  generalApparentCondition: string;
  unidentifiableElements: string[];
  secNormativeReferences: string[];
  professionalInspectionRequired: string[];
  preliminaryDisclaimer: string;
}

// Convierte un archivo File/Blob a base64 limpio (sin prefijo data:...)
export async function fileToBase64(file: File): Promise<{ base64Data: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const parts = result.split(',');
      const base64Data = parts[1] || '';

      let detectedMime = file.type;
      if (!detectedMime) {
        const lowerName = (file.name || '').toLowerCase();
        if (lowerName.endsWith('.pdf')) {
          detectedMime = 'application/pdf';
        } else if (lowerName.endsWith('.png')) {
          detectedMime = 'image/png';
        } else if (lowerName.endsWith('.webp')) {
          detectedMime = 'image/webp';
        } else {
          detectedMime = 'image/jpeg';
        }
      }

      resolve({ base64Data, mimeType: detectedMime });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function requestBillAnalysis(filesInput: File | File[]): Promise<{
  success: boolean;
  data?: BillAnalysisResult;
  error?: string;
  requiresConfig?: string;
}> {
  try {
    const fileList = Array.isArray(filesInput) ? filesInput : [filesInput];
    if (fileList.length === 0) {
      return { success: false, error: 'Debe seleccionar al menos un archivo para analizar.' };
    }

    const encodedFiles = await Promise.all(
      fileList.map(async (file) => {
        const { base64Data, mimeType } = await fileToBase64(file);
        return { base64Data, mimeType, fileName: file.name };
      })
    );

    const res = await fetch('/api/gemini/bill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: encodedFiles }),
    });

    const json = await res.json();
    if (!res.ok) {
      return {
        success: false,
        error: json.error || `Error del servidor HTTP ${res.status}`,
        requiresConfig: json.requiresConfig,
      };
    }

    return { success: true, data: json.data };
  } catch (err: any) {
    return {
      success: false,
      error: `Error al procesar los archivos: ${err?.message || 'Fallo de red'}`,
    };
  }
}

export async function requestSwitchboardAnalysis(file: File): Promise<{
  success: boolean;
  data?: PanelAnalysisResult;
  error?: string;
  requiresConfig?: string;
}> {
  try {
    const { base64Data, mimeType } = await fileToBase64(file);

    const res = await fetch('/api/gemini/panel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64Data, mimeType }),
    });

    const json = await res.json();
    if (!res.ok) {
      return {
        success: false,
        error: json.error || `Error del servidor HTTP ${res.status}`,
        requiresConfig: json.requiresConfig,
      };
    }

    return { success: true, data: json.data };
  } catch (err: any) {
    return {
      success: false,
      error: `Error al procesar fotografía del tablero: ${err?.message || 'Fallo de red'}`,
    };
  }
}

export async function fetchPVGISApi(
  lat: number,
  lon: number,
  angle: number,
  aspect: number,
  peakpower: number,
  loss: number
): Promise<{
  success: boolean;
  data?: any;
  error?: string;
  fallbackAvailable?: boolean;
}> {
  try {
    const query = new URLSearchParams({
      lat: lat.toFixed(4),
      lon: lon.toFixed(4),
      angle: angle.toFixed(1),
      aspect: aspect.toFixed(1),
      peakpower: peakpower.toFixed(2),
      loss: loss.toFixed(1),
    });

    const res = await fetch(`/api/pvgis?${query.toString()}`);
    const json = await res.json();

    if (!res.ok) {
      return {
        success: false,
        error: json.error || `PVGIS no disponible (HTTP ${res.status})`,
        fallbackAvailable: true,
      };
    }

    return { success: true, data: json.data };
  } catch (err: any) {
    return {
      success: false,
      error: `Error de conexión con servicio PVGIS: ${err?.message}`,
      fallbackAvailable: true,
    };
  }
}
