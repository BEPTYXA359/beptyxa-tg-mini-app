import { describe, expect, it } from 'vitest';
import { createReminderSchema, type CreateReminderInput } from './reminders.types';

const validInput = (overrides: Partial<CreateReminderInput> = {}): CreateReminderInput => ({
  message: 'Call',
  frequency: 'daily',
  time: '09:00',
  specificDays: undefined,
  timezone: 'Europe/Moscow',
  silent: false,
  ...overrides,
});

describe('createReminderSchema', () => {
  it('rejects specific-days reminders without selected days', () => {
    expect(
      createReminderSchema.safeParse(validInput({ frequency: 'specific_days', specificDays: [] }))
        .success,
    ).toBe(false);
    expect(
      createReminderSchema.safeParse(
        validInput({ frequency: 'specific_days', specificDays: undefined }),
      ).success,
    ).toBe(false);
  });

  it('accepts specific-days reminders with at least one selected day', () => {
    expect(
      createReminderSchema.safeParse(
        validInput({ frequency: 'specific_days', specificDays: [1, 5] }),
      ).success,
    ).toBe(true);
  });

  it('rejects invalid and past one-time reminders', () => {
    expect(
      createReminderSchema.safeParse(validInput({ frequency: 'once', time: 'not-a-date' })).success,
    ).toBe(false);
    expect(
      createReminderSchema.safeParse(
        validInput({ frequency: 'once', time: '2020-01-01T00:00:00.000Z' }),
      ).success,
    ).toBe(false);
  });

  it('rejects invalid recurring clock values', () => {
    expect(createReminderSchema.safeParse(validInput({ time: '24:00' })).success).toBe(false);
    expect(createReminderSchema.safeParse(validInput({ time: '09:60' })).success).toBe(false);
  });

  it('rejects invalid IANA timezones', () => {
    expect(createReminderSchema.safeParse(validInput({ timezone: 'Mars/Olympus' })).success).toBe(
      false,
    );
  });

  it('accepts a future one-time reminder', () => {
    expect(
      createReminderSchema.safeParse(
        validInput({
          frequency: 'once',
          time: new Date(Date.now() + 60_000).toISOString(),
        }),
      ).success,
    ).toBe(true);
  });

  it('requires a real date for yearly reminders', () => {
    expect(createReminderSchema.safeParse(validInput({ frequency: 'yearly' })).success).toBe(false);
    expect(
      createReminderSchema.safeParse(validInput({ frequency: 'yearly', date: '2026-02-30' }))
        .success,
    ).toBe(false);
    expect(
      createReminderSchema.safeParse(
        validInput({ frequency: 'yearly', date: '2028-02-29', remindDaysBefore: [7, 3, 1] }),
      ).success,
    ).toBe(true);
  });

  it('rejects advance notices for non-yearly reminders', () => {
    expect(createReminderSchema.safeParse(validInput({ remindDaysBefore: [1] })).success).toBe(
      false,
    );
  });

  it('requires a name for birthdays and does not require a message', () => {
    const birthday = { frequency: 'yearly', date: '1962-05-15', kind: 'birthday' } as const;

    expect(createReminderSchema.safeParse(validInput({ ...birthday })).success).toBe(false);
    expect(
      createReminderSchema.safeParse(validInput({ ...birthday, personName: '   ' })).success,
    ).toBe(false);
    expect(
      createReminderSchema.safeParse(
        validInput({ ...birthday, personName: 'Мама', message: undefined }),
      ).success,
    ).toBe(true);
  });

  it('rejects birthdays that are not yearly and birth years that are not in the past', () => {
    const year = new Date().getFullYear();

    expect(
      createReminderSchema.safeParse(
        validInput({ frequency: 'daily', kind: 'birthday', personName: 'Мама' }),
      ).success,
    ).toBe(false);
    expect(
      createReminderSchema.safeParse(
        validInput({
          frequency: 'yearly',
          date: `${year}-05-15`,
          kind: 'birthday',
          personName: 'Мама',
          birthYear: year,
        }),
      ).success,
    ).toBe(false);
    expect(
      createReminderSchema.safeParse(
        validInput({
          frequency: 'yearly',
          date: `${year - 1}-05-15`,
          kind: 'birthday',
          personName: 'Мама',
          birthYear: year - 1,
        }),
      ).success,
    ).toBe(true);
  });

  it('keeps requiring a non-blank message for regular reminders', () => {
    expect(createReminderSchema.safeParse(validInput({ message: undefined })).success).toBe(false);
    expect(createReminderSchema.safeParse(validInput({ message: '   ' })).success).toBe(false);
  });
});
