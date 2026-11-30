import React, { useState } from 'react';
import {
  getEarthlyBranchElement,
  getHeavenlyStemElement,
  type FiveElement,
} from '../utils/fiveElements';

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ELEMENTS: FiveElement[] = ['木', '火', '土', '金', '水'];

const ELEMENT_RELATIONS = [
  ['木', '生火', '剋土'],
  ['火', '生土', '剋金'],
  ['土', '生金', '剋水'],
  ['金', '生水', '剋木'],
  ['水', '生木', '剋火'],
];

const TEN_GODS = [
  ['同我（比劫）', '比肩', '劫財', '朋輩、合作、競爭'],
  ['我生（食傷）', '食神', '傷官', '表達、才華、享受'],
  ['我剋（財）', '偏財', '正財', '財富、資源'],
  ['剋我（官殺）', '七殺', '正官', '壓力、規範、事業'],
  ['生我（印）', '偏印', '正印', '貴人、學習、庇蔭'],
];

const STEM_COMBINES = ['甲己合土', '乙庚合金', '丙辛合水', '丁壬合木', '戊癸合火'];
const STEM_CLASHES = ['甲庚沖', '乙辛沖', '丙壬沖', '丁癸沖'];
const BRANCH_COMBINES = ['子丑合土', '寅亥合木', '卯戌合火', '辰酉合金', '巳申合水', '午未合土'];
const BRANCH_CLASHES = ['子午沖', '丑未沖', '寅申沖', '卯酉沖', '辰戌沖', '巳亥沖'];

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mb-6">
    <h3 className="text-lg font-bold text-ink-black mb-2 border-b border-gray-200 pb-1">{title}</h3>
    {children}
  </section>
);

const Table: React.FC<{ head: string[]; rows: string[][] }> = ({ head, rows }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-sm border-collapse">
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} className="border border-gray-200 bg-gray-50 px-2 py-1 text-left">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.join()}>
            {r.map((c, i) => (
              <td key={i} className="border border-gray-200 px-2 py-1">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Pills: React.FC<{ items: string[] }> = ({ items }) => (
  <div className="flex flex-wrap gap-2">
    {items.map((i) => (
      <span key={i} className="border border-gray-300 rounded-sm px-2 py-0.5 text-sm">
        {i}
      </span>
    ))}
  </div>
);

export const BasicsGuide: React.FC = () => {
  const [open, setOpen] = useState(false);

  const elementRows = ELEMENTS.map((el) => [
    el,
    STEMS.filter((s) => getHeavenlyStemElement(s) === el).join('、'),
    BRANCHES.filter((b) => getEarthlyBranchElement(b) === el).join('、'),
  ]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm border border-gray-300 rounded-full px-4 py-1 bg-white hover:bg-gray-50"
      >
        📖 命理基礎說明書
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 text-left"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="命理基礎說明書"
          >
            <h2 className="text-2xl font-bold text-center mb-6 text-ink-black">命理基礎說明書</h2>

            <Section title="五行與天干地支">
              <Table head={['五行', '天干', '地支']} rows={elementRows} />
            </Section>

            <Section title="五行生剋">
              <Table head={['五行', '相生', '相剋']} rows={ELEMENT_RELATIONS} />
            </Section>

            <Section title="十神（以日主為「我」）">
              <p className="text-sm text-gray-600 mb-2">同陰陽為前者，異陰陽為後者。</p>
              <Table head={['關係', '同陰陽', '異陰陽', '主題']} rows={TEN_GODS} />
            </Section>

            <Section title="合（和合，多主吉）">
              <p className="text-sm text-gray-600 mb-1">天干五合</p>
              <Pills items={STEM_COMBINES} />
              <p className="text-sm text-gray-600 mt-3 mb-1">地支六合</p>
              <Pills items={BRANCH_COMBINES} />
            </Section>

            <Section title="沖（衝突、變動、分離）">
              <p className="text-sm text-gray-600 mb-1">天干相沖</p>
              <Pills items={STEM_CLASHES} />
              <p className="text-sm text-gray-600 mt-3 mb-1">地支六沖</p>
              <Pills items={BRANCH_CLASHES} />
            </Section>

            <Section title="本 App 吉凶計法">
              <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1">
                <li>流年、流月、流日的天干與地支，五行屬喜神各 +1，屬忌神各 -1。</li>
                <li>地支與日支六合 +1，相沖 -1；天干與日干五合 +1，相沖 -1。</li>
                <li>總分 ≥ 2 為吉，≤ -2 為凶，其餘為平。</li>
              </ul>
            </Section>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="bg-ink-black text-white rounded-sm px-6 py-2"
              >
                我瞭解了
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
