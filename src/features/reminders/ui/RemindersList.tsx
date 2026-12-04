import React, { useMemo } from 'react';
import {
  Avatar,
  Group,
  Header,
  IconButton,
  Placeholder,
  SimpleCell,
  Button,
} from '@vkontakte/vkui';
import { Bell, Cake, Gamepad2, Trash } from 'lucide-react';
import type { Reminder } from '@/features/reminders/model/reminders.types.ts';
import { getNextFireDate, getNextFireLabel } from '../utils/nextFire';
import { formatYearlyDateRu } from '../utils/yearly';

interface RemindersListProps {
  items: Reminder[];
  onDelete: (id: string) => void;
  onEdit: (item: Reminder) => void;
  onView: (item: Reminder) => void;
  onCreate: () => void;
}

const DAYS_MAP: Record<number, string> = {
  1: 'Пн',
  2: 'Вт',
  3: 'Ср',
  4: 'Чт',
  5: 'Пт',
  6: 'Сб',
  0: 'Вс',
};

const MAX_SHOWN_SUBSCRIBERS = 3;

/** «7, 3 и 1 дн.» — список интервалов предуведомлений по убыванию */
const formatOffsetList = (offsets: number[]): string => {
  const sorted = [...offsets].sort((a, b) => b - a);
  if (sorted.length === 1) return `${sorted[0]} дн.`;
  return `${sorted.slice(0, -1).join(', ')} и ${sorted[sorted.length - 1]} дн.`;
};

const formatFrequency = (item: Reminder): string => {
  switch (item.frequency) {
    case 'once':
      return `${new Date(item.time).toLocaleDateString()} в ${new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    case 'daily':
      return `Каждый день в ${item.time}`;
    case 'every_other_day':
      return `Через день в ${item.time}`;
    case 'yearly': {
      if (!item.date) return '';
      const notices = item.remindDaysBefore?.length
        ? ` · заранее за ${formatOffsetList(item.remindDaysBefore)}`
        : '';
      return `Каждый год ${formatYearlyDateRu(item.date)} в ${item.time}${notices}`;
    }
    case 'specific_days':
      return `${item.specificDays
        ?.slice()
        .sort()
        .map((day) => DAYS_MAP[day] ?? '')
        .join(', ')} в ${item.time}`;
    default:
      return '';
  }
};

const formatAuthor = (item: Reminder): string =>
  `${item.creatorFirstName} ${item.creatorUsername ? `(@${item.creatorUsername})` : ''}`;

const formatSubscribers = (item: Reminder): string => {
  const subscribers = item.subscribers ?? [];
  if (subscribers.length === 0) return 'Steam';
  const shown = subscribers
    .slice(0, MAX_SHOWN_SUBSCRIBERS)
    .map((s) => s.firstName)
    .join(', ');
  const rest = subscribers.length - MAX_SHOWN_SUBSCRIBERS;
  return `Steam · Уведомим: ${shown}${rest > 0 ? ` и ещё ${rest}` : ''}`;
};

const typeAvatar = (item: Reminder): React.ReactNode =>
  item.kind === 'steam_release' ? (
    <Avatar size={40} style={{ background: 'var(--vkui--color_background_accent)' }}>
      <Gamepad2 size={20} color="var(--vkui--color_background_contrast)" />
    </Avatar>
  ) : item.kind === 'birthday' ? (
    <Avatar size={40} style={{ background: 'var(--vkui--color_background_accent)' }}>
      <Cake size={20} color="var(--vkui--color_background_contrast)" />
    </Avatar>
  ) : (
    <Avatar size={40} style={{ background: 'var(--vkui--color_background_secondary_alpha)' }}>
      <Bell size={18} color="var(--vkui--color_icon_secondary)" />
    </Avatar>
  );

const itemTitle = (item: Reminder): string => {
  if (item.kind === 'steam_release') return item.gameName || item.message;
  if (item.kind === 'birthday') return `🎂 ${item.personName || item.message}`;
  return item.message;
};

export const RemindersList: React.FC<RemindersListProps> = ({
  items,
  onDelete,
  onEdit,
  onView,
  onCreate,
}) => {
  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const da = getNextFireDate(a)?.getTime() ?? Number.POSITIVE_INFINITY;
      const db = getNextFireDate(b)?.getTime() ?? Number.POSITIVE_INFINITY;
      return da - db;
    });
  }, [items]);

  if (items.length === 0) {
    return (
      <Group mode="card">
        <Placeholder
          title="Пока нет напоминаний"
          action={
            <Button size="m" onClick={onCreate}>
              Создать напоминание
            </Button>
          }
        >
          Создайте первое напоминание для этого чата
        </Placeholder>
      </Group>
    );
  }

  return (
    <Group mode="card" header={<Header>Активные напоминания</Header>}>
      {sortedItems.map((item) => {
        const nextFire = getNextFireLabel(item);
        const isSteam = item.kind === 'steam_release';

        return (
          <SimpleCell
            key={item._id}
            data-id={item._id}
            before={typeAvatar(item)}
            subtitle={nextFire ? `Ближайшее: ${nextFire}` : formatFrequency(item)}
            extraSubtitle={
              isSteam ? formatSubscribers(item) : `${formatFrequency(item)} · ${formatAuthor(item)}`
            }
            after={
              <IconButton
                label="Удалить напоминание"
                style={{ width: 48, height: 48, flex: 'none' }}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(item._id);
                }}
              >
                <Trash size={20} color="var(--vkui--color_icon_negative)" />
              </IconButton>
            }
            multiline
            onClick={() => (isSteam ? onView(item) : onEdit(item))}
          >
            {itemTitle(item)}
          </SimpleCell>
        );
      })}
    </Group>
  );
};
