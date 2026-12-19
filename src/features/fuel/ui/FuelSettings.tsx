import { Button, Group, Header, Placeholder, SimpleCell, Spinner, Switch } from '@vkontakte/vkui';
import { useGetFuelSettings } from '../hooks/useGetFuelSettings';
import { useUpdateFuelSettings } from '../hooks/useUpdateFuelSettings';
import { useFeedback } from '@/shared/ui/Feedback/feedback';

/** Тумблер подписки чата на уведомления об изменении цен */
export const FuelSettings = ({ chatId }: { chatId: number }) => {
  const { data, isLoading, isError, refetch } = useGetFuelSettings(chatId);
  const { mutate } = useUpdateFuelSettings(chatId);
  const feedback = useFeedback();

  if (isError) {
    return (
      <Group mode="card" header={<Header>Уведомления</Header>}>
        <Placeholder
          title="Ошибка"
          action={<Button onClick={() => void refetch()}>Повторить</Button>}
        >
          Не удалось загрузить настройки уведомлений
        </Placeholder>
      </Group>
    );
  }

  return (
    <Group
      mode="card"
      header={<Header>Уведомления</Header>}
      description="Изменение цен придёт в чат, из которого открыт мини-апп"
    >
      {isLoading || !data ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 16 }}>
          <Spinner size="m" />
        </div>
      ) : (
        <SimpleCell
          after={
            <Switch
              aria-label="Сообщать об изменении цен"
              checked={data.enabled}
              onChange={(event) =>
                mutate(
                  { enabled: event.target.checked },
                  { onError: () => feedback.error('Не удалось сохранить настройку') },
                )
              }
            />
          }
        >
          Сообщать об изменении цен
        </SimpleCell>
      )}
    </Group>
  );
};
