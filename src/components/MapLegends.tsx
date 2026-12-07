import {
  DEPTH_CATEGORIES,
  DEPTH_CATEGORY_ORDER,
  DepthCategoryKey,
  EarthquakeEvent,
  getEarthquakeRadius,
  isValidNumber,
} from '../types/earthquake';

interface MapLegendsProps {
  earthquakes: EarthquakeEvent[];
  hasError?: boolean;
  isLoadingData?: boolean;
}

const SAMPLE_MAGNITUDES = [
  { mag: 2.5, label: 'M 2.5' },
  { mag: 4.5, label: 'M 4.5' },
  { mag: 6.5, label: 'M 6.5' },
  { mag: 8.5, label: 'M 8.5' },
];

export function MapLegends({
  earthquakes,
  hasError = false,
  isLoadingData = false,
}: MapLegendsProps) {
  const depthCounts: Record<DepthCategoryKey, number> = {
    shallow: 0,
    intermediate: 0,
    deep: 0,
    unknown: 0,
  };

  let negativeDepthCount = 0;

  for (const event of earthquakes) {
    if (!isValidNumber(event.depth)) {
      depthCounts.unknown += 1;
    } else {
      if (event.depth < 0) {
        negativeDepthCount += 1;
      }
      if (event.depth < 70) {
        depthCounts.shallow += 1;
      } else if (event.depth < 300) {
        depthCounts.intermediate += 1;
      } else {
        depthCounts.deep += 1;
      }
    }
  }

  return (
    <aside
      aria-label="지도 범례 및 용어 안내"
      className="flex flex-col gap-5"
    >
      {/* 1. 깊이 색 범례 */}
      <section
        aria-labelledby="depth-legend-heading"
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1">
          <h2
            id="depth-legend-heading"
            className="text-base font-semibold text-slate-900"
          >
            지진 깊이 색 범례 (원)
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            원의 색은 진원의 깊이 구간을 나타냅니다. 위험 등급이 아닙니다.
          </p>
        </div>

        <ul className="flex flex-col gap-2.5">
          {DEPTH_CATEGORY_ORDER.map((key) => {
            const category = DEPTH_CATEGORIES[key];
            const count = depthCounts[key];
            return (
              <li
                key={category.key}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border"
                    style={{
                      backgroundColor: category.fillColor,
                      borderColor: category.strokeColor,
                    }}
                    aria-hidden="true"
                  />
                  <span className="text-slate-800 font-medium">
                    {category.label}
                  </span>
                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    ({category.colorName})
                  </span>
                </div>
                <span className="font-mono tabular-nums text-xs text-slate-600 shrink-0">
                  {hasError || isLoadingData ? '—' : `${count}건`}
                </span>
              </li>
            );
          })}
        </ul>

        <p className="text-xs text-slate-600 leading-relaxed pt-3 border-t border-slate-100">
          원자료의 음수 깊이는 0으로 바꾸지 않고 그대로 표시합니다. 음수 값은
          기준면 위쪽 위치나 깊이 추정값과 관련될 수 있습니다.
          {negativeDepthCount > 0 && (
            <span className="font-mono tabular-nums text-slate-700">
              {' '}
              (현재 음수 깊이 {negativeDepthCount}건)
            </span>
          )}
        </p>
      </section>

      {/* 2. 규모 크기 범례 */}
      <section
        aria-labelledby="magnitude-legend-heading"
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1">
          <h2
            id="magnitude-legend-heading"
            className="text-base font-semibold text-slate-900"
          >
            규모 크기 범례
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            원의 반지름으로 지진 규모를 비교합니다.
          </p>
        </div>

        <div className="flex items-end justify-between gap-2 py-2 px-1">
          {SAMPLE_MAGNITUDES.map(({ mag, label }) => {
            const radius = getEarthquakeRadius(mag);
            const diameter = radius * 2;
            return (
              <div
                key={label}
                className="flex flex-col items-center gap-2 text-center"
              >
                <div className="h-12 flex items-center justify-center">
                  <span
                    className="rounded-full border border-slate-600 bg-slate-400/35 block"
                    style={{
                      width: `${diameter}px`,
                      height: `${diameter}px`,
                    }}
                    aria-hidden="true"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="font-mono tabular-nums text-xs font-medium text-slate-800">
                    {label}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-500">
                    r={radius}px
                  </span>
                </div>
              </div>
            );
          })}

          <div className="flex flex-col items-center gap-2 text-center">
            <div className="h-12 flex items-center justify-center">
              <span
                className="rounded-full border border-slate-600 bg-slate-500/70 block"
                style={{ width: '8px', height: '8px' }}
                aria-hidden="true"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-medium text-slate-800 whitespace-nowrap">
                값 없음
              </span>
              <span className="font-mono tabular-nums text-[11px] text-slate-500">
                r=4px
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
          <p>
            이 원의 크기는 시각적 비교를 위한 계산식을 적용한 것이며, 실제 지진
            에너지 비율이나 피해 반경을 뜻하지 않습니다.
          </p>
          <p className="font-medium text-slate-800">
            규모는 지진의 크기를 나타내는 값이고, 진도는 장소에 따라 달라지는
            흔들림의 정도입니다.
          </p>
        </div>
      </section>
    </aside>
  );
}
