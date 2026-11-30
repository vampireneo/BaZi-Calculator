import { describe, it, expect } from 'vite-plus/test';
import {
  buildFortuneYear,
  getDayTip,
  rateGanZhi,
  scoreToLevel,
  type ChartContext,
} from './fortune';

// 甲子日主，喜水木，忌火土金（假設日主偏弱）
const chart: ChartContext = {
  dayStem: '甲',
  dayBranch: '子',
  favorable: ['水', '木'],
  unfavorable: ['火', '土', '金'],
};

describe('scoreToLevel', () => {
  it('≥2 為吉，≤-2 為凶，其餘為平', () => {
    expect(scoreToLevel(3)).toBe('吉');
    expect(scoreToLevel(2)).toBe('吉');
    expect(scoreToLevel(1)).toBe('平');
    expect(scoreToLevel(0)).toBe('平');
    expect(scoreToLevel(-1)).toBe('平');
    expect(scoreToLevel(-2)).toBe('凶');
  });
});

describe('rateGanZhi', () => {
  it('干支皆屬喜神為吉', () => {
    const r = rateGanZhi('壬', '寅', chart);
    expect(r.score).toBe(2);
    expect(r.level).toBe('吉');
    expect(r.tenGod).toBe('偏印');
  });

  it('干支皆屬忌神為凶', () => {
    const r = rateGanZhi('丙', '戌', chart);
    expect(r.score).toBe(-2);
    expect(r.level).toBe('凶');
  });

  it('地支與日支六合加分', () => {
    // 丑與子六合；乙木喜 +1、丑土忌 -1、六合 +1
    const r = rateGanZhi('乙', '丑', chart);
    expect(r.factors.map((f) => f.label)).toContain('丑與日支子六合');
    expect(r.score).toBe(1);
  });

  it('地支沖日支減分', () => {
    // 午沖子；丙火忌 -1、午火忌 -1、沖 -1
    const r = rateGanZhi('丙', '午', chart);
    expect(r.factors.map((f) => f.label)).toContain('午沖日支子');
    expect(r.score).toBe(-3);
    expect(r.level).toBe('凶');
  });

  it('天干與日干五合加分、相沖減分', () => {
    expect(rateGanZhi('己', '亥', chart).factors.map((f) => f.label)).toContain('己與日干甲相合');
    expect(rateGanZhi('庚', '寅', chart).factors.map((f) => f.label)).toContain('庚沖日干甲');
  });
});

describe('buildFortuneYear', () => {
  const fy = buildFortuneYear(2027, chart);

  it('流年干支以立春為界', () => {
    expect(fy.rating.stem + fy.rating.branch).toBe('丁未');
  });

  it('十二個流月由寅月排到丑月', () => {
    expect(fy.months).toHaveLength(12);
    expect(fy.months[0].termName).toBe('立春');
    expect(fy.months[0].rating.stem + fy.months[0].rating.branch).toBe('壬寅');
    expect(fy.months[1].termName).toBe('驚蟄');
    expect(fy.months[4].termName).toBe('芒種');
    expect(fy.months[11].rating.branch).toBe('丑');
  });

  it('流月日子首尾相接，無重疊無遺漏', () => {
    expect(fy.months[0].startDate).toBe('2027-02-04');
    expect(fy.months[0].endDate).toBe('2027-03-05');
    expect(fy.months[1].startDate).toBe('2027-03-06');
    expect(fy.months[0].days).toHaveLength(30);
    const total = fy.months.reduce((n, m) => n + m.days.length, 0);
    expect(total).toBe(365); // 2027-02-04 至 2028-02-03
  });

  it('逐日干支正確', () => {
    const first = fy.months[0].days[0];
    expect(first.date).toBe('2027-02-04');
    expect(first.rating.stem + first.rating.branch).toBe('甲寅');
    expect(first.weekday).toBe(4); // 星期四
  });
});

describe('getDayTip', () => {
  it('提供十神主題同吉凶建議', () => {
    const tip = getDayTip(rateGanZhi('丙', '午', chart));
    expect(tip.theme).toContain('食神日');
    expect(tip.advice).toContain('忌');
  });
});
