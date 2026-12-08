export type DashboardView = 'map' | 'analytics' | 'sensitivity' | 'methodology';

export type RiskTierKey = 'Low' | 'Moderate' | 'High' | 'Very High';

export interface RiskTierSummary {
  tier: RiskTierKey;
  fsiRange: string;
  areaKm2: number;
  areaSharePct: number;
  buildings: number;
  buildingSharePct: number;
  color: string;
  textColor: string;
  surfaceBg: string;
  description: string;
}

export interface ValidationScenario {
  id: 'main' | 'elevation' | 'canal';
  name: string;
  subtitle: string;
  weights: {
    elevation: number;
    slope: number;
    canal: number;
    urban: number;
  };
  highVeryHighAreaKm2: number;
  atRiskBuildings: number;
  deltaBuildings: number;
}

export interface QuadrantSummary {
  id: string;
  name: string;
  boundsNote: string;
  veryHighCount: number;
  highCount: number;
  totalExposed: number;
  meanFsi: number;
  maxFsi: number;
  center: [number, number];
}

export interface LandmarkPreset {
  id: string;
  label: string;
  subtitle: string;
  center: [number, number];
  zoom: number;
}

export const PROJECT_METADATA = {
  title: 'Flood Risk Area Analysis in the Rangsit Canal Network',
  course: 'CSC475 GIS-Based Spatial Analytics',
  institution: 'Computer Science Program, Rangsit University',
  authors: [
    { name: 'Chaw Sandy Htet', id: '6708392' },
    { name: 'Phyo Thinzar Thaw', id: '6708516' },
  ],
  studyArea: 'Rangsit University & Lak Hok Subdistrict, Pathum Thani, Thailand',
  crs: 'EPSG:32647 (WGS 84 / UTM Zone 47N)',
  displayCrs: 'EPSG:4326 (WGS 84)',
  demSource: 'Copernicus 30 m DEM (COP30 GeoTIFF)',
  vectorSource: 'Overture Maps Cloud Parquet (Release 2026-11-18.0)',
  elevationRangeM: { min: -4.9, max: 24.9 },
  meanFsiScore: 3.25,
  totalAreaKm2: 58.13,
  totalBuildings: 68916,
  totalCanals: 58,
  totalLandUseZones: 488,
  exposedBuildingsCount: 38523,
  exposedAreaKm2: 32.07,
} as const;

export const STUDY_BOUNDS: [[number, number], [number, number]] = [
  [13.939526954146158, 100.55959648440854],
  [14.000527858152383, 100.64042792836538],
];

export const STUDY_CENTER: [number, number] = [
  (STUDY_BOUNDS[0][0] + STUDY_BOUNDS[1][0]) / 2,
  (STUDY_BOUNDS[0][1] + STUDY_BOUNDS[1][1]) / 2,
];

export const LANDMARK_PRESETS: LandmarkPreset[] = [
  {
    id: 'full',
    label: 'Full Study Area',
    subtitle: '58.13 km² bounding extent',
    center: STUDY_CENTER,
    zoom: 13,
  },
  {
    id: 'rsu',
    label: 'Rangsit University',
    subtitle: 'Lak Hok campus & student residential belt',
    center: [13.9648, 100.5876],
    zoom: 15,
  },
  {
    id: 'khlong-rangsit',
    label: 'Khlong Rangsit Prayurasakdi',
    subtitle: 'Primary east-west drainage canal',
    center: [13.9885, 100.6085],
    zoom: 15,
  },
  {
    id: 'khlong-prem',
    label: 'Khlong Prem Prachakon',
    subtitle: 'Western north-south canal corridor',
    center: [13.9722, 100.5795],
    zoom: 15,
  },
  {
    id: 'lakhok-south',
    label: 'Lak Hok High-Density Zone',
    subtitle: 'Highest Very High risk cluster (2,815 buildings)',
    center: [13.9565, 100.5865],
    zoom: 15,
  },
];

