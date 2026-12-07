import {
  DEPTH_CATEGORIES,
  DEPTH_CATEGORY_ORDER,
  EarthquakeSummary,
} from '../types/earthquake';

interface SummaryCardsProps {
  summary: EarthquakeSummary;
  hasError: boolean;
  isLoadingData: boolean;
}

export function SummaryCards({
  summary,
  hasError,
  isLoadingData,
}: SummaryCardsProps) {
  const unavailable = hasError || isLoadingData;

  return (
    <section
      aria-label="선택 조건 지진 요약 정보"
      className="grid grid-cols-1 md:grid-cols-3 gap-4"
    >
      {/* 1. 조건에 맞는 지진 수 */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 className="text-xs font-semibold text-slate-500">
            조건에 맞는 지진 수
          </h2>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900">
            {unavailable ? '—' : `${summary.totalCount}건`}
          </p>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          {hasError
            ? '데이터를 불러오지 못해 건수를 계산할 수 없습니다.'
            : isLoadingData
              ? '데이터를 불러오는 중입니다.'
              : '지도·목록·요약이 동일한 필터 전체 결과를 기준으로 합니다.'}
        </p>
      </div>

      {/* 2. 최대 규모 (0건 또는 유효 값 없음이면 '해당 없음') */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 className="text-xs font-semibold text-slate-500">최대 규모</h2>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900">
            {unavailable
              ? '—'
              : summary.maxValidMagnitude !== null
                ? `M ${summary.maxValidMagnitude.toFixed(1)}`
                : '해당 없음'}
          </p>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          {unavailable
            ? '유효한 규모 값을 기다리고 있습니다.'
            : `규모 정보 없음 ${summary.missingMagnitudeCount}건은 계산에서 제외했습니다.`}
        </p>
      </div>

      {/* 3. 깊이 구간별 건수 */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-2.5">
        <h2 className="text-xs font-semibold text-slate-500">
          깊이 구간별 건수
        </h2>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          {DEPTH_CATEGORY_ORDER.map((key) => {
            const category = DEPTH_CATEGORIES[key];
            const count = summary.depthCounts[key];
            return (
              <li
                key={category.key}
                className="flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-1.5 text-slate-700 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border"
                    style={{
                      backgroundColor: category.fillColor,
                      borderColor: category.strokeColor,
                    }}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {category.key === 'intermediate'
                      ? '70~300km 미만'
                      : category.key === 'unknown'
                        ? '정보 없음'
                        : category.label}
                  </span>
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                  {unavailable ? '—' : `${count}건`}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
