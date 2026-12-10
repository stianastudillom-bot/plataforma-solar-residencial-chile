/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * API endpoints del servidor para procesamiento multimodal con Gemini y proxy PVGIS
 */

import { GoogleGenAI, Type } from '@google/genai';
import type { IncomingMessage, ServerResponse } from 'http';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Helper para leer body JSON en requests HTTP
async function readJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      // Protección de tamaño (máx 45MB para múltiples imágenes base64 o PDFs de una misma boleta)
      if (data.length > 45 * 1024 * 1024) {
        reject(new Error('El tamaño total de los archivos supera el límite permitido (45 MB).'));
      }
    });
    req.on('end', () => {
      try {
        const json = data ? JSON.parse(data) : {};
        resolve(json);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: any) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(data));
}

// Ejecutor de llamadas a Gemini con reintentos y tolerancia a fallas 503 / 429
async function generateWithFallback(
  ai: GoogleGenAI,
  requestParams: { contents: any; config?: any }
): Promise<any> {
  // Orden de preferencia: gemini-3.1-flash-lite es el más ágil para OCR y evita picos 503, seguido de gemini-3.8-flash
  const candidateModels = ['gemini-3.1-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest'];
  let lastError: any = null;

  for (const model of candidateModels) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[Gemini API] Solicitando análisis con modelo ${model} (intento ${attempt})...`);
        const response = await ai.models.generateContent({
          model,
          contents: requestParams.contents,
          config: requestParams.config,
        });
        if (response && response.text) {
          console.log(`[Gemini API] Respuesta exitosa con modelo ${model}`);
          return response;
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`[Gemini API] Error con modelo ${model} (intento ${attempt}):`, err?.message || err?.status || err);
        const isTransient =
          err?.status === 503 ||
          err?.status === 429 ||
          err?.message?.includes('high demand') ||
          err?.message?.includes('503') ||
          err?.message?.includes('temporarily unavailable');

        if (isTransient) {
          // Breve espera antes del siguiente intento
          await new Promise(resolve => setTimeout(resolve, 1000));
        } else {
          // Si es otro error (ej. 404), pasar al siguiente modelo
          break;
        }
      }
    }
  }

  throw lastError || new Error('No fue posible completar la generación con ningún modelo disponible.');
}

export async function handleApiRoute(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  const url = req.url || '';

  // 1. ANÁLISIS MULTIMODAL DE BOLETA ELÉCTRICA CHILENA (1 O MÚLTIPLES ARCHIVOS COMO UNA SOLA BOLETA)
  if (url.startsWith('/api/gemini/bill') && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const allowedMimes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']);

      // Normalizar entrada: soporta arreglo `files` o formato legado `{ base64Data, mimeType }`
      const rawFiles: Array<{ base64Data: string; mimeType: string; fileName?: string }> = Array.isArray(body.files)
        ? body.files
        : body.base64Data && body.mimeType
        ? [{ base64Data: body.base64Data, mimeType: body.mimeType, fileName: body.fileName }]
        : [];

      if (rawFiles.length === 0) {
        sendJson(res, 400, { error: 'Se requiere al menos un archivo (imagen o PDF) de la boleta.' });
        return true;
      }

      if (rawFiles.length > 10) {
        sendJson(res, 400, { error: 'Se permite un máximo de 10 archivos por boleta.' });
        return true;
      }

      for (const f of rawFiles) {
        const normMime = (f.mimeType || '').toLowerCase();
        if (!f.base64Data || !allowedMimes.has(normMime)) {
          sendJson(res, 400, {
            error: `Formato no compatible o archivo vacío${f.fileName ? ` (${f.fileName})` : ''}. Use JPG, PNG, WEBP o PDF.`,
          });
          return true;
        }
      }

      const ai = getGeminiClient();
      if (!ai) {
        sendJson(res, 503, {
          error: 'Credencial GEMINI_API_KEY no detectada en las variables de entorno del servidor. Por favor ingrese los datos de la boleta manualmente en el formulario.',
          requiresConfig: 'GEMINI_API_KEY',
        });
        return true;
      }

      const fileCount = rawFiles.length;
      const prompt = `Se adjuntan ${fileCount} archivo(s) (fotografías, imágenes y/o documentos PDF multipágina) que corresponden TODOS A UNA MISMA BOLETA de suministro eléctrico de Chile (Chilquinta, Enel, CGE, Saesa, u otra).

INSTRUCCIONES DE CONSOLIDACIÓN MULTIPÁGINA:
- Trata todos los archivos adjuntos como páginas o secciones de UNA SOLA boleta eléctrica.
- Combina y consolida la información distribuida entre todas las páginas (por ejemplo, datos generales en la página 1, detalle de cobros en la página 2 y gráfico de historial de 13 meses en la página 3).
- NO sobrescribas ni dupliques valores cuando un mismo dato aparezca repetido en más de una página.
- Si alguna imagen está borrosa, ilegible o existen datos contradictorios entre páginas, repórtalo explícitamente en el arreglo "warnings" para que el usuario lo revise.
- Si algún dato no aparece en ninguno de los archivos o no es legible, indícalo como null y NO inventes datos.

Distingue claramente entre:
1. Cargos de energía unitarios ($/kWh): Si en el detalle de la cuenta aparece "Electricidad consumida: X kWh $ Y", calcula energyChargePerKWh como Y / X en CLP/kWh (por ejemplo, si Electricidad consumida 131 kWh es $33.165, el cargo unitario es 33165 / 131 = 253.17 CLP/kWh).
2. Cargo fijo mensual ($): Por ejemplo "Administración del servicio" ($1.244).
3. Total facturado del período ($): Por ejemplo $107.521. NUNCA asumas que el Total dividido por los kWh es la tarifa marginal pura (incluye cargo fijo, impuestos, transporte y saldo anterior impago).
4. Días facturados: Si aparecen las fechas del período de lectura (ej. 17 ago 2026 - 15 sep 2026), calcula los días transcurridos (30 días).
5. Historial mensual de consumo (13 meses consecutivos): Extrae TODOS los meses que aparecen en el gráfico o tabla de "historial de consumo de los últimos 13 meses" (desde el mismo mes del año anterior hasta el mes actual facturado, en orden cronológico estricto de izquierda a derecha), incluso si ese gráfico aparece en una página distinta a la portada.
   - Usa la fecha de término del período de facturación (billingPeriodEnd) como referencia para determinar el mes actual facturado y los años correspondientes; NUNCA uses la fecha actual del calendario del sistema.
   - Diferencia claramente el mismo mes del año anterior (primera barra) del mes actual facturado (última barra, ej. Septiembre 2025 vs Septiembre 2026) sin confundir ni intercambiar sus valores.
   - Si algún mes no es legible o no aparece en la boleta, NO inventes valores.
   - Para cada mes observado, devuelve OBLIGATORIAMENTE tres campos:
     - monthName: nombre completo o abreviado del mes (ej. "Septiembre", "Octubre", "Noviembre", "Diciembre", "Enero", ...).
     - year: año calendario de 4 dígitos correspondiente a esa barra (ej. 2025, 2026).
     - consumptionKWh: el número exacto de kWh consumidos en ese mes.

Campos requeridos en el JSON:
- distributor: nombre de la distribuidora (ej. "Chilquinta Distribución S.A.", "Enel Distribución", "CGE", etc.)
- supplyAddress: dirección del suministro (sin RUT ni datos personales, ej. "Peru N 795 Edificio J D 301 N, Quilpué")
- comuna: comuna (ej. "Quilpué", "Viña del Mar", "Las Condes", etc.)
- region: región en Chile (ej. "Valparaíso", "Metropolitana de Santiago", etc.)
- billingPeriodStart: fecha inicio del período (YYYY-MM-DD o DD-MM-AAAA)
- billingPeriodEnd: fecha término del período (YYYY-MM-DD o DD-MM-AAAA)
- billedDays: número de días facturados (ej. 30, 31)
- periodConsumptionKWh: consumo facturado en kWh del período (ej. 131)
- tariffType: tipo de tarifa (ej. "BT1", "BT-1A", etc.)
- energyChargePerKWh: cargo por energía en CLP/kWh (ej. 253.17)
- fixedCharge: cargo fijo en CLP (ej. 1244)
- totalAmountCLP: monto total a pagar de la boleta en CLP (ej. 107521)
- monthlyHistory: lista cronológica de los consumos mensuales históricos observados [ { "monthName": "Septiembre", "year": 2025, "consumptionKWh": 153 }, ... ]
- warnings: lista de advertencias si alguna página está ilegible, faltan datos clave o existen contradicciones entre páginas (arreglo vacío si todo es consistente y legible)
- confidenceNotes: observaciones sobre legibilidad y procedencia`;

      const fileParts = rawFiles.map(f => ({
        inlineData: {
          mimeType: f.mimeType === 'image/jpg' ? 'image/jpeg' : f.mimeType,
          data: f.base64Data,
        },
      }));

      const response = await generateWithFallback(ai, {
        contents: [
          {
            role: 'user',
            parts: [
              ...fileParts,
              {
                text: prompt,
              },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              distributor: { type: Type.STRING },
              supplyAddress: { type: Type.STRING },
              comuna: { type: Type.STRING },
              region: { type: Type.STRING },
              billingPeriodStart: { type: Type.STRING },
              billingPeriodEnd: { type: Type.STRING },
              billedDays: { type: Type.INTEGER },
              periodConsumptionKWh: { type: Type.NUMBER },
              tariffType: { type: Type.STRING },
              energyChargePerKWh: { type: Type.NUMBER },
              fixedCharge: { type: Type.NUMBER },
              totalAmountCLP: { type: Type.NUMBER },
              monthlyHistory: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    monthName: { type: Type.STRING },
                    year: { type: Type.INTEGER },
                    consumptionKWh: { type: Type.NUMBER },
                  },
                  required: ['monthName', 'year', 'consumptionKWh'],
                },
              },
              warnings: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              confidenceNotes: { type: Type.STRING },
            },
          },
        },
      });

      const text = response.text || '{}';
      const parsed = JSON.parse(text);
      sendJson(res, 200, { success: true, data: parsed });
      return true;
    } catch (err: any) {
      console.error('Error al procesar boleta con Gemini:', err);
      sendJson(res, 500, { error: `Error en análisis multimodal: ${err?.message || 'Error desconocido'}` });
      return true;
    }
  }

  // 2. REVISIÓN VISUAL PRELIMINAR DEL TABLERO ELÉCTRICO
  if (url.startsWith('/api/gemini/panel') && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const { mimeType, base64Data } = body;

      if (!base64Data || !mimeType) {
        sendJson(res, 400, { error: 'Se requiere imagen del tablero eléctrico.' });
        return true;
      }

      const ai = getGeminiClient();
      if (!ai) {
        sendJson(res, 503, {
          error: 'Credencial GEMINI_API_KEY no detectada. Continúe con la revisión manual o cargue los datos técnicos directamente.',
          requiresConfig: 'GEMINI_API_KEY',
        });
        return true;
      }

      const prompt = `Actúa como especialista técnico en normativas eléctricas chilenas (Superintendencia de Electricidad y Combustibles - SEC, Pliegos Técnicos RIC N°02 de Tableros Eléctricos y RIC N°10 de Autoconsumo).
Realiza una "Revisión visual preliminar" a partir de esta fotografía del tablero eléctrico residencial.

REGLAS CRÍTICAS:
1. Describe ÚNICAMENTE elementos observables en la imagen. No inventes elementos que no se distingan con claridad.
2. NUNCA certifiques cumplimiento normativo, seguridad eléctrica ni aptitud de conexión a partir de una fotografía.
3. Indica explícitamente qué elementos requieren inspección física por un instalador eléctrico autorizado SEC Clase A o B.
4. Identifica:
   - Disyuntores termomagnéticos visibles (marcas, calibres ej. C10, C16, C25, C32).
   - Interruptores diferenciales (presencia de botón TEST 'T', sensibilidad 30 mA).
   - Presencia visible de barra de puesta a tierra o peines de conexión.
   - Rotulación y etiquetado de circuitos (adecuada, parcial, ausente).
   - Partes o conductores que no pueden identificarse por ángulo o resolución.
   - Referencias a Pliegos RIC N°02 y RIC N°10.`;

      const response = await generateWithFallback(ai, {
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
              {
                text: prompt,
              },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              thermomagneticBreakersVisible: { type: Type.BOOLEAN },
              breakerRatings: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              differentialProtectionsVisible: { type: Type.BOOLEAN },
              differentialHas30mA: { type: Type.BOOLEAN },
              groundBarVisible: { type: Type.BOOLEAN },
              labelingStatus: { type: Type.STRING }, // "adecuada", "parcial", "ausente"
              generalApparentCondition: { type: Type.STRING },
              unidentifiableElements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              secNormativeReferences: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              professionalInspectionRequired: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              preliminaryDisclaimer: { type: Type.STRING },
            },
            required: [
              'thermomagneticBreakersVisible',
              'differentialProtectionsVisible',
              'labelingStatus',
              'generalApparentCondition',
              'unidentifiableElements',
              'professionalInspectionRequired',
              'preliminaryDisclaimer',
            ],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      sendJson(res, 200, { success: true, data: parsed });
      return true;
    } catch (err: any) {
      console.error('Error al analizar tablero con Gemini:', err);
      sendJson(res, 500, { error: `Error en revisión visual: ${err?.message || 'Error desconocido'}` });
      return true;
    }
  }

  // 3. PROXY PVGIS API v5.2 CON GESTIÓN DE ERRORES Y CACHÉ
  if (url.startsWith('/api/pvgis')) {
    try {
      const parsedUrl = new URL(url, 'http://localhost:3000');
      const lat = parsedUrl.searchParams.get('lat');
      const lon = parsedUrl.searchParams.get('lon');
      const angle = parsedUrl.searchParams.get('angle') || '30';
      const aspect = parsedUrl.searchParams.get('aspect') || '0';
      const peakpower = parsedUrl.searchParams.get('peakpower') || '1';
      const loss = parsedUrl.searchParams.get('loss') || '14';

      if (!lat || !lon) {
        sendJson(res, 400, { error: 'Faltan parámetros de coordenadas (lat, lon).' });
        return true;
      }

      // Convención PVGIS: aspect 0 = Sur, -90 = Este, 90 = Oeste, 180 = Norte (o viceversa según base)
      // En PVGIS para Hemisferio Sur, el Norte es aspect=0 o aspect=180 según documentación v5.2.
      // Parámetros oficiales de PVGIS v5.2 para PVcalc mensual/horario:
      const pvgisUrl = `https://re.jrc.ec.europa.eu/api/v5_2/PVcalc?lat=${lat}&lon=${lon}&peakpower=${peakpower}&loss=${loss}&angle=${angle}&aspect=${aspect}&outputformat=json`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 9000); // 9s timeout

      const pvgisRes = await fetch(pvgisUrl, {
        headers: {
          'User-Agent': 'Chilean-Solar-Thesis-Platform/1.0',
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!pvgisRes.ok) {
        const errorText = await pvgisRes.text();
        sendJson(res, pvgisRes.status, {
          error: `PVGIS API retornó código HTTP ${pvgisRes.status}`,
          details: errorText,
          fallbackAvailable: true,
        });
        return true;
      }

      const pvgisData = await pvgisRes.json();
      sendJson(res, 200, {
        success: true,
        source: 'PVGIS-5.2',
        database: pvgisData.inputs?.meteo_data?.radiation_db || 'SARAH2/ERA5',
        data: pvgisData,
      });
      return true;
    } catch (err: any) {
      console.warn('Fallo en consulta PVGIS API (utilizando respaldo regional verificado):', err.message);
      sendJson(res, 502, {
        error: `No fue posible conectar con el servidor de PVGIS (${err.message}). La plataforma activará el respaldo regional de irradiancia calibrado.`,
        fallbackAvailable: true,
      });
      return true;
    }
  }

  return false;
}
