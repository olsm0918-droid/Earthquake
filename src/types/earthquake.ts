export type DepthCategoryKey = 'shallow' | 'intermediate' | 'deep' | 'unknown';
export type DepthFilterKey = 'all' | DepthCategoryKey;
export type PeriodKey = '24h' | '7d' | '30d';

export interface PeriodOption {
  key: PeriodKey;
  label: string;
  url: string;
}

export const PERIOD_OPTIONS: PeriodOption[] = [
  {
    key: '24h',
    label: '최근 24시간',
    url: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',
  },
  {
    key: '7d',
    label: '최근 7일',
    url: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson',
  },
  {
    key: '30d',
    label: '최근 30일',
    url: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_month.geojson',
  },
];

export const DEFAULT_PERIOD: PeriodKey = '7d';
export const DEFAULT_MIN_MAGNITUDE = 2.5;
export const DEFAULT_DEPTH_FILTER: DepthFilterKey = 'all';

export const MIN_MAGNITUDE_OPTIONS: number[] = [
  2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0,
];

export interface DepthFilterOption {
  key: DepthFilterKey;
  label: string;
}

export const DEPTH_FILTER_OPTIONS: DepthFilterOption[] = [
  { key: 'all', label: '전체' },
  { key: 'shallow', label: '70km 미만' },
  { key: 'intermediate', label: '70~300km 미만' },
  { key: 'deep', label: '300km 이상' },
  { key: 'unknown', label: '정보 없음' },
];

export interface DepthCategoryInfo {
  key: DepthCategoryKey;
  label: string;
  rangeLabel: string;
  colorName: string;
  fillColor: string;
  strokeColor: string;
}

export interface EarthquakeEvent {
  id: string;
  lat: number;
  lng: number;
  depth: number | null;
  mag: number | null;
  place: string | null;
  time: number | null;
  url: string | null;
}

export const DEPTH_CATEGORIES: Record<DepthCategoryKey, DepthCategoryInfo> = {
  shallow: {
    key: 'shallow',
    label: '70km 미만',
    rangeLabel: '70 km 미만',
    colorName: '주황색',
    fillColor: '#f97316',
    strokeColor: '#c2410c',
  },
  intermediate: {
    key: 'intermediate',
    label: '70km 이상 300km 미만',
    rangeLabel: '70 km 이상 ~ 300 km 미만',
    colorName: '파란색',
    fillColor: '#0284c7',
    strokeColor: '#075985',
  },
  deep: {
    key: 'deep',
    label: '300km 이상',
    rangeLabel: '300 km 이상',
    colorName: '보라색',
    fillColor: '#7c3aed',
    strokeColor: '#5b21b6',
  },
  unknown: {
    key: 'unknown',
    label: '깊이 정보 없음',
    rangeLabel: '깊이 정보 없음',
    colorName: '회색',
    fillColor: '#64748b',
    strokeColor: '#334155',
  },
};

export const DEPTH_CATEGORY_ORDER: DepthCategoryKey[] = [
  'shallow',
  'intermediate',
  'deep',
  'unknown',
];

export function isValidNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function getPeriodLabel(period: PeriodKey): string {
  return (
    PERIOD_OPTIONS.find((option) => option.key === period)?.label ?? '최근 7일'
  );
}

export function getDepthFilterLabel(depthFilter: DepthFilterKey): string {
  return (
    DEPTH_FILTER_OPTIONS.find((option) => option.key === depthFilter)?.label ??
    '전체'
  );
}

export function getDepthCategory(depth: number | null): DepthCategoryInfo {
  if (!isValidNumber(depth)) {
    return DEPTH_CATEGORIES.unknown;
  }
  if (depth < 70) {
    return DEPTH_CATEGORIES.shallow;
  }
  if (depth < 300) {
    return DEPTH_CATEGORIES.intermediate;
  }
  return DEPTH_CATEGORIES.deep;
}

export function getEarthquakeRadius(mag: number | null): number {
  if (!isValidNumber(mag)) {
    return 4;
  }
  return Math.max(4, Math.min(22, 4 + (mag - 2.5) * 3));
}

export function filterEarthquakes(
  events: EarthquakeEvent[],
  minMagnitude: number,
  depthFilter: DepthFilterKey
): EarthquakeEvent[] {
  return events.filter((event) => {
    if (isValidNumber(event.mag)) {
      if (event.mag < minMagnitude) {
        return false;
      }
    } else if (minMagnitude > DEFAULT_MIN_MAGNITUDE) {
      return false;
    }

    if (depthFilter !== 'all') {
      const category = getDepthCategory(event.depth);
      if (category.key !== depthFilter) {
        return false;
      }
    }

    return true;
  });
}

