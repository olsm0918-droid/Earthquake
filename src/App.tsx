import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Info, RefreshCw, RotateCcw } from 'lucide-react';
import { ClassroomInquiryPanel } from './components/ClassroomInquiryPanel';
import { EarthquakeList } from './components/EarthquakeList';
import {
  EarthquakeMap,
  EarthquakeMapHandle,
  INITIAL_CENTER,
  INITIAL_ZOOM,
  MAX_ZOOM,
  MapViewState,
} from './components/EarthquakeMap';
import { FilterBar } from './components/FilterBar';
import { MapLegends } from './components/MapLegends';
import { PlateBoundaryPanel } from './components/PlateBoundaryPanel';
import { SummaryCards } from './components/SummaryCards';
import {
  DEFAULT_DEPTH_FILTER,
  DEFAULT_MIN_MAGNITUDE,
  DEFAULT_PERIOD,
  DepthFilterKey,
  EarthquakeEvent,
  PERIOD_OPTIONS,
  PeriodKey,
  SortOrderKey,
  computeEarthquakeSummary,
  filterEarthquakes,
  getDepthFilterLabel,
  getPeriodLabel,
  parseUsgsGeoJson,
  sortEarthquakes,
} from './types/earthquake';
import {
  NormalizedPlateBoundaryFeature,
  PLATE_BOUNDARIES_SERVICE_URL,
  PlateBoundaryCategory,
  fetchAllPlateBoundaries,
} from './types/plateBoundary';

interface CachedFeed {
  events: EarthquakeEvent[];
  generatedAt: number | null;
  fetchedAt: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const LIST_PAGE_SIZE = 20;

const INITIAL_PLATE_CATEGORIES: Record<PlateBoundaryCategory, boolean> = {
  convergent: true,
  divergent: true,
  transform: true,
  other: true,
};

export default function App() {
  const mapHandleRef = useRef<EarthquakeMapHandle | null>(null);
  const mapSectionRef = useRef<HTMLElement | null>(null);
  const [viewState, setViewState] = useState<MapViewState>({
    lat: INITIAL_CENTER[0],
    lng: INITIAL_CENTER[1],
    zoom: INITIAL_ZOOM,
  });

  // Earthquake feed & filters
  const [period, setPeriod] = useState<PeriodKey>(DEFAULT_PERIOD);
  const [minMagnitude, setMinMagnitude] = useState<number>(
    DEFAULT_MIN_MAGNITUDE
  );
  const [depthFilter, setDepthFilter] =
    useState<DepthFilterKey>(DEFAULT_DEPTH_FILTER);

  // List sort, pagination, selection, and mobile view tab
  const [sortOrder, setSortOrder] = useState<SortOrderKey>('latest');
  const [visibleListCount, setVisibleListCount] =
    useState<number>(LIST_PAGE_SIZE);
  const [selectedEarthquakeId, setSelectedEarthquakeId] = useState<
    string | null
  >(null);
  const [mobileTab, setMobileTab] = useState<'map' | 'list'>('map');

  const [rawEvents, setRawEvents] = useState<EarthquakeEvent[]>([]);
  const [generatedAt, setGeneratedAt] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fromCache, setFromCache] = useState<boolean>(false);

  const feedCacheRef = useRef<Map<PeriodKey, CachedFeed>>(new Map());
  const requestIdRef = useRef<number>(0);
  const activeAbortRef = useRef<AbortController | null>(null);

  // Plate boundary state (independent from earthquake period/filters/counts)
  const [showPlateBoundaries, setShowPlateBoundaries] =
    useState<boolean>(false);
  const [visiblePlateCategories, setVisiblePlateCategories] = useState<
    Record<PlateBoundaryCategory, boolean>
  >(INITIAL_PLATE_CATEGORIES);
  const [plateBoundaries, setPlateBoundaries] = useState<
    NormalizedPlateBoundaryFeature[] | null
  >(null);
  const [isPlateLoading, setIsPlateLoading] = useState<boolean>(false);
  const [plateError, setPlateError] = useState<string | null>(null);

  const plateAbortRef = useRef<AbortController | null>(null);
  const plateRequestIdRef = useRef<number>(0);

