/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Repositorio de referencias técnicas, normativas y científicas verificables
 */

export interface AcademicReference {
  id: string;
  institutionOrAuthor: string;
  title: string;
  publicationOrEntity: string;
  yearOrVersion: string;
  url: string;
  applicationUsage: string;
}

export const TECHNICAL_REFERENCES: AcademicReference[] = [
  {
    id: 'ref-ley-21118',
    institutionOrAuthor: 'Ministerio de Energía de Chile',
    title: 'Ley N° 21.118: Modifica la Ley N° 20.571 con el objeto de incentivar el desarrollo de las generaciones residenciales',
    publicationOrEntity: 'Diario Oficial de la República de Chile',
    yearOrVersion: '2018 (Vigente 2026)',
    url: 'https://www.bcn.cl/leychile/navegar?idNorma=1125298',
    applicationUsage: 'Marco regulatorio para la inyección y valorización de excedentes energéticos domiciliarios (Net Billing) hasta 300 kW.',
  },
  {
    id: 'ref-sec-ric10',
    institutionOrAuthor: 'Superintendencia de Electricidad y Combustibles (SEC)',
    title: 'Pliego Técnico Normativo RIC N° 10: Instalaciones de Autoconsumo y Generación Distribuida',
    publicationOrEntity: 'Reglamento de Seguridad de las Instalaciones Eléctricas (Decreto Supremo N° 109)',
    yearOrVersion: '2021',
    url: 'https://www.sec.cl/normativas/pliegos-tecnicos-normativos/',
    applicationUsage: 'Exigencias de protecciones anti-isla, conexionado de tableros, rotulación y tramitación del formulario TE4.',
  },
  {
    id: 'ref-sec-ric02',
    institutionOrAuthor: 'Superintendencia de Electricidad y Combustibles (SEC)',
    title: 'Pliego Técnico Normativo RIC N° 02: Tableros Eléctricos',
    publicationOrEntity: 'Superintendencia de Electricidad y Combustibles',
    yearOrVersion: '2021',
    url: 'https://www.sec.cl/normativas/pliegos-tecnicos-normativos/',
    applicationUsage: 'Criterios de seguridad en tableros generales, disyuntores termomagnéticos, protectores diferenciales de 30 mA y barra de tierra.',
  },
  {
    id: 'ref-cne-tarifas',
    institutionOrAuthor: 'Comisión Nacional de Energía (CNE)',
    title: 'Informes Técnicos Definitivos de Fijación de Fórmulas Tarifarias para Empresas Concesionarias de Distribución',
    publicationOrEntity: 'Comisión Nacional de Energía',
    yearOrVersion: '2025 - 2026',
    url: 'https://www.cne.cl/tarificacion/electrica/',
    applicationUsage: 'Valores base para tarifas residenciales BT1 y valor de inyección de energía según costos de compra de las distribuidoras.',
  },
  {
    id: 'ref-pvgis',
    institutionOrAuthor: 'European Commission - Joint Research Centre (JRC)',
    title: 'PVGIS: Photovoltaic Geographical Information System (API v5.2, bases SARAH2 y ERA5)',
    publicationOrEntity: 'European Commission',
    yearOrVersion: '2024 / 2026',
    url: 'https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis_en',
    applicationUsage: 'API para consulta de radiación solar horaria y transposición a planos inclinados con años meteorológicos típicos.',
  },
  {
    id: 'ref-explorador-solar',
    institutionOrAuthor: 'Ministerio de Energía & Depto. de Geofísica Universidad de Chile',
    title: 'Explorador Solar de Chile',
    publicationOrEntity: 'Gobierno de Chile',
    yearOrVersion: 'Actualización continua',
    url: 'https://solar.minenergia.cl/inicio',
    applicationUsage: 'Validación de la base de irradiancia global horizontal (GHI) regional y factores de inclinación óptima a lo largo de Chile.',
  },
  {
    id: 'ref-duffie-beckman',
    institutionOrAuthor: 'Duffie, J. A., Beckman, W. A., & Blair, N.',
    title: 'Solar Engineering of Thermal Processes, Photovoltaics and Wind (5th Edition)',
    publicationOrEntity: 'John Wiley & Sons',
    yearOrVersion: '2020',
    url: 'https://www.wiley.com/en-us/Solar+Engineering+of+Thermal+Processes%2C+Photovoltaics+and+Wind%2C+5th+Edition-p-9781119540281',
    applicationUsage: 'Ecuaciones de trigonometría solar: ángulo de cenit, ángulo horario, ángulo de declinación y transposición de radiación difusa y directa en superficies inclinadas.',
  },
  {
    id: 'ref-iec-61724',
    institutionOrAuthor: 'International Electrotechnical Commission (IEC)',
    title: 'IEC 61724-1: Photovoltaic system performance - Part 1: Monitoring',
    publicationOrEntity: 'IEC Standard',
    yearOrVersion: '2021',
    url: 'https://webstore.iec.ch/publication/61864',
    applicationUsage: 'Definición estandarizada de métricas: Performance Ratio (PR), Rendimiento Específico (kWh/kWp) y fracciones de balance energético.',
  },
];
