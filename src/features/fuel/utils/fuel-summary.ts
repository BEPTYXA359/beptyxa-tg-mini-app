import type { FuelPrices } from '../model/fuel.types';

export interface FuelSummaryCell {
  price: number;
  /** Изменение в последнем обновлении; null — цена не менялась */
  delta: number | null;
}

export interface FuelSummaryRow {
  key: string;
  label: string;
  /** Ячейки стоят по индексам колонок; null — сеть не отслеживает этот вид */
  cells: Array<FuelSummaryCell | null>;
}

export interface FuelSummaryColumn {
  key: string;
  title: string;
}

export interface FuelSummary {
  columns: FuelSummaryColumn[];
  rows: FuelSummaryRow[];
}

/** Строки таблицы в порядке видов топлива; неизвестные ключи уходят в конец */
const ROW_ORDER = ['92', '95', '98', '100', 'dt', 'gas'];
const ROW_LABELS: Readonly<Record<string, string>> = {
  '92': 'АИ-92',
  '95': 'АИ-95',
  '98': 'АИ-98',
  '100': 'АИ-100',
  dt: 'ДТ',
  gas: 'Газ',
};

/** 92_ecto → вид «92»: марок в колонках нет, у Лукойла показываем ЭКТО (ЕВРО фильтрует бот) */
const fuelRowKey = (fuelKey: string): string => {
  const separator = fuelKey.lastIndexOf('_');
  return separator === -1 ? fuelKey : fuelKey.slice(0, separator);
};

const fuelChangeKey = (network: string, fuelKey: string): string => `${network}:${fuelKey}`;

/** Таблица «вид топлива × сеть»: одинаковые виды разных сетей встают в одну строку */
export const buildFuelSummary = (prices: FuelPrices): FuelSummary => {
  const latestDeltas = new Map<string, number>();
  for (const change of prices.changes) {
    if (change.kind === 'price_changed' && change.delta != null) {
      latestDeltas.set(fuelChangeKey(change.network, change.fuelKey), change.delta);
    }
  }

  const columns: FuelSummaryColumn[] = [];
  const rows = new Map<string, { order: number; label: string; cells: FuelSummaryRow['cells'] }>();

  for (const network of prices.networks) {
    if (network.fuels.length === 0) continue;
    // одна колонка на сеть
    const columnIndex = columns.length;
    columns.push({ key: network.network, title: network.name });

    for (const fuel of network.fuels) {
      const row = fuelRowKey(fuel.fuelKey);
      const knownIndex = ROW_ORDER.indexOf(row);
      const entry = rows.get(row) ?? {
        order: knownIndex === -1 ? ROW_ORDER.length : knownIndex,
        label: ROW_LABELS[row] ?? fuel.label,
        cells: [],
      };
      entry.cells[columnIndex] = {
        price: fuel.price,
        delta: latestDeltas.get(fuelChangeKey(network.network, fuel.fuelKey)) ?? null,
      };
      rows.set(row, entry);
    }
  }

  return {
    columns,
    // Array.prototype.sort стабилен: неизвестные виды сохраняют порядок появления
    rows: [...rows.entries()]
      .sort((a, b) => a[1].order - b[1].order)
      .map(([key, row]) => ({
        key,
        label: row.label,
        // разреженный массив превращаем в плотный: иначе дыры сдвинут колонки
        cells: columns.map((_, index) => row.cells[index] ?? null),
      })),
  };
};
