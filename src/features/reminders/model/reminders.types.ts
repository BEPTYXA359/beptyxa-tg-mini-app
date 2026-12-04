import { z } from 'zod';
import { isRealDateString } from '@/features/subscriptions/utils/nextPayment.ts';

export const DAYS_OF_WEEK = [
  { value: 1, label: 'Понедельник' },
  { value: 2, label: 'Вторник' },
  { value: 3, label: 'Среда' },
  { value: 4, label: 'Четверг' },
  { value: 5, label: 'Пятница' },
  { value: 6, label: 'Суббота' },
  { value: 0, label: 'Воскресенье' },
] as const;

export type FrequencyType = 'once' | 'daily' | 'every_other_day' | 'specific_days' | 'yearly';

export type ReminderKind = 'regular' | 'steam_release' | 'birthday';

/** На сколько дней до события приходят предуведомления у ежегодных напоминаний */
export const ADVANCE_OFFSETS: readonly number[] = [1, 3, 7];

export const ADVANCE_OFFSET_OPTIONS = [
  { value: 7, label: 'За 7 дней' },
  { value: 3, label: 'За 3 дня' },
  { value: 1, label: 'За 1 день' },
] as const;

export interface SteamSubscriber {
  id: number;
  firstName: string;
  username?: string;
}

export interface Reminder {
  _id: string;
  chatId: number;
  createdBy: number;
  creatorFirstName: string;
  creatorUsername?: string;
  message: string;
  frequency: FrequencyType;
  time: string;
  specificDays?: number[];
  timezone?: string;
  silent?: boolean;
  kind?: ReminderKind;
  date?: string;
  personName?: string;
  birthYear?: number;
  remindDaysBefore?: number[];
  steamAppId?: string;
  gameName?: string;
  subscribers?: SteamSubscriber[];
  createdAt: string;
}

export const createReminderSchema = z
  .object({
    message: z.string().max(1000, 'Текст напоминания слишком длинный').optional(),
    frequency: z.enum(['once', 'daily', 'every_other_day', 'specific_days', 'yearly'] as const),
    time: z.string().min(1, 'Выберите время'),
    specificDays: z.array(z.number().int().min(0).max(6)).optional(),
    kind: z.enum(['regular', 'birthday'] as const).optional(),
    date: z.string().optional(),
    personName: z.string().trim().max(64, 'Имя слишком длинное').optional(),
    birthYear: z.number().int().optional(),
    remindDaysBefore: z.array(z.number().int()).optional(),
    timezone: z
      .string()
      .refine((timezone) => {
        try {
          Intl.DateTimeFormat(undefined, { timeZone: timezone });
          return true;
        } catch {
          return false;
        }
      }, 'Неверный часовой пояс')
      .optional(),
    silent: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    const kind = data.kind ?? 'regular';

    if (data.frequency === 'specific_days' && !data.specificDays?.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'Выберите хотя бы один день недели',
        path: ['specificDays'],
      });
    }

    if (data.frequency === 'once') {
      const runAt = new Date(data.time);
      if (Number.isNaN(runAt.getTime())) {
        ctx.addIssue({
          code: 'custom',
          message: 'Введите корректные дату и время',
          path: ['time'],
        });
      } else if (runAt.getTime() <= Date.now()) {
        ctx.addIssue({
          code: 'custom',
          message: 'Дата и время должны быть в будущем',
          path: ['time'],
        });
      }
    } else if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(data.time)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Введите время в формате ЧЧ:ММ',
        path: ['time'],
      });
    }

    // у дня рождения текст сообщения собирает бот из имени
    if (kind !== 'birthday' && !data.message?.trim()) {
      ctx.addIssue({
        code: 'custom',
        message: 'Введите текст напоминания',
        path: ['message'],
      });
    }

    if (data.frequency === 'yearly') {
      if (!data.date) {
        ctx.addIssue({ code: 'custom', message: 'Выберите дату', path: ['date'] });
      } else if (!isRealDateString(data.date)) {
        ctx.addIssue({ code: 'custom', message: 'Такой даты не существует', path: ['date'] });
      }
    } else if (data.remindDaysBefore?.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'Предуведомления доступны только для ежегодных напоминаний',
        path: ['remindDaysBefore'],
      });
    }

    if (kind === 'birthday') {
      if (data.frequency !== 'yearly') {
        ctx.addIssue({
          code: 'custom',
          message: 'День рождения может быть только ежегодным',
          path: ['frequency'],
        });
      }
      if (!data.personName?.trim()) {
        ctx.addIssue({ code: 'custom', message: 'Введите имя', path: ['personName'] });
      }
      if (data.birthYear !== undefined && data.birthYear >= new Date().getFullYear()) {
        ctx.addIssue({
          code: 'custom',
          message: 'Год рождения должен быть раньше текущего',
          path: ['birthYear'],
        });
      }
    }
  });

export type CreateReminderInput = z.infer<typeof createReminderSchema>;
