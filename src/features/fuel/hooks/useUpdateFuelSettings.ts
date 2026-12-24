import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/shared/api/api.client';
import type { FuelSettings, UpdateFuelSettings } from '../model/fuel.types';

export function useUpdateFuelSettings(chatId?: number) {
  const queryClient = useQueryClient();
  const queryKey = ['fuel-settings', chatId] as const;

  return useMutation<FuelSettings, Error, UpdateFuelSettings, { previous?: FuelSettings }>({
    mutationFn: async (data) => {
      const response = await apiClient.put<FuelSettings>(`/fuel/settings/${chatId}`, data);
      return response.data;
    },
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<FuelSettings>(queryKey);
      queryClient.setQueryData<FuelSettings>(queryKey, (current) =>
        current ? { ...current, ...patch } : current,
      );
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) {
        queryClient.setQueryData<FuelSettings>(queryKey, context.previous);
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData<FuelSettings>(queryKey, data);
    },
  });
}
