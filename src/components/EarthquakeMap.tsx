import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  EarthquakeEvent,
  formatKoreanTime,
  getDepthCategory,
  getEarthquakeRadius,
  isValidNumber,
} from '../types/earthquake';
import {
  NormalizedPlateBoundaryFeature,
  PLATE_BOUNDARY_ORDER,
  PLATE_BOUNDARY_STYLES,
  PlateBoundaryCategory,
} from '../types/plateBoundary';

export interface MapViewState {
  lat: number;
  lng: number;
  zoom: number;
}

export interface EarthquakeMapHandle {
  resetView: () => void;
  focusEarthquake: (id: string) => void;
  invalidateSize: () => void;
}

interface EarthquakeMapProps {
  earthquakes: EarthquakeEvent[];
  plateBoundaries: NormalizedPlateBoundaryFeature[] | null;
  showPlateBoundaries: boolean;
  visiblePlateCategories: Record<PlateBoundaryCategory, boolean>;
  onViewChange?: (view: MapViewState) => void;
  onSelectEarthquake?: (id: string) => void;
}

export const INITIAL_CENTER: [number, number] = [20, 0];
export const INITIAL_ZOOM = 2;
export const MIN_ZOOM = 2;
export const MAX_ZOOM = 18;
export const ZOOM_SNAP = 1;

function createPopupContent(event: EarthquakeEvent): HTMLElement {
  const depthCategory = getDepthCategory(event.depth);

  const root = document.createElement('div');
  root.className = 'eq-popup';

  const title = document.createElement('h3');
  title.className = 'eq-popup-title';
  title.textContent = event.place ?? '위치 정보 없음';
  root.appendChild(title);

  const list = document.createElement('dl');
  list.className = 'eq-popup-list';

  // Magnitude row
  const magRow = document.createElement('div');
  magRow.className = 'eq-popup-row';
  const magDt = document.createElement('dt');
  magDt.textContent = '규모';
  const magDd = document.createElement('dd');
  magDd.className = 'eq-popup-mono';
  magDd.textContent = isValidNumber(event.mag)
    ? `M ${event.mag.toFixed(1)}`
    : '값 없음';
  magRow.append(magDt, magDd);
  list.appendChild(magRow);

  // Depth row (color swatch + explicit interval text + raw value)
  const depthRow = document.createElement('div');
  depthRow.className = 'eq-popup-row';
  const depthDt = document.createElement('dt');
  depthDt.textContent = '진원 깊이';
  const depthDd = document.createElement('dd');

  const depthBadge = document.createElement('span');
  depthBadge.className = 'eq-popup-depth-value';

  const dot = document.createElement('span');
  dot.className = 'eq-popup-swatch';
  dot.style.backgroundColor = depthCategory.fillColor;
  dot.setAttribute('aria-hidden', 'true');

  const depthText = document.createElement('span');
  if (isValidNumber(event.depth)) {
    depthText.textContent = `${event.depth.toFixed(1)} km · ${depthCategory.label} (${depthCategory.colorName})`;
  } else {
    depthText.textContent = `${depthCategory.label} (${depthCategory.colorName})`;
  }

  depthBadge.append(dot, depthText);
  depthDd.appendChild(depthBadge);

  if (isValidNumber(event.depth) && event.depth < 0) {
    const negNote = document.createElement('p');
    negNote.className = 'eq-popup-note';
    negNote.textContent =
      '원자료의 음수 깊이 값을 유지했습니다. 기준면 위쪽 발생 또는 깊이 추정값과 관련될 수 있습니다.';
    depthDd.appendChild(negNote);
  }

  depthRow.append(depthDt, depthDd);
  list.appendChild(depthRow);

  // Time row (Korean Standard Time)
  const timeRow = document.createElement('div');
  timeRow.className = 'eq-popup-row';
  const timeDt = document.createElement('dt');
  timeDt.textContent = '발생 시각';
  const timeDd = document.createElement('dd');
  timeDd.textContent = formatKoreanTime(event.time);
  timeRow.append(timeDt, timeDd);
  list.appendChild(timeRow);

  // Coordinates row
  const coordRow = document.createElement('div');
  coordRow.className = 'eq-popup-row';
  const coordDt = document.createElement('dt');
  coordDt.textContent = '좌표';
  const coordDd = document.createElement('dd');
  coordDd.className = 'eq-popup-mono';
  coordDd.textContent = `위도 ${event.lat.toFixed(2)}°, 경도 ${event.lng.toFixed(2)}°`;
  coordRow.append(coordDt, coordDd);
  list.appendChild(coordRow);

  root.appendChild(list);

  if (event.url) {
    const footer = document.createElement('div');
    footer.className = 'eq-popup-footer';
    const link = document.createElement('a');
    link.href = event.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'USGS 상세 기록 보기';
    footer.appendChild(link);
    root.appendChild(footer);
  }

  return root;
}