export function getMaxValidMagnitude(events: EarthquakeEvent[]): number | null {
  let maxMag: number | null = null;
  for (const event of events) {
    if (isValidNumber(event.mag)) {
      if (maxMag === null || event.mag > maxMag) {
        maxMag = event.mag;
      }
    }
  }
  return maxMag;
}

export type SortOrderKey = 'latest' | 'magnitude';

export function sortEarthquakes(
  events: EarthquakeEvent[],
  sortOrder: SortOrderKey
): EarthquakeEvent[] {
  const copy = [...events];
  copy.sort((a, b) => {
    if (sortOrder === 'magnitude') {
      const magA = isValidNumber(a.mag) ? a.mag : -Infinity;
      const magB = isValidNumber(b.mag) ? b.mag : -Infinity;
      if (magB !== magA) {
        return magB - magA;
      }
    }
    const timeA = isValidNumber(a.time) ? a.time : -Infinity;
    const timeB = isValidNumber(b.time) ? b.time : -Infinity;
    return timeB - timeA;
  });
  return copy;
}

export interface EarthquakeSummary {
  totalCount: number;
  maxValidMagnitude: number | null;
  missingMagnitudeCount: number;
  depthCounts: Record<DepthCategoryKey, number>;
}

export function computeEarthquakeSummary(
  events: EarthquakeEvent[]
): EarthquakeSummary {
  const depthCounts: Record<DepthCategoryKey, number> = {
    shallow: 0,
    intermediate: 0,
    deep: 0,
    unknown: 0,
  };

  let maxValidMagnitude: number | null = null;
  let missingMagnitudeCount = 0;

  for (const event of events) {
    if (isValidNumber(event.mag)) {
      if (maxValidMagnitude === null || event.mag > maxValidMagnitude) {
        maxValidMagnitude = event.mag;
      }
    } else {
      missingMagnitudeCount += 1;
    }

    const category = getDepthCategory(event.depth);
    depthCounts[category.key] += 1;
  }

  return {
    totalCount: events.length,
    maxValidMagnitude,
    missingMagnitudeCount,
    depthCounts,
  };
}

const kstFormatter = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function formatKoreanTime(timestamp: number | null): string {
  if (!isValidNumber(timestamp)) {
    return '발생 시각 정보 없음';
  }
  return `${kstFormatter.format(new Date(timestamp))} (한국시간)`;
}

interface RawUsgsFeature {
  id?: string | number;
  geometry?: {
    coordinates?: unknown[];
  };
  properties?: {
    mag?: unknown;
    place?: unknown;
    time?: unknown;
    url?: unknown;
  };
}

interface RawUsgsCollection {
  features?: RawUsgsFeature[];
  metadata?: {
    generated?: unknown;
  };
}

export function parseUsgsGeoJson(data: unknown): {
  events: EarthquakeEvent[];
  generatedAt: number | null;
} {
  if (!data || typeof data !== 'object') {
    throw new Error('지진 데이터 형식이 올바르지 않습니다.');
  }

  const collection = data as RawUsgsCollection;
  const rawFeatures = Array.isArray(collection.features)
    ? collection.features
    : [];

  const events: EarthquakeEvent[] = [];

  for (let i = 0; i < rawFeatures.length; i += 1) {
    const feature = rawFeatures[i];
    const coords = feature?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) {
      continue;
    }

    const lng = coords[0];
    const lat = coords[1];
    const rawDepth = coords.length >= 3 ? coords[2] : null;

    if (!isValidNumber(lat) || !isValidNumber(lng)) {
      continue;
    }

    // Preserve raw depth including negative values without clamping to 0
    const depth = isValidNumber(rawDepth) ? rawDepth : null;
    const rawMag = feature?.properties?.mag;
    const mag = isValidNumber(rawMag) ? rawMag : null;
    const place =
      typeof feature?.properties?.place === 'string' &&
      feature.properties.place.trim().length > 0
        ? feature.properties.place.trim()
        : null;
    const time = isValidNumber(feature?.properties?.time)
      ? feature.properties.time
      : null;
    const url =
      typeof feature?.properties?.url === 'string' &&
      feature.properties.url.startsWith('https://')
        ? feature.properties.url
        : null;

    events.push({
      id:
        feature?.id !== undefined && feature?.id !== null
          ? String(feature.id)
          : `eq-${i}-${lat}-${lng}`,
      lat,
      lng,
      depth,
      mag,
      place,
      time,
      url,
    });
  }

  const generatedAt = isValidNumber(collection.metadata?.generated)
    ? collection.metadata.generated
    : null;

  return { events, generatedAt };
}
