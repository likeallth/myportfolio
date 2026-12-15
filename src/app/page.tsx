'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { computeDonutSlices, describeDonutSlice } from '@/lib/chart';

interface SummaryData {
  purchaseAmount: number;
  evalAmount: number;
  profitLoss: number;
  yieldPct: number;
  principal: number;
  yieldOnPrincipalPct: number;
}

interface AccountSummary {
  account: string;
  purchaseAmount: number;
  evalAmount: number;
  profitLoss: number;
  yieldPct: number;
  principal: number;
  yieldOnPrincipalPct: number;
}

interface Asset {
  account: string;
  symbol: string;
  name: string;
  category: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number;
  purchaseAmount: number;
  evalAmount: number;
  profitLoss: number;
  yieldPct: number;
}

interface Allocation {
  category: string;
  amount: number;
  ratio: number;
  targetRatio: number;
  targetAmount: number;
  requiredAmount: number;
}

interface CategoryAlloc {
  '주식': number;
  '채권': number;
  '금(Gold)': number;
  '현금성 자산': number;
  '합계': number;
}

interface DividendSummary {
  year: number;
  month: number;
  amount180: number;
  amount660: number;
  amountIrp: number;
  total: number;
}

interface DividendDetail {
  date: string;
  account: string;
  symbol: string;
  name: string;
  amount: number;
}

interface YtdAccountDeposit {
  account: string;
  ytdAmount: number;
  taxLimit: number;
  remainingTaxLimit: number;
  progressPct: number;
}

interface YtdDeposits {
  year: number;
  account180: YtdAccountDeposit;
  account660: YtdAccountDeposit;
  accountIrp: YtdAccountDeposit;
  total: YtdAccountDeposit;
}

interface YtdCategoryAlloc {
  category: string;
  amount: number;
  ratio: number;
}

interface TargetRatios {
  stock: number;
  bond: number;
  gold: number;
  cash: number;
}

interface DashboardResponse {
  isConnected: boolean;
  error?: string;
  summary: SummaryData;
  accounts: AccountSummary[];
  assets: Asset[];
  allocations: Record<string, Allocation[]>;
  categoryAllocations: Record<string, CategoryAlloc>;
  ytdDeposits?: YtdDeposits;
  ytdAllocations?: Record<string, YtdCategoryAlloc[]>;
  targetRatios?: TargetRatios;
  dividends: {
    summary: DividendSummary[];
    details: DividendDetail[];
  };
}

