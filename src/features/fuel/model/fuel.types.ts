export type FuelAvailability = 'available' | 'low';

/** Последнее изменение цены топлива: на сколько и когда замечено парсером */
export interface FuelLastDelta {
  delta: number;
  at: string;
}

export interface FuelPriceRow {
  fuelKey: string;
  label: string;
  price: number;
  stationNumber: string | null;
  availability: FuelAvailability | null;
  discountPrice: number | null;
  lastDelta: FuelLastDelta | null;
}

export interface FuelNetworkPrices {
  network: string;
  name: string;
  fuels: FuelPriceRow[];
}

export type FuelChangeKind = 'price_changed' | 'appeared' | 'disappeared' | 'availability_changed';

export interface FuelChange {
  network: string;
  fuelKey: string;
  label: string;
  kind: FuelChangeKind;
  oldPrice: number | null;
  newPrice: number | null;
  delta: number | null;
}

export interface FuelPrices {
  fetchedAt: string;
  lastChangedAt: string | null;
  failedNetworks: string[];
  changes: FuelChange[];
  networks: FuelNetworkPrices[];
  /** Дата последнего изменения цен по каждой сети (ISO) — строка «Изменение» в сообщениях бота */
  changeDates: Record<string, string>;
}

export type FuelDisplayMode = 'table' | 'image';

export interface FuelSettings {
  enabled: boolean;
  pricesDisplayMode: FuelDisplayMode;
  changesDisplayMode: FuelDisplayMode;
}

export type UpdateFuelSettings = Partial<FuelSettings>;

export const FUEL_DISPLAY_MODE_OPTIONS: Array<{ label: string; value: FuelDisplayMode }> = [
  { label: 'Таблица', value: 'table' },
  { label: 'Карточка', value: 'image' },
];
