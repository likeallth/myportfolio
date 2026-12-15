export interface DonutSegmentInput {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

export interface ComputedDonutSlice {
  name: string;
  value: number;
  percentage: number;
  normPct: number;
  color: string;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  isFullCircle: boolean;
  path: string;
  labelX: number;
  labelY: number;
  showLabel: boolean;
}

/**
 * Converts polar coordinates (0 deg = 12 o'clock, increasing clockwise) to SVG Cartesian coordinates.
 */
export function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

/**
 * Generates an SVG path string for a closed annular (donut) slice from startAngle to endAngle (in degrees).
 */
export function describeDonutSlice(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(3)} ${outerStart.y.toFixed(3)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(3)} ${outerEnd.y.toFixed(3)}`,
    `L ${innerEnd.x.toFixed(3)} ${innerEnd.y.toFixed(3)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(3)} ${innerStart.y.toFixed(3)}`,
    'Z',
  ].join(' ');
}

/**
 * Computes normalized donut slices, SVG paths, and centered percentage label coordinates.
 */
export function computeDonutSlices(
  segments: DonutSegmentInput[],
  cx = 80,
  cy = 80,
  outerR = 68,
  innerR = 42
): ComputedDonutSlice[] {
  const validSegments = segments.filter((s) => s.percentage > 0);
  const totalPct = validSegments.reduce((sum, s) => sum + s.percentage, 0);

  if (totalPct <= 0) {
    return [];
  }

  const labelRadius = (outerR + innerR) / 2;
  const slices: ComputedDonutSlice[] = [];
  let currentAngle = 0;

  for (const seg of validSegments) {
    const normPct = (seg.percentage / totalPct) * 100;
    const sweep = (normPct / 100) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    const midAngle = startAngle + sweep / 2;

    if (validSegments.length === 1 || sweep >= 359.9) {
      slices.push({
        name: seg.name,
        value: seg.value,
        percentage: seg.percentage,
        normPct,
        color: seg.color,
        startAngle: 0,
        endAngle: 360,
        midAngle: 0,
        isFullCircle: true,
        path: '',
        labelX: cx,
        labelY: cy - labelRadius,
        showLabel: true,
      });
    } else {
      const labelPos = polarToCartesian(cx, cy, labelRadius, midAngle);
      slices.push({
        name: seg.name,
        value: seg.value,
        percentage: seg.percentage,
        normPct,
        color: seg.color,
        startAngle,
        endAngle,
        midAngle,
        isFullCircle: false,
        path: describeDonutSlice(cx, cy, outerR, innerR, startAngle, endAngle),
        labelX: labelPos.x,
        labelY: labelPos.y,
        showLabel: normPct >= 8,
      });
    }

    currentAngle = endAngle;
  }

  return slices;
}
