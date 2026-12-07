# 지구는 지금 어디서 흔들릴까?

중학교 과학(‘지권의 변화’ 단원) 수업을 위한 정적 웹앱입니다. 학생과 교사가 최근 전 세계 지진 분포와 판 경계 모델을 함께 살펴보며 지진대의 모양, 진원 깊이의 분포, 규모 조건에 따른 변화, 자료의 한계를 탐구할 수 있도록 제작했습니다.

별도의 백엔드 서버, 데이터베이스, 로그인, 생성형 AI SDK, API 키 없이 브라우저에서 직접 동작하는 React + Vite 정적 웹앱입니다.

## 주요 기능

- **세계 지진 지도(Leaflet + OpenStreetMap)**: 확대·축소, 이동, 원 클릭 시 위치·규모·진원 깊이·한국시간(KST) 발생 시각 팝업 표시
- **기간·규모·깊이 필터**: 최근 24시간 / 7일 / 30일(M 2.5 이상 피드), 최소 규모(2.5~7.0, 0.5 간격), 진원 깊이 구간 필터 및 조건 초기화
- **판 경계 레이어**: 기본 꺼짐 상태에서 처음 켤 때 USGS 판 경계 전체 데이터를 불러와 재사용하며, 수렴·발산·보존·기타 경계를 색과 선 모양으로 구분
- **요약 카드 및 지진 목록**: 전체 조건 일치 건수, 유효 규모 최댓값, 깊이 구간별 건수, 최신순·규모 큰 순 정렬, 목록 선택 시 지도 이동 및 팝업 열기
- **수업에서 탐구하기**: 관찰 → 예상 → 비교 → 설명 흐름의 5가지 고정 탐구 활동과 펼침형 교사용 해설

## 데이터 출처

- **지진 데이터**: [USGS Earthquake Hazards Program GeoJSON Feed](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) (`2.5_day`, `2.5_week`, `2.5_month`)
- **판 경계 데이터**: [USGS Tectonic Plate Boundaries](https://earthquake.usgs.gov/arcgis/rest/services/eq/map_plateboundaries/MapServer) (원자료: Peter Bird, 2003)
- **배경 지도 타일**: [OpenStreetMap](https://www.openstreetmap.org/copyright) (`© OpenStreetMap contributors`)

## 로컬 실행 및 빌드

```bash
npm install
npm run dev
```

정적 배포 파일 생성 및 타입 검사:

```bash
npm run lint
npm run build
```

`npm run build`를 실행하면 `dist/` 폴더에 정적 파일이 생성됩니다.

## Netlify 배포 설정

저장소 루트의 `netlify.toml`에 아래 설정이 포함되어 있으며, 별도의 환경 변수(`.env`) 설정은 필요하지 않습니다.

- **Build command**: `npm run build`
- **Publish directory**: `dist`

## 자료의 한계 및 주의사항

- 지진 원의 반지름은 시각적 비교를 위한 계산식(`Math.max(4, Math.min(22, 4 + (mag - 2.5) * 3))`)을 사용한 것이며, 실제 지진 에너지 비율이나 피해 반경을 뜻하지 않습니다.
- 진원 깊이 색상은 깊이 구간 구분을 위한 것이며 위험 등급을 나타내지 않습니다. 음수 깊이 값은 기준면·추정값과 관련될 수 있어 원자료 그대로 표시합니다.
- 판 경계선은 참고 모델이며, 판 내부에서도 지진이 발생할 수 있습니다.
- 짧은 기간의 지진 분포만으로 특정 지역의 안전도나 미래 지진 발생 위치를 예측할 수 없습니다.
