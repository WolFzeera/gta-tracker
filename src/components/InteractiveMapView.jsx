import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Search,
  X,
  Check,
  Moon,
  Sun,
  Maximize2,
  Minimize2,
  LocateFixed,
  Plus,
  Minus,
  SlidersHorizontal,
  ChevronDown,
  MapPin,
  Loader2,
  EyeOff
} from 'lucide-react';

const DATA_BASE = 'https://gta6.fbritoferreira.com';
const TRANSPARENT_TILE =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const ESSENTIAL_100_KINDS = [
  'gang',
  'bank',
  'payday',
  'smash',
  'fence',
  'kittylab',
  'range',
  'drone',
  'meditation',
  'flamingo',
  'waink',
  'underwater',
  'kenton',
  'playlist',
  'bret',
  'card',
  'magazine',
  'bookswap',
  'arcade',
  'hoop',
  'easteregg'
];

const REGIONS = [
  { id: 'all', label: 'Leonida', x: 420, y: 500, z: 1 },
  { id: 'vice-city', label: 'Vice City', x: 480, y: 509, z: 3 },
  { id: 'vice-beach', label: 'Vice Beach', x: 564, y: 478, z: 3 },
  { id: 'port-gellhorn', label: 'Port Gellhorn', x: 313, y: 396, z: 3 },
  { id: 'key-lento', label: 'Key Lento', x: 433, y: 696, z: 3 },
  { id: 'ambrosia', label: 'Ambrosia', x: 423, y: 388, z: 3 },
  { id: 'hamlet', label: 'Hamlet', x: 427, y: 615, z: 3 },
  { id: 'kalaga', label: 'Mount Kalaga', x: 403, y: 315, z: 3 }
];

const GROUP_ORDER = ['Collectibles', 'Crime', 'Activities', 'Places', 'Other'];

const GROUP_LABELS_PT = {
  Collectibles: 'Colecionáveis',
  Crime: 'Crime & Assaltos',
  Activities: 'Atividades',
  Places: 'Locais & Lojas',
  Other: 'Outros'
};

// Module-level cache so switching tabs doesn't re-download locations.json
let cachedMapPayload = null;

async function fetchLeonidaMapData() {
  if (cachedMapPayload) return cachedMapPayload;

  const [catRes, locRes, l10nRes] = await Promise.all([
    fetch(`${DATA_BASE}/data/categories.json`),
    fetch(`${DATA_BASE}/data/locations.json`),
    fetch(`${DATA_BASE}/data/l10n-pt-BR.json`).catch(() => null)
  ]);

  if (!catRes.ok || !locRes.ok) {
    throw new Error('Falha ao carregar os dados do mapa de Leonida.');
  }

  const categories = await catRes.json();
  const locations = await locRes.json();
  const l10n = l10nRes && l10nRes.ok ? await l10nRes.json() : {};

  const kindMap = {};
  for (const k of categories.kinds || []) {
    kindMap[k.key] = {
      ...k,
      label: l10n?.kinds?.[k.key] || k.name
    };
  }

  const countByKind = {};
  for (const loc of locations) {
    countByKind[loc.kind] = (countByKind[loc.kind] || 0) + 1;
  }

  cachedMapPayload = {
    categories,
    kindMap,
    countByKind,
    locations,
    l10n
  };

  return cachedMapPayload;
}

