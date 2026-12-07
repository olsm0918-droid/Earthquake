export type PlateBoundaryCategory =
  | 'convergent'
  | 'divergent'
  | 'transform'
  | 'other';

export interface PlateBoundaryStyleInfo {
  key: PlateBoundaryCategory;
  label: string;
  strokeDescription: string;
  color: string;
  weight: number;
  opacity: number;
  dashArray?: string;
}

export const PLATE_BOUNDARY_STYLES: Record<
  PlateBoundaryCategory,
  PlateBoundaryStyleInfo
> = {
  convergent: {
    key: 'convergent',
    label: '수렴 경계',
    strokeDescription: '짙은 붉은 실선',
    color: '#b91c1c',
    weight: 2.6,
    opacity: 0.9,
  },
  divergent: {
    key: 'divergent',
    label: '발산 경계',
    strokeDescription: '짙은 청록색 긴 점선',
    color: '#0f766e',
    weight: 2.4,
    opacity: 0.9,
    dashArray: '10, 6',
  },
  transform: {
    key: 'transform',
    label: '보존 경계',
    strokeDescription: '짙은 회색 짧은 점선',
    color: '#334155',
    weight: 2.2,
    opacity: 0.88,
    dashArray: '4, 4',
  },
  other: {
    key: 'other',
    label: '기타·미분류 경계',
    strokeDescription: '옅은 회색 점선',
    color: '#94a3b8',
    weight: 2.0,
    opacity: 0.85,
    dashArray: '2, 5',
  },
};

export const PLATE_BOUNDARY_ORDER: PlateBoundaryCategory[] = [
  'convergent',
  'divergent',
  'transform',
  'other',
];

export const PLATE_BOUNDARIES_SERVICE_URL =
  'https://earthquake.usgs.gov/arcgis/rest/services/eq/map_plateboundaries/MapServer';

export const PLATE_BOUNDARIES_QUERY_URL =
  'https://earthquake.usgs.gov/arcgis/rest/services/eq/map_plateboundaries/MapServer/1/query?where=1%3D1&outFields=NAME%2CLABEL&outSR=4326&f=geojson';

const PAGE_SIZE = 1000;
const MAX_PAGES = 50;

export interface NormalizedPlateBoundaryFeature {
  type: 'Feature';
  geometry: {
    type: 'LineString' | 'MultiLineString';
    coordinates: number[][] | number[][][];
  };
  properties: {
    name: string | null;
    rawLabel: string | null;
    category: PlateBoundaryCategory;
  };
}

export function translatePlateLabel(rawLabel: unknown): PlateBoundaryCategory {
  if (typeof rawLabel !== 'string') {
    return 'other';
  }
  const normalized = rawLabel.trim();
  if (normalized === 'Convergent Boundary') {
    return 'convergent';
  }
  if (normalized === 'Divergent Boundary') {
    return 'divergent';
  }
  if (normalized === 'Transform Boundary') {
    return 'transform';
  }
  return 'other';
}