function createPlatePopupContent(
  name: string | null,
  category: PlateBoundaryCategory
): HTMLElement {
  const styleInfo = PLATE_BOUNDARY_STYLES[category];

  const root = document.createElement('div');
  root.className = 'eq-popup';

  const title = document.createElement('h3');
  title.className = 'eq-popup-title';
  title.textContent = name ?? '판 경계 정보';
  root.appendChild(title);

  const list = document.createElement('dl');
  list.className = 'eq-popup-list';

  const typeRow = document.createElement('div');
  typeRow.className = 'eq-popup-row';
  const typeDt = document.createElement('dt');
  typeDt.textContent = '경계 종류';
  const typeDd = document.createElement('dd');
  typeDd.textContent = `${styleInfo.label} (${styleInfo.strokeDescription})`;
  typeRow.append(typeDt, typeDd);
  list.appendChild(typeRow);

  if (name) {
    const nameRow = document.createElement('div');
    nameRow.className = 'eq-popup-row';
    const nameDt = document.createElement('dt');
    nameDt.textContent = '원자료 이름';
    const nameDd = document.createElement('dd');
    nameDd.textContent = name;
    nameRow.append(nameDt, nameDd);
    list.appendChild(nameRow);
  }

  root.appendChild(list);

  return root;
}

