# 🎨 도넛 차트 시인성 개선 & 정확한 SVG 원호(Arc) 재설계 계획

- **작성일**: 2026-12-15
- **목적**: 기존 `DonutChart`에서 `strokeDasharray` / `strokeDashoffset` 계산 오류로 인해 일부 자산군 조각이 누락되거나 반원만 채워지던 렌더링 결함을 수정하고, 대시보드 내 6개의 모든 도넛 차트를 한눈에 직관적으로 비교할 수 있는 **정밀 SVG 아크 도넛 + 내부 % 라벨 + 수평 비례 막대 카드** 형태로 업그레이드합니다.

---

## 🔍 기존 문제 원인
- `src/app/page.tsx`의 `DonutChart`가 `strokeDasharray="${strokeLength} ${circumference}"`와 양수 `strokeDashoffset`을 조합하여, 전체 주기가 `strokeLength + circumference`가 되면서 후순위 슬라이스(`금(Gold)`, `현금성 자산` 등)가 빈 여백 구간으로 밀려나고 비율 길이가 왜곡되는 문제가 발생했습니다.

---

## 🛠️ 변경 및 신규 파일 목록

### 1. [NEW] [chart.ts](file:///c:/Users/likea/source/antigravity_prj/portfolio_/src/lib/chart.ts)
- `polarToCartesian()`, `describeDonutSlice()`, `computeDonutSlices()` 순수 함수 구현
- 12시 방향(0°)부터 시계 방향으로 360°를 빈틈없이 분할하는 닫힌 원호(Annular Sector) `<path>` 생성 (단일 100% 항목은 완전한 원으로 처리)
- 8% 이상 조각에 대해서는 도넛 링 중앙 반지름 위치에 정직립 `%` 라벨 좌표 자동 계산

### 2. [MODIFY] [page.tsx](file:///c:/Users/likea/source/antigravity_prj/portfolio_/src/app/page.tsx)
- 6개 도넛 차트(실제/목표/조정 필요 비중 3종, 180·660 당해년도 입금 포트폴리오 2종, 추가 입금액 분배 시뮬레이터 1종)가 모두 공유하는 `DonutChart` 전면 개편:
  - 굵은 원호 링(`outerR=68, innerR=42`) + 슬라이스 경계선 + 내부 `%` 직접 표기
  - 도넛 슬라이스 또는 하단 범례 행에 마우스를 올리면 해당 자산군 강조(반경 확대 및 나머지 감쇄)와 함께 중앙에 선택 항목명·비중(%)·금액 표시
  - 하단 범례를 **수평 비례 막대(Proportional Bar) 행**으로 개선해 작은 비중(예: 5.6%)과 0% 항목까지 한눈에 비교 가능

### 3. [MODIFY] [globals.css](file:///c:/Users/likea/source/antigravity_prj/portfolio_/src/app/globals.css)
- `.donut-svg`에서 `-90deg` 회전 제거(정직립 텍스트 라벨 유지) 및 `.donut-svg-wrapper`(196px), `.donut-slice`, `.donut-legend-row` 인터랙션 스타일 추가

---

## 🧪 검증 결과

- **단위 테스트 (`verify_chart.mjs`, `node --experimental-strip-types --test`)**: **5 / 5 통과**
  - 0% 빈 데이터, 단일 100% 원형 처리, 4분할(40.2% / 27.6% / 5.6% / 26.6%) 0°→360° 연속성 및 8% 임계치 라벨 표시, 2분할(81.7% / 18.3%) `large-arc-flag` 검증 완료
- **TypeScript 타입 체크 (`npx tsc --noEmit`)**: 종료 코드 0
- **ESLint (`npm run lint`)**: 종료 코드 0
