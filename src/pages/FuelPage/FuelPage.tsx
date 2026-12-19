import { Button, Group, Header, Placeholder, Spinner } from '@vkontakte/vkui';
import axios from 'axios';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FuelSettings } from '@/features/fuel/ui/FuelSettings';
import { FuelTable } from '@/features/fuel/ui/FuelTable';
import { useGetFuelPrices } from '@/features/fuel/hooks/useGetFuelPrices';
import { buildFuelSummary } from '@/features/fuel/utils/fuel-summary';
import { formatFuelUpdated } from '@/features/fuel/utils/fuel-format';
import { useTelegramBackButton } from '@/shared/hooks/useTelegramBackButton';
import { getEffectiveChatId } from '@/shared/utils/telegram.util';
import '@/features/fuel/ui/fuel.css';

const isPricesMissing = (error: unknown): boolean =>
  axios.isAxiosError(error) && error.response?.status === 404;

export const FuelPage = () => {
  const navigate = useNavigate();
  const chatId = getEffectiveChatId();
  const { data: prices, isLoading, isError, error, refetch } = useGetFuelPrices(chatId);

  useTelegramBackButton(() => {
    void navigate('/');
  });

  const summary = useMemo(() => (prices ? buildFuelSummary(prices) : null), [prices]);

  if (isLoading) {
    return (
      <div className="fuel-loader">
        <Spinner size="l" />
      </div>
    );
  }

  if (isError || !prices || !summary) {
    return (
      <div className="fuel-page">
        <h1 className="fuel-title">Топливо</h1>
        <Group>
          {isPricesMissing(error) ? (
            <Placeholder title="Цены ещё не собраны">
              Парсер АЗС пока не сохранил ни одной цены — зайдите позже.
            </Placeholder>
          ) : (
            <Placeholder
              title="Ошибка"
              action={<Button onClick={() => void refetch()}>Повторить</Button>}
            >
              Не удалось загрузить цены на топливо
            </Placeholder>
          )}
        </Group>
      </div>
    );
  }

  const description = prices.failedNetworks.length
    ? `Обновлено ${formatFuelUpdated(prices.fetchedAt)} МСК · не удалось обновить: ${prices.failedNetworks.join(', ')} — показаны предыдущие цены`
    : `Обновлено ${formatFuelUpdated(prices.fetchedAt)} МСК`;

  return (
    <div className="fuel-page">
      <h1 className="fuel-title">Топливо</h1>
      <Group mode="card" header={<Header>Цены</Header>} description={description}>
        <FuelTable summary={summary} changeDates={prices.changeDates} />
      </Group>
      {chatId !== undefined && <FuelSettings chatId={chatId} />}
    </div>
  );
};
