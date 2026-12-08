import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Download, MapPin, Search } from 'lucide-react';
import {
  FSI_SCORE_HISTOGRAM,
  QUADRANT_EXPOSURE,
  RISK_TIER_SUMMARY,
  type LandmarkPreset,
} from '../data/colabAnalysis';
import type { ExposedBuildingPoint } from './FloodMapPanel';
import type { ThemeMode } from './TopBar';

interface RiskAnalyticsViewProps {
  buildings: ExposedBuildingPoint[];
  buildingsLoading: boolean;
  onInspectQuadrantOnMap: (preset: LandmarkPreset) => void;
  theme: ThemeMode;
}

const PAGE_SIZE = 15;

export function RiskAnalyticsView({
  buildings,
  buildingsLoading,
  onInspectQuadrantOnMap,
  theme,
}: RiskAnalyticsViewProps) {
  const [tierFilter, setTierFilter] = useState<'all' | 'very-high' | 'high'>(
    'all'
  );
  const [quadrantFilter, setQuadrantFilter] = useState<string>('all');
  const [minScore, setMinScore] = useState<number>(3.2);
  const [coordQuery, setCoordQuery] = useState<string>('');
  const [page, setPage] = useState<number>(0);

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const axisStroke = isDark ? '#334155' : '#cbd5e1';
  const tickColor = isDark ? '#94a3b8' : '#475569';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#334155' : '#e2e8f0',
    color: isDark ? '#f1f5f9' : '#0f172a',
    borderRadius: '8px',
    fontSize: '12px',
  };

  const filteredBuildings = useMemo(() => {
    const query = coordQuery.trim();
    const out: Array<{
      id: number;
      lat: number;
      lon: number;
      score: number;
      tier: 'High' | 'Very High';
      quadrant: string;
    }> = [];

    for (let i = 0; i < buildings.length; i++) {
      const [lat, lon, score, tierCode] = buildings[i];
      if (tierFilter === 'very-high' && tierCode !== 1) continue;
      if (tierFilter === 'high' && tierCode !== 0) continue;
      if (score < minScore) continue;

      const isNorth = lat >= 13.97;
      const isEast = lon >= 100.6;
      const qId = isNorth ? (isEast ? 'ne' : 'nw') : isEast ? 'se' : 'sw';
      if (quadrantFilter !== 'all' && qId !== quadrantFilter) continue;

      if (query) {
        const coordText = `${lat.toFixed(5)} ${lon.toFixed(5)} ${score.toFixed(2)}`;
        if (!coordText.includes(query)) continue;
      }

      const qLabel =
        qId === 'sw'
          ? 'SW · Lak Hok South'
          : qId === 'se'
          ? 'SE · Khlong Rangsit East'
          : qId === 'nw'
          ? 'NW · Lak Hok North'
          : 'NE · Rangsit North';

      out.push({
        id: i + 1,
        lat,
        lon,
        score,
        tier: tierCode === 1 ? 'Very High' : 'High',
        quadrant: qLabel,
      });
    }

    out.sort((a, b) => b.score - a.score);
    return out;
  }, [buildings, tierFilter, quadrantFilter, minScore, coordQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBuildings.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages - 1);
  const visibleRows = filteredBuildings.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE
  );

  const handleDownloadCsv = () => {
    const header =
      'building_index,latitude,longitude,fsi_score,risk_tier,quadrant\n';
    const body = filteredBuildings
      .slice(0, 10000)
      .map(
        (r) =>
          `${r.id},${r.lat.toFixed(5)},${r.lon.toFixed(5)},${r.score.toFixed(2)},${r.tier},"${r.quadrant}"`
      )
      .join('\n');
    const blob = new Blob([header + body], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rangsit_exposed_buildings_${tierFilter}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Two Charts Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Land Area & Building Exposure by Risk Tier
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                68,916 buildings across 58.13 km² (Cell 10 summary)
              </p>
            </div>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={RISK_TIER_SUMMARY}
                margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={gridColor}
                  vertical={false}
                />
                <XAxis
                  dataKey="tier"
                  tick={{ fontSize: 12, fill: tickColor }}
                  axisLine={{ stroke: axisStroke }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: tickColor }}
                  axisLine={false}
                  tickLine={false}
                  unit=" km²"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: tickColor }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                  formatter={(value, name) => {
                    const num = Number(value ?? 0);
                    return String(name) === 'Area (km²)'
                      ? [`${num.toFixed(2)} km²`, String(name ?? '')]
                      : [num.toLocaleString(), String(name ?? '')];
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="areaKm2"
                  name="Area (km²)"
                  radius={[4, 4, 0, 0]}
                >
                  {RISK_TIER_SUMMARY.map((entry) => (
                    <Cell key={entry.tier} fill={entry.color} fillOpacity={0.85} />
                  ))}
                </Bar>
                <Bar
                  yAxisId="right"
                  dataKey="buildings"
                  name="Buildings"
                  fill={isDark ? '#94a3b8' : '#0f172a'}
                  fillOpacity={isDark ? 0.35 : 0.22}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs border-t border-slate-100 dark:border-slate-800">
              <thead>
                <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                  <th className="py-2 font-medium">Risk Tier</th>
                  <th className="py-2 font-medium">FSI Range</th>
                  <th className="py-2 font-medium text-right">Area (km²)</th>
                  <th className="py-2 font-medium text-right">Area %</th>
                  <th className="py-2 font-medium text-right">Buildings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {RISK_TIER_SUMMARY.map((row) => (
                  <tr
                    key={row.tier}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="py-2 font-medium text-slate-900 dark:text-slate-100">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: row.color }}
                        />
                        <span>{row.tier}</span>
                      </span>
                    </td>
                    <td className="py-2 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {row.fsiRange}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {row.areaKm2.toFixed(2)}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {row.areaSharePct.toFixed(1)}%
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {row.buildings.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Chart 2: Real 38,523 Exposed Building FSI Histogram */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Exposed Building FSI Score Distribution
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              38,523 High (3.20–3.89) & Very High (≥ 3.90) structures in 0.1-point bins
            </p>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={FSI_SCORE_HISTOGRAM}
                margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={gridColor}
                  vertical={false}
                />
                <XAxis
                  dataKey="bin"
                  tick={{ fontSize: 11, fill: tickColor }}
                  axisLine={{ stroke: axisStroke }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: tickColor }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)
                  }
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                  formatter={(value) => [
                    `${Number(value ?? 0).toLocaleString()} buildings`,
                    'Count',
                  ]}
                  labelFormatter={(label) =>
                    `FSI Score Bin: ${String(label ?? '')}`
                  }
                />
                <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                  {FSI_SCORE_HISTOGRAM.map((entry) => (
                    <Cell
                      key={entry.bin}
                      fill={entry.tier === 'Very High' ? '#DC2626' : '#EA580C'}
                      fillOpacity={0.85}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-slate-500 dark:text-slate-400">
                High Risk Cluster (3.20 – 3.89)
              </p>
              <p className="mt-0.5 text-lg font-bold font-mono tabular-nums text-orange-700 dark:text-orange-400">
                29,250{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  (75.9% of exposed)
                </span>
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">
                Very High Risk Tail (≥ 3.90)
              </p>
              <p className="mt-0.5 text-lg font-bold font-mono tabular-nums text-red-700 dark:text-red-400">
                9,273{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  (24.1% of exposed)
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Spatial Quadrant Breakdown */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Spatial Quadrant Exposure Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Grouped around study midpoint (13.970°N, 100.600°E) to locate priority drainage corridors
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 pr-4 font-medium">Study Quadrant</th>
                <th className="py-2.5 px-4 font-medium">Coordinate Bounds</th>
                <th className="py-2.5 px-4 font-medium text-right">Very High</th>
                <th className="py-2.5 px-4 font-medium text-right">High</th>
                <th className="py-2.5 px-4 font-medium text-right">Total Exposed</th>
                <th className="py-2.5 px-4 font-medium text-right">Mean FSI</th>
                <th className="py-2.5 px-4 font-medium text-right">Max FSI</th>
                <th className="py-2.5 pl-4 font-medium text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {QUADRANT_EXPOSURE.map((q) => (
                <tr
                  key={q.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">
                    {q.name}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {q.boundsNote}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-red-700 dark:text-red-400">
                    {q.veryHighCount.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-orange-700 dark:text-orange-400">
                    {q.highCount.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {q.totalExposed.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {q.meanFsi.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {q.maxFsi.toFixed(2)}
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        onInspectQuadrantOnMap({
                          id: q.id,
                          label: q.name,
                          subtitle: q.boundsNote,
                          center: q.center,
                          zoom: 15,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-sky-950/60 rounded transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Locate</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Row 3: Searchable Building Exposure Explorer */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Exposed Structure Explorer
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Filter and export individual High and Very High risk building centroids sorted by FSI score
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={filteredBuildings.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download CSV</span>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={coordQuery}
              onChange={(e) => {
                setCoordQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Search lat, lon, or score…"
              aria-label="Search building coordinates or FSI score"
              className="w-full pl-8 pr-3 py-2 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:border-blue-600 dark:focus:border-sky-400 font-mono"
            />
          </div>

          <select
            value={tierFilter}
            onChange={(e) => {
              setTierFilter(e.target.value as 'all' | 'very-high' | 'high');
              setPage(0);
            }}
            aria-label="Filter by risk tier"
            className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400"
          >
            <option value="all">All Exposed Tiers (38,523)</option>
            <option value="very-high">Very High Only (9,273)</option>
            <option value="high">High Only (29,250)</option>
          </select>

          <select
            value={quadrantFilter}
            onChange={(e) => {
              setQuadrantFilter(e.target.value);
              setPage(0);
            }}
            aria-label="Filter by quadrant"
            className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 dark:focus:border-sky-400"
          >
            <option value="all">All Quadrants</option>
            <option value="sw">SW · Rangsit University & Lak Hok South</option>
            <option value="se">SE · Khlong Rangsit East</option>
            <option value="nw">NW · Lak Hok North & Khlong Prem</option>
            <option value="ne">NE · Rangsit Canal North</option>
          </select>

          <div className="flex items-center gap-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-md px-3 py-1.5">
            <label
              htmlFor="min-fsi-slider"
              className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              Min FSI
            </label>
            <input
              id="min-fsi-slider"
              type="range"
              min={3.2}
              max={4.8}
              step={0.1}
              value={minScore}
              onChange={(e) => {
                setMinScore(Number(e.target.value));
                setPage(0);
              }}
              className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded accent-blue-700 dark:accent-sky-400 cursor-pointer"
            />
            <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 w-8 text-right">
              {minScore.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Table Body / States */}
        {buildingsLoading ? (
          <div className="mt-4 py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            Loading 38,523 building records…
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="mt-4 py-10 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-md">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No structures match your active filters
            </p>
            <button
              type="button"
              onClick={() => {
                setTierFilter('all');
                setQuadrantFilter('all');
                setMinScore(3.2);
                setCoordQuery('');
                setPage(0);
              }}
              className="mt-2 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-sky-950/60 rounded cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2 pr-4 font-medium">Structure ID</th>
                    <th className="py-2 px-4 font-medium">Risk Tier</th>
                    <th className="py-2 px-4 font-medium text-right">
                      FSI Score
                    </th>
                    <th className="py-2 px-4 font-medium">Study Quadrant</th>
                    <th className="py-2 px-4 font-medium text-right">
                      Latitude
                    </th>
                    <th className="py-2 px-4 font-medium text-right">
                      Longitude
                    </th>
                    <th className="py-2 pl-4 font-medium text-right">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleRows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        #{String(row.id).padStart(5, '0')}
                      </td>
                      <td className="py-2.5 px-4 font-semibold">
                        <span
                          className={
                            row.tier === 'Very High'
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-orange-700 dark:text-orange-400'
                          }
                        >
                          {row.tier}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {row.score.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                        {row.quadrant}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {row.lat.toFixed(5)}°N
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {row.lon.toFixed(5)}°E
                      </td>
                      <td className="py-2.5 pl-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onInspectQuadrantOnMap({
                              id: `bldg-${row.id}`,
                              label: `Structure #${row.id}`,
                              subtitle: `FSI ${row.score.toFixed(2)}`,
                              center: [row.lat, row.lon],
                              zoom: 17,
                            })
                          }
                          className="text-xs font-medium text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
                        >
                          Fly To
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                Showing {safePage * PAGE_SIZE + 1}–
                {Math.min(
                  (safePage + 1) * PAGE_SIZE,
                  filteredBuildings.length
                )}{' '}
                of {filteredBuildings.length.toLocaleString()} matching buildings
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-3 py-1 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="font-mono tabular-nums">
                  Page {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() =>
                    setPage((p) => Math.min(totalPages - 1, p + 1))
                  }
                  className="px-3 py-1 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
