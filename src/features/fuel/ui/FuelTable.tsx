import type { FuelSummary } from '../utils/fuel-summary';
import { formatFuelDelta, formatFuelDeltaDate, formatFuelPrice } from '../utils/fuel-format';

interface FuelTableProps {
  summary: FuelSummary;
  /** Дата последнего изменения цен по каждой сети — нижний ряд «Изменение» */
  changeDates: Record<string, string>;
}

const cellValue = (cell: NonNullable<FuelSummary['rows'][number]['cells'][number]>) => (
  <span className="fuel-cell">
    <span className="fuel-cell-price">
      {formatFuelPrice(cell.price)}
      {cell.delta != null && (
        <sup
          className={`fuel-cell-delta ${
            cell.delta > 0 ? 'fuel-cell-delta--up' : 'fuel-cell-delta--down'
          }`}
        >
          {formatFuelDelta(cell.delta)}
        </sup>
      )}
    </span>
  </span>
);

/** Сводная таблица «вид топлива × сеть», как в сообщении бота: sup-дельта и ряд «Изменение» */
export const FuelTable = ({ summary, changeDates }: FuelTableProps) => (
  <div className="fuel-table-scroll" role="region" aria-label="Цены на топливо" tabIndex={0}>
    <table className="fuel-table">
      <thead>
        <tr>
          <th scope="col">Топливо</th>
          {summary.columns.map((column) => (
            <th key={column.key} scope="col">
              {column.title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {summary.rows.map((row) => (
          <tr key={row.key}>
            <td>{row.label}</td>
            {row.cells.map((cell, index) => (
              <td key={summary.columns[index].key}>{cell ? cellValue(cell) : '—'}</td>
            ))}
          </tr>
        ))}
        <tr>
          <td>Изменение</td>
          {summary.columns.map((column) => (
            <td key={column.key}>
              {changeDates[column.key] ? (
                <span className="fuel-change-date">
                  {formatFuelDeltaDate(changeDates[column.key])}
                </span>
              ) : (
                '—'
              )}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  </div>
);
