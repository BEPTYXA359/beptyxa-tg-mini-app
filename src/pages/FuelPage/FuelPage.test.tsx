import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FuelPrices } from '@/features/fuel/model/fuel.types';
import { FuelPage } from './FuelPage';

const { apiGet, apiPut } = vi.hoisted(() => ({ apiGet: vi.fn(), apiPut: vi.fn() }));

vi.mock('@/shared/api/api.client', () => ({
  apiClient: { get: apiGet, post: vi.fn(), put: apiPut, delete: vi.fn() },
}));
vi.mock('@/shared/utils/telegram.util', () => ({
  getEffectiveChatId: () => 1,
  getChatId: () => 1,
}));
vi.mock('@/shared/hooks/useTelegramBackButton', () => ({
  useTelegramBackButton: () => undefined,
}));
vi.mock('@/shared/ui/Feedback/feedback', () => ({
  useFeedback: () => ({ error: vi.fn(), success: vi.fn() }),
}));

const prices: FuelPrices = {
  fetchedAt: '2026-12-19T06:00:00.000Z',
  lastChangedAt: '2026-12-19T06:00:00.000Z',
  failedNetworks: [],
  changes: [
    {
      network: 'lukoil',
      fuelKey: '92_ecto',
      label: 'АИ-92 ЭКТО',
      kind: 'price_changed',
      oldPrice: 69.79,
      newPrice: 70.29,
      delta: 0.5,
    },
  ],
  changeDates: {
    lukoil: '2026-12-19T06:00:00.000Z',
    tatneft: '2026-12-18T20:00:00.000Z',
  },
  networks: [
    {
      network: 'lukoil',
      name: 'Лукойл',
      fuels: [
        {
          fuelKey: '92_ecto',
          label: 'АИ-92 ЭКТО',
          price: 70.29,
          stationNumber: '29334',
          availability: 'available',
          discountPrice: null,
          lastDelta: null,
        },
        {
          fuelKey: 'gas',
          label: 'Газ',
          price: 40.49,
          stationNumber: '29386',
          availability: 'low',
          discountPrice: null,
          lastDelta: null,
        },
      ],
    },
    {
      network: 'tatneft',
      name: 'Татнефть',
      fuels: [
        {
          fuelKey: '92',
          label: 'АИ-92',
          price: 69.35,
          stationNumber: '312',
          availability: null,
          discountPrice: null,
          lastDelta: null,
        },
      ],
    },
  ],
};

const renderPage = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <FuelPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  apiGet.mockReset();
  apiPut.mockReset();
  apiGet.mockImplementation((url: string) =>
    Promise.resolve({
      data:
        url === '/fuel/prices'
          ? prices
          : { enabled: false, pricesDisplayMode: 'table', changesDisplayMode: 'table' },
    }),
  );
  apiPut.mockImplementation((_url: string, patch: object) =>
    Promise.resolve({
      data: {
        enabled: false,
        pricesDisplayMode: 'table',
        changesDisplayMode: 'table',
        ...patch,
      },
    }),
  );
});