  const loadPeriodFeed = useCallback(
    async (targetPeriod: PeriodKey, forceRefresh: boolean) => {
      requestIdRef.current += 1;
      const requestId = requestIdRef.current;

      activeAbortRef.current?.abort();
      activeAbortRef.current = null;

      if (!forceRefresh) {
        const cached = feedCacheRef.current.get(targetPeriod);
        if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
          setRawEvents(cached.events);
          setGeneratedAt(cached.generatedAt);
          setErrorMessage(null);
          setIsLoading(false);
          setFromCache(true);
          return;
        }
      }

      const feedUrl = PERIOD_OPTIONS.find(
        (option) => option.key === targetPeriod
      )?.url;
      if (!feedUrl) {
        return;
      }

      const controller = new AbortController();
      activeAbortRef.current = controller;

      setIsLoading(true);
      setErrorMessage(null);
      setFromCache(false);
      if (!forceRefresh) {
        setRawEvents([]);
        setGeneratedAt(null);
      }

      try {
        const response = await fetch(feedUrl, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const json: unknown = await response.json();
        const parsed = parseUsgsGeoJson(json);

        feedCacheRef.current.set(targetPeriod, {
          events: parsed.events,
          generatedAt: parsed.generatedAt,
          fetchedAt: Date.now(),
        });

        if (requestId !== requestIdRef.current) {
          return;
        }

        setRawEvents(parsed.events);
        setGeneratedAt(parsed.generatedAt);
        setErrorMessage(null);
        setIsLoading(false);
      } catch (err) {
        if (
          (err as Error)?.name === 'AbortError' ||
          requestId !== requestIdRef.current
        ) {
          return;
        }
        setRawEvents([]);
        setGeneratedAt(null);
        setErrorMessage(
          '지진 데이터를 불러오지 못했습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.'
        );
        setIsLoading(false);
      }
    },
    []
  );

