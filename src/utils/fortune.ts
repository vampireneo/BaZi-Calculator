/**
 * 流年、流月、流日吉凶計算
 *
 * 計分規則（喜忌五行＋合沖）：
 * - 干支五行屬喜神 +1，屬忌神 -1（天干、地支各計一次）
 * - 地支與日支六合 +1，與日支相沖 -1
 * - 天干與日干五合 +1，與日干相沖 -1
 * - 總分 ≥ 2 為吉，≤ -2 為凶，其餘為平
 */
import { SolarTerm, SolarDay, HeavenStem, EarthBranch } from 'tyme4ts';
import type { BaZiResult } from './baziHelper';
import { convertToTraditional } from './chineseConverter';
import {
  calculateDayMasterStrength,
  calculateFavorableElements,
  calculateTenGod,
  getDayMasterInfo,
  getEarthlyBranchElement,
  getHeavenlyStemElement,
  type FiveElement,
  type TenGod,
} from './fiveElements';

export type FortuneLevel = '吉' | '平' | '凶';

export interface FortuneFactor {
  label: string; // 例如「丙火為喜神」
  delta: number; // +1 / -1
}

export interface FortuneRating {
  stem: string;
  branch: string;
  score: number;
  level: FortuneLevel;
  factors: FortuneFactor[];
  tenGod: TenGod | null; // 流干相對日主的十神
}

/** 排流運所需的命盤資料 */
export interface ChartContext {
  dayStem: string;
  dayBranch: string;
  favorable: FiveElement[];
  unfavorable: FiveElement[];
}

export interface FortuneDay {
  date: string; // YYYY-MM-DD
  month: number;
  day: number;
  weekday: number; // 0 = 星期日
  rating: FortuneRating;
}

export interface FortuneMonth {
  termName: string; // 起始節氣（立春、驚蟄…）
  startDate: string;
  endDate: string;
  rating: FortuneRating;
  days: FortuneDay[];
}

export interface FortuneYear {
  year: number;
  rating: FortuneRating;
  months: FortuneMonth[];
}

// 天干相沖（隔六位且五行相剋）
const STEM_CLASHES: Record<string, string> = {
  甲: '庚',
  庚: '甲',
  乙: '辛',
  辛: '乙',
  丙: '壬',
  壬: '丙',
  丁: '癸',
  癸: '丁',
};

/** 從排盤結果取出流運計算需要的資料 */
export function getChartContext(result: BaZiResult): ChartContext | null {
  const { dayPillar, fiveElements } = result;
  const dayMaster = getDayMasterInfo(dayPillar.heavenlyStem);
  if (!dayMaster) return null;
  const strength = calculateDayMasterStrength(dayMaster.element, fiveElements);
  const { favorable, unfavorable } = calculateFavorableElements(dayMaster.element, strength);
  return {
    dayStem: dayPillar.heavenlyStem,
    dayBranch: dayPillar.earthlyBranch,
    favorable,
    unfavorable,
  };
}

function elementFactor(
  char: string,
  element: FiveElement | null,
  chart: ChartContext,
): FortuneFactor | null {
  if (!element) return null;
  if (chart.favorable.includes(element)) return { label: `${char}${element}為喜神`, delta: 1 };
  if (chart.unfavorable.includes(element)) return { label: `${char}${element}為忌神`, delta: -1 };
  return null;
}

export function scoreToLevel(score: number): FortuneLevel {
  if (score >= 2) return '吉';
  if (score <= -2) return '凶';
  return '平';
}

