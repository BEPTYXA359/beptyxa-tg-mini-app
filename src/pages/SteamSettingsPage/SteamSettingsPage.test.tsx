import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConversionSettings } from '@/features/conversion-settings/model/conversion-settings.types';
import { SteamSettingsPage } from './SteamSettingsPage';

const { apiGet, apiPut } = vi.hoisted(() => ({ apiGet: vi.fn(), apiPut: vi.fn() }));

vi.mock('@/shared/api/api.client', () => ({
  apiClient: { get: apiGet, post: vi.fn(), put: apiPut, delete: vi.fn() },
}));
vi.mock('@/shared/utils/telegram.util', () => ({ getChatId: () => 1 }));
vi.mock('@/shared/hooks/useTelegramBackButton', () => ({
  useTelegramBackButton: () => undefined,
}));
vi.mock('@/shared/ui/Feedback/feedback', () => ({
  useFeedback: () => ({ error: vi.fn() }),
}));

const settings: ConversionSettings = {
  ratesSource: 'openexchangerates',
  steam: {
    region: 'kz',
    targetCurrency: 'RUB',
    path: 'converter',
    ratesSource: 'openexchangerates',
    extraPercent: 0,
    displayMode: 'table',
  },
};

const renderPage = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <SteamSettingsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  apiGet.mockReset();
  apiPut.mockReset();
  apiGet.mockImplementation((url: string) =>
    Promise.resolve({
      data: url === '/conversion-settings' ? settings : { rates: {}, base: 'USD' },
    }),
  );
  apiPut.mockResolvedValue({ data: settings });
});

describe('SteamSettingsPage display mode', () => {
  it('выбирает таблицы по умолчанию и сохраняет режим карточки', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('radio', { name: 'Таблицы' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Карточка' }));

    await waitFor(() =>
      expect(apiPut).toHaveBeenCalledWith(
        '/conversion-settings',
        { steam: { displayMode: 'image' } },
        { params: { chatId: 1 } },
      ),
    );
  });

  it('восстанавливает сохранённый режим карточки', async () => {
    apiGet.mockImplementation((url: string) =>
      Promise.resolve({
        data:
          url === '/conversion-settings'
            ? { ...settings, steam: { ...settings.steam, displayMode: 'image' } }
            : { rates: {}, base: 'USD' },
      }),
    );
    renderPage();

    expect(await screen.findByRole('radio', { name: 'Карточка' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Таблицы' })).not.toBeChecked();
  });
});
