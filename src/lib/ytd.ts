export interface YtdAccountDeposit {
  account: string;
  ytdAmount: number;
  taxLimit: number;
  remainingTaxLimit: number;
  progressPct: number;
}

export interface YtdDeposits {
  year: number;
  account180: YtdAccountDeposit;
  account660: YtdAccountDeposit;
  accountIrp: YtdAccountDeposit;
  total: YtdAccountDeposit;
}

export interface YtdCategoryAlloc {
  category: string;
  amount: number;
  ratio: number;
}

export interface AssetRef {
  symbol?: string;
  name?: string;
  category?: string;
}

export interface CalculateYtdInput {
  year?: number;
  tx180Rows: any[][];
  tx660Rows: any[][];
  txIrpRows: any[][];
  assets: AssetRef[];
}

export interface CalculateYtdResult {
  ytdDeposits: YtdDeposits;
  ytdAllocations: Record<string, YtdCategoryAlloc[]>;
}

type AssetCategory = '주식' | '채권' | '금(Gold)' | '현금성 자산';

const CATEGORIES: AssetCategory[] = ['주식', '채권', '금(Gold)', '현금성 자산'];

const DEPOSIT_TYPES_180 = new Set(['당좌지준일괄입금']);
const DEPOSIT_TYPES_660 = new Set(['이체입금', '계좌대체입금', '대체입금', 'CMS자동이체입금']);
const DEPOSIT_TYPES_IRP = new Set(['이체입금', '계좌대체입금', '대체입금', 'CMS자동이체입금']);

export const ANNUAL_LIMIT_180 = 4582000;
export const ANNUAL_LIMIT_660 = 1418000;
export const ANNUAL_LIMIT_IRP = 3000000;
export const ANNUAL_LIMIT_TOTAL = ANNUAL_LIMIT_180 + ANNUAL_LIMIT_660 + ANNUAL_LIMIT_IRP; // 9,000,000

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/**
 * Returns the current calendar year in KST (UTC+9).
 */
export function getCurrentKstYear(): number {
  return new Date(Date.now() + KST_OFFSET_MS).getUTCFullYear();
}

/**
 * Extracts a 4-digit year from a sheet cell (Date, Excel serial number, ISO string, or YYYY/MM/DD).
 * Ignores sequence numbers by restricting Excel serial numbers to years 2000-2100.
 */