export const RISK_TIER_SUMMARY: RiskTierSummary[] = [
  {
    tier: 'Low',
    fsiRange: '< 2.50',
    areaKm2: 5.92,
    areaSharePct: 10.2,
    buildings: 6226,
    buildingSharePct: 9.0,
    color: '#2B83BA',
    textColor: 'text-sky-700',
    surfaceBg: 'bg-sky-50',
    description: 'Higher relative ground elevation with greater distance from primary canals.',
  },
  {
    tier: 'Moderate',
    fsiRange: '2.50 – 3.19',
    areaKm2: 20.14,
    areaSharePct: 34.6,
    buildings: 24167,
    buildingSharePct: 35.1,
    color: '#D97706',
    textColor: 'text-amber-700',
    surfaceBg: 'bg-amber-50',
    description: 'Transitional urban zones with moderate drainage capacity and mid-range elevation.',
  },
  {
    tier: 'High',
    fsiRange: '3.20 – 3.89',
    areaKm2: 24.83,
    areaSharePct: 42.7,
    buildings: 29250,
    buildingSharePct: 42.4,
    color: '#EA580C',
    textColor: 'text-orange-700',
    surfaceBg: 'bg-orange-50',
    description: 'Flat built-up terrain or within 250 m of Khlong Rangsit and feeder canals.',
  },
  {
    tier: 'Very High',
    fsiRange: '3.90 – 5.00',
    areaKm2: 7.24,
    areaSharePct: 12.5,
    buildings: 9273,
    buildingSharePct: 13.5,
    color: '#DC2626',
    textColor: 'text-red-700',
    surfaceBg: 'bg-red-50',
    description: 'Low-lying dense building clusters inside the 100 m immediate canal buffer.',
  },
];

export const VALIDATION_SCENARIOS: ValidationScenario[] = [
  {
    id: 'main',
    name: 'Main Model (Balanced)',
    subtitle: 'Baseline weighted overlay used for Rangsit risk zoning',
    weights: { elevation: 35, slope: 15, canal: 30, urban: 20 },
    highVeryHighAreaKm2: 32.07,
    atRiskBuildings: 38523,
    deltaBuildings: 0,
  },
  {
    id: 'elevation',
    name: 'Elevation-Focused',
    subtitle: 'Emphasizes low-lying topographic basins (+15% elevation weight)',
    weights: { elevation: 50, slope: 15, canal: 20, urban: 15 },
    highVeryHighAreaKm2: 34.37,
    atRiskBuildings: 38363,
    deltaBuildings: -160,
  },
  {
    id: 'canal',
    name: 'Canal-Focused',
    subtitle: 'Emphasizes overbank proximity to waterways (+15% canal weight)',
    weights: { elevation: 20, slope: 15, canal: 45, urban: 20 },
    highVeryHighAreaKm2: 30.29,
    atRiskBuildings: 37180,
    deltaBuildings: -1343,
  },
];

// Computed directly from the 38,523 exposed building centroids in Cell 14
export const FSI_SCORE_HISTOGRAM: Array<{ bin: string; count: number; tier: 'High' | 'Very High' }> = [
  { bin: '3.2', count: 4575, tier: 'High' },
  { bin: '3.3', count: 4757, tier: 'High' },
  { bin: '3.4', count: 4471, tier: 'High' },
  { bin: '3.5', count: 4531, tier: 'High' },
  { bin: '3.6', count: 3893, tier: 'High' },
  { bin: '3.7', count: 3773, tier: 'High' },
  { bin: '3.8', count: 3080, tier: 'High' },
  { bin: '3.9', count: 2490, tier: 'Very High' },
  { bin: '4.0', count: 2059, tier: 'Very High' },
  { bin: '4.1', count: 1739, tier: 'Very High' },
  { bin: '4.2', count: 1197, tier: 'Very High' },
  { bin: '4.3', count: 752, tier: 'Very High' },
  { bin: '4.4', count: 583, tier: 'Very High' },
  { bin: '4.5', count: 312, tier: 'Very High' },
  { bin: '4.6', count: 178, tier: 'Very High' },
  { bin: '4.7', count: 83, tier: 'Very High' },
  { bin: '4.8', count: 40, tier: 'Very High' },
  { bin: '4.9+', count: 10, tier: 'Very High' },
];