/** 評一組干支對命主的吉凶 */
export function rateGanZhi(stem: string, branch: string, chart: ChartContext): FortuneRating {
  const factors: FortuneFactor[] = [];
  const push = (f: FortuneFactor | null) => {
    if (f) factors.push(f);
  };

  push(elementFactor(stem, getHeavenlyStemElement(stem), chart));
  push(elementFactor(branch, getEarthlyBranchElement(branch), chart));

  const dayBranch = EarthBranch.fromName(chart.dayBranch);
  if (dayBranch.getCombine().getName() === branch) {
    push({ label: `${branch}與日支${chart.dayBranch}六合`, delta: 1 });
  }
  if (dayBranch.getOpposite().getName() === branch) {
    push({ label: `${branch}沖日支${chart.dayBranch}`, delta: -1 });
  }

  if (HeavenStem.fromName(chart.dayStem).getCombine().getName() === stem) {
    push({ label: `${stem}與日干${chart.dayStem}相合`, delta: 1 });
  }
  if (STEM_CLASHES[chart.dayStem] === stem) {
    push({ label: `${stem}沖日干${chart.dayStem}`, delta: -1 });
  }

  const score = factors.reduce((sum, f) => sum + f.delta, 0);
  return {
    stem,
    branch,
    score,
    level: scoreToLevel(score),
    factors,
    tenGod: calculateTenGod(stem, chart.dayStem),
  };
}

function toIso(d: SolarDay): string {
  const m = String(d.getMonth()).padStart(2, '0');
  const day = String(d.getDay()).padStart(2, '0');
  return `${d.getYear()}-${m}-${day}`;
}

/**
 * 排一整年流運：由該年立春起，按十二個「節」分月（寅月至丑月）
 * @param year 預測年份（以立春為界）
 */
export function buildFortuneYear(year: number, chart: ChartContext): FortuneYear {
  const lichun = SolarTerm.fromName(year, '立春');
  const yearCycle = lichun.getSolarDay().getSixtyCycleDay().getYear();

  const months: FortuneMonth[] = [];
  for (let i = 0; i < 12; i++) {
    const term = lichun.next(i * 2);
    const start = term.getSolarDay();
    const end = term.next(2).getSolarDay().next(-1);
    const monthCycle = start.getSixtyCycleDay().getMonth();

    const days: FortuneDay[] = [];
    for (let d = start; !d.isAfter(end); d = d.next(1)) {
      const dayCycle = d.getSixtyCycleDay().getSixtyCycle();
      days.push({
        date: toIso(d),
        month: d.getMonth(),
        day: d.getDay(),
        weekday: d.getWeek().getIndex(),
        rating: rateGanZhi(
          dayCycle.getHeavenStem().getName(),
          dayCycle.getEarthBranch().getName(),
          chart,
        ),
      });
    }

    months.push({
      termName: convertToTraditional(term.getName()),
      startDate: toIso(start),
      endDate: toIso(end),
      rating: rateGanZhi(
        monthCycle.getHeavenStem().getName(),
        monthCycle.getEarthBranch().getName(),
        chart,
      ),
      days,
    });
  }

  return {
    year,
    rating: rateGanZhi(
      yearCycle.getHeavenStem().getName(),
      yearCycle.getEarthBranch().getName(),
      chart,
    ),
    months,
  };
}

// 十神主題，用於逐日提示
const TEN_GOD_THEMES: Record<TenGod, string> = {
  比肩: '朋輩、合作、自主',
  劫財: '競爭、人情開支',
  食神: '享受、創作、口福',
  傷官: '表達、才華、口舌',
  偏財: '意外之財、社交',
  正財: '正當收入、務實理財',
  七殺: '壓力、挑戰、魄力',
  正官: '規範、事業、名聲',
  偏印: '靈感、研究、獨處',
  正印: '貴人、學習、休養',
};

const LEVEL_ADVICE: Record<FortuneLevel, string> = {
  吉: '宜：主動爭取、處理重要事務、約見關鍵人物。',
  平: '宜：按部就班，處理日常事務。',
  凶: '忌：衝動決定、大額開支、與人爭執；宜低調保守。',
};

/** 產生逐日提示文字 */
export function getDayTip(rating: FortuneRating): { theme: string | null; advice: string } {
  return {
    theme: rating.tenGod ? `${rating.tenGod}日：${TEN_GOD_THEMES[rating.tenGod]}` : null,
    advice: LEVEL_ADVICE[rating.level],
  };
}
