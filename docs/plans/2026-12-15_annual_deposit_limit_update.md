# 📅 계좌별 연간 납입 기준 금액 및 잔여 한도 표시 개선 계획

- **작성일**: 2026-12-15
- **목적**: 당해 년도 누적 입금액 현황 섹션(5-1) 및 향후 추가 입금 시뮬레이터(5-3)의 계좌별 연간 납입 기준 금액(`taxLimit`)과 잔여 한도(`remainingTaxLimit`) 계산 기준을 사용자 지정 계좌별 한도로 반영합니다.

---

## 🎯 계좌별 연간 납입 기준 금액 설정

- **`180개인연금저축`**: `4,582,000`원 (`ANNUAL_LIMIT_180`)
- **`660개인연금저축`**: `1,418,000`원 (`ANNUAL_LIMIT_660`) — 180 + 660 합산 `6,000,000`원 기준
- **`828개인IRP`**: `3,000,000`원 (`ANNUAL_LIMIT_IRP`)
- **`전체` (합계)**: `9,000,000`원 (`ANNUAL_LIMIT_TOTAL`)

---

## 🛠️ 변경 파일 목록

1. **[ytd.ts](file:///c:/Users/likea/source/antigravity_prj/portfolio_/src/lib/ytd.ts)**:
   - `ANNUAL_LIMIT_180 = 4582000`, `ANNUAL_LIMIT_660 = 1418000`, `ANNUAL_LIMIT_IRP = 3000000`, `ANNUAL_LIMIT_TOTAL = 9000000` 상수 정의 및 `calculateYtdMetrics()` 내 계좌별 잔여 한도·달성률 계산에 적용
2. **[page.tsx](file:///c:/Users/likea/source/antigravity_prj/portfolio_/src/app/page.tsx)**:
   - 섹션 5-1 설명 문구에 계좌별 연간 기준(180+660 합산 600만원 / IRP 300만원 / 총 900만원) 명시
   - 카드 하단 연간 기준 금액을 만원 단위 반올림 대신 원 단위(`₩4,582,000`, `₩1,418,000`, `₩3,000,000`, `₩9,000,000`)로 정확히 표기
   - 섹션 5-3 빠른 금액 선택 프리셋에 원 단위 `180 잔여 한도`, `660 잔여 한도`, `IRP 잔여 한도` 버튼 제공

---

## 🧪 검증 결과

- 단위 테스트 (`verify_ytd.mjs`, `node --experimental-strip-types --test`): **4 / 4 통과**
  - `data/연금투자일지.xlsx` 2026년 기준 잔여 한도 확인 (`180`: `₩3,456,000`, `660`: `₩1,037,000`, `IRP`: `₩2,250,000`, `전체`: `₩6,743,000`)
- TypeScript 타입 체크 (`npx tsc --noEmit`): **종료 코드 0**
- ESLint 검사 (`npm run lint`): **종료 코드 0**
