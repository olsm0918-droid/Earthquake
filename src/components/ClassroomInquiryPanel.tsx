import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

interface InquiryActivity {
  id: string;
  stepLabel: string;
  title: string;
  stageTag: string;
  operationText: string;
  studentQuestion: string;
  followUpComparison?: string;
  teacherExplanation: string;
}

const INQUIRY_ACTIVITIES: InquiryActivity[] = [
  {
    id: 'activity-1',
    stepLabel: '활동 1',
    title: '경계 예상하기',
    stageTag: '관찰 · 예상 · 비교',
    operationText:
      '관측 기간을 ‘최근 30일’, 최소 규모를 ‘M 2.5 이상’, 진원 깊이를 ‘전체’로 맞추고, 판 경계는 ‘꺼짐’ 상태로 둡니다.',
    studentQuestion:
      '지진이 모여 있는 곳은 어떤 모양인가? 이 분포를 보고 판 경계를 어디에 그릴 수 있을까?',
    followUpComparison:
      '예상을 정리한 뒤 ‘판 경계’ 스위치를 켜고, 내가 예상한 경계선과 실제 판 경계 모델이 어떻게 같고 다른지 비교해 보세요.',
    teacherExplanation:
      '학생이 지진이 띠 모양으로 모여 있는 지진대 분포를 먼저 관찰하고 스스로 판 경계를 예상해 본 다음, 판 경계 레이어를 켜서 실제 모델과 비교하도록 이끌어 주세요.',
  },
  {
    id: 'activity-2',
    stepLabel: '활동 2',
    title: '예외 찾기',
    stageTag: '관찰 · 비교',
    operationText:
      '‘판 경계’를 켠 상태에서 지도를 확대해 경계선 주변뿐만 아니라 대륙 내부와 해양 내부도 함께 살펴봅니다.',
    studentQuestion: '모든 지진이 표시된 판 경계선 위에 있는가?',
    teacherExplanation:
      '판 내부 지진도 있으며 경계 모델의 단순화, 위치 추정과 지도 축척의 영향도 함께 고려해야 한다.',
  },
  {
    id: 'activity-3',
    stepLabel: '활동 3',
    title: '깊이 비교하기',
    stageTag: '관찰 · 비교',
    operationText:
      '‘판 경계’를 켜고 수렴 경계(짙은 붉은 실선) 주변을 관찰하면서, 진원 깊이 필터를 ‘70km 미만’, ‘70~300km 미만’, ‘300km 이상’으로 차례대로 바꾸어 봅니다.',
    studentQuestion: '얕은 지진과 깊은 지진은 같은 곳에 분포하는가?',
    teacherExplanation:
      '섭입 지역에서 깊이 분포를 비교할 수 있지만, 최근 자료에 깊은 지진이 충분하지 않을 수 있다. 원하는 패턴이 보이지 않는 경우도 관찰 결과로 기록한다.',
  },
  {
    id: 'activity-4',
    stepLabel: '활동 4',
    title: '규모 조건 바꾸기',
    stageTag: '관찰 · 비교',
    operationText:
      '같은 관측 기간(예: 최근 30일 또는 최근 7일)을 유지한 채, 최소 규모 필터를 ‘M 2.5 이상’과 ‘M 4.5 이상’으로 번갈아 바꾸며 지도와 요약 카드 변화를 확인합니다.',
    studentQuestion: '조건을 바꾸니 무엇이 보이고 무엇이 사라지는가?',
    teacherExplanation: '필터 조건은 우리가 관찰하는 자료의 범위를 바꾼다.',
  },
  {
    id: 'activity-5',
    stepLabel: '활동 5',
    title: '자료의 한계 찾기',
    stageTag: '설명 · 성찰',
    operationText:
      '현재 선택한 기간과 지도 화면 전체의 분포를 다시 살펴보며, 이 자료가 알려 주는 정보와 알 수 없는 정보를 구분해 정리합니다.',
    studentQuestion:
      '오늘 화면만으로 어느 지역이 가장 안전한지 또는 다음 지진이 어디서 날지 알 수 있는가?',
    teacherExplanation:
      '짧은 기간의 사건 분포만으로 안전도나 미래 지진을 판단할 수 없다.',
  },
];

export function ClassroomInquiryPanel() {
  const [openTeacherNotes, setOpenTeacherNotes] = useState<
    Record<string, boolean>
  >({});

  const toggleActivityNote = (id: string) => {
    setOpenTeacherNotes((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const allExpanded = INQUIRY_ACTIVITIES.every(
    (activity) => openTeacherNotes[activity.id]
  );

  const handleToggleAll = () => {
    const nextState = !allExpanded;
    const updated: Record<string, boolean> = {};
    for (const activity of INQUIRY_ACTIVITIES) {
      updated[activity.id] = nextState;
    }
    setOpenTeacherNotes(updated);
  };

  return (
    <section
      aria-labelledby="classroom-inquiry-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <BookOpen
              className="w-5 h-5 text-sky-700 shrink-0"
              aria-hidden="true"
            />
            <h2
              id="classroom-inquiry-heading"
              className="text-lg sm:text-xl font-bold text-slate-900"
            >
              수업에서 탐구하기
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            아래 순서대로 위 지도와 필터를 직접 조작하며{' '}
            <strong className="font-semibold text-slate-800">
              관찰 → 예상 → 비교 → 설명
            </strong>{' '}
            단계로 탐구해 보세요. 교사용 해설은 각 활동의 펼치기 버튼으로
            확인할 수 있습니다.
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleAll}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
        >
          {allExpanded ? (
            <ChevronUp className="w-4 h-4 text-sky-700" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-sky-700" aria-hidden="true" />
          )}
          <span>
            {allExpanded ? '교사용 해설 모두 접기' : '교사용 해설 모두 펼치기'}
          </span>
        </button>
      </div>

      <ol className="flex flex-col gap-4">
        {INQUIRY_ACTIVITIES.map((activity) => {
          const isOpen = Boolean(openTeacherNotes[activity.id]);
          const panelId = `${activity.id}-teacher-note`;

          return (
            <li
              key={activity.id}
              className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-white flex flex-col gap-3.5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {activity.stepLabel}. {activity.title}
                </h3>
                <span className="text-xs font-medium text-slate-500">
                  {activity.stageTag}
                </span>
              </div>

              {/* 1. 조작 안내 (관찰) */}
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-slate-500">
                  조작 안내 · 관찰
                </span>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {activity.operationText}
                </p>
              </div>

              {/* 2. 학생용 질문 (예상 / 탐구) */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-sky-800">
                  학생용 질문
                </span>
                <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                  {activity.studentQuestion}
                </p>
                {activity.followUpComparison && (
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1 border-t border-slate-200/80">
                    비교 활동: {activity.followUpComparison}
                  </p>
                )}
              </div>

              {/* 3. 교사용 해설 펼치기 / 접기 (설명) */}
              <div className="flex flex-col gap-2.5 pt-1">
                <div>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleActivityNote(activity.id)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                  >
                    {isOpen ? (
                      <ChevronUp
                        className="w-4 h-4 text-sky-700"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronDown
                        className="w-4 h-4 text-sky-700"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {isOpen ? '교사용 해설 접기' : '교사용 해설 펼치기'}
                    </span>
                  </button>
                </div>

                {isOpen && (
                  <div
                    id={panelId}
                    className="bg-sky-50/70 border border-sky-200/80 rounded-lg p-3.5 flex flex-col gap-1"
                  >
                    <span className="text-xs font-semibold text-sky-900">
                      교사용 해설 · 설명
                    </span>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      {activity.teacherExplanation}
                    </p>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
