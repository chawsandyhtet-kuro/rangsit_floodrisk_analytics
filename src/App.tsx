import { useEffect, useState } from 'react';
import { TopBar, type ThemeMode } from './components/TopBar';
import { KpiStrip } from './components/KpiStrip';
import {
  FloodMapPanel,
  type ExposedBuildingPoint,
} from './components/FloodMapPanel';
import { RiskAnalyticsView } from './components/RiskAnalyticsView';
import { SensitivitySimulatorView } from './components/SensitivitySimulatorView';
import { MethodologyView } from './components/MethodologyView';
import {
  PROJECT_METADATA,
  QUADRANT_EXPOSURE,
  RISK_TIER_SUMMARY,
  VALIDATION_SCENARIOS,
  type DashboardView,
  type LandmarkPreset,
} from './data/colabAnalysis';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeView, setActiveView] = useState<DashboardView>('map');
  const [buildings, setBuildings] = useState<ExposedBuildingPoint[]>([]);
  const [buildingsLoading, setBuildingsLoading] = useState(true);
  const [buildingsError, setBuildingsError] = useState<string | null>(null);
  const [focusLandmark, setFocusLandmark] = useState<LandmarkPreset | null>(
    null
  );

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('rangsit-theme', theme);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [theme]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch('/data/exposed_buildings.json');
        if (!res.ok) {
          throw new Error('Could not load exposed building coordinates.');
        }
        const data: ExposedBuildingPoint[] = await res.json();
        if (!cancelled) {
          setBuildings(data);
          setBuildingsLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setBuildingsError(
            err instanceof Error
              ? err.message
              : 'Failed to load building exposure data.'
          );
          setBuildingsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleInspectOnMap = (preset: LandmarkPreset) => {
    setFocusLandmark(preset);
    setActiveView('map');
  };

  const handleExportReport = () => {
    const payload = {
      project: PROJECT_METADATA.title,
      course: PROJECT_METADATA.course,
      study_area: PROJECT_METADATA.studyArea,
      analysis_crs: PROJECT_METADATA.crs,
      total_buildings: PROJECT_METADATA.totalBuildings,
      exposed_buildings_high_very_high: PROJECT_METADATA.exposedBuildingsCount,
      mean_fsi_score: PROJECT_METADATA.meanFsiScore,
      risk_tier_breakdown: RISK_TIER_SUMMARY.map((r) => ({
        tier: r.tier,
        fsi_range: r.fsiRange,
        area_km2: r.areaKm2,
        area_share_pct: r.areaSharePct,
        buildings: r.buildings,
      })),
      validation_scenarios: VALIDATION_SCENARIOS,
      quadrant_exposure: QUADRANT_EXPOSURE,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rangsit_flood_summary_report.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-150"
    >
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        onExportReport={handleExportReport}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Study Context Header (Unboxed metadata) */}
        <section className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{PROJECT_METADATA.course}</span>
              <span aria-hidden="true">·</span>
              <span>{PROJECT_METADATA.studyArea}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">EPSG:32647</span>
            </div>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              {PROJECT_METADATA.title}
            </h1>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 lg:text-right max-w-md leading-relaxed">
            Copernicus 30 m DEM & Overture Maps (2026-11-18.0) · Team:{' '}
            {PROJECT_METADATA.authors.map((a) => a.name).join(' & ')}
          </p>
        </section>

        {/* Full-Width 4-Column KPI Strip */}
        <KpiStrip />

        {/* Active Dashboard Viewport */}
        {activeView === 'map' && (
          <FloodMapPanel
            buildings={buildings}
            buildingsLoading={buildingsLoading}
            buildingsError={buildingsError}
            focusLandmark={focusLandmark}
          />
        )}

        {activeView === 'analytics' && (
          <RiskAnalyticsView
            buildings={buildings}
            buildingsLoading={buildingsLoading}
            onInspectQuadrantOnMap={handleInspectOnMap}
            theme={theme}
          />
        )}

        {activeView === 'sensitivity' && (
          <SensitivitySimulatorView theme={theme} />
        )}

        {activeView === 'methodology' && <MethodologyView />}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-8 transition-colors duration-150">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Rangsit University · {PROJECT_METADATA.course} (Topic 10)
          </span>
          <span>
            Data: Copernicus 30 m DEM & Overture Maps · CRS: EPSG:32647 / WGS 84
          </span>
        </div>
      </footer>
    </div>
  );
}
