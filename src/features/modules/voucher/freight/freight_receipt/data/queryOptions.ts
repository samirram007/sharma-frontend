import {
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  createFreightReceiptService,
  fetchFreightReceiptService,
  updateFreightReceiptService,
} from './api'
import type { QueryClient } from '@tanstack/react-query'
import type { FreightReceiptForm } from './schema'

const queryKey = 'FreightReceipt'
export const freightReceiptQueryOptions = (
  freightId: number,
  key: string = 'freight_receipt',
) => {
  return queryOptions({
    queryKey: [queryKey, freightId, key],
    queryFn: () => fetchFreightReceiptService(freightId),
    staleTime: 1000 * 30, // 30 seconds
    retry: 1,
  })
}

export function useFreightReceiptMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: FreightReceiptForm) => {
      return await createFreightReceiptService(data)
    },
    onSuccess: () => {
      invalidateFreightReceiptQueries(queryClient)

      toast.success('Freight receipt saved successfully')
    },
    onError: (error) => {
      console.error('Freight receipt mutation failed:', error)
    },
  })
}

export function useUpdateFreightReceiptMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      receiptId,
      data,
    }: {
      receiptId: number
      data: FreightReceiptForm
    }) => {
      return await updateFreightReceiptService(receiptId, data)
    },
    onSuccess: () => {
      invalidateFreightReceiptQueries(queryClient)

      toast.success('Freight receipt updated successfully')
    },
    onError: (error) => {
      console.error('Freight receipt update failed:', error)
    },
  })
}

const invalidateFreightReceiptQueries = (queryClient: QueryClient) => {
  queryClient.invalidateQueries({ queryKey: ['Receipts'] })
  queryClient.invalidateQueries({ queryKey: ['FreightReport'] })
  queryClient.invalidateQueries({ queryKey: ['Freight'] })
  queryClient.invalidateQueries({ queryKey: [queryKey] })
}
