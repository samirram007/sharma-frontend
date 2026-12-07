import { useEffect, useMemo, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { lowerCase } from 'lodash'

import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { computeFare } from '../../shared/freight-fare'
import { resolveDispatchWeight } from '../../shared/dispatch-defaults'
import { formSchema } from '../data/schema'
import { useFreightMutation } from '../data/queryOptions'
import { useFreight } from '../contexts/freight-context'
import { voucherDispatchDefaultValues } from '../../delivery_note/data/data'
import VoucherDispatchDetail01 from './voucher-dispatch-detail01'
import VoucherDispatchDetail02 from './voucher-dispatch-detail02'
import FreightReceiptDialog from './freight-receipt-dialog'
import type { FreightForm, FreightSchema } from '../data/schema'
import type { VoucherSchema } from '../../data-schema/voucher-schema'
import type { Resolver } from 'react-hook-form'

interface BillActionsProps {
  data: VoucherSchema
  /** Layout tweak — cards may want the buttons full-width. */
  className?: string
}

/**
 * Dispatch trigger + Freight Bill button. Extracted from BillCell so both the
 * grid cell and the card view can render the same actions. Must be rendered
 * inside a FreightProvider (needs useFreight + openPrint).
 */
export function BillActions({ data, className }: BillActionsProps) {
  const { config, openPrint } = useFreight()
  const { mutate: saveFreight, isPending } = useFreightMutation()

  // Defaults for the Dispatch Details dialog: the saved dispatch detail wins,
  // but null fields must NOT override the base defaults' unit ids (e.g.
  // weightUnitId 16 / rateUnitId 10) — stripping nulls keeps weight, rate and
  // units reading correctly when the dialog opens on a partially filled row.
  const dispatchDefaults = useMemo(() => {
    const dd = data.voucherDispatchDetail as
      | (Record<string, unknown> & { voucherId?: number | null })
      | null
      | undefined
    const cleaned = dd
      ? Object.fromEntries(Object.entries(dd).filter(([, v]) => v !== null))
      : {}
    return {
      ...voucherDispatchDefaultValues,
      voucherId: dd?.voucherId ?? data.id,
      ...cleaned,
    }
  }, [data])

  const defaultValues = useMemo<FreightForm>(
    () => ({
      deliveryNoteId: data.id,
      transporter: data.voucherDispatchDetail?.carrierName || '',
      vehicleType: '',
      source:
        data.voucherDispatchDetail?.source ||
        data.stockJournal?.stockJournalEntries?.[0]
          ?.stockJournalGodownEntries?.[0]?.godown?.name ||
        '',
      destination: data.voucherDispatchDetail?.destination || '',
      distance: data.voucherDispatchDetail?.distance || 0,
      vehicleNumber: data.voucherDispatchDetail?.motorVehicleNo || '',
      weight: resolveDispatchWeight(data),
      weightUnitId: data.voucherDispatchDetail?.weightUnitId || 16,
      volume: data.voucherDispatchDetail?.volume || 0,
      volumeUnitId: data.voucherDispatchDetail?.volumeUnitId || 10,
      freightBasis: data.voucherDispatchDetail?.freightBasis || 'weight',
      rate: data.voucherDispatchDetail?.rate || 0,
      rateUnitId: data.voucherDispatchDetail?.rateUnitId || 16,
      loadingCharges: data.voucherDispatchDetail?.loadingCharges || 0,
      unloadingCharges: data.voucherDispatchDetail?.unloadingCharges || 0,
      packingCharges: data.voucherDispatchDetail?.packingCharges || 0,
      insuranceCharges: data.voucherDispatchDetail?.insuranceCharges || 0,
      otherCharges: data.voucherDispatchDetail?.otherCharges || 0,
      discount: data.voucherDispatchDetail?.discount || 0,
      freightCharges: data.voucherDispatchDetail?.freightCharges || 0,
      totalFare: data.voucherDispatchDetail?.totalFare || 0,
      dispatchSourceId:
        data.stockJournal?.stockJournalEntries?.[0]
          ?.stockJournalGodownEntries?.[0]?.godownId || null,
      isEdit: false,
    }),
    [data],
  )

  const form = useForm<FreightForm>({
    resolver: zodResolver(formSchema) as Resolver<FreightForm>,
    defaultValues,
  })

  // The grid reuses cells by row index, so a single instance can be re-rendered
  // for a different record. useForm keeps its mount-time defaultValues, so reset
  // the form whenever the row id changes.
  const prevRowIdRef = useRef(data.id)
  useEffect(() => {
    if (prevRowIdRef.current === data.id) return
    prevRowIdRef.current = data.id
    form.reset(defaultValues)
  }, [data.id, defaultValues, form])

  const distance = form.watch('distance')
  const volume = form.watch('volume')
  const weight = form.watch('weight')
  const freightBasis = form.watch('freightBasis')
  const rate = form.watch('rate')
  const loadingCharges = form.watch('loadingCharges')
  const unloadingCharges = form.watch('unloadingCharges')
  const packingCharges = form.watch('packingCharges')
  const insuranceCharges = form.watch('insuranceCharges')
  const otherCharges = form.watch('otherCharges')
  const discount = form.watch('discount')

  // Total fare = base fare (weight/volume/distance × rate) + additional
  // charges − discount — mirrors computeFare in shared/freight-fare.
  useEffect(() => {
    const base =
      lowerCase(freightBasis) === 'distance'
        ? (Number(distance) || 0) * (Number(rate) || 0)
        : lowerCase(freightBasis) === 'volume'
          ? (Number(volume) || 0) * (Number(rate) || 0)
          : (Number(weight) || 0) * (Number(rate) || 0)

    const additional =
      (Number(loadingCharges) || 0) +
      (Number(unloadingCharges) || 0) +
      (Number(packingCharges) || 0) +
      (Number(insuranceCharges) || 0) +
      (Number(otherCharges) || 0)

    // Pass the saved charge so a stored total (e.g. 5910.00) is not rebuilt
    // from the 2dp rate as 5909.97 — see computeFare in shared/freight-fare.
    const fare = computeFare({
      rate,
      weight,
      freightCharges: form.getValues('freightCharges'),
      loadingCharges,
      unloadingCharges,
      packingCharges,
      insuranceCharges,
      otherCharges,
      discount,
    })

    const totalFare =
      lowerCase(freightBasis) === 'weight'
        ? fare.totalFare
        : Math.max(0, base + additional - (Number(discount) || 0))

    form.setValue(
      'freightCharges',
      lowerCase(freightBasis) === 'weight' ? fare.baseFare : base,
    )
    form.setValue('totalFare', Math.round(totalFare * 100) / 100)
  }, [
    distance,
    weight,
    volume,
    freightBasis,
    rate,
    loadingCharges,
    unloadingCharges,
    packingCharges,
    insuranceCharges,
    otherCharges,
    discount,
    form,
  ])

  // When the row's dispatch details change — e.g. after saving via the "D"
  // dialog (which invalidates + refetches) — sync the freight bill form.
  useEffect(() => {
    const dd = data.voucherDispatchDetail
    if (!dd) return

    const sync: Array<{ field: keyof FreightForm; value: string | number }> = []
    if (dd.carrierName)
      sync.push({ field: 'transporter', value: dd.carrierName })
    if (dd.motorVehicleNo)
      sync.push({ field: 'vehicleNumber', value: dd.motorVehicleNo })
    if (dd.source) sync.push({ field: 'source', value: dd.source })
    if (dd.destination)
      sync.push({ field: 'destination', value: dd.destination })
    if (dd.weight != null)
      sync.push({ field: 'weight', value: Number(dd.weight) })
    if (dd.rate != null) sync.push({ field: 'rate', value: Number(dd.rate) })
    if (dd.loadingCharges != null)
      sync.push({ field: 'loadingCharges', value: Number(dd.loadingCharges) })
    if (dd.unloadingCharges != null)
      sync.push({
        field: 'unloadingCharges',
        value: Number(dd.unloadingCharges),
      })
    if (dd.packingCharges != null)
      sync.push({ field: 'packingCharges', value: Number(dd.packingCharges) })
    if (dd.insuranceCharges != null)
      sync.push({
        field: 'insuranceCharges',
        value: Number(dd.insuranceCharges),
      })
    if (dd.otherCharges != null)
      sync.push({ field: 'otherCharges', value: Number(dd.otherCharges) })
    if (dd.discount != null)
      sync.push({ field: 'discount', value: Number(dd.discount) })

    if (sync.length === 0) return

    const current = form.getValues()
    const changed = sync.some(
      ({ field, value }) => Number(current[field] ?? 0) !== Number(value),
    )
    if (!changed) return

    sync.forEach(({ field, value }) => form.setValue(field as any, value))
  }, [data.voucherDispatchDetail, form])

  const handleFreightBill = () => {
    const formData = form.getValues()

    const dispatchDetail = {
      carrierName: formData.transporter,
      motorVehicleNo: formData.vehicleNumber,
      source: formData.source,
      destination: formData.destination,
      weight: formData.weight,
      freightBasis: formData.freightBasis,
      rate: formData.rate,
      loadingCharges: formData.loadingCharges,
      unloadingCharges: formData.unloadingCharges,
      packingCharges: formData.packingCharges,
      insuranceCharges: formData.insuranceCharges,
      otherCharges: formData.otherCharges,
      discount: formData.discount,
      freightCharges: formData.freightCharges,
      totalFare: formData.totalFare,
      weightUnit: data.voucherDispatchDetail?.weightUnit,
      weightUnitId: data.voucherDispatchDetail?.weightUnitId,
      rateUnitId: data.voucherDispatchDetail?.rateUnitId,
    }

    saveFreight(formData, {
      onSuccess: (res) => {
        const freight = res?.data as FreightSchema | undefined
        if (!freight) return
        openPrint({ freight, dispatchDetail })
      },
    })
  }

  return (
    <Form {...form}>
      <div
        className={
          className ?? 'flex min-w-0 flex-wrap items-center justify-start gap-2'
        }
      >
        {config.find((c) => c.key === 'freight_method')?.value === 1 ? (
          <VoucherDispatchDetail01
            form={form}
            voucherDispatchDefaultValues={dispatchDefaults}
          />
        ) : (
          <VoucherDispatchDetail02
            form={form}
            voucherDispatchDefaultValues={dispatchDefaults}
          />
        )}
        {data.id && (
          <Button
            type="button"
            className="focus:bg-slate-950 focus:text-zinc-50"
            variant="outline"
            size="sm"
            onClick={handleFreightBill}
            disabled={
              isPending || Number(data.voucherDispatchDetail?.totalFare) <= 0
            }
            title={
              Number(data.voucherDispatchDetail?.totalFare) > 0
                ? 'Generate Freight Bill'
                : 'Enter freight details before generating a bill'
            }
          >
            Freight Bill
          </Button>
        )}
        {/* Payment against the freight bill — enabled once a bill exists. */}
        <FreightReceiptDialog data={data} />
      </div>
    </Form>
  )
}