interface DonutSegment {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

interface DonutChartProps {
  title: string;
  totalLabel: string;
  totalValue: string;
  segments: DonutSegment[];
  isPercentageOnly?: boolean;
}

// Interactive SVG Donut Chart Component with on-slice % labels and horizontal bar breakdown
function DonutChart({ title, totalLabel, totalValue, segments, isPercentageOnly = false }: DonutChartProps) {
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  const slices = computeDonutSlices(segments, 80, 80, 68, 42);
  const isEmpty = slices.length === 0;
  const hoveredSeg = hoveredName ? segments.find((s) => s.name === hoveredName) : null;

  const formatHoverValue = (val: number) =>
    val >= 10000 ? `₩${Math.round(val / 10000).toLocaleString()}만` : `₩${Math.round(val).toLocaleString()}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center', background: 'rgba(255,255,255,0.01)', padding: '1.25rem', borderRadius: '16px', border: '1px solid var(--border-color)', width: '100%' }}>
      <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', textAlign: 'center', marginBottom: '0.25rem' }}>{title}</h3>

      <div className="donut-svg-wrapper">
        <svg viewBox="0 0 160 160" className="donut-svg" width="100%" height="100%">
          {/* Base empty ring */}
          <circle cx="80" cy="80" r="55" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="26" />

          {isEmpty ? (
            <circle cx="80" cy="80" r="55" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="26" />
          ) : (
            slices.map((slice, idx) => {
              const isHovered = hoveredName === slice.name;
              const isDimmed = hoveredName !== null && !isHovered;

              return (
                <g
                  key={idx}
                  className="donut-slice"
                  style={{ opacity: isDimmed ? 0.38 : 1 }}
                  onMouseEnter={() => setHoveredName(slice.name)}
                  onMouseLeave={() => setHoveredName(null)}
                >
                  {slice.isFullCircle ? (
                    <circle
                      cx="80"
                      cy="80"
                      r="55"
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={isHovered ? 29 : 26}
                    />
                  ) : (
                    <path
                      d={isHovered ? describeDonutSlice(80, 80, 72, 42, slice.startAngle, slice.endAngle) : slice.path}
                      fill={slice.color}
                      stroke="#0d122c"
                      strokeWidth="1.5"
                    />
                  )}
                  {slice.showLabel && (
                    <text
                      x={slice.labelX}
                      y={slice.labelY}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={slice.color === '#eab308' ? '#0f172a' : '#ffffff'}
                      fontSize="9.5"
                      fontWeight="700"
                      style={{
                        pointerEvents: 'none',
                        textShadow: slice.color === '#eab308' ? 'none' : '0 1px 2px rgba(0,0,0,0.6)',
                      }}
                    >
                      {Math.round(slice.percentage)}%
                    </text>
                  )}
                </g>
              );
            })
          )}
        </svg>

        <div className="donut-center-text" style={{ width: '96px' }}>
          {hoveredSeg ? (
            <>
              <span className="donut-center-label" style={{ color: hoveredSeg.color, fontWeight: 700, fontSize: '0.75rem' }}>
                {hoveredSeg.name}
              </span>
              <span className="donut-center-value" style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                {hoveredSeg.percentage.toFixed(1)}%
              </span>
              {!isPercentageOnly && hoveredSeg.value > 0 && (
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>
                  {formatHoverValue(hoveredSeg.value)}
                </span>
              )}
            </>
          ) : (
            <>
              <span className="donut-center-label">{totalLabel}</span>
              <span className="donut-center-value" style={{ fontSize: '0.95rem', wordBreak: 'break-all' }}>{totalValue}</span>
            </>
          )}
        </div>
      </div>

      {/* Horizontal proportional bar breakdown rows */}
      <div className="donut-legend" style={{ gap: '0.5rem', marginTop: '0.35rem' }}>
        {segments.map((seg, idx) => {
          const isHovered = hoveredName === seg.name;
          const barWidth = Math.min(100, Math.max(0, seg.percentage));

          return (
            <div
              key={idx}
              className={`donut-legend-row ${isHovered ? 'active' : ''}`}
              onMouseEnter={() => setHoveredName(seg.name)}
              onMouseLeave={() => setHoveredName(null)}
            >
              <div className="donut-legend-item" style={{ fontSize: '0.8rem', padding: 0, borderBottom: 'none' }}>
                <span className="donut-legend-label">
                  <span className="donut-legend-dot" style={{ backgroundColor: seg.color }}></span>
                  <span style={{ fontWeight: 600, color: isHovered ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{seg.name}</span>
                </span>
                <span className="donut-legend-amount" style={{ fontSize: '0.8rem' }}>
                  {isPercentageOnly || seg.value === 0 ? '' : `₩${Math.round(seg.value).toLocaleString()}`}
                  <span
                    className="donut-legend-pct"
                    style={{
                      marginLeft: isPercentageOnly || seg.value === 0 ? '0' : '0.45rem',
                      fontWeight: 700,
                      color: seg.percentage > 0 ? seg.color : 'var(--text-muted)',
                    }}
                  >
                    {seg.percentage.toFixed(1)}%
                  </span>
                </span>
              </div>
              <div style={{ height: '6px', width: '100%', background: 'rgba(255,255,255,0.07)', borderRadius: '999px', overflow: 'hidden', marginTop: '0.35rem' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${barWidth}%`,
                    backgroundColor: seg.color,
                    borderRadius: '999px',
                    transition: 'width 0.5s ease',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Monthly Distributions Bar Chart Component
function DividendBarChart({ summary }: { summary: DividendSummary[] }) {
  if (!summary || summary.length === 0) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '180px', color: 'var(--text-secondary)' }}>
        수령한 분배금(배당금) 내역이 없습니다.
      </div>
    );
  }

  // Find max value for scaling
  const maxVal = Math.max(...summary.map(s => s.total), 1);
  const height = 140;
  const width = 500;
  const barWidth = 20;
  const gap = 14;
  const totalWidth = summary.length * (barWidth + gap) - gap;

  return (
    <div className="bar-chart-wrapper" style={{ height: '240px' }}>
      <div style={{ overflowX: 'auto', width: '100%', height: '100%' }}>
        <svg viewBox={`0 0 ${Math.max(width, totalWidth + 50)} 200`} className="bar-svg">
          {/* Y-axis helper lines */}
          <line x1="30" y1="20" x2={Math.max(width, totalWidth + 50)} y2="20" stroke="rgba(255,255,255,0.03)" strokeDasharray="3" />
          <line x1="30" y1="80" x2={Math.max(width, totalWidth + 50)} y2="80" stroke="rgba(255,255,255,0.03)" strokeDasharray="3" />
          <line x1="30" y1="140" x2={Math.max(width, totalWidth + 50)} y2="140" stroke="rgba(255,255,255,0.05)" />

          {summary.map((s, idx) => {
            const barHeight = (s.total / maxVal) * height;
            const x = 40 + idx * (barWidth + gap);
            const y = 140 - barHeight;

            return (
              <g key={idx}>
                {/* Bar rectangle */}
                <rect
                  className="bar-rect"
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barHeight, 2)}
                  rx="3"
                  ry="3"
                  fill="url(#barGradient)"
                />
                {/* X-axis labels (Month) */}
                <text
                  x={x + barWidth / 2}
                  y="160"
                  fill="var(--text-secondary)"
                  fontSize="9"
                  textAnchor="middle"
                  fontFamily="var(--font-primary)"
                >
                  {s.month}월
                </text>
                {/* Year label boundary */}
                {(idx === 0 || summary[idx - 1].year !== s.year) && (
                  <text
                    x={x + barWidth / 2}
                    y="175"
                    fill="var(--color-primary)"
                    fontSize="9"
                    fontWeight="bold"
                    textAnchor="middle"
                    fontFamily="var(--font-primary)"
                  >
                    '{String(s.year).slice(2)}
                  </text>
                )}
                {/* Value text above bar */}
                {s.total > 0 && (
                  <text
                    x={x + barWidth / 2}
                    y={y - 5}
                    fill="var(--text-primary)"
                    fontSize="8"
                    fontWeight="600"
                    textAnchor="middle"
                    fontFamily="var(--font-primary)"
                  >
                    {s.total >= 10000 ? `${(s.total / 10000).toFixed(1)}만` : `${Math.round(s.total / 1000)}천`}
                  </text>
                )}
              </g>
            );
          })}

          <defs>
            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-primary)" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
}

