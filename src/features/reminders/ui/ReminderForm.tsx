import React, { useEffect } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  CustomSelect,
  FormItem,
  Group,
  Header,
  Input,
  SimpleCell,
  Switch,
  Textarea,
} from '@vkontakte/vkui';
import {
  type CreateReminderInput,
  createReminderSchema,
  type FrequencyType,
  type Reminder,
} from '../model/reminders.types';
import { Save } from 'lucide-react';
import { DaysOfWeekPicker } from '@/features/reminders/ui/DaysOfWeekPicker.tsx';
import { AdvanceNoticePicker } from '@/features/reminders/ui/AdvanceNoticePicker.tsx';
import { haptic } from '@/shared/utils/haptic.util';
import {
  BottomActionBar,
  BOTTOM_BAR_CLEARANCE,
} from '@/shared/ui/BottomActionBar/BottomActionBar.tsx';

interface ReminderFormProps {
  reminderToEdit: Reminder | null;
  onFormSubmit: (data: CreateReminderInput, id?: string) => Promise<void>;
  onDirtyChange?: (isDirty: boolean) => void;
}

const KIND_OPTIONS = [
  { value: 'regular', label: 'Напоминание' },
  { value: 'birthday', label: 'День рождения' },
];

const FREQUENCY_OPTIONS = [
  { value: 'once', label: 'Один раз' },
  { value: 'daily', label: 'Каждый день' },
  { value: 'every_other_day', label: 'Через день' },
  { value: 'specific_days', label: 'По выбранным дням' },
  { value: 'yearly', label: 'Каждый год' },
];

const getInitialDateTimeLocal = (): string => {
  const now = new Date();
  const today = now.toLocaleDateString('en-CA');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${today}T${hours}:${minutes}`;
};

const convertIsoToDateTimeLocal = (isoString: string): string => {
  const date = new Date(isoString);
  const today = date.toLocaleDateString('en-CA');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${today}T${hours}:${minutes}`;
};

/** Год из 'YYYY-MM-DD' — из выбранной даты рождения */
const parseYearOf = (date: string | undefined): number | undefined =>
  date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? Number(date.slice(0, 4)) : undefined;

const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

