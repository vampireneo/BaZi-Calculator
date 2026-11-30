import React, { useMemo, useState } from 'react';
import type { BaZiResult } from '../utils/baziHelper';
import {
  buildFortuneYear,
  getChartContext,
  getDayTip,
  type FortuneDay,
  type FortuneLevel,
  type FortuneRating,
} from '../utils/fortune';

type DisplayMode = 'key' | 'full';

const LEVEL_STYLES: Record<FortuneLevel, { badge: string; cell: string }> = {
  吉: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    cell: 'bg-emerald-50 border-emerald-300',
  },
  平: { badge: 'bg-gray-100 text-gray-600 border-gray-300', cell: 'bg-white border-gray-200' },
  凶: { badge: 'bg-red-100 text-red-800 border-red-300', cell: 'bg-red-50 border-red-300' },
};

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const BRANCH_MONTH_NAMES = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];

const LevelBadge: React.FC<{ level: FortuneLevel; size?: 'sm' | 'lg' }> = ({
  level,
  size = 'sm',
}) => (
  <span
    className={`inline-block border rounded-sm font-bold ${LEVEL_STYLES[level].badge} ${
      size === 'lg' ? 'text-2xl px-3 py-1' : 'text-xs px-1.5'
    }`}
  >
    {level}
  </span>
);

const FactorList: React.FC<{ rating: FortuneRating }> = ({ rating }) => (
  <ul className="text-sm text-gray-600 space-y-0.5">
    {rating.factors.length === 0 && <li>五行無明顯喜忌</li>}
    {rating.factors.map((f) => (
      <li key={f.label}>
        <span className={f.delta > 0 ? 'text-emerald-700' : 'text-red-700'}>
          {f.delta > 0 ? '＋' : '－'}
        </span>{' '}
        {f.label}
      </li>
    ))}
  </ul>
);

function currentYear(): number {
  return new Date().getFullYear();
}

function localIsoDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const FortuneCalendar: React.FC<{ result: BaZiResult }> = ({ result }) => {
  const [year, setYear] = useState<number>(currentYear());
  const [mode, setMode] = useState<DisplayMode>('key');
  const [monthIndex, setMonthIndex] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<FortuneDay | null>(null);

  const chart = useMemo(() => getChartContext(result), [result]);
  const fortune = useMemo(() => (chart ? buildFortuneYear(year, chart) : null), [chart, year]);

  // 預設選中今日所屬流月
  const today = localIsoDate();
  const defaultMonth = fortune
    ? Math.max(
        0,
        fortune.months.findIndex((m) => m.startDate <= today && today <= m.endDate),
      )
    : 0;
  const activeMonthIndex = monthIndex ?? defaultMonth;

  if (!chart || !fortune) return null;

  const activeMonth = fortune.months[activeMonthIndex];
  const leadingBlanks = activeMonth.days[0].weekday;
  const yearOptions = Array.from({ length: 16 }, (_, i) => currentYear() - 5 + i);

  const changeYear = (y: number) => {
    setYear(y);
    setMonthIndex(null);
    setSelectedDay(null);
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-8 border border-gray-200">
      <h2 className="text-2xl font-bold text-center mb-2 text-ink-black">
        流年流月吉凶 Annual Forecast
      </h2>
      <p className="text-center text-sm text-gray-500 mb-6">
        影響力：流年 ＞ 流月 ＞ 流日。月份以節氣劃分，由立春起至翌年小寒止。
      </p>

      {/* 控制列 */}
      <div className="flex flex-wrap justify-center items-center gap-4 mb-6">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          預測年份
          <select
            value={year}
            onChange={(e) => changeYear(parseInt(e.target.value))}
            className="border border-gray-300 rounded-sm px-2 py-1"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <div className="flex rounded-sm border border-gray-300 overflow-hidden text-sm">
          {(
            [
              ['key', '重點（只顯吉凶）'],
              ['full', '完整（顯示全部）'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={`px-3 py-1 ${mode === value ? 'bg-ink-black text-white' : 'bg-white text-gray-700'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 流年 */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-8 p-4 rounded-lg bg-gray-50 border border-gray-200">
        <div className="text-center">
          <div className="text-sm text-gray-500">{year} 流年</div>
          <div className="text-4xl font-bold text-ink-black">
            {fortune.rating.stem}
            {fortune.rating.branch}
          </div>
          <div className="text-xs text-gray-500">{fortune.rating.tenGod}</div>
        </div>
        <LevelBadge level={fortune.rating.level} size="lg" />
        <FactorList rating={fortune.rating} />
      </div>

      {/* 流月 */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 mb-6">
        {fortune.months.map((m, i) => {
          const showLevel = mode === 'full' || m.rating.level !== '平';
          return (
            <button
              key={m.startDate}
              type="button"
              onClick={() => {
                setMonthIndex(i);
                setSelectedDay(null);
              }}
              className={`border-2 rounded-lg p-2 text-center transition ${LEVEL_STYLES[m.rating.level].cell} ${
                i === activeMonthIndex ? 'ring-2 ring-ink-black' : ''
              }`}
            >
              <div className="text-xs text-gray-500">
                {BRANCH_MONTH_NAMES[i]}月 · {m.termName}
              </div>
              <div className="text-lg font-bold text-ink-black">
                {m.rating.stem}
                {m.rating.branch}
              </div>
              <div className="text-xs text-gray-500">
                {m.startDate.slice(5).replace('-', '/')} 起
              </div>
              <div className="h-5 mt-1">{showLevel && <LevelBadge level={m.rating.level} />}</div>
            </button>
          );
        })}
      </div>

      {mode === 'full' && (
        <div className="mb-6 text-center">
          <FactorList rating={activeMonth.rating} />
        </div>
      )}

      {/* 流日 */}
      <h3 className="text-lg font-bold text-center mb-3 text-ink-black">
        {BRANCH_MONTH_NAMES[activeMonthIndex]}月（{activeMonth.startDate} 至 {activeMonth.endDate}
        ）逐日吉凶
      </h3>
      <div className="grid grid-cols-7 gap-1 mb-4 text-center">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-xs font-bold text-gray-500 py-1">
            {w}
          </div>
        ))}
        {Array.from({ length: leadingBlanks }, (_, i) => (
          <div key={`blank-${i}`} />
        ))}
        {activeMonth.days.map((d) => {
          const showLevel = mode === 'full' || d.rating.level !== '平';
          const isSelected = selectedDay?.date === d.date;
          return (
            <button
              key={d.date}
              type="button"
              onClick={() => setSelectedDay(isSelected ? null : d)}
              className={`border rounded-sm p-1 min-h-14 flex flex-col items-center justify-start ${
                showLevel ? LEVEL_STYLES[d.rating.level].cell : 'bg-white border-gray-200'
              } ${isSelected ? 'ring-2 ring-ink-black' : ''} ${d.date === today ? 'font-bold underline' : ''}`}
            >
              <span className="text-xs text-gray-700">
                {d.day === 1 || d === activeMonth.days[0] ? `${d.month}/${d.day}` : d.day}
              </span>
              {mode === 'full' && (
                <span className="text-xs text-gray-500">
                  {d.rating.stem}
                  {d.rating.branch}
                </span>
              )}
              {showLevel && <LevelBadge level={d.rating.level} />}
            </button>
          );
        })}
      </div>

      {/* 逐日提示 */}
      {selectedDay && <DayTipPanel day={selectedDay} onClose={() => setSelectedDay(null)} />}

      <p className="text-xs text-center text-gray-400 mt-6">
        計法：干支五行屬喜神 +1、忌神 -1；與日柱六合／五合 +1、相沖 -1；總分 ≥2 為吉，≤-2
        為凶。僅供參考。
      </p>
    </div>
  );
};

const DayTipPanel: React.FC<{ day: FortuneDay; onClose: () => void }> = ({ day, onClose }) => {
  const tip = getDayTip(day.rating);
  return (
    <div className={`border-2 rounded-lg p-4 ${LEVEL_STYLES[day.rating.level].cell}`}>
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-3">
          <span className="text-lg font-bold text-ink-black">
            {day.date}（星期{WEEKDAYS[day.weekday]}）{day.rating.stem}
            {day.rating.branch}日
          </span>
          <LevelBadge level={day.rating.level} />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-gray-500 hover:text-gray-800"
        >
          關閉
        </button>
      </div>
      {tip.theme && <p className="text-sm text-gray-700 mb-1">{tip.theme}</p>}
      <p className="text-sm text-gray-700 mb-2">{tip.advice}</p>
      <FactorList rating={day.rating} />
    </div>
  );
};