function isFiniteLngLat(coord: unknown): coord is [number, number] {
  if (!Array.isArray(coord) || coord.length < 2) {
    return false;
  }
  const lng = coord[0];
  const lat = coord[1];
  return (
    typeof lng === 'number' &&
    typeof lat === 'number' &&
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

/**
 * Splits a coordinate sequence whenever consecutive points cross the antimeridian
 * (|deltaLng| > 180) so Leaflet does not draw a straight line across the map.
 */
function splitLineAtAntimeridian(rawCoords: unknown[]): number[][][] {
  const validPoints: [number, number][] = [];
  for (const pt of rawCoords) {
    if (isFiniteLngLat(pt)) {
      validPoints.push([pt[0], pt[1]]);
    }
  }

  if (validPoints.length < 2) {
    return [];
  }

  const segments: number[][][] = [];
  let current: number[][] = [validPoints[0]];

  for (let i = 1; i < validPoints.length; i += 1) {
    const [lon1, lat1] = validPoints[i - 1];
    const [lon2, lat2] = validPoints[i];
    const diff = lon2 - lon1;

    if (Math.abs(diff) > 180) {
      if (diff > 180) {
        // Crossed -180 westward to +180 side
        const unwrappedLon2 = lon2 - 360;
        const denom = unwrappedLon2 - lon1;
        const t = denom !== 0 ? (-180 - lon1) / denom : 0.5;
        const crossLat = lat1 + t * (lat2 - lat1);
        current.push([-180, crossLat]);
        if (current.length >= 2) {
          segments.push(current);
        }
        current = [
          [180, crossLat],
          [lon2, lat2],
        ];
      } else {
        // Crossed +180 eastward to -180 side
        const unwrappedLon2 = lon2 + 360;
        const denom = unwrappedLon2 - lon1;
        const t = denom !== 0 ? (180 - lon1) / denom : 0.5;
        const crossLat = lat1 + t * (lat2 - lat1);
        current.push([180, crossLat]);
        if (current.length >= 2) {
          segments.push(current);
        }
        current = [
          [-180, crossLat],
          [lon2, lat2],
        ];
      }
    } else {
      current.push([lon2, lat2]);
    }
  }

  if (current.length >= 2) {
    segments.push(current);
  }

  return segments;
}

interface ArcGisErrorPayload {
  error?: {
    code?: number;
    message?: string;
    details?: string[];
  };
  type?: unknown;
  features?: unknown;
  exceededTransferLimit?: unknown;
  properties?: {
    exceededTransferLimit?: unknown;
  };
  crs?: {
    properties?: {
      name?: unknown;
    };
  };
}

function validatePageResponse(payload: unknown): {
  rawFeatures: unknown[];
  exceededTransferLimit: boolean;
} {
  if (!payload || typeof payload !== 'object') {
    throw new Error('판 경계 응답 형식이 올바르지 않습니다.');
  }

  const record = payload as ArcGisErrorPayload;

  // Check ArcGIS REST error object (can be returned with HTTP 200)
  if (record.error) {
    const msg = record.error.message || '서비스 오류 응답';
    throw new Error(`USGS 판 경계 서비스 오류: ${msg}`);
  }

  // Validate CRS if explicitly declared (GeoJSON RFC / outSR=4326)
  const crsName = record.crs?.properties?.name;
  if (typeof crsName === 'string') {
    const upper = crsName.toUpperCase();
    const isWgs84 =
      upper.includes('4326') ||
      upper.includes('CRS84') ||
      upper.includes('OGC:1.3:CRS84');
    if (!isWgs84) {
      throw new Error(`지원하지 않는 좌표계(${crsName})가 반환되었습니다.`);
    }
  }

  // Validate GeoJSON FeatureCollection format
  if (record.type !== 'FeatureCollection' || !Array.isArray(record.features)) {
    throw new Error('GeoJSON FeatureCollection 형식이 아닙니다.');
  }

  const exceededTransferLimit =
    record.exceededTransferLimit === true ||
    record.properties?.exceededTransferLimit === true;

  return {
    rawFeatures: record.features,
    exceededTransferLimit,
  };
}

function normalizePlateFeature(
  raw: unknown
): NormalizedPlateBoundaryFeature | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const feature = raw as {
    type?: unknown;
    geometry?: {
      type?: unknown;
      coordinates?: unknown;
    };
    properties?: {
      NAME?: unknown;
      LABEL?: unknown;
    };
  };

  if (feature.type !== 'Feature' || !feature.geometry) {
    return null;
  }

  const geomType = feature.geometry.type;
  const coords = feature.geometry.coordinates;
  if (!Array.isArray(coords)) {
    return null;
  }

  let segments: number[][][] = [];
  if (geomType === 'LineString') {
    segments = splitLineAtAntimeridian(coords);
  } else if (geomType === 'MultiLineString') {
    for (const part of coords) {
      if (Array.isArray(part)) {
        segments.push(...splitLineAtAntimeridian(part));
      }
    }
  } else {
    return null;
  }

  if (segments.length === 0) {
    return null;
  }

  const rawName =
    typeof feature.properties?.NAME === 'string' &&
    feature.properties.NAME.trim().length > 0
      ? feature.properties.NAME.trim()
      : null;

  const rawLabel =
    typeof feature.properties?.LABEL === 'string' &&
    feature.properties.LABEL.trim().length > 0
      ? feature.properties.LABEL.trim()
      : null;

  const category = translatePlateLabel(rawLabel);

  return {
    type: 'Feature',
    geometry:
      segments.length === 1
        ? { type: 'LineString', coordinates: segments[0] }
        : { type: 'MultiLineString', coordinates: segments },
    properties: {
      name: rawName,
      rawLabel,
      category,
    },
  };
}

export async function fetchAllPlateBoundaries(
  signal?: AbortSignal
): Promise<NormalizedPlateBoundaryFeature[]> {
  const allFeatures: NormalizedPlateBoundaryFeature[] = [];
  let offset = 0;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const pageUrl = `${PLATE_BOUNDARIES_QUERY_URL}&orderByFields=OBJECTID&resultOffset=${offset}&resultRecordCount=${PAGE_SIZE}`;
    const response = await fetch(pageUrl, { signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} 응답 오류`);
    }

    const json: unknown = await response.json();
    const { rawFeatures, exceededTransferLimit } = validatePageResponse(json);

    for (const rawFeature of rawFeatures) {
      const normalized = normalizePlateFeature(rawFeature);
      if (normalized) {
        allFeatures.push(normalized);
      }
    }

    if (!exceededTransferLimit || rawFeatures.length === 0) {
      break;
    }

    offset += rawFeatures.length;
  }

  if (allFeatures.length === 0) {
    throw new Error('유효한 판 경계 선형 데이터를 찾지 못했습니다.');
  }

  return allFeatures;
}