export function extractYearFromCell(val: unknown): number | null {
  if (val === null || val === undefined) return null;

  if (val instanceof Date) {
    if (isNaN(val.getTime())) return null;
    return new Date(val.getTime() + KST_OFFSET_MS).getUTCFullYear();
  }

  if (typeof val === 'number') {
    if (val >= 36526 && val <= 73050) {
      return new Date(Math.round((val - 25569) * 86400 * 1000)).getUTCFullYear();
    }
    return null;
  }

  if (typeof val === 'string') {
    const str = val.trim();
    if (!str || str === 'nan' || str === 'NaN') return null;

    if (str.includes('T')) {
      const parsed = new Date(str);
      if (!isNaN(parsed.getTime())) {
        return new Date(parsed.getTime() + KST_OFFSET_MS).getUTCFullYear();
      }
    }

    const delimitedMatch = str.match(/^(\d{4})\s*[-/.]/);
    if (delimitedMatch) {
      return Number(delimitedMatch[1]);
    }

    const compactMatch = str.match(/^(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/);
    if (compactMatch) {
      return Number(compactMatch[1]);
    }
  }

  return null;
}

function parseAmount(val: unknown): number {
  if (val === undefined || val === null) return 0;
  const str = String(val).trim();
  if (!str || str === 'nan' || str === 'NaN') return 0;
  const cleaned = str.replace(/,/g, '').replace(/₩/g, '').replace(/\s/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Detects column indices dynamically by finding the '거래일자' header row.
 * Handles shifted columns (e.g. when Col A is omitted in Excel !ref).
 */
export function detectSheetColumns(rows: any[][]): {
  dateCol: number;
  typeCol: number;
  symbolCol: number;
  amountCol: number;
  dataStartRow: number;
} {
  const defaults = {
    dateCol: 1,
    typeCol: 2,
    symbolCol: 5,
    amountCol: 6,
    dataStartRow: 3,
  };

  if (!Array.isArray(rows) || rows.length === 0) return defaults;

  const searchLimit = Math.min(6, rows.length);
  for (let r = 0; r < searchLimit; r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;

    let dateCol = -1;
    let typeCol = -1;
    let symbolCol = -1;
    let amountCol = -1;

    for (let c = 0; c < row.length; c++) {
      const cell = String(row[c] ?? '').trim();
      if (cell === '거래일자') dateCol = c;
      else if (cell === '거래종류') typeCol = c;
      else if (cell === '종목번호') symbolCol = c;
      else if (cell === '거래금액') amountCol = c;
    }

    if (dateCol !== -1) {
      return {
        dateCol,
        typeCol: typeCol !== -1 ? typeCol : dateCol + 1,
        symbolCol: symbolCol !== -1 ? symbolCol : dateCol + 4,
        amountCol: amountCol !== -1 ? amountCol : dateCol + 5,
        dataStartRow: r + 2,
      };
    }
  }

  return defaults;
}

function buildSymbolMap(assets: AssetRef[]): Map<string, { name: string; category: string }> {
  const map = new Map<string, { name: string; category: string }>();
  for (const asset of assets) {
    const sym = String(asset.symbol ?? '').trim();
    if (!sym) continue;
    map.set(sym, {
      name: String(asset.name ?? '').trim(),
      category: String(asset.category ?? '').trim(),
    });
  }
  return map;
}

function resolveCategory(
  symbol: string,
  fallbackName: string,
  symbolMap: Map<string, { name: string; category: string }>
): AssetCategory {
  const entry = symbol ? symbolMap.get(symbol) : undefined;
  const rawCat = (entry?.category ?? '').trim().toLowerCase();

  if (rawCat === '주식') return '주식';
  if (rawCat === '채권') return '채권';
  if (rawCat === 'gold' || rawCat === '금') return '금(Gold)';
  if (rawCat === '현금') return '현금성 자산';

  const nameLower = (entry?.name || fallbackName || '').toLowerCase();
  if (nameLower.includes('금') || nameLower.includes('골드') || nameLower.includes('gold')) {
    return '금(Gold)';
  }
  if (
    nameLower.includes('채권') ||
    nameLower.includes('국채') ||
    nameLower.includes('미국채') ||
    nameLower.includes('회사채')
  ) {
    return '채권';
  }
  if (
    nameLower.includes('mmf') ||
    nameLower.includes('현금') ||
    nameLower.includes('예수금') ||
    nameLower.includes('파킹') ||
    nameLower.includes('cd금리') ||
    nameLower.includes('kofr')
  ) {
    return '현금성 자산';
  }

  return '주식';
}

function isSequenceRowCell(val: unknown): boolean {
  if (val === null || val === undefined) return false;
  if (typeof val === 'number') {
    return Number.isInteger(val) && val > 0 && val < 10000;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || trimmed.includes('/') || trimmed.includes('-') || trimmed.includes('.')) {
      return false;
    }
    if (/^\d+$/.test(trimmed)) {
      const n = Number(trimmed);
      return n > 0 && n < 10000;
    }
  }
  return false;
}

function getFallbackNameFromAdjacentRow(
  rows: any[][],
  currentIndex: number,
  dateCol: number,
  symbolCol: number
): string {
  for (const neighborIdx of [currentIndex + 1, currentIndex - 1]) {
    if (neighborIdx < 0 || neighborIdx >= rows.length) continue;
    const neighbor = rows[neighborIdx];
    if (!Array.isArray(neighbor)) continue;
    if (isSequenceRowCell(neighbor[dateCol])) {
      const candidate = String(neighbor[symbolCol] ?? '').trim();
      if (candidate && candidate !== 'nan' && candidate !== 'NaN') {
        return candidate;
      }
    }
  }
  return '';
}

function calculateAccountYtd(
  rows: any[][],
  depositTypes: Set<string>,
  targetYear: number,
  symbolMap: Map<string, { name: string; category: string }>
): { ytdAmount: number; allocations: YtdCategoryAlloc[] } {
  const { dateCol, typeCol, symbolCol, amountCol, dataStartRow } = detectSheetColumns(rows);

  let ytdAmount = 0;
  const netByCat: Record<'주식' | '채권' | '금(Gold)', number> = {
    주식: 0,
    채권: 0,
    '금(Gold)': 0,
  };

  for (let i = dataStartRow; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row) || row.length === 0) continue;

    if (extractYearFromCell(row[dateCol]) !== targetYear) continue;

    const cleanType = String(row[typeCol] ?? '').trim().replace(/\s+/g, '');
    if (!cleanType) continue;

    const amount = parseAmount(row[amountCol]);

    if (depositTypes.has(cleanType)) {
      ytdAmount += amount;
    } else if (cleanType === '주식매수입고' || cleanType.includes('매수입고')) {
      const symbol = String(row[symbolCol] ?? '').trim();
      const fallbackName = getFallbackNameFromAdjacentRow(rows, i, dateCol, symbolCol);
      const cat = resolveCategory(symbol, fallbackName, symbolMap);
      if (cat !== '현금성 자산') {
        netByCat[cat] += amount;
      }
    } else if (cleanType === '주식매도출고' || cleanType.includes('매도출고')) {
      const symbol = String(row[symbolCol] ?? '').trim();
      const fallbackName = getFallbackNameFromAdjacentRow(rows, i, dateCol, symbolCol);
      const cat = resolveCategory(symbol, fallbackName, symbolMap);
      if (cat !== '현금성 자산') {
        netByCat[cat] -= amount;
      }
    }
  }

  const stockAmt = Math.max(0, netByCat['주식']);
  const bondAmt = Math.max(0, netByCat['채권']);
  const goldAmt = Math.max(0, netByCat['금(Gold)']);
  const nonCashTotal = stockAmt + bondAmt + goldAmt;
  const cashAmt = Math.max(0, ytdAmount - nonCashTotal);
  const allocTotal = nonCashTotal + cashAmt;

  const amountsByCat: Record<AssetCategory, number> = {
    주식: stockAmt,
    채권: bondAmt,
    '금(Gold)': goldAmt,
    '현금성 자산': cashAmt,
  };

  const allocations: YtdCategoryAlloc[] = CATEGORIES.map((category) => {
    const amount = amountsByCat[category];
    return {
      category,
      amount,
      ratio: allocTotal > 0 ? (amount / allocTotal) * 100 : 0,
    };
  });

  return { ytdAmount, allocations };
}