export const EarthquakeMap = forwardRef<EarthquakeMapHandle, EarthquakeMapProps>(
  function EarthquakeMap(
    {
      earthquakes,
      plateBoundaries,
      showPlateBoundaries,
      visiblePlateCategories,
      onViewChange,
      onSelectEarthquake,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<L.Map | null>(null);
    const markerLayerRef = useRef<L.LayerGroup | null>(null);
    const markersByIdRef = useRef<Map<string, L.CircleMarker>>(new Map());
    const pendingFocusIdRef = useRef<string | null>(null);
    const plateCategoryLayersRef = useRef<
      Partial<Record<PlateBoundaryCategory, L.GeoJSON>>
    >({});
    const onViewChangeRef = useRef(onViewChange);
    const onSelectEarthquakeRef = useRef(onSelectEarthquake);

    useEffect(() => {
      onViewChangeRef.current = onViewChange;
    }, [onViewChange]);

    useEffect(() => {
      onSelectEarthquakeRef.current = onSelectEarthquake;
    }, [onSelectEarthquake]);

    useImperativeHandle(ref, () => ({
      resetView: () => {
        pendingFocusIdRef.current = null;
        mapRef.current?.setView(INITIAL_CENTER, INITIAL_ZOOM, {
          animate: true,
        });
      },
      invalidateSize: () => {
        mapRef.current?.invalidateSize({ pan: false });
      },
      focusEarthquake: (id: string) => {
        const map = mapRef.current;
        const marker = markersByIdRef.current.get(id);
        if (!map || !marker) {
          return;
        }

        map.invalidateSize({ pan: false });
        const targetLatLng = marker.getLatLng();
        const targetZoom = Math.max(map.getZoom(), 5);

        pendingFocusIdRef.current = id;

        const alreadyAtTarget =
          map.getCenter().distanceTo(targetLatLng) < 50 &&
          map.getZoom() === targetZoom;

        if (alreadyAtTarget) {
          pendingFocusIdRef.current = null;
          marker.openPopup();
        } else {
          map.setView(targetLatLng, targetZoom, { animate: true });
        }
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container || mapRef.current) {
        return;
      }

      const map = L.map(container, {
        center: INITIAL_CENTER,
        zoom: INITIAL_ZOOM,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
        zoomSnap: ZOOM_SNAP,
        zoomDelta: ZOOM_SNAP,
        attributionControl: true,
      });

      mapRef.current = map;

      // Dedicated pane below Leaflet's default overlayPane (z-index 400)
      // so plate boundary lines stay beneath earthquake circles and never block circle clicks.
      const platePane = map.createPane('plateBoundariesPane');
      platePane.style.zIndex = '350';

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
        maxZoom: MAX_ZOOM,
      }).addTo(map);

      const markerLayer = L.layerGroup().addTo(map);
      markerLayerRef.current = markerLayer;

      const handleWheelCapture = (event: WheelEvent) => {
        if (event.deltaY > 0 && map.getZoom() - ZOOM_SNAP < map.getMinZoom()) {
          event.preventDefault();
          event.stopPropagation();
        }
      };

      container.addEventListener('wheel', handleWheelCapture, {
        capture: true,
        passive: false,
      });

      const syncViewState = () => {
        const center = map.getCenter();
        onViewChangeRef.current?.({
          lat: center.lat,
          lng: center.lng,
          zoom: map.getZoom(),
        });
      };

      const handleMoveEnd = () => {
        syncViewState();
        const focusId = pendingFocusIdRef.current;
        if (focusId) {
          pendingFocusIdRef.current = null;
          const marker = markersByIdRef.current.get(focusId);
          marker?.openPopup();
        }
      };

      map.on('moveend', handleMoveEnd);
      map.on('zoomend', syncViewState);
      syncViewState();

      return () => {
        container.removeEventListener('wheel', handleWheelCapture, {
          capture: true,
        });
        map.off('moveend', handleMoveEnd);
        map.off('zoomend', syncViewState);
        markerLayer.clearLayers();
        markerLayerRef.current = null;
        markersByIdRef.current.clear();
        for (const key of PLATE_BOUNDARY_ORDER) {
          plateCategoryLayersRef.current[key]?.remove();
        }
        plateCategoryLayersRef.current = {};
        map.remove();
        mapRef.current = null;
      };
    }, []);

    // Build and cache Leaflet L.geoJSON layers once when plateBoundaries loads
    useEffect(() => {
      if (!plateBoundaries || plateBoundaries.length === 0) {
        return;
      }

      if (Object.keys(plateCategoryLayersRef.current).length > 0) {
        return;
      }

      const grouped: Record<
        PlateBoundaryCategory,
        NormalizedPlateBoundaryFeature[]
      > = {
        convergent: [],
        divergent: [],
        transform: [],
        other: [],
      };

      for (const feature of plateBoundaries) {
        grouped[feature.properties.category].push(feature);
      }

      for (const category of PLATE_BOUNDARY_ORDER) {
        const features = grouped[category];
        const styleInfo = PLATE_BOUNDARY_STYLES[category];

        const geoJsonLayer = L.geoJSON(
          {
            type: 'FeatureCollection',
            features,
          } as unknown as GeoJSON.FeatureCollection,
          {
            pane: 'plateBoundariesPane',
            style: () => ({
              color: styleInfo.color,
              weight: styleInfo.weight,
              opacity: styleInfo.opacity,
              dashArray: styleInfo.dashArray,
              lineCap: 'round',
              lineJoin: 'round',
            }),
            onEachFeature: (feature, layer) => {
              const props = feature.properties as
                | NormalizedPlateBoundaryFeature['properties']
                | undefined;
              layer.bindPopup(
                () =>
                  createPlatePopupContent(
                    props?.name ?? null,
                    props?.category ?? category
                  ),
                { maxWidth: 280 }
              );
            },
          }
        );

        plateCategoryLayersRef.current[category] = geoJsonLayer;
      }
    }, [plateBoundaries]);

    // Toggle cached plate boundary category layers without recreating or re-fetching
    useEffect(() => {
      const map = mapRef.current;
      if (!map) {
        return;
      }

      for (const category of PLATE_BOUNDARY_ORDER) {
        const layer = plateCategoryLayersRef.current[category];
        if (!layer) {
          continue;
        }

        const shouldDisplay =
          showPlateBoundaries && visiblePlateCategories[category];

        if (shouldDisplay) {
          if (!map.hasLayer(layer)) {
            layer.addTo(map);
          }
        } else if (map.hasLayer(layer)) {
          map.removeLayer(layer);
        }
      }
    }, [plateBoundaries, showPlateBoundaries, visiblePlateCategories]);

    // Update earthquake markers without altering map center/zoom
    useEffect(() => {
      const markerLayer = markerLayerRef.current;
      if (!markerLayer) {
        return;
      }

      markerLayer.clearLayers();
      markersByIdRef.current.clear();

      // Draw larger circles first so smaller overlapping circles stay clickable
      const sortedEvents = [...earthquakes].sort((a, b) => {
        const magA = isValidNumber(a.mag) ? a.mag : -Infinity;
        const magB = isValidNumber(b.mag) ? b.mag : -Infinity;
        return magB - magA;
      });

      for (const event of sortedEvents) {
        const depthCategory = getDepthCategory(event.depth);
        const radius = getEarthquakeRadius(event.mag);

        const circle = L.circleMarker([event.lat, event.lng], {
          radius,
          color: depthCategory.strokeColor,
          weight: 1.5,
          opacity: 0.9,
          fillColor: depthCategory.fillColor,
          fillOpacity: 0.68,
        });

        circle.bindPopup(() => createPopupContent(event), {
          maxWidth: 300,
        });

        circle.on('click', () => {
          onSelectEarthquakeRef.current?.(event.id);
        });

        circle.addTo(markerLayer);
        markersByIdRef.current.set(event.id, circle);
      }
    }, [earthquakes]);

    return (
      <div
        ref={containerRef}
        className="science-map-container"
        role="region"
        aria-label="세계 지진 관측 지도"
      />
    );
  }
);