export function InteractiveMapView({ state, onToggleMapFound }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const highlightLayerRef = useRef(null);
  const canvasRendererRef = useRef(null);
  const filteredLocationsRef = useRef([]);

  const [payload, setPayload] = useState(cachedMapPayload);
  const [loading, setLoading] = useState(!cachedMapPayload);
  const [error, setError] = useState('');

  const [mapStyle, setMapStyle] = useState('night');
  const [activeKinds, setActiveKinds] = useState(() => new Set(ESSENTIAL_100_KINDS));
  const [search, setSearch] = useState('');
  const [hideFound, setHideFound] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 960 : true
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [selectedLoc, setSelectedLoc] = useState(null);
  const [hoveredInfo, setHoveredInfo] = useState(null);
  const [openGroups, setOpenGroups] = useState({
    Collectibles: true,
    Crime: true,
    Activities: true,
    Places: false,
    Other: false
  });

  // Load Leonida open map data once
  useEffect(() => {
    let cancelled = false;
    if (cachedMapPayload) return undefined;

    fetchLeonidaMapData()
      .then((data) => {
        if (!cancelled) {
          setPayload(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Erro ao carregar o mapa.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Initialize Leaflet map
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapRef.current) return undefined;

    const map = L.map(el, {
      crs: L.CRS.Simple,
      center: [-500, 420],
      zoom: 1,
      minZoom: 0,
      maxZoom: 5,
      zoomControl: false,
      attributionControl: false,
      maxBounds: [
        [-890, 90],
        [-110, 900]
      ],
      maxBoundsViscosity: 0.85,
      preferCanvas: true
    });

    canvasRendererRef.current = L.canvas({ padding: 0.5 });
    markersLayerRef.current = L.layerGroup().addTo(map);
    highlightLayerRef.current = L.layerGroup().addTo(map);

    const findNearestVisiblePin = (containerPoint, maxRadiusPx) => {
      const locs = filteredLocationsRef.current;
      if (!locs || locs.length === 0) return null;

      const bounds = map.getBounds().pad(0.08);
      const minLat = bounds.getSouth();
      const maxLat = bounds.getNorth();
      const minLng = bounds.getWest();
      const maxLng = bounds.getEast();

      let nearest = null;
      let bestDistSq = maxRadiusPx * maxRadiusPx;

      for (let i = 0; i < locs.length; i += 1) {
        const loc = locs[i];
        const lat = -loc.y;
        const lng = loc.x;
        if (lat < minLat || lat > maxLat || lng < minLng || lng > maxLng) continue;

        const pt = map.latLngToContainerPoint([lat, lng]);
        const dx = pt.x - containerPoint.x;
        const dy = pt.y - containerPoint.y;
        const dSq = dx * dx + dy * dy;
        if (dSq <= bestDistSq) {
          bestDistSq = dSq;
          nearest = { loc, pt };
        }
      }
      return nearest;
    };

    map.on('click', (e) => {
      const hitRadius = window.innerWidth <= 960 ? 26 : 18;
      const hit = findNearestVisiblePin(e.containerPoint, hitRadius);
      if (hit) {
        setSelectedLoc(hit.loc);
      } else {
        setSelectedLoc(null);
      }
    });

    let rafHover = 0;
    map.on('mousemove', (e) => {
      if (window.innerWidth <= 960) return;
      if (rafHover) return;
      rafHover = requestAnimationFrame(() => {
        rafHover = 0;
        const hit = findNearestVisiblePin(e.containerPoint, 14);
        if (hit) {
          el.style.cursor = 'pointer';
          setHoveredInfo({ loc: hit.loc, x: hit.pt.x, y: hit.pt.y });
        } else {
          el.style.cursor = '';
          setHoveredInfo(null);
        }
      });
    });

    map.on('mouseout dragstart zoomstart', () => {
      el.style.cursor = '';
      setHoveredInfo(null);
    });

    // Ensure Leaflet always recalculates canvas dimensions on mobile mount / rotation / resize
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      ro.observe(el);
    }

    const initResizeTimer = setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 120);

    mapRef.current = map;

    return () => {
      clearTimeout(initResizeTimer);
      if (ro) ro.disconnect();
      if (rafHover) cancelAnimationFrame(rafHover);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      highlightLayerRef.current = null;
    };
  }, []);

  // Update tile layer when night/day changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const layer = L.tileLayer(`${DATA_BASE}/tiles/${mapStyle}/{z}/{z},{y},{x}.webp`, {
      tileSize: 256,
      minZoom: 0,
      maxZoom: 5,
      maxNativeZoom: 5,
      noWrap: true,
      bounds: [
        [-800, 160],
        [-160, 832]
      ],
      errorTileUrl: TRANSPARENT_TILE,
      keepBuffer: 4
    });

    layer.addTo(map);
    layer.bringToBack();
    tileLayerRef.current = layer;
  }, [mapStyle]);

  // Trigger Leaflet resize when sidebar or fullscreen toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t = setTimeout(() => map.invalidateSize(), 260);
    return () => clearTimeout(t);
  }, [sidebarOpen, fullscreen]);

  // Filter visible locations
  const filteredLocations = useMemo(() => {
    if (!payload) return [];
    const q = search.trim().toLowerCase();
    const { locations, l10n, kindMap } = payload;

    return locations.filter((loc) => {
      if (!activeKinds.has(loc.kind)) return false;
      if (hideFound && state.mapFound[loc.id]) return false;

      if (q) {
        const ptDesc = l10n?.items?.[loc.id]?.d || '';
        const ptName = l10n?.names?.[loc.name] || '';
        const kindLabel = kindMap[loc.kind]?.label || loc.kind;
        const hay = `${loc.name || ''} ${ptName} ${loc.area || ''} ${loc.type || ''} ${kindLabel} ${loc.description || ''} ${ptDesc}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [payload, activeKinds, hideFound, search, state.mapFound]);

  // Keep ref in sync for deterministic click/hover hit-testing
  useEffect(() => {
    filteredLocationsRef.current = filteredLocations;
  }, [filteredLocations]);

  // Render canvas pins whenever filteredLocations or mapFound changes
  useEffect(() => {
    const layer = markersLayerRef.current;
    const renderer = canvasRendererRef.current;
    if (!layer || !renderer || !payload) return;

    layer.clearLayers();
    const { kindMap } = payload;

    for (const loc of filteredLocations) {
      const isFound = Boolean(state.mapFound[loc.id]);
      const kindInfo = kindMap[loc.kind];
      const baseColor = kindInfo?.colour || '#ff2e93';

      const marker = L.circleMarker([-loc.y, loc.x], {
        renderer,
        radius: isFound ? 5 : 6.5,
        color: isFound ? '#0a262c' : '#0b0518',
        weight: 1.8,
        fillColor: isFound ? '#2ef2b8' : baseColor,
        fillOpacity: isFound ? 0.48 : 0.95,
        interactive: false
      });

      marker.addTo(layer);
    }
  }, [filteredLocations, payload, state.mapFound]);

  // Render glowing halo around selected location
  useEffect(() => {
    const hLayer = highlightLayerRef.current;
    if (!hLayer) return;
    hLayer.clearLayers();

    if (!selectedLoc) return;

    L.circleMarker([-selectedLoc.y, selectedLoc.x], {
      radius: 14,
      color: '#00e5ff',
      weight: 2.5,
      fillColor: '#ff2e93',
      fillOpacity: 0.25,
      interactive: false
    }).addTo(hLayer);
  }, [selectedLoc]);

  const flyTo = useCallback((x, y, z = 3) => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo([-y, x], z, { duration: 0.65 });
  }, []);

  const handleSelectSearchResult = (loc) => {
    setSelectedLoc(loc);
    if (window.innerWidth <= 960) {
      setSidebarOpen(false);
    }
    flyTo(loc.x, loc.y, 4);
  };

  const toggleKind = (key) => {
    setActiveKinds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const applyPreset = (preset) => {
    if (!payload) return;
    const kinds = payload.categories.kinds || [];
    if (preset === 'essential') {
      setActiveKinds(new Set(ESSENTIAL_100_KINDS));
    } else if (preset === 'all') {
      setActiveKinds(new Set(kinds.map((k) => k.key)));
    } else if (preset === 'none') {
      setActiveKinds(new Set());
    } else {
      setActiveKinds(new Set(kinds.filter((k) => k.group === preset).map((k) => k.key)));
    }
  };

  const groupedKinds = useMemo(() => {
    if (!payload) return [];
    const byGroup = {};
    for (const k of payload.categories.kinds || []) {
      const count = payload.countByKind[k.key] || 0;
      if (count === 0) continue;
      if (!byGroup[k.group]) byGroup[k.group] = [];
      byGroup[k.group].push({
        ...k,
        label: payload.kindMap[k.key]?.label || k.name,
        count
      });
    }

    return GROUP_ORDER.filter((g) => byGroup[g]?.length).map((g) => ({
      group: g,
      label: GROUP_LABELS_PT[g] || g,
      kinds: byGroup[g].sort((a, b) => b.count - a.count)
    }));
  }, [payload]);

  const foundByKind = useMemo(() => {
    if (!payload) return {};
    const counts = {};
    for (const loc of payload.locations) {
      if (state.mapFound[loc.id]) {
        counts[loc.kind] = (counts[loc.kind] || 0) + 1;
      }
    }
    return counts;
  }, [payload, state.mapFound]);

  const totalFoundOnMap = Object.keys(state.mapFound || {}).length;

  const selectedKindInfo = selectedLoc && payload ? payload.kindMap[selectedLoc.kind] : null;
  const selectedPtDesc =
    selectedLoc && payload
      ? payload.l10n?.items?.[selectedLoc.id]?.d || selectedLoc.description || ''
      : '';
  const selectedDisplayName =
    selectedLoc && payload
      ? payload.l10n?.names?.[selectedLoc.name] || selectedLoc.name || selectedKindInfo?.label || 'Local'
      : '';

  return (
    <section className={`map-workspace ${fullscreen ? 'map-workspace--fullscreen' : ''}`} aria-label="Mapa interativo de Leonida">
      {sidebarOpen && (
        <div
          className="map-drawer-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside className={`map-sidebar ${sidebarOpen ? '' : 'map-sidebar--collapsed'}`}>
        <div className="map-sidebar__head">
          <div>
            <h2 className="map-sidebar__title">Mapa de Leonida</h2>
            <p className="map-sidebar__sub">
              {loading
                ? 'Carregando pontos...'
                : `${filteredLocations.length.toLocaleString('pt-BR')} pontos visíveis · ${totalFoundOnMap} marcados`}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSidebarOpen(false)}
            title="Recolher painel"
            aria-label="Recolher painel de filtros"
          >
            <X size={15} />
          </button>
        </div>

        <div className="map-sidebar__controls">
          <div className="search-box" style={{ flex: 'none' }}>
            <Search size={15} className="search-box__icon" />
            <input
              type="search"
              className="search-box__input"
              style={{ padding: '9px 32px 9px 36px', fontSize: '0.84rem' }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar local, bairro, coletável..."
              aria-label="Buscar no mapa"
            />
            {search && (
              <button
                type="button"
                className="search-box__clear"
                onClick={() => setSearch('')}
                aria-label="Limpar busca do mapa"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="map-presets">
            <button type="button" className="map-preset-btn" onClick={() => applyPreset('essential')}>
              Essenciais 100%
            </button>
            <button type="button" className="map-preset-btn" onClick={() => applyPreset('Collectibles')}>
              Colecionáveis
            </button>
            <button type="button" className="map-preset-btn" onClick={() => applyPreset('Crime')}>
              Crime
            </button>
            <button type="button" className="map-preset-btn" onClick={() => applyPreset('Activities')}>
              Atividades
            </button>
            <button type="button" className="map-preset-btn" onClick={() => applyPreset('all')}>
              Todos
            </button>
            <button type="button" className="map-preset-btn" onClick={() => applyPreset('none')}>
              Limpar
            </button>
          </div>

          <label className="toggle-inline" style={{ fontSize: '0.8rem' }}>
            <input
              type="checkbox"
              checked={hideFound}
              onChange={(e) => setHideFound(e.target.checked)}
            />
            <EyeOff size={14} />
            <span>Ocultar já encontrados</span>
          </label>
        </div>

        <div className="map-sidebar__scroll">
          {search.trim() && filteredLocations.length > 0 && (
            <div className="map-search-results">
              <div className="map-group-label">Resultados rápidos</div>
              {filteredLocations.slice(0, 12).map((loc) => {
                const ki = payload?.kindMap?.[loc.kind];
                return (
                  <button
                    key={loc.id}
                    type="button"
                    className="map-search-hit"
                    onClick={() => handleSelectSearchResult(loc)}
                  >
                    <span
                      className="map-cat-dot"
                      style={{ background: state.mapFound[loc.id] ? '#2ef2b8' : ki?.colour || '#ff2e93' }}
                    />
                    <span className="map-search-hit__text">
                      <strong>{payload?.l10n?.names?.[loc.name] || loc.name || ki?.label}</strong>
                      <small>
                        {ki?.label}
                        {loc.area ? ` · ${loc.area}` : ''}
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {groupedKinds.map((g) => {
            const isOpen = Boolean(openGroups[g.group]);
            const activeInGroup = g.kinds.filter((k) => activeKinds.has(k.key)).length;
            return (
              <div key={g.group} className="map-cat-group">
                <button
                  type="button"
                  className="map-cat-group__head"
                  onClick={() => setOpenGroups((prev) => ({ ...prev, [g.group]: !prev[g.group] }))}
                >
                  <span>
                    {g.label}{' '}
                    <small style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                      ({activeInGroup}/{g.kinds.length})
                    </small>
                  </span>
                  <ChevronDown
                    size={15}
                    style={{
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease'
                    }}
                  />
                </button>

                {isOpen && (
                  <div className="map-cat-list">
                    {g.kinds.map((k) => {
                      const active = activeKinds.has(k.key);
                      return (
                        <button
                          key={k.key}
                          type="button"
                          className={`map-cat-item ${active ? 'map-cat-item--active' : ''}`}
                          onClick={() => toggleKind(k.key)}
                        >
                          <span className="map-cat-dot" style={{ background: k.colour || '#ff2e93' }} />
                          <span className="map-cat-name">{k.label}</span>
                          <span className="map-cat-count">
                            {foundByKind[k.key] ? `${foundByKind[k.key]}/` : ''}
                            {k.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      <div className={`map-stage map-stage--${mapStyle}`}>
        <div className="map-top-bar">
          {!sidebarOpen && (
            <button
              type="button"
              className="map-float-btn"
              onClick={() => setSidebarOpen(true)}
            >
              <SlidersHorizontal size={15} />
              <span>Filtros</span>
            </button>
          )}

          <div className="map-region-strip" role="group" aria-label="Atalhos de regiões de Leonida">
            {REGIONS.map((reg) => (
              <button
                key={reg.id}
                type="button"
                className="map-region-pill"
                onClick={() => flyTo(reg.x, reg.y, reg.z)}
              >
                {reg.label}
              </button>
            ))}
          </div>

          <div className="map-right-tools">
            <button
              type="button"
              className="map-float-btn"
              onClick={() => setMapStyle((s) => (s === 'night' ? 'day' : 'night'))}
              title={mapStyle === 'night' ? 'Alternar para mapa Dia' : 'Alternar para mapa Noite'}
            >
              {mapStyle === 'night' ? <Sun size={15} /> : <Moon size={15} />}
              <span>{mapStyle === 'night' ? 'Dia' : 'Noite'}</span>
            </button>

            <button
              type="button"
              className="map-float-btn"
              onClick={() => setFullscreen((f) => !f)}
              title={fullscreen ? 'Sair da tela cheia' : 'Expandir mapa'}
              aria-label={fullscreen ? 'Sair da tela cheia' : 'Expandir mapa'}
            >
              {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          </div>
        </div>

        <div className="map-zoom-stack">
          <button
            type="button"
            className="map-zoom-btn"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Aproximar zoom"
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            className="map-zoom-btn"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Afastar zoom"
          >
            <Minus size={16} />
          </button>
          <button
            type="button"
            className="map-zoom-btn"
            onClick={() => flyTo(420, 500, 1)}
            title="Centralizar em Leonida"
            aria-label="Centralizar em Leonida"
          >
            <LocateFixed size={16} />
          </button>
        </div>

        <div ref={mapContainerRef} className="map-canvas" />

        {hoveredInfo && payload && (!selectedLoc || selectedLoc.id !== hoveredInfo.loc.id) && (
          <div
            className="map-hover-tip"
            style={{ left: hoveredInfo.x, top: hoveredInfo.y - 16 }}
            aria-hidden="true"
          >
            <span
              className="map-cat-dot"
              style={{
                background: state.mapFound[hoveredInfo.loc.id]
                  ? '#2ef2b8'
                  : payload.kindMap[hoveredInfo.loc.kind]?.colour || '#ff2e93'
              }}
            />
            <span>
              {payload.l10n?.names?.[hoveredInfo.loc.name] ||
                hoveredInfo.loc.name ||
                payload.kindMap[hoveredInfo.loc.kind]?.label}
            </span>
          </div>
        )}

        {loading && (
          <div className="map-overlay-status">
            <Loader2 size={22} className="spin-icon" />
            <span>Carregando pontos de Leonida...</span>
          </div>
        )}

        {error && !loading && (
          <div className="map-overlay-status">
            <span>{error}</span>
          </div>
        )}

        {selectedLoc && (
          <div className="map-pin-card" role="dialog" aria-label={selectedDisplayName}>
            <div className="map-pin-card__head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <span
                  className="map-cat-dot"
                  style={{ background: selectedKindInfo?.colour || '#ff2e93', width: 10, height: 10 }}
                />
                <span className="map-pin-card__cat">{selectedKindInfo?.label || selectedLoc.kind}</span>
              </div>
              <button
                type="button"
                className="icon-btn"
                style={{ padding: 6 }}
                onClick={() => setSelectedLoc(null)}
                aria-label="Fechar detalhes do marcador"
              >
                <X size={14} />
              </button>
            </div>

            <h3 className="map-pin-card__title">{selectedDisplayName}</h3>

            {selectedLoc.area && (
              <div className="map-pin-card__meta">
                <MapPin size={13} />
                <span>{selectedLoc.area}</span>
                <span>
                  • ({Math.round(selectedLoc.x)}, {Math.round(selectedLoc.y)})
                </span>
              </div>
            )}

            {selectedLoc.screenshot && (
              <div className="map-pin-card__shot">
                <img
                  src={`${DATA_BASE}/${selectedLoc.screenshot}`}
                  alt={selectedDisplayName}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.parentElement.style.display = 'none';
                  }}
                />
              </div>
            )}

            {selectedPtDesc && <p className="map-pin-card__desc">{selectedPtDesc}</p>}

            <button
              type="button"
              className={`map-found-btn ${state.mapFound[selectedLoc.id] ? 'map-found-btn--done' : ''}`}
              onClick={() => onToggleMapFound(selectedLoc.id)}
            >
              <Check size={16} strokeWidth={3} />
              <span>
                {state.mapFound[selectedLoc.id] ? 'Encontrado ✓ (clique para desmarcar)' : 'Marcar como encontrado'}
              </span>
            </button>
          </div>
        )}

        <div className="map-attribution">
          Mapa base:{' '}
          <a href="https://gtadb.org" target="_blank" rel="noopener noreferrer">
            gtadb.org
          </a>{' '}
          &amp;{' '}
          <a href="https://gta6.fbritoferreira.com/" target="_blank" rel="noopener noreferrer">
            Open GTA 6 Map
          </a>{' '}
          (CC BY 4.0)
        </div>
      </div>
    </section>
  );
}