function buildAccountDeposit(account: string, ytdAmount: number, taxLimit: number): YtdAccountDeposit {
  return {
    account,
    ytdAmount,
    taxLimit,
    remainingTaxLimit: Math.max(0, taxLimit - ytdAmount),
    progressPct: taxLimit > 0 ? (ytdAmount / taxLimit) * 100 : 0,
  };
}

/**
 * Computes current-year (YTD) deposits and asset allocations across all 3 pension accounts.
 */
export function calculateYtdMetrics(input: CalculateYtdInput): CalculateYtdResult {
  const year = input.year ?? getCurrentKstYear();
  const symbolMap = buildSymbolMap(input.assets || []);

  const acc180 = calculateAccountYtd(input.tx180Rows || [], DEPOSIT_TYPES_180, year, symbolMap);
  const acc660 = calculateAccountYtd(input.tx660Rows || [], DEPOSIT_TYPES_660, year, symbolMap);
  const accIrp = calculateAccountYtd(input.txIrpRows || [], DEPOSIT_TYPES_IRP, year, symbolMap);

  const totalYtdAmount = acc180.ytdAmount + acc660.ytdAmount + accIrp.ytdAmount;

  const ytdDeposits: YtdDeposits = {
    year,
    account180: buildAccountDeposit('180개인연금저축', acc180.ytdAmount, ANNUAL_LIMIT_180),
    account660: buildAccountDeposit('660개인연금저축', acc660.ytdAmount, ANNUAL_LIMIT_660),
    accountIrp: buildAccountDeposit('828개인IRP', accIrp.ytdAmount, ANNUAL_LIMIT_IRP),
    total: buildAccountDeposit('전체', totalYtdAmount, ANNUAL_LIMIT_TOTAL),
  };

  const totalByCategory = CATEGORIES.map((category, idx) => {
    return {
      category,
      amount:
        acc180.allocations[idx].amount +
        acc660.allocations[idx].amount +
        accIrp.allocations[idx].amount,
    };
  });

  const grandAllocTotal = totalByCategory.reduce((sum, item) => sum + item.amount, 0);

  const totalAllocations: YtdCategoryAlloc[] = totalByCategory.map((item) => ({
    category: item.category,
    amount: item.amount,
    ratio: grandAllocTotal > 0 ? (item.amount / grandAllocTotal) * 100 : 0,
  }));

  return {
    ytdDeposits,
    ytdAllocations: {
      '180개인연금저축': acc180.allocations,
      '660개인연금저축': acc660.allocations,
      '828개인IRP': accIrp.allocations,
      전체: totalAllocations,
    },
  };
}
