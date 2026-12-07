import { MapPin } from 'lucide-react';
import {
  EarthquakeEvent,
  SortOrderKey,
  formatKoreanTime,
  getDepthCategory,
  isValidNumber,
} from '../types/earthquake';

interface EarthquakeListProps {
  totalCount: number;
  visibleEvents: EarthquakeEvent[];
  sortOrder: SortOrderKey;
  selectedId: string | null;
  hasError: boolean;
  errorMessage: string | null;
  isLoadingData: boolean;
  onSortOrderChange: (sortOrder: SortOrderKey) => void;
  onSelectEvent: (event: EarthquakeEvent) => void;
  onShowMore: () => void;
}

export function EarthquakeList({
  totalCount,
  visibleEvents,
  sortOrder,
  selectedId,
  hasError,
  errorMessage,
  isLoadingData,
  onSortOrderChange,
  onSelectEvent,
  onShowMore,
}: EarthquakeListProps) {
  const remainingCount = Math.max(0, totalCount - visibleEvents.length);

  return (
    <section
      aria-labelledby="earthquake-list-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
    >
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2
            id="earthquake-list-heading"
            className="text-base font-semibold text-slate-900"
          >
            조건에 맞는 지진 목록
          </h2>
          <p className="font-mono tabular-nums text-xs text-slate-500">
            {hasError
              ? '불러오기 오류로 목록을 표시할 수 없습니다.'
              : isLoadingData
                ? '목록을 불러오는 중입니다...'
                : `전체 ${totalCount}건 중 ${visibleEvents.length}건 표시 중`}
          </p>
        </div>

        <div
          role="group"
          aria-label="목록 정렬 방식"
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/70"
        >
          <button
            type="button"
            aria-pressed={sortOrder === 'latest'}
            onClick={() => onSortOrderChange('latest')}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
              sortOrder === 'latest'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            최신순
          </button>
          <button
            type="button"
            aria-pressed={sortOrder === 'magnitude'}
            onClick={() => onSortOrderChange('magnitude')}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
              sortOrder === 'magnitude'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            규모 큰 순
          </button>
        </div>
      </div>

      {hasError ? (
        <div className="p-5 sm:p-6 text-sm text-red-700">
          {errorMessage ?? '지진 목록을 불러오지 못했습니다.'}
        </div>
      ) : isLoadingData ? (
        <div className="p-5 sm:p-6 text-sm text-slate-600">
          지진 목록을 불러오는 중입니다...
        </div>
      ) : totalCount === 0 ? (
        <div className="p-5 sm:p-6 text-sm text-slate-700">
          현재 조건에 맞는 지진이 없습니다. 기간을 늘리거나 최소 규모를 낮춰
          보세요.
        </div>
      ) : (
        <>
          <ul className="divide-y divide-slate-100">
            {visibleEvents.map((event) => {
              const depthCategory = getDepthCategory(event.depth);
              const isSelected = selectedId === event.id;
              return (
                <li key={event.id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectEvent(event)}
                    className={`w-full text-left px-4 sm:px-5 py-3.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-sky-700 ${
                      isSelected
                        ? 'bg-sky-50/90 hover:bg-sky-50'
                        : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-start gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5 border"
                          style={{
                            backgroundColor: depthCategory.fillColor,
                            borderColor: depthCategory.strokeColor,
                          }}
                          aria-hidden="true"
                        />
                        <span className="text-sm font-semibold text-slate-900 break-words">
                          {event.place ?? '위치 정보 없음'}
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-4.5">
                        <span>{formatKoreanTime(event.time)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          깊이{' '}
                          <span className="font-mono tabular-nums text-slate-700">
                            {isValidNumber(event.depth)
                              ? `${event.depth.toFixed(1)} km`
                              : '정보 없음'}
                          </span>{' '}
                          ({depthCategory.label})
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pl-4.5 sm:pl-0 shrink-0">
                      <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                        {isValidNumber(event.mag)
                          ? `M ${event.mag.toFixed(1)}`
                          : '값 없음'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 whitespace-nowrap">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>지도 보기</span>
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          {remainingCount > 0 && (
            <div className="px-4 sm:px-5 py-3.5 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono tabular-nums text-xs text-slate-600">
                전체 {totalCount}건 중 {visibleEvents.length}건 표시 ·{' '}
                {remainingCount}건 더 있음
              </span>
              <button
                type="button"
                onClick={onShowMore}
                className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
              >
                더 보기 (+{Math.min(20, remainingCount)}건)
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
