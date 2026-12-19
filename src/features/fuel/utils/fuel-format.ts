const MSK = 'Europe/Moscow';

/** 70.29 → «70,29» */
export const formatFuelPrice = (value: number): string => value.toFixed(2).replace('.', ',');

/** +0,50 / −0,25 */
export const formatFuelDelta = (delta: number): string =>
  `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${formatFuelPrice(Math.abs(delta))}`;

/** 19.12 — дата последнего изменения по Москве */
export const formatFuelDeltaDate = (iso: string): string =>
  new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', timeZone: MSK }).format(
    new Date(iso),
  );

/** 19 декабря, 09:00 — по Москве: в ней живёт и расписание парсера */
export const formatFuelUpdated = (iso: string): string =>
  new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: MSK,
  }).format(new Date(iso));