describe('FuelPage', () => {
  it('показывает таблицу как в сообщении: sup-дельту у цены и ряд «Изменение» с датами', async () => {
    renderPage();

    expect(await screen.findByText('70,29')).toBeInTheDocument();
    expect(screen.getByText('40,49')).toBeInTheDocument();
    expect(screen.getByText('69,35')).toBeInTheDocument();
    // дельта последнего обновления — надстрочной цифрой у цены
    expect(screen.getByText('+0,50')).toBeInTheDocument();
    // нижний ряд «Изменение»: лукойл — 19.12, татнефть — 18.12 (2026-12-18T20:00Z уже 18.12 в Москве)
    expect(screen.getByText('Изменение')).toBeInTheDocument();
    expect(screen.getByText('19.12')).toBeInTheDocument();
    expect(screen.getByText('18.12')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Лукойл' })).toBeInTheDocument();
    expect(screen.getByText(/Обновлено 19 декабря в 09:00/)).toBeInTheDocument();
    expect(
      await screen.findByRole('switch', { name: 'Сообщать об изменении цен' }),
    ).not.toBeChecked();
  });

  it('сохраняет переключатель уведомлений для чата', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('switch', { name: 'Сообщать об изменении цен' }));

    await waitFor(() => expect(apiPut).toHaveBeenCalledWith('/fuel/settings/1', { enabled: true }));
    await waitFor(() =>
      expect(screen.getByRole('switch', { name: 'Сообщать об изменении цен' })).toBeChecked(),
    );
  });

  it('сохраняет формат цен, не меняя подписку и формат изменений', async () => {
    const user = userEvent.setup();
    renderPage();

    const pricesMode = await screen.findByRole('group', { name: 'Формат цен по команде' });
    const changesMode = screen.getByRole('group', { name: 'Формат уведомлений об изменениях' });
    await user.click(within(pricesMode).getByRole('radio', { name: 'Карточка' }));

    await waitFor(() =>
      expect(apiPut).toHaveBeenCalledWith('/fuel/settings/1', { pricesDisplayMode: 'image' }),
    );
    await waitFor(() =>
      expect(within(pricesMode).getByRole('radio', { name: 'Карточка' })).toBeChecked(),
    );
    expect(within(changesMode).getByRole('radio', { name: 'Таблица' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Сообщать об изменении цен' })).not.toBeChecked();
  });

  it('сохраняет формат изменений независимо от формата цен', async () => {
    const user = userEvent.setup();
    renderPage();

    const pricesMode = await screen.findByRole('group', { name: 'Формат цен по команде' });
    const changesMode = screen.getByRole('group', { name: 'Формат уведомлений об изменениях' });
    await user.click(within(changesMode).getByRole('radio', { name: 'Карточка' }));

    await waitFor(() =>
      expect(apiPut).toHaveBeenCalledWith('/fuel/settings/1', { changesDisplayMode: 'image' }),
    );
    await waitFor(() =>
      expect(within(changesMode).getByRole('radio', { name: 'Карточка' })).toBeChecked(),
    );
    expect(within(pricesMode).getByRole('radio', { name: 'Таблица' })).toBeChecked();
  });

  it('восстанавливает разные сохранённые режимы для цен и изменений', async () => {
    apiGet.mockImplementation((url: string) =>
      Promise.resolve({
        data:
          url === '/fuel/prices'
            ? prices
            : { enabled: true, pricesDisplayMode: 'image', changesDisplayMode: 'table' },
      }),
    );
    renderPage();

    const pricesMode = await screen.findByRole('group', { name: 'Формат цен по команде' });
    const changesMode = screen.getByRole('group', { name: 'Формат уведомлений об изменениях' });
    expect(within(pricesMode).getByRole('radio', { name: 'Карточка' })).toBeChecked();
    expect(within(changesMode).getByRole('radio', { name: 'Таблица' })).toBeChecked();
  });

  it('сразу применяет формат и блокирует настройки до ответа сервера', async () => {
    const user = userEvent.setup();
    let resolvePut!: (value: { data: object }) => void;
    apiPut.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePut = resolve;
        }),
    );
    renderPage();

    const pricesMode = await screen.findByRole('group', { name: 'Формат цен по команде' });
    const changesMode = screen.getByRole('group', { name: 'Формат уведомлений об изменениях' });
    await user.click(within(pricesMode).getByRole('radio', { name: 'Карточка' }));

    await waitFor(() =>
      expect(within(pricesMode).getByRole('radio', { name: 'Карточка' })).toBeChecked(),
    );
    expect(screen.getByRole('switch', { name: 'Сообщать об изменении цен' })).toBeDisabled();
    expect(within(changesMode).getByRole('radio', { name: 'Карточка' })).toBeDisabled();

    await user.click(within(changesMode).getByRole('radio', { name: 'Карточка' }));
    expect(apiPut).toHaveBeenCalledTimes(1);

    resolvePut({
      data: { enabled: false, pricesDisplayMode: 'image', changesDisplayMode: 'table' },
    });
    await waitFor(() =>
      expect(screen.getByRole('switch', { name: 'Сообщать об изменении цен' })).not.toBeDisabled(),
    );
  });

  it('возвращает прежний формат, если сервер не сохранил изменение', async () => {
    const user = userEvent.setup();
    apiPut.mockRejectedValue(new Error('Network error'));
    renderPage();

    const pricesMode = await screen.findByRole('group', { name: 'Формат цен по команде' });
    await user.click(within(pricesMode).getByRole('radio', { name: 'Карточка' }));

    await waitFor(() =>
      expect(within(pricesMode).getByRole('radio', { name: 'Таблица' })).toBeChecked(),
    );
  });

  it('объясняет, что цены ещё не собраны, а не показывает ошибку сети', async () => {
    const notFound = Object.assign(new Error('Request failed with status code 404'), {
      isAxiosError: true,
      response: { status: 404 },
    });
    apiGet.mockImplementation((url: string) =>
      url === '/fuel/prices'
        ? Promise.reject(notFound)
        : Promise.resolve({ data: { enabled: false } }),
    );
    renderPage();

    expect(await screen.findByText('Цены ещё не собраны')).toBeInTheDocument();
    expect(screen.queryByText('Ошибка')).not.toBeInTheDocument();
  });

  it('предлагает повторить при сбое сети', async () => {
    apiGet.mockImplementation((url: string) =>
      url === '/fuel/prices'
        ? Promise.reject(new Error('Network error'))
        : Promise.resolve({ data: { enabled: false } }),
    );
    renderPage();

    expect(await screen.findByText('Не удалось загрузить цены на топливо')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument();
  });

  it('предупреждает о сетях, обновление которых не удалось', async () => {
    apiGet.mockImplementation((url: string) =>
      Promise.resolve({
        data:
          url === '/fuel/prices' ? { ...prices, failedNetworks: ['Роснефть'] } : { enabled: false },
      }),
    );
    renderPage();

    expect(
      await screen.findByText(/не удалось обновить: Роснефть — показаны предыдущие цены/),
    ).toBeInTheDocument();
  });
});
