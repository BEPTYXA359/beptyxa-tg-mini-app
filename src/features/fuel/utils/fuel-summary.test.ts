import { describe, expect, it } from 'vitest';
import { buildFuelSummary } from './fuel-summary';
import type { FuelPriceRow, FuelPrices } from '../model/fuel.types';

const resolved = (fuelKey: string, price: number, label = fuelKey): FuelPriceRow => ({
  fuelKey,
  label,
  price,
  stationNumber: '29334',
  availability: 'available',
  discountPrice: null,
  lastDelta: null,
});

const prices: FuelPrices = {
  fetchedAt: '2026-12-19T06:00:00.000Z',
  lastChangedAt: '2026-12-19T06:00:00.000Z',
  failedNetworks: [],
  changes: [
    {
      network: 'lukoil',
      fuelKey: '92_ecto',
      label: 'АИ-92 ЭКТО',
      kind: 'price_changed',
      oldPrice: 69.79,
      newPrice: 70.29,
      delta: 0.5,
    },
  ],
  changeDates: { lukoil: '2026-12-19T06:00:00.000Z' },
  networks: [
    {
      network: 'lukoil',
      name: 'Лукойл',
      fuels: [
        resolved('92_ecto', 70.29, 'АИ-92 ЭКТО'),
        resolved('95_ecto', 76.49, 'АИ-95 ЭКТО'),
        resolved('dt_ecto', 88.68, 'ДТ ЭКТО'),
        resolved('gas', 40.49, 'Газ'),
      ],
    },
    {
      network: 'rosneft',
      name: 'Роснефть',
      fuels: [
        resolved('92', 68.8, 'АИ-92'),
        resolved('95', 74.1, 'АИ-95'),
        resolved('100', 103.4, 'АИ-100'),
        resolved('dt', 87.5, 'ДТ'),
        resolved('gas', 43.2, 'Газ'),
      ],
    },
    {
      network: 'tatneft',
      name: 'Татнефть',
      fuels: [
        resolved('92', 69.35, 'АИ-92'),
        resolved('95', 74.75, 'АИ-95'),
        resolved('98', 104.25, 'АИ-98'),
        resolved('dt', 87.85, 'ДТ'),
      ],
    },
  ],
};

describe('buildFuelSummary', () => {
  const summary = buildFuelSummary(prices);

  it('собирает колонки по сетям, без разделения на марки', () => {
    expect(summary.columns.map((column) => column.title)).toEqual([
      'Лукойл',
      'Роснефть',
      'Татнефть',
    ]);
  });

  it('объединяет одинаковые виды топлива в строки по порядку 92→95→98→100→ДТ→Газ', () => {
    expect(summary.rows.map((row) => row.key)).toEqual(['92', '95', '98', '100', 'dt', 'gas']);
    const row92 = summary.rows.find((row) => row.key === '92')!;
    // у Лукойла в колонке ЭКТО-цена
    expect(row92.cells.map((cell) => cell?.price ?? null)).toEqual([70.29, 68.8, 69.35]);
    // дельта последнего обновления доезжает до своей ячейки
    expect(row92.cells[0]?.delta).toBe(0.5);
    const row98 = summary.rows.find((row) => row.key === '98')!;
    // АИ-98 есть только у Татнефти
    expect(row98.cells.map((cell) => cell?.price ?? null)).toEqual([null, null, 104.25]);
  });
});