export default function DashboardHome() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [selectedChartAcc, setSelectedChartAcc] = useState<'전체' | '180개인연금저축' | '660개인연금저축' | '828개인IRP'>('전체');

  // New State for Standalone Future Deposit Calculator Section
  const [futureDepositInput, setFutureDepositInput] = useState<number>(1000000);
  const [futureDepositAcc, setFutureDepositAcc] = useState<'전체' | '180개인연금저축' | '660개인연금저축' | '828개인IRP'>('전체');

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/dashboard', { cache: 'no-store' });
      if (res.ok) {
        const result = await res.json();
        setData(result);
      } else {
        console.error('Failed to fetch dashboard data.');
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRecalculate = async () => {
    if (!confirm('구글 시트의 전체 수식, 포트폴리오 요약 테이블 및 월별 분배금 시트를 다시 계산하시겠습니까? (이 작업은 약 5~10초 소요됩니다)')) return;
    setIsRecalculating(true);
    try {
      const res = await fetch('/api/recalculate', { method: 'POST' });
      if (res.ok) {
        alert('구글 시트 재계산 및 테이블 업데이트가 완료되었습니다!');
        fetchDashboardData();
      } else {
        const errData = await res.json();
        alert(`재계산 실패: ${errData.error}`);
      }
    } catch {
      alert('재계산 중 통신 오류가 발생했습니다.');
    } finally {
      setIsRecalculating(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '1rem' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
        <p style={{ color: 'var(--text-secondary)' }}>구글 시트에서 포트폴리오 데이터를 실시간으로 동기화하는 중...</p>
      </div>
    );
  }

  if (!data || !data.isConnected) {
    return (
      <div style={{ maxWidth: '600px', margin: '6rem auto', textAlign: 'center' }} className="glass-panel">
        <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>⛓️</div>
        <h1 style={{ fontSize: '1.8rem', marginBottom: '1rem' }}>구글 시트 미연동</h1>
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '2rem' }}>
          대시보드를 작동시키기 위해서는 구글 시트의 앱스 스크립트(Apps Script) 웹 앱 연동 주소가 등록되어 있어야 합니다.
          설정 페이지로 이동하여 본인의 구글 시트에 스크립트를 저장하고 배포된 URL을 등록해 주세요.
        </p>
        <Link href="/settings" className="btn btn-primary" style={{ padding: '0.8rem 2.5rem' }}>
          ⚙️ 연동 설정 페이지로 이동하기
        </Link>
      </div>
    );
  }

  const { summary, accounts, assets, allocations, dividends, ytdDeposits, ytdAllocations, targetRatios } = data;

  // Calculate total dividends received
  const totalDividends = dividends.details.reduce((sum, d) => sum + d.amount, 0);

  const currentAllocations = allocations[selectedChartAcc] || [];

  // 1. Lifetime Actual Segments
  const actualTotal = currentAllocations.reduce((sum, a) => sum + a.amount, 0);
  const actualSegments: DonutSegment[] = currentAllocations.map(a => {
    let color = '#10b981'; // 현금
    if (a.category === '주식') color = '#2563eb';
    else if (a.category === '채권') color = '#8b5cf6';
    else if (a.category === '금(Gold)') color = '#eab308';
    return {
      name: a.category,
      value: a.amount,
      percentage: a.ratio,
      color,
    };
  });
  const actualTotalValueText = actualTotal >= 10000 ? `₩${Math.round(actualTotal / 10000).toLocaleString()}만` : `₩${Math.round(actualTotal).toLocaleString()}`;

  // 2. Lifetime Target Segments
  const targetSegments: DonutSegment[] = currentAllocations.map(a => {
    let color = '#10b981';
    if (a.category === '주식') color = '#2563eb';
    else if (a.category === '채권') color = '#8b5cf6';
    else if (a.category === '금(Gold)') color = '#eab308';
    return {
      name: a.category,
      value: a.targetAmount,
      percentage: a.targetRatio,
      color,
    };
  });
  const targetTotal = targetSegments.reduce((sum, s) => sum + s.value, 0);
  const targetTotalValueText = targetTotal >= 10000 ? `₩${Math.round(targetTotal / 10000).toLocaleString()}만` : `₩${Math.round(targetTotal).toLocaleString()}`;

  // 3. Lifetime Rebalancing Purchases Segments
  const buyAllocations = currentAllocations.filter(a => a.requiredAmount > 0);
  const totalBuyAmount = buyAllocations.reduce((sum, a) => sum + a.requiredAmount, 0);
  const rebalanceSegments: DonutSegment[] = currentAllocations.map(a => {
    let color = '#10b981';
    if (a.category === '주식') color = '#2563eb';
    else if (a.category === '채권') color = '#8b5cf6';
    else if (a.category === '금(Gold)') color = '#eab308';
    
    const val = a.requiredAmount > 0 ? a.requiredAmount : 0;
    const pct = totalBuyAmount > 0 ? (val / totalBuyAmount) * 100 : 0;
    
    return {
      name: a.category,
      value: val,
      percentage: pct,
      color,
    };
  });
  const rebalanceTotalValueText = totalBuyAmount >= 10000 ? `₩${Math.round(totalBuyAmount / 10000).toLocaleString()}만` : `₩${Math.round(totalBuyAmount).toLocaleString()}`;

  const selectedAccShortName = selectedChartAcc === '전체' ? '전체' : selectedChartAcc.replace('개인연금저축', '').replace('개인', '');

  // 당해년도 누적 입금액 기준 자산 배분 비중 데이터
  const ytdYear = ytdDeposits?.year ?? new Date().getFullYear();
  const emptyYtdAlloc: YtdCategoryAlloc[] = [
    { category: '주식', amount: 0, ratio: 0 },
    { category: '채권', amount: 0, ratio: 0 },
    { category: '금(Gold)', amount: 0, ratio: 0 },
    { category: '현금성 자산', amount: 0, ratio: 0 },
  ];
  const ytdAlloc180 = (ytdAllocations && ytdAllocations['180개인연금저축']) || emptyYtdAlloc;
  const ytdAlloc660 = (ytdAllocations && ytdAllocations['660개인연금저축']) || emptyYtdAlloc;

  const ytdTotal180 = ytdDeposits?.account180.ytdAmount ?? 0;
  const ytdTotal660 = ytdDeposits?.account660.ytdAmount ?? 0;

  const ytdSegments180: DonutSegment[] = ytdAlloc180.map(a => {
    let color = '#10b981';
    if (a.category === '주식') color = '#2563eb';
    else if (a.category === '채권') color = '#8b5cf6';
    else if (a.category === '금(Gold)') color = '#eab308';
    return { name: a.category, value: a.amount, percentage: a.ratio, color };
  });

  const ytdSegments660: DonutSegment[] = ytdAlloc660.map(a => {
    let color = '#10b981';
    if (a.category === '주식') color = '#2563eb';
    else if (a.category === '채권') color = '#8b5cf6';
    else if (a.category === '금(Gold)') color = '#eab308';
    return { name: a.category, value: a.amount, percentage: a.ratio, color };
  });

  // Future Deposit Calculator Algorithm (Based on Current Year Deposit Allocation)
  const futureYtdAccAllocs = (ytdAllocations && ytdAllocations[futureDepositAcc]) || emptyYtdAlloc;
  const futureCurrentTotalEval = futureYtdAccAllocs.reduce((sum, a) => sum + a.amount, 0);
  const futureNewTotalEval = futureCurrentTotalEval + futureDepositInput;

  const tStock = targetRatios?.stock || 60;
  const tBond = targetRatios?.bond || 20;
  const tGold = targetRatios?.gold || 10;
  const tCash = targetRatios?.cash || 10;

  const shortfalls = futureYtdAccAllocs.map(a => {
    let tr = tCash;
    if (a.category === '주식') tr = tStock;
    else if (a.category === '채권') tr = tBond;
    else if (a.category === '금(Gold)') tr = tGold;

    const targetVal = (futureNewTotalEval * tr) / 100;
    const sf = Math.max(0, targetVal - a.amount);
    return { category: a.category, shortfall: sf, targetRatio: tr };
  });
  const totalShortfall = shortfalls.reduce((sum, s) => sum + s.shortfall, 0);

  const futureDepositAllocResults = futureYtdAccAllocs.map(a => {
    let color = '#10b981';
    if (a.category === '주식') color = '#2563eb';
    else if (a.category === '채권') color = '#8b5cf6';
    else if (a.category === '금(Gold)') color = '#eab308';

    const sfItem = shortfalls.find(s => s.category === a.category);
    const sf = sfItem ? sfItem.shortfall : 0;
    const tr = sfItem ? sfItem.targetRatio : 10;

    let allocAmount = 0;
    if (totalShortfall > 0 && futureDepositInput > 0) {
      allocAmount = Math.round((futureDepositInput * sf) / totalShortfall);
    } else if (futureDepositInput > 0) {
      allocAmount = Math.round((futureDepositInput * tr) / 100);
    }

    const allocPct = futureDepositInput > 0 ? (allocAmount / futureDepositInput) * 100 : 0;
    const projectedAmount = a.amount + allocAmount;
    const projectedRatio = futureNewTotalEval > 0 ? (projectedAmount / futureNewTotalEval) * 100 : 0;

    return {
      category: a.category,
      currentAmount: a.amount,
      currentRatio: a.ratio,
      targetRatio: tr,
      allocAmount,
      allocPct,
      projectedAmount,
      projectedRatio,
      color,
    };
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.25rem' }}>종합 포트폴리오 현황</h1>
          <p style={{ color: 'var(--text-secondary)' }}>구글 파이낸스 실시간 주가가 연동된 자산 분배 및 수익률 대시보드</p>
        </div>
        
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={handleRecalculate} className="btn btn-secondary" style={{ padding: '0.6rem 1.2rem', fontSize: '0.875rem' }} disabled={isRecalculating}>
            {isRecalculating ? <div className="spinner" style={{ width: '16px', height: '16px' }}></div> : '⚡ 구글시트 전체 재계산'}
          </button>
          <button onClick={fetchDashboardData} className="btn btn-primary" style={{ padding: '0.6rem 1.2rem', fontSize: '0.875rem' }}>
            🔄 화면 새로고침
          </button>
        </div>
      </div>

      {/* 1. Global Summary Cards (Glow Cards) - UNTOUCHED ORIGINAL */}
      <div className="summary-grid">
        <div className="glass-panel glow-card-blue summary-card">
          <span className="summary-label">총 평가 자산 (실시간 반영)</span>
          <span className="summary-value">₩{summary.evalAmount.toLocaleString()}</span>
          <div className="summary-change">
            <span style={{ color: 'var(--text-secondary)' }}>투자 원금 대비</span>
            <span className={summary.yieldOnPrincipalPct >= 0 ? 'change-up' : 'change-down'}>
              {summary.yieldOnPrincipalPct >= 0 ? '▲' : '▼'} {Math.abs(summary.yieldOnPrincipalPct).toFixed(2)}%
            </span>
          </div>
        </div>

        <div className="glass-panel glow-card-purple summary-card">
          <span className="summary-label">총 납입 원금</span>
          <span className="summary-value">₩{summary.principal.toLocaleString()}</span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>거래내역 누적 입금액 합계</span>
        </div>

        <div className="glass-panel summary-card" style={{ borderLeft: '4px solid var(--color-success)' }}>
          <span className="summary-label">누적 평가 손익</span>
          <span className="summary-value" style={{ color: summary.profitLoss >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
            {summary.profitLoss >= 0 ? '+' : ''}₩{summary.profitLoss.toLocaleString()}
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>평균 매입금액 대비 평가 손익</span>
        </div>

        <div className="glass-panel summary-card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
          <span className="summary-label">포트폴리오 전체 수익률</span>
          <span className="summary-value" style={{ color: summary.yieldPct >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
            {summary.yieldPct >= 0 ? '+' : ''}{summary.yieldPct.toFixed(2)}%
          </span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>매입금액 대비 평단 수익률</span>
        </div>
      </div>

      {/* 2. Account Breakdown Grid - UNTOUCHED ORIGINAL */}
      <div>
        <h2 style={{ fontSize: '1.4rem', marginBottom: '1rem' }}>계좌별 자산 현황</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {accounts.map((acc, idx) => (
            <div key={idx} className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{acc.account}</span>
                <span className={`badge ${
                  acc.account.includes('180') ? 'badge-blue' : acc.account.includes('660') ? 'badge-purple' : 'badge-green'
                }`}>
                  {acc.account.includes('IRP') ? '퇴직연금' : '개인연금'}
                </span>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.9rem' }}>
                <div>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>평가금액</p>
                  <p style={{ fontWeight: 700, fontSize: '1.1rem' }}>₩{acc.evalAmount.toLocaleString()}</p>
                </div>
                <div>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>납입원금</p>
                  <p style={{ fontWeight: 600 }}>₩{acc.principal.toLocaleString()}</p>
                </div>
                <div style={{ marginTop: '0.5rem' }}>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>평가손익</p>
                  <p style={{ fontWeight: 700, color: acc.profitLoss >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {acc.profitLoss >= 0 ? '+' : ''}₩{acc.profitLoss.toLocaleString()}
                  </p>
                </div>
                <div style={{ marginTop: '0.5rem' }}>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>원금수익률</p>
                  <p style={{ fontWeight: 700, color: acc.yieldOnPrincipalPct >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {acc.yieldOnPrincipalPct >= 0 ? '+' : ''}{acc.yieldOnPrincipalPct.toFixed(2)}%
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Asset Allocation Mix & Rebalancing Grid - UNTOUCHED ORIGINAL */}
      <div className="dashboard-grid">
        
        {/* Left Column: Asset Allocation Pie Charts (Category Mixes) */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.25rem' }}>📊 포트폴리오 자산 배분 비중 ({selectedAccShortName})</h2>
            
            {/* Account Selector Tabs */}
            <div className="chart-tabs">
              {(['전체', '180개인연금저축', '660개인연금저축', '828개인IRP'] as const).map((acc) => (
                <button
                  key={acc}
                  className={`chart-tab ${selectedChartAcc === acc ? 'active' : ''}`}
                  onClick={() => setSelectedChartAcc(acc)}
                >
                  {acc === '전체' ? '전체' : acc.replace('개인연금저축', '').replace('개인', '')}
                </button>
              ))}
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', width: '100%', marginTop: '0.5rem' }}>
            <DonutChart
              title="실제 자산 배분 현황"
              totalLabel="평가 금액"
              totalValue={actualTotalValueText}
              segments={actualSegments}
            />
            <DonutChart
              title="목표 자산 배분 현황"
              totalLabel="목표 금액"
              totalValue={targetTotalValueText}
              segments={targetSegments}
            />
            <DonutChart
              title="조정(매수) 필요 비중"
              totalLabel="매수 필요 금액"
              totalValue={rebalanceTotalValueText}
              segments={rebalanceSegments}
            />
          </div>
        </div>

        {/* Right Column: Rebalancing Guide Widget */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h2 style={{ fontSize: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
            ⚖️ 자산 리밸런싱 가이드 ({selectedAccShortName} 기준)
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
            설정해 두신 목표 자산 배분 비중에 도달하기 위해 거래(매수/매도)해야 할 필요 자산 규모입니다.
          </p>

          <div className="rebalance-list">
            {currentAllocations.map((alloc, idx) => {
              const isBuy = alloc.requiredAmount > 0;
              const isNeutral = Math.abs(alloc.requiredAmount) < 1000;
              
              if (isNeutral) {
                return (
                  <div key={idx} className="rebalance-item" style={{ borderLeftColor: 'var(--text-muted)' }}>
                    <div className="rebalance-asset">
                      <span className="rebalance-name">{alloc.category}</span>
                      <span className="rebalance-action">비중 적정 (조정 불필요)</span>
                    </div>
                    <span className="rebalance-value" style={{ color: 'var(--text-muted)' }}>₩0</span>
                  </div>
                );
              }

              return (
                <div key={idx} className={`rebalance-item ${isBuy ? 'buy' : 'sell'}`}>
                  <div className="rebalance-asset">
                    <span className="rebalance-name">{alloc.category}</span>
                    <span className="rebalance-action" style={{ color: isBuy ? 'var(--color-success)' : 'var(--color-danger)' }}>
                      {isBuy ? '➕ 추가 매수 필요' : '➖ 비중 축소 (매도 필요)'}
                    </span>
                  </div>
                  <span className="rebalance-value" style={{ color: isBuy ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {isBuy ? '+' : '-'}₩{Math.abs(alloc.requiredAmount).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Target vs Actual Bar Gauges Card - UNTOUCHED ORIGINAL */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          자산 배분 현황 (실제 비율 vs 목표 비율 - {selectedAccShortName} 기준)
        </h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
          {currentAllocations.map((alloc, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'rgba(255,255,255,0.01)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.95rem' }}>
                <span style={{ fontWeight: 600 }}>{alloc.category}</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  실제 <strong>{alloc.ratio.toFixed(1)}%</strong> / 목표 <strong>{alloc.targetRatio.toFixed(1)}%</strong>
                </span>
              </div>

              {/* Custom Dual Bar Gauge */}
              <div style={{ height: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', position: 'relative', border: '1px solid var(--border-color)', overflow: 'hidden', margin: '0.25rem 0' }}>
                {/* Current Ratio Bar */}
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(alloc.ratio, 100)}%`,
                    background: 'linear-gradient(90deg, #1d4ed8 0%, var(--color-primary) 100%)',
                    borderRadius: '7px',
                    transition: 'width 0.8s ease-out',
                    boxShadow: '0 0 8px rgba(0, 210, 255, 0.3)',
                  }}
                ></div>
                
                {/* Target Marker */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${Math.min(alloc.targetRatio, 100)}%`,
                    width: '3px',
                    background: 'var(--color-secondary)',
                    boxShadow: '0 0 6px #9d4edd',
                    zIndex: 10,
                  }}
                  title={`목표 비중: ${alloc.targetRatio}%`}
                ></div>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <span>평가액: ₩{alloc.amount.toLocaleString()}</span>
                <span>목표액: ₩{alloc.targetAmount.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 🌟 NEW DEDICATED SECTION: 당해 년도 누적 입금액 기준 180/660 포트폴리오 차트 & 향후 추가 입금 분배 가이드 */}
      {/* ========================================================================= */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem', borderTop: '2px dashed rgba(255,255,255,0.1)', paddingTop: '2rem' }}>
        
        {/* Header for New Section */}
        <div>
          <h2 style={{ fontSize: '1.6rem', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            📅 당해 년도 누적 입금액 기준 계좌별 포트폴리오 & 향후 추가 입금 분배 가이드
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            당해 년도({ytdYear}년) 누적 입금액 현황 및 180 / 660 계좌별 투자 비중 비교, 향후 신규 입금액 추가 분배 가이드
          </p>
        </div>

        {/* 5-1. YTD Cumulative Deposit & Tax Limits Cards */}
        {ytdDeposits && (
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', borderLeft: '4px solid var(--color-primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  🗓️ {ytdDeposits.year}년 당해 년도 계좌별 누적 입금액 현황
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.2rem' }}>
                  당해 년도 입금액 기준 연간 납입 기준(연금저축 180+660 합산 600만원 / IRP 300만원 / 총 900만원) 달성률 및 잔여 한도 금액
                </p>
              </div>
              <span className="badge badge-purple" style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}>
                {ytdDeposits.year}년 합계 누적 입금: ₩{ytdDeposits.total.ytdAmount.toLocaleString()}원
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
              {[
                { data: ytdDeposits.account180, badgeClass: 'badge-blue', title: '180 개인연금저축' },
                { data: ytdDeposits.account660, badgeClass: 'badge-purple', title: '660 개인연금저축' },
                { data: ytdDeposits.accountIrp, badgeClass: 'badge-green', title: '828 개인IRP' },
                { data: ytdDeposits.total, badgeClass: 'badge-yellow', title: `${ytdDeposits.year}년 전체 누적 입금` },
              ].map((item, idx) => (
                <div key={idx} style={{ background: 'rgba(255,255,255,0.015)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>{item.title}</span>
                    <span className={`badge ${item.badgeClass}`} style={{ fontSize: '0.75rem' }}>
                      {item.data.progressPct.toFixed(1)}% 달성
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>당해 년도 누적 입금액</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.1rem' }}>
                      ₩{item.data.ytdAmount.toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(100, item.data.progressPct)}%`,
                          background: item.title.includes('180') ? '#2563eb' : item.title.includes('660') ? '#8b5cf6' : item.title.includes('IRP') ? '#10b981' : '#eab308',
                          borderRadius: '4px',
                          transition: 'width 0.8s ease-out'
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      <span>연간 기준: ₩{item.data.taxLimit.toLocaleString()}</span>
                      <span>잔여 한도: <strong style={{ color: 'var(--color-primary)' }}>₩{item.data.remainingTaxLimit.toLocaleString()}</strong></span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5-2. 180 vs 660 Side-by-Side Account Current Year Portfolio Ratio Comparison Charts */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)' }}>📊 180 개인연금 vs 660 개인연금 당해년도({ytdYear}년) 입금액 포트폴리오 비율 비교</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.2rem' }}>
              {ytdYear}년 당해년도 누적 입금액 기준(180 계좌 ₩{ytdTotal180.toLocaleString()} / 660 계좌 ₩{ytdTotal660.toLocaleString()}) 자산군(주식, 채권, 금, 현금) 구성비 시각화
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {/* 180 Account Donut Box (Current Year) */}
            <div style={{ background: 'rgba(255,255,255,0.015)', padding: '1.25rem', borderRadius: '16px', border: '1px solid #2563eb', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#60a5fa' }}>🔷 180 계좌 {ytdYear}년 입금 포트폴리오</h4>
                <span className="badge badge-blue">당해년도 입금액 ₩{ytdTotal180.toLocaleString()}</span>
              </div>
              <DonutChart
                title="180 계좌 당해년도 입금액 비중"
                totalLabel={`${ytdYear}년 입금액`}
                totalValue={ytdTotal180 >= 10000 ? `₩${(ytdTotal180 / 10000).toFixed(1)}만` : `₩${ytdTotal180.toLocaleString()}`}
                segments={ytdSegments180}
              />
            </div>

            {/* 660 Account Donut Box (Current Year) */}
            <div style={{ background: 'rgba(255,255,255,0.015)', padding: '1.25rem', borderRadius: '16px', border: '1px solid #8b5cf6', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#c084fc' }}>🔮 660 계좌 {ytdYear}년 입금 포트폴리오</h4>
                <span className="badge badge-purple">당해년도 입금액 ₩{ytdTotal660.toLocaleString()}</span>
              </div>
              <DonutChart
                title="660 계좌 당해년도 입금액 비중"
                totalLabel={`${ytdYear}년 입금액`}
                totalValue={ytdTotal660 >= 10000 ? `₩${(ytdTotal660 / 10000).toFixed(1)}만` : `₩${ytdTotal660.toLocaleString()}`}
                segments={ytdSegments660}
              />
            </div>
          </div>

          {/* Side-by-Side Category Ratio Bar Comparison */}
          <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.25rem', borderRadius: '14px', border: '1px solid var(--border-color)' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>⚖️ 180 계좌 vs 660 계좌 당해년도({ytdYear}년) 자산군별 비중 상세 비교</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {['주식', '채권', '금(Gold)', '현금성 자산'].map((cat, idx) => {
                const item180 = ytdAlloc180.find(a => a.category === cat) || { ratio: 0, amount: 0 };
                const item660 = ytdAlloc660.find(a => a.category === cat) || { ratio: 0, amount: 0 };
                let color = '#10b981';
                if (cat === '주식') color = '#2563eb';
                else if (cat === '채권') color = '#8b5cf6';
                else if (cat === '금(Gold)') color = '#eab308';

                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 600 }}>
                      <span style={{ color }}>{cat}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        180 당해년도: <strong style={{ color: '#60a5fa' }}>{item180.ratio.toFixed(1)}%</strong> (₩{Math.round(item180.amount).toLocaleString()})
                        &nbsp;|&nbsp;
                        660 당해년도: <strong style={{ color: '#c084fc' }}>{item660.ratio.toFixed(1)}%</strong> (₩{Math.round(item660.amount).toLocaleString()})
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                      <div style={{ height: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${Math.min(100, item180.ratio)}%`, backgroundColor: '#3b82f6', borderRadius: '4px' }} />
                      </div>
                      <div style={{ height: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${Math.min(100, item660.ratio)}%`, backgroundColor: '#8b5cf6', borderRadius: '4px' }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 5-3. Standalone Future Deposit Allocation Calculator Widget */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', borderLeft: '4px solid var(--color-success)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h3 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                💡 당해년도 향후 추가 입금액 자산군별 추천 분배 시뮬레이터
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.2rem' }}>
                향후 추가 입금 시 목표 자산 비중(주식 {targetRatios?.stock || 60}%, 채권 {targetRatios?.bond || 20}%, 금 {targetRatios?.gold || 10}%, 현금 {targetRatios?.cash || 10}%)을 맞추기 위한 당해년도 자산군별 추천 매수 금액 및 분배 비중
              </p>
            </div>

            {/* Target Account Selector */}
            <div className="chart-tabs">
              {(['전체', '180개인연금저축', '660개인연금저축', '828개인IRP'] as const).map((acc) => (
                <button
                  key={acc}
                  className={`chart-tab ${futureDepositAcc === acc ? 'active' : ''}`}
                  onClick={() => setFutureDepositAcc(acc)}
                >
                  {acc === '전체' ? '전체 계좌' : acc.replace('개인연금저축', '').replace('개인', '')}
                </button>
              ))}
            </div>
          </div>

          {/* Input & Presets */}
          <div style={{ background: 'rgba(255,255,255,0.015)', padding: '1.25rem', borderRadius: '14px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <label style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                💵 추가 입금 예정 금액 설정 ({futureDepositAcc === '전체' ? '전체 계좌' : futureDepositAcc.replace('개인연금저축', '').replace('개인', '')} 기준):
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--color-primary)' }}>₩</span>
                <input
                  type="number"
                  step="50000"
                  value={futureDepositInput}
                  onChange={(e) => setFutureDepositInput(Math.max(0, Number(e.target.value) || 0))}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--color-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '1.2rem',
                    fontWeight: 'bold',
                    padding: '0.4rem 0.8rem',
                    borderRadius: '8px',
                    width: '200px',
                    textAlign: 'right'
                  }}
                />
                <span style={{ fontWeight: 600 }}>원</span>
              </div>
            </div>

            <input
              type="range"
              min="0"
              max="10000000"
              step="100000"
              value={futureDepositInput}
              onChange={(e) => setFutureDepositInput(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
            />

            {/* Quick Presets */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>빠른 금액 선택:</span>
              {[
                { label: '+50만원', value: 500000 },
                { label: '+100만원', value: 1000000 },
                { label: '+300만원', value: 3000000 },
                { label: '+600만원 (연간 한도)', value: 6000000 },
                ...(ytdDeposits ? [
                  { label: `180 잔여 한도(₩${ytdDeposits.account180.remainingTaxLimit.toLocaleString()})`, value: ytdDeposits.account180.remainingTaxLimit },
                  { label: `660 잔여 한도(₩${ytdDeposits.account660.remainingTaxLimit.toLocaleString()})`, value: ytdDeposits.account660.remainingTaxLimit },
                  { label: `IRP 잔여 한도(₩${ytdDeposits.accountIrp.remainingTaxLimit.toLocaleString()})`, value: ytdDeposits.accountIrp.remainingTaxLimit },
                ] : []),
              ].map((btn, idx) => (
                <button
                  key={idx}
                  className="btn btn-secondary"
                  style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem', borderRadius: '6px' }}
                  onClick={() => setFutureDepositInput(btn.value)}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Calculation Visual Results */}
          <div className="dashboard-grid">
            {/* Donut Chart */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <DonutChart
                title={`추가 입금액(₩${(futureDepositInput/10000).toLocaleString()}만) 내 자산별 분배 비중`}
                totalLabel="추가 입금액"
                totalValue={futureDepositInput >= 10000 ? `₩${Math.round(futureDepositInput / 10000).toLocaleString()}만` : `₩${futureDepositInput.toLocaleString()}`}
                segments={futureDepositAllocResults.map(r => ({
                  name: r.category,
                  value: r.allocAmount,
                  percentage: r.allocPct,
                  color: r.color,
                }))}
              />
            </div>

            {/* Recommended Allocation Cards & Table */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h4 style={{ fontSize: '1rem', fontWeight: 600 }}>🎯 당해년도 자산군별 추천 매수(분배) 명세</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {futureDepositAllocResults.map((res, idx) => (
                  <div key={idx} style={{ background: 'rgba(255,255,255,0.015)', padding: '0.9rem', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: res.color }}></span>
                        <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{res.category}</span>
                      </div>
                      <div style={{ fontSize: '0.85rem' }}>
                        추가 분배: <strong style={{ color: res.allocAmount > 0 ? 'var(--color-success)' : 'var(--text-muted)' }}>+₩{res.allocAmount.toLocaleString()}원</strong>
                        <span className="badge badge-green" style={{ marginLeft: '0.5rem', fontSize: '0.75rem' }}>
                          {res.allocPct.toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <span>당해년도 현재 비중: <strong>{res.currentRatio.toFixed(1)}%</strong> (₩{Math.round(res.currentAmount).toLocaleString()})</span>
                      <span>입금 후 예상 비중: <strong style={{ color: 'var(--color-primary)' }}>{res.projectedRatio.toFixed(1)}%</strong> (목표: {res.targetRatio}%)</span>
                    </div>
                    
                    <div style={{ height: '6px', background: 'rgba(255,255,255,0.03)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(100, res.projectedRatio)}%`,
                          backgroundColor: res.color,
                          borderRadius: '3px',
                          transition: 'width 0.5s ease-out'
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* 6. Monthly Distributions & Dividends Section - UNTOUCHED ORIGINAL */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem' }}>💵 월별 분배금 및 배당금 현황</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.2rem' }}>
              거래내역에서 추출된 ETF 분배금 및 배당금 입금 통계
            </p>
          </div>
          <span className="badge badge-green" style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}>
            누적 수령액: ₩{totalDividends.toLocaleString()}
          </span>
        </div>

        <div className="dashboard-grid">
          {/* Left Column: Bar Chart */}
          <div>
            <DividendBarChart summary={dividends.summary} />
          </div>

          {/* Right Column: Detailed Dividends Log */}
          <div>
            <h3 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontWeight: 600 }}>
              최근 분배금 입금 내역
            </h3>
            <div className="scroll-panel">
              <table className="premium-table" style={{ fontSize: '0.85rem' }}>
                <thead>
                  <tr>
                    <th>날짜</th>
                    <th>계좌</th>
                    <th>종목명</th>
                    <th style={{ textAlign: 'right' }}>금액</th>
                  </tr>
                </thead>
                <tbody>
                  {dividends.details.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                        기록된 입금 내역이 없습니다.
                      </td>
                    </tr>
                  ) : (
                    dividends.details.map((div, idx) => (
                      <tr key={idx}>
                        <td style={{ color: 'var(--text-secondary)' }}>{div.date}</td>
                        <td>
                          <span className={`badge ${
                            div.account.includes('180') ? 'badge-blue' : div.account.includes('660') ? 'badge-purple' : 'badge-green'
                          }`} style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem' }}>
                            {div.account.replace('개인연금저축', '').replace('개인', '')}
                          </span>
                        </td>
                        <td style={{ fontWeight: 500, maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={div.name}>
                          {div.name}
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--color-success)' }}>
                          +₩{div.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 7. Complete Holdings Table - UNTOUCHED ORIGINAL */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h2 style={{ fontSize: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
          📑 포트폴리오 보유 종목 전체 명세
        </h2>
        
        <div className="table-container">
          <table className="premium-table">
            <thead>
              <tr>
                <th>계좌 구분</th>
                <th>종목코드</th>
                <th>보유 종목명</th>
                <th>자산 분류</th>
                <th style={{ textAlign: 'right' }}>수량</th>
                <th style={{ textAlign: 'right' }}>평균단가</th>
                <th style={{ textAlign: 'right' }}>현재가 (실시간)</th>
                <th style={{ textAlign: 'right' }}>매입 금액</th>
                <th style={{ textAlign: 'right' }}>평가 금액</th>
                <th style={{ textAlign: 'right' }}>평가 손익</th>
                <th style={{ textAlign: 'right' }}>수익률</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset, idx) => (
                <tr key={idx}>
                  <td>
                    <span className={`badge ${
                      asset.account.includes('180') ? 'badge-blue' : asset.account.includes('660') ? 'badge-purple' : 'badge-green'
                    }`} style={{ fontSize: '0.75rem' }}>
                      {asset.account}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontFamily: 'monospace' }}>{asset.symbol || '-'}</td>
                  <td style={{ fontWeight: 600 }}>{asset.name}</td>
                  <td>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {asset.category || '-'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>{asset.quantity.toLocaleString()}</td>
                  <td style={{ textAlign: 'right' }}>{asset.avgPrice > 0 ? (asset.avgPrice > 1000 ? `₩${asset.avgPrice.toLocaleString()}` : asset.avgPrice.toLocaleString()) : '-'}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--color-primary)' }}>{asset.currentPrice > 0 ? (asset.currentPrice > 1000 ? `₩${asset.currentPrice.toLocaleString()}` : asset.currentPrice.toLocaleString()) : '-'}</td>
                  <td style={{ textAlign: 'right' }}>₩{asset.purchaseAmount.toLocaleString()}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>₩{asset.evalAmount.toLocaleString()}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600, color: asset.profitLoss >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {asset.profitLoss >= 0 ? '+' : ''}₩{asset.profitLoss.toLocaleString()}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: asset.yieldPct >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {asset.yieldPct >= 0 ? '+' : ''}{asset.yieldPct.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
