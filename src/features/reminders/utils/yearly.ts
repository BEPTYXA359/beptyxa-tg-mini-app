import { isRealDateString } from '@/features/subscriptions/utils/nextPayment.ts';

export function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

/** 'YYYY-MM-DD' → месяц и день события; null для невалидной даты */
export function parseYearlyDate(date: string | undefined): { month: number; day: number } | null {
  if (!date || !isRealDateString(date)) return null;
  const [, month, day] = date.split('-').map(Number);
  return { month, day };
}

/** День события в конкретном году: 29 февраля в невисокосный год переносится на 28-е */
export function resolveYearlyDay(month: number, day: number, year: number): number {
  return month === 2 && day === 29 && !isLeapYear(year) ? 28 : day;
}

/** «15 мая» — день и месяц события без года */
export function formatYearlyDateRu(date: string): string {
  const eventDate = parseYearlyDate(date);
  if (!eventDate) return date;
  // високосный год, чтобы 29 февраля тоже форматировалось
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2000, eventDate.month - 1, eventDate.day)));
}
