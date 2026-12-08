import { PROJECT_METADATA } from '../data/colabAnalysis';

interface KpiItem {
  label: string;
  value: string;
  unit: string;
  detail: string;
}

const KPI_ITEMS: KpiItem[] = [
  {
    label: 'Study Area Extent',
    value: PROJECT_METADATA.totalAreaKm2.toFixed(2),
    unit: 'km²',
    detail: '32.07 km² High or Very High risk (55.2%)',
  },
  {
    label: 'Buildings Evaluated',
    value: PROJECT_METADATA.totalBuildings.toLocaleString(),
    unit: 'structures',
    detail: 'Overture Maps footprints across 488 land-use zones',
  },
  {
    label: 'At-Risk Exposure',
    value: PROJECT_METADATA.exposedBuildingsCount.toLocaleString(),
    unit: 'exposed',
    detail: '9,273 Very High · 29,250 High risk buildings',
  },
  {
    label: 'Mean Flood Risk (FSI)',
    value: PROJECT_METADATA.meanFsiScore.toFixed(2),
    unit: '/ 5.00',
    detail: 'Elev -4.9 m to +24.9 m · 58 canal features',
  },
];

export function KpiStrip() {
  return (
    <section
      aria-label="Key Flood Risk Metrics"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {KPI_ITEMS.map((item) => (
        <div
          key={item.label}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-5 py-4 transition-colors duration-150"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {item.label}
          </p>
          <div className="mt-1.5 flex items-baseline">
            <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 font-mono tabular-nums">
              {item.value}
            </span>
            <span className="ml-1.5 text-xs font-mono text-slate-500 dark:text-slate-400">
              {item.unit}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {item.detail}
          </p>
        </div>
      ))}
    </section>
  );
}
