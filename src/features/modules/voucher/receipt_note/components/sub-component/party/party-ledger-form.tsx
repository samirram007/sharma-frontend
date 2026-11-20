import {
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

import { useQuery } from '@tanstack/react-query'

import { cn } from '@/lib/utils'
import { useFormContext } from 'react-hook-form'
import { fetchPartyLedgerService } from '../../../../data-schema/partyLedger/data/api'
import { fetchLedgerBalanceService } from '../../../data/api'
import type { ReceiptNoteForm } from '../../../data/schema'
import PartyDetails from '../party-details'
import { PartyLedgerCombobox } from './party-ledger-combo-box'
import type { AccountLedger } from '@/features/modules/account_ledger/data/schema'
import { Button } from '@/components/ui/button'

type FormProps = {
  tabIndex?: number
}
const PartyLedgerForm = (props: FormProps) => {
  const { tabIndex } = props as FormProps
  const form = useFormContext<ReceiptNoteForm>()
  const { data: partyLedgers, isLoading } = useQuery({
    queryKey: ['accountLedgers', 'supplier_ledgers'],
    queryFn: () => fetchPartyLedgerService('supplier_ledgers'),
  })
  const filteredPartyLedgers = partyLedgers?.data.filter(
    (ledger: AccountLedger) => ledger.ledgerableType === 'supplier',
  )

  if (isLoading) {
    return <div>Loading...</div>
  }
  // console.log("PARTY... :", form.watch('party'))
  return (
    <>
      <FormField
        control={form.control}
        name={'partyLedger.id'}
        render={() => (
          <FormItem className="grid grid-rows-1 gap-1 ">
            <div className="grid grid-cols-[140px_1fr] justify-start items-center ">
              <FormLabel htmlFor="" className=" text-right">
                Party's A/c Name
              </FormLabel>
              <div
                className={cn(
                  form.getValues('partyLedger.id') ? 'w-8/12' : 'w-8/12',
                  'grid grid-cols-[auto_1fr_100px] gap-2 items-center  ',
                )}
              >
                <div className="text-right">:</div>
                <PartyLedgerCombobox
                  partyLedgers={filteredPartyLedgers}
                  tabIndex={tabIndex}
                />

                {form.getValues('partyLedger.id') ? <PartyDetails />:<Button
                            variant="outline"
                            disabled
                            size={'sm'}
                            className="py-1! focus:bg-black focus:text-white"
                          >
                            Party Details
                          </Button>}
              </div>
              <FormMessage className=" col-start-3" />
            </div>
            <div className="grid grid-cols-[160px_1fr] items-center justify-start ">
              <div></div>
              <CurrentBalance />
            </div>
          </FormItem>
        )}
      />
    </>
  )
}

export default PartyLedgerForm

const CurrentBalance = () => {
  const form = useFormContext<ReceiptNoteForm>()
  const ledgerId = form.watch('partyLedger.id')
  const {
    data: currentBalance,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['currentBalance', ledgerId],
    queryFn: () => fetchLedgerBalanceService(ledgerId!),
    enabled: !!ledgerId,
  })
  if (isLoading) {
    return (
      <div className="italic text-sm">Current Balance : Calculating...</div>
    )
  }
  const { balance, nature } = currentBalance?.data ?? {}
  if (isError || balance === undefined || balance === null) {
    return (
      <div className="italic text-sm text-muted-foreground">
        Current Balance : —
      </div>
    )
  }

  return (
    <div className="italic text-sm">
      Current Balance :{Number(balance).toFixed(2)} {nature}
    </div>
  )
}