export const ReminderForm: React.FC<ReminderFormProps> = ({
  reminderToEdit,
  onFormSubmit,
  onDirtyChange,
}) => {
  const isEditMode = !!reminderToEdit;

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<CreateReminderInput>({
    resolver: zodResolver(createReminderSchema),
    defaultValues: {
      message: '',
      frequency: 'once',
      time: getInitialDateTimeLocal(),
      specificDays: [],
      silent: false,
      kind: 'regular',
    },
  });

  const currentFrequency = useWatch({ control, name: 'frequency' });
  const currentSpecificDays = useWatch({ control, name: 'specificDays' }) || [];
  const currentKind = useWatch({ control, name: 'kind' }) ?? 'regular';
  const currentDate = useWatch({ control, name: 'date' });
  const currentRemindDaysBefore = useWatch({ control, name: 'remindDaysBefore' }) || [];
  const showAge = useWatch({ control, name: 'birthYear' }) !== undefined;
  const isBirthday = currentKind === 'birthday';
  const isYearly = currentFrequency === 'yearly';

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (reminderToEdit) {
      reset({
        message: reminderToEdit.message,
        frequency: reminderToEdit.frequency,
        time:
          reminderToEdit.frequency === 'once'
            ? convertIsoToDateTimeLocal(reminderToEdit.time)
            : reminderToEdit.time,
        specificDays: reminderToEdit.specificDays || [],
        silent: reminderToEdit.silent === true,
        kind: reminderToEdit.kind === 'birthday' ? 'birthday' : 'regular',
        date: reminderToEdit.date,
        personName: reminderToEdit.personName,
        birthYear: reminderToEdit.birthYear,
        remindDaysBefore: reminderToEdit.remindDaysBefore,
      });
    } else {
      reset({
        message: '',
        frequency: 'once',
        time: getInitialDateTimeLocal(),
        specificDays: [],
        silent: false,
        kind: 'regular',
      });
    }
  }, [reminderToEdit, reset]);

  // у повторяющихся напоминаний поле времени хранит только ЧЧ:ММ, у разового — дату и время
  const stripDatePartFromTime = () => {
    const currentTime = getValues('time');
    if (!currentTime?.includes('T')) return;
    const timePart = currentTime.split('T')[1]?.slice(0, 5);
    if (timePart) {
      setValue('time', timePart, { shouldDirty: true });
    }
  };

  const handleKindChange = (
    event: React.ChangeEvent<HTMLSelectElement>,
    formOnChange: (...event: React.ChangeEvent<HTMLSelectElement>[]) => void,
  ) => {
    formOnChange(event);

    // день рождения всегда ежегодный
    if (event.target.value === 'birthday') {
      setValue('frequency', 'yearly', { shouldDirty: true });
      setValue('specificDays', [], { shouldDirty: true });
      stripDatePartFromTime();
    }
  };

  const handleFrequencyChange = (
    event: React.ChangeEvent<HTMLSelectElement>,
    formOnChange: (...event: React.ChangeEvent<HTMLSelectElement>[]) => void,
  ) => {
    const nextFrequency = event.target.value as FrequencyType;

    formOnChange(event);

    if (nextFrequency !== 'specific_days') {
      setValue('specificDays', [], { shouldDirty: true });
    }
    if (nextFrequency !== 'yearly') {
      setValue('date', undefined, { shouldDirty: true });
      setValue('remindDaysBefore', undefined, { shouldDirty: true });
    }

    const currentTime = getValues('time');
    if (!currentTime) return;

    const hasDatePart = currentTime.includes('T');

    if (nextFrequency === 'once' && !hasDatePart) {
      const today = new Date().toLocaleDateString('en-CA');
      setValue('time', `${today}T${currentTime}`, { shouldDirty: true });
    } else if (nextFrequency !== 'once' && hasDatePart) {
      stripDatePartFromTime();
    }
  };

  const handleDateChange = (
    event: React.ChangeEvent<HTMLInputElement>,
    formOnChange: (...event: React.ChangeEvent<HTMLInputElement>[]) => void,
  ) => {
    formOnChange(event);
    // тумблер возраста хранит год из даты — при смене даты подтягиваем его
    if (getValues('birthYear') !== undefined) {
      setValue('birthYear', parseYearOf(event.target.value), { shouldDirty: true });
    }
  };

  const toggleAge = (currentBirthYear: number | undefined) => {
    setValue(
      'birthYear',
      currentBirthYear === undefined ? parseYearOf(getValues('date')) : undefined,
      { shouldValidate: true, shouldDirty: true },
    );
  };

  const handleDayToggle = (dayValue: number) => {
    const updatedDays = currentSpecificDays.includes(dayValue)
      ? currentSpecificDays.filter((d) => d !== dayValue)
      : [...currentSpecificDays, dayValue];

    setValue('specificDays', updatedDays, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const handleAdvanceToggle = (offset: number) => {
    const updatedOffsets = currentRemindDaysBefore.includes(offset)
      ? currentRemindDaysBefore.filter((days) => days !== offset)
      : [...currentRemindDaysBefore, offset];

    setValue('remindDaysBefore', updatedOffsets, { shouldDirty: true });
  };

  const onSubmit = async (data: CreateReminderInput) => {
    try {
      const birthday = (data.kind ?? 'regular') === 'birthday';
      const yearly = data.frequency === 'yearly';
      const payload: CreateReminderInput = {
        ...data,
        kind: birthday ? 'birthday' : 'regular',
        message: birthday ? undefined : data.message,
        time: data.frequency === 'once' ? new Date(data.time).toISOString() : data.time,
        specificDays: data.frequency === 'specific_days' ? data.specificDays : undefined,
        date: yearly ? data.date : undefined,
        remindDaysBefore:
          yearly && data.remindDaysBefore?.length
            ? [...data.remindDaysBefore].sort((a, b) => b - a)
            : undefined,
        personName: birthday ? data.personName : undefined,
        birthYear: birthday ? data.birthYear : undefined,
        timezone: reminderToEdit ? (reminderToEdit.timezone ?? 'UTC') : userTimezone,
        silent: data.silent === true,
      };

      await onFormSubmit(payload, reminderToEdit?._id);
    } catch (err) {
      console.error('Критическая ошибка отправки формы:', err);
    }
  };

  const dateError = errors.date?.message ?? errors.birthYear?.message;

  return (
    <form
      onSubmit={(e) => {
        void handleSubmit(onSubmit)(e);
      }}
    >
      <div style={{ paddingBottom: BOTTOM_BAR_CLEARANCE }}>
        <Group mode="card" header={<Header>{isEditMode ? 'Редактирование' : 'Параметры'}</Header>}>
          {!isEditMode && (
            <Controller
              name="kind"
              control={control}
              render={({ field }) => (
                <FormItem top="Тип">
                  <CustomSelect
                    value={field.value}
                    name={field.name}
                    onChange={(e) => handleKindChange(e, field.onChange)}
                    options={KIND_OPTIONS}
                  />
                </FormItem>
              )}
            />
          )}

          {isBirthday ? (
            <Controller
              name="personName"
              control={control}
              render={({ field: { ref, ...field } }) => (
                <FormItem
                  top="Имя"
                  status={errors.personName ? 'error' : 'default'}
                  bottom={errors.personName?.message}
                >
                  <Input
                    {...field}
                    slotProps={{ input: { getRootRef: ref } }}
                    placeholder="Мама, Маша, Серёга…"
                    value={field.value ?? ''}
                    maxLength={64}
                  />
                </FormItem>
              )}
            />
          ) : (
            <Controller
              name="message"
              control={control}
              render={({ field: { ref, ...field } }) => (
                <FormItem
                  top="Что напомнить"
                  status={errors.message ? 'error' : 'default'}
                  bottom={errors.message?.message}
                >
                  <Textarea
                    {...field}
                    slotProps={{ textArea: { getRootRef: ref } }}
                    placeholder="Введите текст сообщения..."
                    value={field.value || ''}
                  />
                </FormItem>
              )}
            />
          )}

          <Controller
            name="frequency"
            control={control}
            render={({ field }) => (
              <FormItem top="Периодичность">
                <CustomSelect
                  value={field.value}
                  name={field.name}
                  disabled={isBirthday}
                  onChange={(e) => handleFrequencyChange(e, field.onChange)}
                  options={FREQUENCY_OPTIONS}
                />
              </FormItem>
            )}
          />

          {isYearly && (
            <Controller
              name="date"
              control={control}
              render={({ field: { ref, ...field } }) => (
                <FormItem
                  top={isBirthday ? 'Дата рождения' : 'Дата'}
                  status={dateError ? 'error' : 'default'}
                  bottom={dateError}
                >
                  <Input
                    {...field}
                    slotProps={{ input: { getRootRef: ref } }}
                    type="date"
                    value={field.value ?? ''}
                    onChange={(e) => handleDateChange(e, field.onChange)}
                  />
                </FormItem>
              )}
            />
          )}

          <Controller
            name="time"
            control={control}
            render={({ field: { ref, ...field } }) => (
              <FormItem
                top="Время"
                status={errors.time ? 'error' : 'default'}
                bottom={errors.time?.message}
              >
                <Input
                  key={currentFrequency === 'once' ? 'datetime-node-stable' : 'time-node-stable'}
                  {...field}
                  slotProps={{ input: { getRootRef: ref } }}
                  type={currentFrequency === 'once' ? 'datetime-local' : 'time'}
                />
              </FormItem>
            )}
          />
        </Group>

        {currentFrequency === 'specific_days' && (
          <DaysOfWeekPicker
            selectedDays={currentSpecificDays}
            onToggle={handleDayToggle}
            error={errors.specificDays?.message}
          />
        )}

        {isYearly && (
          <AdvanceNoticePicker
            selectedOffsets={currentRemindDaysBefore}
            onToggle={handleAdvanceToggle}
          />
        )}

        <Group mode="card">
          {isBirthday && (
            <Controller
              name="birthYear"
              control={control}
              render={({ field }) => (
                <SimpleCell
                  disabled={!currentDate}
                  after={
                    <span style={{ pointerEvents: 'none' }}>
                      <Switch checked={showAge} readOnly aria-label="Показывать возраст" />
                    </span>
                  }
                  onClick={() => {
                    haptic.impact('light');
                    toggleAge(field.value);
                  }}
                >
                  Показывать возраст
                </SimpleCell>
              )}
            />
          )}

          <Controller
            name="silent"
            control={control}
            render={({ field }) => (
              <SimpleCell
                after={
                  <span style={{ pointerEvents: 'none' }}>
                    <Switch checked={!!field.value} readOnly />
                  </span>
                }
                onClick={() => {
                  haptic.impact('light');
                  field.onChange(!field.value);
                }}
              >
                Не упоминать в чате
              </SimpleCell>
            )}
          />
        </Group>
      </div>

      <BottomActionBar>
        <Button size="l" stretched loading={isSubmitting} type="submit" before={<Save size={16} />}>
          {isEditMode ? 'Сохранить изменения' : 'Создать'}
        </Button>
      </BottomActionBar>
    </form>
  );
};
