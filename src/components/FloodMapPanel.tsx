import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Layers,
  MapPin,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import {
  LANDMARK_PRESETS,
  STUDY_BOUNDS,
  STUDY_CENTER,
  type LandmarkPreset,
} from '../data/colabAnalysis';

export type ExposedBuildingPoint = [number, number, number, 0 | 1]; // [lat, lon, score, tier: 0=High, 1=Very High]

type BasemapKind = 'street' | 'satellite' | 'none';
type BuildingFilterKind = 'all' | 'very-high' | 'high';

interface FloodMapPanelProps {
  buildings: ExposedBuildingPoint[];
  buildingsLoading: boolean;
  buildingsError: string | null;
  focusLandmark?: LandmarkPreset | null;
}

interface SelectedBuildingInfo {
  lat: number;
  lon: number;
  score: number;
  tier: 'High' | 'Very High';
}

const ESRI_STREET_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
const ESRI_SAT_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

export function FloodMapPanel({
  buildings,
  buildingsLoading,
  buildingsError,
  focusLandmark,
}: FloodMapPanelProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  const basemapLayersRef = useRef<{
    street: L.TileLayer | null;
    satellite: L.TileLayer | null;
  }>({ street: null, satellite: null });

  const overlayLayersRef = useRef<{
    fsi: L.ImageOverlay | null;
    canals: L.GeoJSON | null;
    buffers: L.LayerGroup | null;
    buildings: L.LayerGroup | null;
    mask: L.GeoJSON | null;
  }>({
    fsi: null,
    canals: null,
    buffers: null,
    buildings: null,
    mask: null,
  });

  const canvasRendererRef = useRef<L.Canvas | null>(null);

  const [basemap, setBasemap] = useState<BasemapKind>('street');
  const [showFsi, setShowFsi] = useState(true);
  const [fsiOpacity, setFsiOpacity] = useState(0.82);
  const [showCanals, setShowCanals] = useState(true);
  const [showBuffers, setShowBuffers] = useState(false);
  const [showBuildings, setShowBuildings] = useState(false);
  const [buildingFilter, setBuildingFilter] =
    useState<BuildingFilterKind>('all');
  const [showMask, setShowMask] = useState(true);

  const [activeLandmarkId, setActiveLandmarkId] = useState<string>('full');
  const [cursorCoords, setCursorCoords] = useState<[number, number] | null>(
    null
  );
  const [selectedBuilding, setSelectedBuilding] =
    useState<SelectedBuildingInfo | null>(null);
  const [layersLoaded, setLayersLoaded] = useState(false);
  const [layerLoadError, setLayerLoadError] = useState<string | null>(null);

  // Initialize Leaflet map and fetch vector/raster layers
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: STUDY_CENTER,
      zoom: 13,
      minZoom: 12,
      maxZoom: 19,
      maxBounds: [
        [STUDY_BOUNDS[0][0] - 0.008, STUDY_BOUNDS[0][1] - 0.008],
        [STUDY_BOUNDS[1][0] + 0.008, STUDY_BOUNDS[1][1] + 0.008],
      ],
      preferCanvas: true,
      zoomControl: false,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);
    L.control
      .scale({ position: 'bottomright', metric: true, imperial: false })
      .addTo(map);

    const streetLayer = L.tileLayer(ESRI_STREET_URL, {
      attribution: 'Tiles © Esri and data contributors',
      maxZoom: 19,
    });
    const satLayer = L.tileLayer(ESRI_SAT_URL, {
      attribution: 'Tiles © Esri World Imagery',
      maxZoom: 19,
    });

    streetLayer.addTo(map);
    basemapLayersRef.current = { street: streetLayer, satellite: satLayer };

    const canvasRenderer = L.canvas({ padding: 0.5 });
    canvasRendererRef.current = canvasRenderer;

    // FSI Heatmap PNG overlay
    const fsiOverlay = L.imageOverlay('/data/fsi_heatmap.png', STUDY_BOUNDS, {
      opacity: 0.82,
      interactive: false,
    }).addTo(map);
    overlayLayersRef.current.fsi = fsiOverlay;

    const buildingsGroup = L.layerGroup();
    overlayLayersRef.current.buildings = buildingsGroup;

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords([e.latlng.lat, e.latlng.lng]);
    });
    map.on('mouseout', () => {
      setCursorCoords(null);
    });

    mapRef.current = map;

    let cancelled = false;
    (async () => {
      try {
        const [maskRes, canalsRes, buf100Res, buf300Res] = await Promise.all([
          fetch('/data/study_mask.geojson'),
          fetch('/data/canals.geojson'),
          fetch('/data/buffer_100m.geojson'),
          fetch('/data/buffer_300m.geojson'),
        ]);

        if (!maskRes.ok || !canalsRes.ok || !buf100Res.ok || !buf300Res.ok) {
          throw new Error('Failed to load one or more GIS GeoJSON layers.');
        }

        const [maskData, canalsData, buf100Data, buf300Data] =
          await Promise.all([
            maskRes.json(),
            canalsRes.json(),
            buf100Res.json(),
            buf300Res.json(),
          ]);

        if (cancelled || !mapRef.current) return;

        // Study boundary mask
        const maskLayer = L.geoJSON(maskData, {
          style: {
            fillColor: '#0b132b',
            color: '#0284c7',
            weight: 2.5,
            dashArray: '6, 6',
            fillOpacity: 0.68,
          },
          interactive: false,
        }).addTo(mapRef.current);
        overlayLayersRef.current.mask = maskLayer;

        // 100m and 300m proximity buffers
        const buffersGroup = L.layerGroup();
        L.geoJSON(buf300Data, {
          style: {
            fillColor: '#74a9cf',
            color: '#2b8cbe',
            weight: 1,
            fillOpacity: 0.32,
          },
          interactive: false,
        }).addTo(buffersGroup);
        L.geoJSON(buf100Data, {
          style: {
            fillColor: '#08519c',
            color: '#08306b',
            weight: 1.5,
            fillOpacity: 0.44,
          },
          interactive: false,
        }).addTo(buffersGroup);
        overlayLayersRef.current.buffers = buffersGroup;

        // 58 Rangsit Canal Network lines
        const canalsLayer = L.geoJSON(canalsData, {
          style: {
            color: '#0055ff',
            weight: 2.8,
            opacity: 0.95,
          },
          onEachFeature: (feature, layer) => {
            const subtype = feature.properties?.subtype || 'waterway';
            const cls = feature.properties?.class || 'canal';
            layer.bindTooltip(
              `<div class="text-xs font-sans"><strong>Rangsit Waterway</strong><br/>Type: ${subtype} (${cls})</div>`,
              { sticky: true }
            );
          },
        }).addTo(mapRef.current);
        overlayLayersRef.current.canals = canalsLayer;

        setLayersLoaded(true);
      } catch (err) {
        if (!cancelled) {
          setLayerLoadError(
            err instanceof Error ? err.message : 'Unable to load GIS layers.'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync Basemap selection
  useEffect(() => {
    const map = mapRef.current;
    const { street, satellite } = basemapLayersRef.current;
    if (!map || !street || !satellite) return;

    if (map.hasLayer(street)) map.removeLayer(street);
    if (map.hasLayer(satellite)) map.removeLayer(satellite);

    if (basemap === 'street') street.addTo(map);
    else if (basemap === 'satellite') satellite.addTo(map);
  }, [basemap]);

  // Sync FSI Heatmap toggle & opacity
  useEffect(() => {
    const map = mapRef.current;
    const fsi = overlayLayersRef.current.fsi;
    if (!map || !fsi) return;

    if (showFsi) {
      if (!map.hasLayer(fsi)) fsi.addTo(map);
      fsi.setOpacity(fsiOpacity);
    } else {
      if (map.hasLayer(fsi)) map.removeLayer(fsi);
    }
  }, [showFsi, fsiOpacity, layersLoaded]);

  // Sync Canals, Buffers, Mask toggles
  useEffect(() => {
    const map = mapRef.current;
    const { canals, buffers, mask } = overlayLayersRef.current;
    if (!map) return;

    if (canals) {
      if (showCanals && !map.hasLayer(canals)) canals.addTo(map);
      if (!showCanals && map.hasLayer(canals)) map.removeLayer(canals);
    }
    if (buffers) {
      if (showBuffers && !map.hasLayer(buffers)) buffers.addTo(map);
      if (!showBuffers && map.hasLayer(buffers)) map.removeLayer(buffers);
    }
    if (mask) {
      if (showMask && !map.hasLayer(mask)) mask.addTo(map);
      if (!showMask && map.hasLayer(mask)) map.removeLayer(mask);
    }
  }, [showCanals, showBuffers, showMask, layersLoaded]);

  // Render exposed buildings onto Canvas renderer when toggled or filtered
  useEffect(() => {
    const map = mapRef.current;
    const group = overlayLayersRef.current.buildings;
    const renderer = canvasRendererRef.current;
    if (!map || !group || !renderer) return;

    group.clearLayers();

    if (!showBuildings) {
      if (map.hasLayer(group)) map.removeLayer(group);
      return;
    }

    if (!map.hasLayer(group)) group.addTo(map);

    if (buildings.length === 0) return;

    for (let i = 0; i < buildings.length; i++) {
      const [lat, lon, score, tierCode] = buildings[i];
      if (buildingFilter === 'very-high' && tierCode !== 1) continue;
      if (buildingFilter === 'high' && tierCode !== 0) continue;

      const isVeryHigh = tierCode === 1;
      const marker = L.circleMarker([lat, lon], {
        renderer,
        radius: isVeryHigh ? 2.6 : 2.1,
        fillColor: isVeryHigh ? '#D7191C' : '#FDAE61',
        color: isVeryHigh ? '#7f1d1d' : '#9a3412',
        weight: 0.4,
        fillOpacity: isVeryHigh ? 0.85 : 0.72,
      });

      marker.on('click', () => {
        const tierLabel = isVeryHigh ? 'Very High' : 'High';
        setSelectedBuilding({ lat, lon, score, tier: tierLabel });
        L.popup()
          .setLatLng([lat, lon])
          .setContent(
            `<div style="font-family:DM Sans,sans-serif;font-size:12px;line-height:1.5;">
              <div style="font-weight:700;margin-bottom:2px;">Exposed Building Centroid</div>
              <div>Risk Tier: <strong>${tierLabel}</strong></div>
              <div>FSI Score: <strong style="font-family:JetBrains Mono,monospace;">${score.toFixed(2)} / 5.00</strong></div>
              <div style="opacity:0.75;font-family:JetBrains Mono,monospace;font-size:11px;margin-top:2px;">${lat.toFixed(5)}°N, ${lon.toFixed(5)}°E</div>
            </div>`
          )
          .openOn(map);
      });

      marker.addTo(group);
    }
  }, [showBuildings, buildingFilter, buildings]);

  // Handle external focus landmark (e.g., from Analytics quadrant click)
  useEffect(() => {
    if (!focusLandmark || !mapRef.current) return;
    setActiveLandmarkId(focusLandmark.id);
    mapRef.current.flyTo(focusLandmark.center, focusLandmark.zoom, {
      duration: 0.7,
    });
  }, [focusLandmark]);

  const handleFlyTo = (preset: LandmarkPreset) => {
    setActiveLandmarkId(preset.id);
    if (mapRef.current) {
      mapRef.current.flyTo(preset.center, preset.zoom, { duration: 0.65 });
    }
  };

  const visibleBuildingCount =
    buildingFilter === 'all'
      ? buildings.length
      : buildingFilter === 'very-high'
      ? buildings.filter((b) => b[3] === 1).length
      : buildings.filter((b) => b[3] === 0).length;

  return (
    <section
      aria-label="Interactive Rangsit Web GIS Flood Risk Map"
      className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 items-stretch"
    >
      {/* Left Parameter & Layer Control Console */}
      <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col gap-5 transition-colors duration-150">
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Layers
                className="w-4 h-4 text-blue-700 dark:text-sky-400"
                aria-hidden="true"
              />
              <span>Map Layers & Basemap</span>
            </h2>
            <button
              type="button"
              onClick={() => handleFlyTo(LANDMARK_PRESETS[0])}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              title="Reset map extent to full study area"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div
            role="group"
            aria-label="Basemap selection"
            className="mt-3 grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
          >
            {(
              [
                { id: 'street', label: 'Street' },
                { id: 'satellite', label: 'Satellite' },
                { id: 'none', label: 'Blank' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBasemap(opt.id)}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  basemap === opt.id
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <hr className="border-slate-100 dark:border-slate-800" />

        {/* Operational GIS Layer Toggles */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Spatial Overlays
          </p>

          <div>
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <span className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
                <span className="font-medium text-slate-900 dark:text-slate-100 block">
                  Flood Susceptibility (FSI)
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  30 m weighted index raster
                </span>
              </span>
              <input
                type="checkbox"
                checked={showFsi}
                onChange={(e) => setShowFsi(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-700 dark:accent-sky-400 focus:ring-blue-600 cursor-pointer"
              />
            </label>
            {showFsi && (
              <div className="mt-2 flex items-center gap-2 pl-0.5">
                <label
                  htmlFor="fsi-opacity"
                  className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap"
                >
                  Opacity
                </label>
                <input
                  id="fsi-opacity"
                  type="range"
                  min={20}
                  max={100}
                  value={Math.round(fsiOpacity * 100)}
                  onChange={(e) => setFsiOpacity(Number(e.target.value) / 100)}
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg accent-blue-700 dark:accent-sky-400 cursor-pointer"
                />
                <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 w-8 text-right">
                  {Math.round(fsiOpacity * 100)}%
                </span>
              </div>
            )}
          </div>

          <label className="flex items-start justify-between gap-3 cursor-pointer">
            <span className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
              <span className="font-medium text-slate-900 dark:text-slate-100 block">
                Rangsit Canal Network
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                58 waterways (Khlong Rangsit & Prem)
              </span>
            </span>
            <input
              type="checkbox"
              checked={showCanals}
              onChange={(e) => setShowCanals(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-700 dark:accent-sky-400 focus:ring-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-start justify-between gap-3 cursor-pointer">
            <span className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
              <span className="font-medium text-slate-900 dark:text-slate-100 block">
                Canal Buffers (100 m & 300 m)
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Immediate & secondary flood corridors
              </span>
            </span>
            <input
              type="checkbox"
              checked={showBuffers}
              onChange={(e) => setShowBuffers(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-700 dark:accent-sky-400 focus:ring-blue-600 cursor-pointer"
            />
          </label>

          <div>
            <label className="flex items-start justify-between gap-3 cursor-pointer">
              <span className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
                <span className="font-medium text-slate-900 dark:text-slate-100 block">
                  At-Risk Buildings (38,523)
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {buildingsLoading
                    ? 'Loading building coordinates…'
                    : buildingsError
                    ? 'Unavailable'
                    : 'Click any structure to inspect FSI'}
                </span>
              </span>
              <input
                type="checkbox"
                checked={showBuildings}
                disabled={buildingsLoading || Boolean(buildingsError)}
                onChange={(e) => setShowBuildings(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-700 dark:accent-sky-400 focus:ring-blue-600 cursor-pointer disabled:opacity-40"
              />
            </label>

            {showBuildings && (
              <div className="mt-2 space-y-1.5">
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'very-high', label: 'Very High' },
                      { id: 'high', label: 'High' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBuildingFilter(f.id)}
                      className={`px-1.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                        buildingFilter === f.id
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Showing {visibleBuildingCount.toLocaleString()} structures
                </p>
              </div>
            )}
          </div>

          <label className="flex items-start justify-between gap-3 cursor-pointer">
            <span className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
              <span className="font-medium text-slate-900 dark:text-slate-100 block">
                Study Boundary Mask
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Dim area outside EPSG:32647 extent
              </span>
            </span>
            <input
              type="checkbox"
              checked={showMask}
              onChange={(e) => setShowMask(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-700 dark:accent-sky-400 focus:ring-blue-600 cursor-pointer"
            />
          </label>
        </div>

        <hr className="border-slate-100 dark:border-slate-800" />

        {/* Study Area Quick Fly-To Presets */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <MapPin
              className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
            <span>Study Landmarks</span>
          </p>
          <div className="space-y-1">
            {LANDMARK_PRESETS.map((preset) => {
              const isSelected = activeLandmarkId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleFlyTo(preset)}
                  className={`w-full text-left px-2.5 py-2 rounded-md text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-sky-950/70 text-blue-900 dark:text-sky-200 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="truncate">{preset.label}</div>
                  <div
                    className={`text-[11px] truncate ${
                      isSelected
                        ? 'text-blue-700/80 dark:text-sky-300/80'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {preset.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Building Telemetry Readout */}
        {selectedBuilding && (
          <>
            <hr className="border-slate-100 dark:border-slate-800" />
            <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md p-3 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Selected Structure
                </span>
                <span
                  className={`font-semibold ${
                    selectedBuilding.tier === 'Very High'
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-orange-700 dark:text-orange-400'
                  }`}
                >
                  {selectedBuilding.tier} Risk
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>FSI Score</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {selectedBuilding.score.toFixed(2)} / 5.00
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 font-mono tabular-nums text-[11px]">
                <span>WGS 84</span>
                <span>
                  {selectedBuilding.lat.toFixed(5)}°N,{' '}
                  {selectedBuilding.lon.toFixed(5)}°E
                </span>
              </div>
            </div>
          </>
        )}
      </aside>

      {/* Main Interactive Map Stage */}
      <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden min-h-[540px] lg:min-h-[660px] flex flex-col">
        <div
          ref={mapContainerRef}
          className="w-full flex-1 min-h-[540px] lg:min-h-[660px] cursor-crosshair"
        />

        {/* Loading / Error State Overlay */}
        {(!layersLoaded || layerLoadError) && (
          <div className="absolute inset-0 z-[500] bg-slate-50/90 dark:bg-slate-950/90 flex items-center justify-center p-6 pointer-events-none">
            {layerLoadError ? (
              <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-lg p-4 max-w-sm text-center pointer-events-auto">
                <AlertTriangle
                  className="w-5 h-5 text-red-600 dark:text-red-400 mx-auto mb-2"
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Map Layer Error
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {layerLoadError}
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-200">
                Loading Rangsit spatial layers (EPSG:4326)…
              </div>
            )}
          </div>
        )}

        {/* Top-Left Live Coordinate HUD */}
        <div className="absolute top-3 left-3 z-[400] bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-1.5 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 pointer-events-none">
          <Crosshair
            className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
            aria-hidden="true"
          />
          <span className="font-mono tabular-nums">
            {cursorCoords
              ? `${cursorCoords[0].toFixed(5)}°N, ${cursorCoords[1].toFixed(5)}°E`
              : `${STUDY_CENTER[0].toFixed(5)}°N, ${STUDY_CENTER[1].toFixed(5)}°E`}
          </span>
          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
            |
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            UTM 47N
          </span>
        </div>

        {/* Bottom-Left Categorical Flood Legend */}
        <div className="absolute bottom-4 left-3 z-[400] bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-md p-3 text-xs max-w-[230px]">
          <p className="font-semibold text-slate-900 dark:text-slate-100 mb-2">
            Flood Risk Legend
          </p>
          <ul className="space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
            <li className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-xs shrink-0 border border-black/10 dark:border-white/15"
                style={{ backgroundColor: '#bd0026' }}
              />
              <span>Very High Risk (FSI ≥ 3.90)</span>
            </li>
            <li className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-xs shrink-0 border border-black/10 dark:border-white/15"
                style={{ backgroundColor: '#fd8d3c' }}
              />
              <span>High Risk (3.20 – 3.89)</span>
            </li>
            <li className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-xs shrink-0 border border-black/10 dark:border-white/15"
                style={{ backgroundColor: '#fecc5c' }}
              />
              <span>Moderate Risk (2.50 – 3.19)</span>
            </li>
            <li className="flex items-center gap-2">
              <span
                className="w-3 h-0.5 shrink-0"
                style={{ backgroundColor: '#0055ff' }}
              />
              <span>Rangsit Canal Network</span>
            </li>
            {showBuffers && (
              <li className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-xs shrink-0 border border-sky-800/30"
                  style={{ backgroundColor: '#74a9cf' }}
                />
                <span>100 m / 300 m Buffers</span>
              </li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
