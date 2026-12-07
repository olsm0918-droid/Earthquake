import { AlertCircle, Layers, RefreshCw } from 'lucide-react';
import {
  PLATE_BOUNDARIES_SERVICE_URL,
  PLATE_BOUNDARY_ORDER,
  PLATE_BOUNDARY_STYLES,
  PlateBoundaryCategory,
} from '../types/plateBoundary';

interface PlateBoundaryPanelProps {
  showPlateBoundaries: boolean;
  visibleCategories: Record<PlateBoundaryCategory, boolean>;
  isLoading: boolean;
  errorMessage: string | null;
  totalFeatureCount: number | null;
  onToggleShow: () => void;
  onToggleCategory: (category: PlateBoundaryCategory) => void;
  onRetry: () => void;
}

export function PlateBoundaryPanel({
  showPlateBoundaries,
  visibleCategories,
  isLoading,
  errorMessage,
  totalFeatureCount,
  onToggleShow,
  onToggleCategory,
  onRetry,
}: PlateBoundaryPanelProps) {
  return (
    <section
      aria-labelledby="plate-boundary-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2
            id="plate-boundary-heading"
            className="text-base font-semibold text-slate-900 flex items-center gap-2"
          >
            <Layers className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
            <span>판 경계 선 범례 및 표시</span>
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            지진 깊이 원 색 범례와 별도로 판 경계를 선의 색과 모양으로
            구분합니다.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={showPlateBoundaries}
          onClick={onToggleShow}
          className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
            showPlateBoundaries
              ? 'bg-sky-700 text-white border-sky-700 hover:bg-sky-800'
              : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200/80'
          }`}
        >
          {showPlateBoundaries ? '판 경계 켜짐' : '판 경계 꺼짐'}
        </button>
      </div>

      {/* 판 경계 전용 로딩/오류 안내 (지진 데이터 상태와 분리) */}
      {isLoading && (
        <p className="text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2">
          USGS 판 경계 GeoJSON 자료를 불러오는 중입니다...
        </p>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="text-xs bg-red-50 border border-red-200 rounded-lg p-3 flex flex-col gap-2"
        >
          <div className="flex items-start gap-2 text-red-800 font-medium">
            <AlertCircle
              className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-red-700">
              기존 지진 지도와 필터는 계속 사용할 수 있습니다.
            </span>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-800 bg-white border border-red-300 rounded-md hover:bg-red-100/60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>다시 시도</span>
            </button>
          </div>
        </div>
      )}

      {/* 경계 종류 선택 + 선 범례 (판 경계가 꺼져 있으면 선택 UI 비활성화) */}
      <fieldset
        disabled={!showPlateBoundaries}
        className={`flex flex-col gap-2.5 transition-opacity ${
          showPlateBoundaries ? 'opacity-100' : 'opacity-60'
        }`}
      >
        <legend className="text-xs font-medium text-slate-600 mb-1">
          {showPlateBoundaries
            ? '표시할 경계 종류를 선택하세요.'
            : '판 경계 표시가 꺼져 있어 종류 선택이 비활성화되어 있습니다.'}
        </legend>

        {PLATE_BOUNDARY_ORDER.map((category) => {
          const styleInfo = PLATE_BOUNDARY_STYLES[category];
          const checked = visibleCategories[category];
          return (
            <label
              key={styleInfo.key}
              className={`flex items-center justify-between gap-3 text-sm py-1 ${
                showPlateBoundaries ? 'cursor-pointer' : 'cursor-not-allowed'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!showPlateBoundaries}
                  onChange={() => onToggleCategory(category)}
                  className="w-4 h-4 rounded border-slate-300 text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed"
                />
                <svg
                  width="32"
                  height="10"
                  viewBox="0 0 32 10"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <line
                    x1="1"
                    y1="5"
                    x2="31"
                    y2="5"
                    stroke={styleInfo.color}
                    strokeWidth={styleInfo.weight}
                    strokeDasharray={styleInfo.dashArray}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="font-medium text-slate-800">
                  {styleInfo.label}
                </span>
              </div>
              <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                {styleInfo.strokeDescription}
              </span>
            </label>
          );
        })}
      </fieldset>

      <div className="flex flex-col gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
        <p className="font-medium text-slate-800">
          판 경계는 참고 모델입니다. 지진은 판 내부에서도 발생할 수 있으며, 이
          지도는 미래 지진을 예측하지 않습니다.
        </p>
        <p className="text-slate-500">
          출처:{' '}
          <a
            href={PLATE_BOUNDARIES_SERVICE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-700 underline hover:text-sky-800"
          >
            USGS Tectonic Plate Boundaries
          </a>{' '}
          (원자료: Peter Bird, 2003)
          {totalFeatureCount !== null && (
            <span className="font-mono tabular-nums">
              {' '}
              · 전체 {totalFeatureCount}개 경계 선분 로드됨
            </span>
          )}
        </p>
      </div>
    </section>
  );
}
