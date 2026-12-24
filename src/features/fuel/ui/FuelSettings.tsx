import {
  Button,
  FormItem,
  Group,
  Header,
  Placeholder,
  SegmentedControl,
  SimpleCell,
  Spinner,
  Switch,
} from '@vkontakte/vkui';
import { useGetFuelSettings } from '../hooks/useGetFuelSettings';
import { useUpdateFuelSettings } from '../hooks/useUpdateFuelSettings';
import { useFeedback } from '@/shared/ui/Feedback/feedback';
import { FUEL_DISPLAY_MODE_OPTIONS, type UpdateFuelSettings } from '../model/fuel.types';

/** Настройки форматов сообщений и подписки чата на уведомления об изменении цен */
export const FuelSettings = ({ chatId }: { chatId: number }) => {
  const { data, isLoading, isError, refetch } = useGetFuelSettings(chatId);
  const { mutate, isPending } = useUpdateFuelSettings(chatId);
  const feedback = useFeedback();

  if (isError) {
    return (
      <Group mode="card" header={<Header>Настройки топлива</Header>}>
        <Placeholder
          title="Ошибка"
          action={<Button onClick={() => void refetch()}>Повторить</Button>}
        >
          Не удалось загрузить настройки
        </Placeholder>
      </Group>
    );
  }

  const save = (patch: UpdateFuelSettings) => {
    if (isPending) return;
    mutate(patch, { onError: () => feedback.error('Не удалось сохранить настройку') });
  };

  const loader = (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 16 }}>
      <Spinner size="m" />
    </div>
  );

  return (
    <>
      <Group
        mode="card"
        header={<Header>Формат сообщений</Header>}
        description="Выберите, как бот отправляет цены и их изменения в этот чат"
      >
        {isLoading || !data ? (
          loader
        ) : (
          <fieldset
            disabled={isPending}
            style={{ border: 0, margin: 0, padding: 0, minInlineSize: 0 }}
          >
            <FormItem top="Цены по команде">
              <div role="group" aria-label="Формат цен по команде">
                <SegmentedControl
                  name="fuel-prices-display-mode"
                  value={data.pricesDisplayMode ?? 'table'}
                  options={FUEL_DISPLAY_MODE_OPTIONS}
                  onChange={(value) => save({ pricesDisplayMode: value })}
                />
              </div>
            </FormItem>
            <FormItem top="Уведомления об изменениях">
              <div role="group" aria-label="Формат уведомлений об изменениях">
                <SegmentedControl
                  name="fuel-changes-display-mode"
                  value={data.changesDisplayMode ?? 'table'}
                  options={FUEL_DISPLAY_MODE_OPTIONS}
                  onChange={(value) => save({ changesDisplayMode: value })}
                />
              </div>
            </FormItem>
          </fieldset>
        )}
      </Group>
      <Group
        mode="card"
        header={<Header>Уведомления</Header>}
        description="Изменение цен придёт в чат, из которого открыт мини-апп"
      >
        {isLoading || !data ? (
          loader
        ) : (
          <SimpleCell
            after={
              <Switch
                aria-label="Сообщать об изменении цен"
                checked={data.enabled}
                disabled={isPending}
                onChange={(event) => save({ enabled: event.target.checked })}
              />
            }
          >
            Сообщать об изменении цен
          </SimpleCell>
        )}
      </Group>
    </>
  );
};