  const loadPlateBoundaries = useCallback(async () => {
    plateRequestIdRef.current += 1;
    const requestId = plateRequestIdRef.current;

    plateAbortRef.current?.abort();
    const controller = new AbortController();
    plateAbortRef.current = controller;

    setIsPlateLoading(true);
    setPlateError(null);

    try {
      const features = await fetchAllPlateBoundaries(controller.signal);
      if (requestId !== plateRequestIdRef.current) {
        return;
      }
      setPlateBoundaries(features);
      setPlateError(null);
      setIsPlateLoading(false);
    } catch (err) {
      if (
        (err as Error)?.name === 'AbortError' ||
        requestId !== plateRequestIdRef.current
      ) {
        return;
      }
      setPlateError(
        err instanceof Error && err.message
          ? `판 경계 데이터를 불러오지 못했습니다. (${err.message})`
          : '판 경계 데이터를 불러오지 못했습니다.'
      );
      setIsPlateLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPeriodFeed(period, false);
  }, [period, loadPeriodFeed]);

  // Reset pagination when filter or sort changes
  useEffect(() => {
    setVisibleListCount(LIST_PAGE_SIZE);
  }, [period, minMagnitude, depthFilter, sortOrder]);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      activeAbortRef.current?.abort();
      plateRequestIdRef.current += 1;
      plateAbortRef.current?.abort();
    };
  }, []);

  const handleViewChange = useCallback((nextView: MapViewState) => {
    setViewState(nextView);
  }, []);

  const handleResetView = useCallback(() => {
    mapHandleRef.current?.resetView();
  }, []);

  const handleRefreshData = useCallback(() => {
    loadPeriodFeed(period, true);
  }, [period, loadPeriodFeed]);

  const handleResetFilters = useCallback(() => {
    setPeriod(DEFAULT_PERIOD);
    setMinMagnitude(DEFAULT_MIN_MAGNITUDE);
    setDepthFilter(DEFAULT_DEPTH_FILTER);
  }, []);

  const handleTogglePlateBoundaries = useCallback(() => {
    setShowPlateBoundaries((prev) => {
      const next = !prev;
      if (next && plateBoundaries === null && !isPlateLoading) {
        loadPlateBoundaries();
      }
      return next;
    });
  }, [plateBoundaries, isPlateLoading, loadPlateBoundaries]);

  const handleTogglePlateCategory = useCallback(
    (category: PlateBoundaryCategory) => {
      setVisiblePlateCategories((prev) => ({
        ...prev,
        [category]: !prev[category],
      }));
    },
    []
  );

  const handleSelectListEvent = useCallback((event: EarthquakeEvent) => {
    setSelectedEarthquakeId(event.id);
    setMobileTab('map');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        mapHandleRef.current?.focusEarthquake(event.id);
        mapSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      });
    });
  }, []);

  const handleSwitchMobileTab = useCallback((nextTab: 'map' | 'list') => {
    setMobileTab(nextTab);
    if (nextTab === 'map') {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          mapHandleRef.current?.invalidateSize();
        });
      });
    }
  }, []);

  const handleShowMoreList = useCallback(() => {
    setVisibleListCount((prev) => prev + LIST_PAGE_SIZE);
  }, []);

  // Single shared filtered result for Map, Summary Cards, and List
  const filteredEarthquakes = useMemo(
    () => filterEarthquakes(rawEvents, minMagnitude, depthFilter),
    [rawEvents, minMagnitude, depthFilter]
  );

  const summary = useMemo(
    () => computeEarthquakeSummary(filteredEarthquakes),
    [filteredEarthquakes]
  );

  const sortedEarthquakes = useMemo(
    () => sortEarthquakes(filteredEarthquakes, sortOrder),
    [filteredEarthquakes, sortOrder]
  );

  const visibleListEvents = useMemo(
    () => sortedEarthquakes.slice(0, visibleListCount),
    [sortedEarthquakes, visibleListCount]
  );

  const formatLatitude = (lat: number) => {
    const abs = Math.abs(lat).toFixed(1);
    if (lat > 0.05) return `북위 ${abs}°`;
    if (lat < -0.05) return `남위 ${abs}°`;
    return `위도 0.0°`;
  };

  const formatLongitude = (lng: number) => {
    const normalized = ((((lng + 180) % 360) + 360) % 360) - 180;
    const abs = Math.abs(normalized).toFixed(1);
    if (normalized > 0.05) return `동경 ${abs}°`;
    if (normalized < -0.05) return `서경 ${abs}°`;
    return `경도 0.0°`;
  };

  const periodLabel = getPeriodLabel(period);
  const depthLabel = getDepthFilterLabel(depthFilter);
  const isInitialLoading = isLoading && rawEvents.length === 0;
  const hasError = errorMessage !== null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 flex flex-col gap-6">
        <header className="flex flex-col gap-2.5">
          <p className="text-xs sm:text-sm font-medium text-slate-500 flex items-center gap-2">
            <span>중학교 과학</span>
            <span aria-hidden="true">·</span>
            <span>지권의 변화</span>
            <span aria-hidden="true">·</span>
            <span>세계 지진 관측 지도</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            지구는 지금 어디서 흔들릴까?
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
            미국 지질조사국(USGS)의 규모 2.5 이상 지진 자료를 기간·최소 규모·깊이
            조건으로 살펴봅니다. 필요한 경우 판 경계 레이어를 켜서 지진 분포와
            비교해 보세요.
          </p>
        </header>

        <FilterBar
          period={period}
          minMagnitude={minMagnitude}
          depthFilter={depthFilter}
          onPeriodChange={setPeriod}
          onMinMagnitudeChange={setMinMagnitude}
          onDepthFilterChange={setDepthFilter}
          onResetFilters={handleResetFilters}
        />

        <SummaryCards
          summary={summary}
          hasError={hasError}
          isLoadingData={isInitialLoading}
        />

        {/* Mobile View Switcher (Map vs List) */}
        <div
          role="tablist"
          aria-label="모바일 화면 전환"
          className="lg:hidden grid grid-cols-2 p-1 bg-slate-200/70 rounded-xl border border-slate-200"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'map'}
            onClick={() => handleSwitchMobileTab('map')}
            className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
              mobileTab === 'map'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            지도 보기
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'list'}
            onClick={() => handleSwitchMobileTab('list')}
            className={`min-h-[44px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
              mobileTab === 'list'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            목록 보기
            {!hasError && !isInitialLoading && (
              <span className="font-mono tabular-nums text-xs ml-1.5 text-slate-500">
                ({summary.totalCount})
              </span>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Map stays mounted in DOM so mobile tab switches preserve Leaflet state */}
            <section
              ref={mapSectionRef}
              aria-label="탐구용 세계지도 영역"
              className={`${
                mobileTab === 'map' ? 'block' : 'hidden lg:block'
              } bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs`}
            >
              <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
                <div className="font-mono tabular-nums text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span>중심: {formatLatitude(viewState.lat)}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>{formatLongitude(viewState.lng)}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    확대 수준 {viewState.zoom} / {MAX_ZOOM}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleResetView}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                >
                  <RotateCcw
                    className="w-4 h-4 text-sky-700"
                    aria-hidden="true"
                  />
                  <span>처음 위치로</span>
                </button>
              </div>

              <EarthquakeMap
                ref={mapHandleRef}
                earthquakes={filteredEarthquakes}
                plateBoundaries={plateBoundaries}
                showPlateBoundaries={showPlateBoundaries}
                visiblePlateCategories={visiblePlateCategories}
                onViewChange={handleViewChange}
                onSelectEarthquake={setSelectedEarthquakeId}
              />
            </section>

            <div className={mobileTab === 'list' ? 'block' : 'hidden lg:block'}>
              <EarthquakeList
                totalCount={summary.totalCount}
                visibleEvents={visibleListEvents}
                sortOrder={sortOrder}
                selectedId={selectedEarthquakeId}
                hasError={hasError}
                errorMessage={errorMessage}
                isLoadingData={isInitialLoading}
                onSortOrderChange={setSortOrder}
                onSelectEvent={handleSelectListEvent}
                onShowMore={handleShowMoreList}
              />
            </div>
          </div>

          <div
            className={`lg:col-span-4 flex flex-col gap-5 ${
              mobileTab === 'map' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <PlateBoundaryPanel
              showPlateBoundaries={showPlateBoundaries}
              visibleCategories={visiblePlateCategories}
              isLoading={isPlateLoading}
              errorMessage={plateError}
              totalFeatureCount={
                plateBoundaries ? plateBoundaries.length : null
              }
              onToggleShow={handleTogglePlateBoundaries}
              onToggleCategory={handleTogglePlateCategory}
              onRetry={loadPlateBoundaries}
            />

            <MapLegends
              earthquakes={filteredEarthquakes}
              hasError={hasError}
              isLoadingData={isInitialLoading}
            />
          </div>
        </div>

        <ClassroomInquiryPanel />

        <section
          aria-labelledby="data-status-heading"
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {hasError ? (
                <AlertCircle
                  className="w-5 h-5 text-red-600 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Info
                  className="w-5 h-5 text-sky-700 shrink-0"
                  aria-hidden="true"
                />
              )}
              <h2
                id="data-status-heading"
                className="text-sm font-semibold text-slate-900"
              >
                조회 조건 및 지진 데이터 상태
              </h2>
            </div>

            <button
              type="button"
              onClick={handleRefreshData}
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 hover:text-slate-900 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              <RefreshCw
                className={`w-4 h-4 text-sky-700 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isLoading ? '불러오는 중' : '데이터 새로고침'}</span>
            </button>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-slate-800">현재 조건:</span>
            <span>{periodLabel}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono tabular-nums">
              최소 규모 M {minMagnitude.toFixed(1)} 이상
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>깊이 {depthLabel}</span>
          </p>

          {hasError ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-red-700 font-medium">{errorMessage}</p>
              <p className="text-xs text-slate-500">
                데이터를 불러오지 못한 상태이며, 조건에 맞는 지진이 0건이라는
                뜻은 아닙니다.
              </p>
            </div>
          ) : isInitialLoading ? (
            <p className="text-sm text-slate-600">
              USGS에서 {periodLabel} 지진 데이터를 불러오는 중입니다...
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                위 요약 카드와 목록의 건수({summary.totalCount}건)는 현재 지도
                화면 안쪽의 개수가 아니라, 선택한 기간·규모·깊이 조건 전체에
                해당하는 개수입니다.
                {generatedAt !== null && (
                  <span className="text-slate-500">
                    {' '}
                    (자료 기준 시각: {new Date(generatedAt).toLocaleString('ko-KR')}
                    {fromCache ? ' · 캐시된 응답 사용 중' : ''})
                  </span>
                )}
              </p>
            </div>
          )}
        </section>
      </main>

      <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 border-t border-slate-200/80 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
        <span>중학교 과학 수업용 세계지도 · 지구는 지금 어디서 흔들릴까?</span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            지진 데이터:{' '}
            <a
              href="https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-700 underline hover:text-sky-800"
            >
              USGS Earthquake Hazards Program
            </a>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            판 경계:{' '}
            <a
              href={PLATE_BOUNDARIES_SERVICE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-700 underline hover:text-sky-800"
            >
              USGS Tectonic Plate Boundaries
            </a>{' '}
            (Peter Bird, 2003)
          </span>
          <span aria-hidden="true">·</span>
          <span>
            지도 타일:{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-700 underline hover:text-sky-800"
            >
              © OpenStreetMap contributors
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
