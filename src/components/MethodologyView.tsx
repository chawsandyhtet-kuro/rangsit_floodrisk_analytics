import {
  LIMITATIONS_AND_MITIGATION,
  MCDA_FACTORS,
  PROJECT_METADATA,
} from '../data/colabAnalysis';

export function MethodologyView() {
  return (
    <div className="space-y-6">
      {/* Study Provenance & Formula Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {PROJECT_METADATA.title}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
          Multi-criteria spatial flood susceptibility assessment covering{' '}
          {PROJECT_METADATA.studyArea}. All terrain, hydrological, and urban
          layers were aligned to {PROJECT_METADATA.crs} on a 30 m grid before
          reprojecting to {PROJECT_METADATA.displayCrs} for interactive browser
          inspection.
        </p>

        <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Course & Research Team
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-300">
              {PROJECT_METADATA.course}
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              {PROJECT_METADATA.institution}
            </p>
            <p className="mt-2 font-mono text-slate-700 dark:text-slate-300">
              {PROJECT_METADATA.authors
                .map((a) => `${a.name} (${a.id})`)
                .join(' · ')}
            </p>
          </div>

          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Primary Data Sources
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-300">
              {PROJECT_METADATA.demSource}
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              {PROJECT_METADATA.vectorSource}
            </p>
            <p className="mt-2 font-mono tabular-nums text-slate-700 dark:text-slate-300">
              58 canals · 68,916 buildings · 488 land-use zones
            </p>
          </div>

          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Flood Susceptibility Formula
            </p>
            <p className="mt-1 font-mono text-[11px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-2 text-slate-800 dark:text-slate-100 leading-relaxed">
              FSI = 0.35·Elev + 0.30·Canal + 0.20·Urban + 0.15·Slope
            </p>
            <p className="mt-1.5 text-slate-500 dark:text-slate-400">
              Classified into Low (&lt;2.5), Moderate (2.5–3.2), High (3.2–3.9),
              and Very High (≥3.9).
            </p>
          </div>
        </div>
      </section>

      {/* MCDA Scoring Criteria Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Multi-Criteria Risk Factor Weights & Scoring Rules (Cell 8)
        </h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Each raster layer is standardized to a 1 (lowest flood risk) to 5 (highest flood risk) scale
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 pr-4 font-medium">Factor</th>
                <th className="py-2.5 px-4 font-medium text-right">Weight</th>
                <th className="py-2.5 px-4 font-medium">Dataset Layer</th>
                <th className="py-2.5 px-4 font-medium">1–5 Scoring Rule</th>
                <th className="py-2.5 pl-4 font-medium">Hydrological Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {MCDA_FACTORS.map((item) => (
                <tr
                  key={item.factor}
                  className="align-top hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {item.factor}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-blue-700 dark:text-sky-400">
                    {item.weightPct}%
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                    {item.source}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                    {item.scoringRule}
                  </td>
                  <td className="py-3 pl-4 text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Limitations & Targeted Mitigation Roadmap */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Limitations & Drainage Mitigation Roadmap (Cell 15)
        </h3>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {LIMITATIONS_AND_MITIGATION.map((item) => (
            <div
              key={item.category}
              className="border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 rounded-md p-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {item.category}
                </span>
                <span
                  className={`font-medium ${
                    item.kind === 'Recommendation'
                      ? 'text-blue-700 dark:text-sky-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {item.kind}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
