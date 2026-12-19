import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/api.client';
import type { FuelSettings, UpdateFuelSettings } from '../model/fuel.types';

export function useUpdateFuelSettings(chatId?: number) {
  const queryClient = useQueryClient();

  return useMutation<FuelSettings, Error, UpdateFuelSettings>({
    mutationFn: async (data) => {
      const response = await apiClient.put<FuelSettings>(`/fuel/settings/${chatId}`, data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData<FuelSettings>(['fuel-settings', chatId], data);
    },
  });
}
