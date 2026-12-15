# 📅 당해 년도 누적 입금액 및 계좌별 포트폴리오 동적 집계 개선 구현 계획

- **작성일**: 2026-12-15
- **목적**: 기존에 정적 하드코딩되어 있던 섹션 5("당해 년도 누적 입금액 기준 계좌별 포트폴리오 & 향후 추가 입금 분배 가이드")를 구글 시트(Google Sheets API v4 / GAS Web App) 및 로컬 엑셀(`data/연금투자일지.xlsx`)의 실제 계좌별 거래내역 시트에서 당해 년도 데이터를 동적으로 집계하도록 개선합니다.

---

## 🎯 계좌별 당해 년도 입금 원금 집계 규칙

기존 종합 현황(섹션 1~4) 및 배당/보유종목(섹션 6~7)은 그대로 유지하고, 당해 년도(KST 기준 현재 연도) 거래내역에서 아래 거래종류만 필터링하여 누적 입금액을 합산합니다.

- **`180개인연금저축`**: `당좌지준일괄입금` 합산
- **`660개인연금저축`**: `이체입금`, `계좌대체입금`, `대체입금`, `CMS자동이체입금` 합산
- **`828개인IRP`**: `이체입금`, `계좌대체입금`, `대체입금`, `CMS자동이체입금` 합산

---

## 🛠️ 변경 및 신규 파일 목록

### 1. [NEW] [ytd.ts](file:///c:/Users/likea/source/antigravity_prj/portfolio_/src/lib/ytd.ts)
- `getCurrentKstYear()`: UTC+9(KST) 기준 현재 연도 산출
- `extractYearFromCell()`: Excel 시리얼 넘버(36526~73050 범위로 제한해 거래번호 오인 방지), GAS ISO UTC 타임스탬프(KST 보정), `YYYY/MM/DD`·`YYYY-MM-DD` 문자열 날짜에서 연도 추출
- `detectSheetColumns()`: `'거래일자'` 헤더 행을 동적으로 탐색하여 열 오프셋 계산 (`828개인IRP` 시트의 A열 공백으로 인한 열 밀림 대응)
- `calculateYtdMetrics()`:
  - 계좌별 당해 년도 누적 입금액, 세액공제 한도 대비 달성률 및 잔여 한도 계산
  - 당해 년도 순매수(`주식매수입고` - `주식매도출고`)를 `종합잔고조회` 종목 메타데이터 및 종목명 키워드 폴백(`A091160` 등 빈 분류 대응)으로 `주식`/`채권`/`금(Gold)`에 매핑
  - `현금성 자산 = Math.max(0, 당해년도 입금액 - 비현금 순매수 합계)`로 음수 방지 처리

### 2. [MODIFY] [route.ts](file:///c:/Users/likea/source/antigravity_prj/portfolio_/src/app/api/dashboard/route.ts)
- `export const dynamic = 'force-dynamic'` 및 `maxDuration = 60` 설정
- Google Sheets API v4, GAS Web App, 로컬 Excel(`data/연금투자일지.xlsx`) 3중 경로 모두에서 `180개인연금저축`, `660개인연금저축`, `828개인IRP` 시트 데이터 병렬 로드
- 하드코딩되어 있던 `ytdDeposits` / `ytdAllocations` 블록 제거 후 `calculateYtdMetrics()` 호출로 대체

### 3. [MODIFY] [page.tsx](file:///c:/Users/likea/source/antigravity_prj/portfolio_/src/app/page.tsx)
- `fetch('/api/dashboard', { cache: 'no-store' })`로 브라우저 캐시 우회
- 섹션 5의 하드코딩된 fallback 금액(`1126000`, `381000` 등)과 JSX 내 고정 연도(`2026년`)·고정 금액 문자열을 API 응답 기반 동적 바인딩으로 교체

---

## 🧪 검증 결과

1. **단위 테스트 (`verify_ytd.mjs`, `node --experimental-strip-types --test`)**: **4 / 4 통과**
   - 날짜 파싱(Excel 시리얼, GAS UTC ISO KST 변환, 문자열 날짜, 거래번호 무시) 검증
   - `data/연금투자일지.xlsx` 2026년 집계 정합성(180: ₩1,126,000 / 660: ₩381,000 / IRP: ₩750,000 / 합계: ₩2,257,000 및 자산군 배분, `828개인IRP` 열 밀림 헤더 감지) 검증
   - `data/180개인연금저축_보충.csv` 기준 ₩2,650,000 집계 및 현금 음수 방지(0원 클램핑) 검증
   - `180` 계좌 `이체입금` 제외 / `660`·`IRP` 계좌 4종 입금 합산 및 빈 연도(0원) 처리 검증
2. **TypeScript 타입 체크 (`npx tsc --noEmit`)**: 종료 코드 0 (오류 없음)
3. **ESLint 검사 (`npm run lint`)**: 종료 코드 0 (오류/경고 없음)