export const QUADRANT_EXPOSURE: QuadrantSummary[] = [
  {
    id: 'sw',
    name: 'SW · Rangsit University & Lak Hok South',
    boundsNote: '< 13.970°N, < 100.600°E',
    veryHighCount: 2815,
    highCount: 7473,
    totalExposed: 10288,
    meanFsi: 3.71,
    maxFsi: 4.93,
    center: [13.958, 100.583],
  },
  {
    id: 'se',
    name: 'SE · Khlong Rangsit Prayurasakdi East',
    boundsNote: '< 13.970°N, ≥ 100.600°E',
    veryHighCount: 2233,
    highCount: 8176,
    totalExposed: 10409,
    meanFsi: 3.65,
    maxFsi: 4.88,
    center: [13.956, 100.620],
  },
  {
    id: 'nw',
    name: 'NW · Lak Hok North & Khlong Prem',
    boundsNote: '≥ 13.970°N, < 100.600°E',
    veryHighCount: 2253,
    highCount: 6506,
    totalExposed: 8759,
    meanFsi: 3.69,
    maxFsi: 4.85,
    center: [13.984, 100.582],
  },
  {
    id: 'ne',
    name: 'NE · Rangsit Canal North',
    boundsNote: '≥ 13.970°N, ≥ 100.600°E',
    veryHighCount: 1972,
    highCount: 7095,
    totalExposed: 9067,
    meanFsi: 3.66,
    maxFsi: 5.0,
    center: [13.985, 100.620],
  },
];

export const MCDA_FACTORS = [
  {
    factor: 'Ground Elevation',
    weightPct: 35,
    source: 'Copernicus 30 m DEM (COP30)',
    scoringRule: 'Linear min-max scaling between 2nd and 98th percentiles (-4.9 m to 24.9 m), inverted so lowest elevations score 5.0.',
    rationale: 'Low-lying terrain collects surface runoff and floodwaters first.',
  },
  {
    factor: 'Canal Proximity',
    weightPct: 30,
    source: 'Overture Maps Waterways (58 features)',
    scoringRule: 'Euclidean distance transform: ≤100 m = 5, ≤250 m = 4, ≤500 m = 3, ≤900 m = 2, >900 m = 1.',
    rationale: 'Areas adjacent to Khlong Rangsit and Khlong Prem Prachakon face rapid overbank surge.',
  },
  {
    factor: 'Built-Up Density',
    weightPct: 20,
    source: 'Overture Buildings (68,916) & Land-Use (488)',
    scoringRule: 'Building footprint pixel = 5, impervious urban land-use = 4, permeable / open land = 2.',
    rationale: 'Impervious concrete and roofs prevent rainwater infiltration and accelerate runoff.',
  },
  {
    factor: 'Ground Slope',
    weightPct: 15,
    source: 'Derived from COP30 Gradient (%)',
    scoringRule: '<0.5% = 5, <1.5% = 4, <3.0% = 3, <5.0% = 2, ≥5.0% = 1.',
    rationale: 'Nearly flat floodplains drain accumulated stormwater slowly.',
  },
] as const;

export const LIMITATIONS_AND_MITIGATION = [
  {
    category: 'Elevation Resolution',
    kind: 'Limitation',
    detail: '30 m Copernicus DEM smooths fine-scale micro-topography such as road curbs, embankments, and raised building foundations.',
  },
  {
    category: 'Subsurface Infrastructure',
    kind: 'Limitation',
    detail: 'Public Overture vector data excludes underground storm drains, culverts, sluice gates, and municipal pumping stations.',
  },
  {
    category: 'Targeted Mitigation',
    kind: 'Recommendation',
    detail: 'Prioritize drainage clearing and retention barriers within the 100 m canal buffer in Lak Hok, where Very High building density peaks (2,815 structures in SW Lak Hok).',
  },
  {
    category: 'Future Enhancement',
    kind: 'Recommendation',
    detail: 'Integrate sub-meter LiDAR terrain models alongside real-time telemetry from Rangsit canal water-level and rainfall gauges.',
  },
] as const;
