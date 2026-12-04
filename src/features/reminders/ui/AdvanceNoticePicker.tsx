import React from 'react';
import { Button, FormItem, Group, Header } from '@vkontakte/vkui';
import { ADVANCE_OFFSET_OPTIONS } from '../model/reminders.types';
import { haptic } from '@/shared/utils/haptic.util';

interface AdvanceNoticePickerProps {
  selectedOffsets: number[];
  onToggle: (offset: number) => void;
}

/** Чекбоксы предуведомлений для ежегодных напоминаний: за 7 / 3 / 1 день до события */
export const AdvanceNoticePicker: React.FC<AdvanceNoticePickerProps> = ({
  selectedOffsets,
  onToggle,
}) => (
  <Group mode="card" header={<Header>Напомнить заранее</Header>}>
    <FormItem>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {ADVANCE_OFFSET_OPTIONS.map(({ value, label }) => {
          const isChecked = selectedOffsets.includes(value);
          return (
            <Button
              key={value}
              size="s"
              mode={isChecked ? 'primary' : 'outline'}
              appearance="accent"
              aria-pressed={isChecked}
              aria-label={label}
              type="button"
              style={{ flex: '1 1 auto', minWidth: 96, minHeight: 48 }}
              onClick={() => {
                haptic.selection();
                onToggle(value);
              }}
            >
              {label}
            </Button>
          );
        })}
      </div>
    </FormItem>
  </Group>
);
