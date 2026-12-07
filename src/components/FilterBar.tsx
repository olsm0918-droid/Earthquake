import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_DEPTH_FILTER,
  DEFAULT_MIN_MAGNITUDE,
  DEFAULT_PERIOD,
  DEPTH_FILTER_OPTIONS,
  DepthFilterKey,
  MIN_MAGNITUDE_OPTIONS,
  PERIOD_OPTIONS,
  PeriodKey,
} from '../types/earthquake';

interface FilterBarProps {
  period: PeriodKey;
  minMagnitude: number;
  depthFilter: DepthFilterKey;
  onPeriodChange: (period: PeriodKey) => void;
  onMinMagnitudeChange: (minMagnitude: number) => void;
  onDepthFilterChange: (depthFilter: DepthFilterKey) => void;
  onResetFilters: () => void;
}

export function FilterBar({
  period,
  minMagnitude,
  depthFilter,
  onPeriodChange,
  onMinMagnitudeChange,
  onDepthFilterChange,
  onResetFilters,
}: FilterBarProps) {
  const isDefault =
    period === DEFAULT_PERIOD &&
    minMagnitude === DEFAULT_MIN_MAGNITUDE &&
    depthFilter === DEFAULT_DEPTH_FILTER;

  return (
    <section
      aria-label="지진 검색 조건 필터"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4"
    >
      <div className="flex flex-wrap items-end gap-4 sm:gap-5">
        {/* 기간 선택 (USGS 피드 전환) */}
        <div className="flex flex-col gap-1.5">
          <span
            id="period-filter-label"
            className="text-xs font-semibold text-slate-600"
          >
            관측 기간
          </span>
          <div
            role="group"
            aria-labelledby="period-filter-label"
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/70"
          >
            {PERIOD_OPTIONS.map((option) => {
              const active = option.key === period;
              return (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPeriodChange(option.key)}
                  className={`min-h-[36px] px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 최소 규모 선택 (2.5 ~ 7.0, 0.5 간격) */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="min-magnitude-select"
            className="text-xs font-semibold text-slate-600"
          >
            최소 규모
          </label>
          <select
            id="min-magnitude-select"
            value={minMagnitude.toFixed(1)}
            onChange={(e) => onMinMagnitudeChange(Number(e.target.value))}
            className="min-h-[44px] px-3 py-2 text-xs sm:text-sm font-mono tabular-nums font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 cursor-pointer"
          >
            {MIN_MAGNITUDE_OPTIONS.map((mag) => (
              <option key={mag} value={mag.toFixed(1)}>
                M {mag.toFixed(1)} 이상
              </option>
            ))}
          </select>
        </div>

        {/* 깊이 구간 선택 */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="depth-filter-select"
            className="text-xs font-semibold text-slate-600"
          >
            진원 깊이
          </label>
          <select
            id="depth-filter-select"
            value={depthFilter}
            onChange={(e) =>
              onDepthFilterChange(e.target.value as DepthFilterKey)
            }
            className="min-h-[44px] px-3 py-2 text-xs sm:text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 cursor-pointer"
          >
            {DEPTH_FILTER_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        onClick={onResetFilters}
        disabled={isDefault}
        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 hover:text-slate-900 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
      >
        <RotateCcw className="w-4 h-4 text-sky-700" aria-hidden="true" />
        <span>조건 초기화</span>
      </button>
    </section>
  );
}
