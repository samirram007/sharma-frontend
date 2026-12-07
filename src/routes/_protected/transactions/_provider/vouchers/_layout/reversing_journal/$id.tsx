import { requireAnyRoleOrPermission } from '@/lib/auth'
import { FEATURES } from '@/data/features'
import ReversingJournalView from '@/features/modules/voucher/reversing_journal'
import { reverseJournalQueryOptions } from '@/features/modules/voucher/reverse_journal/data/queryOptions'
import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Loader } from 'lucide-react'
import z from 'zod'

const paramsSchema = z.object({
  id: z.union([
    z.literal('new'),
    z.coerce.number().refine((n) => !Number.isNaN(n), {
      message: 'Invalid number',
    }),
  ]),
})

export const Route = createFileRoute(
  '/_protected/transactions/_provider/vouchers/_layout/reversing_journal/$id',
)({
  params: {
    parse: (params) => paramsSchema.parse(params),
    stringify: ({ id }) => ({ id: `${id}` }),
  },
  beforeLoad: requireAnyRoleOrPermission(
    ['SUPER_ADMIN', 'ADMIN', 'DEVELOPER'],
    [FEATURES.REVERSING_JOURNAL_VIEW, FEATURES.VOUCHERS_MENU_VIEW],
  ),
  loader: ({ context, params: { id } }) => {
    if (id === 'new') return null
    return context.queryClient.ensureQueryData(reverseJournalQueryOptions(id))
  },
  component: RouteComponent,
  errorComponent: () => (
    <div className="p-4 text-sm text-destructive">
      Error loading reversing journal voucher.
    </div>
  ),
  pendingComponent: () => <Loader className="m-6 animate-spin" />,
})

function RouteComponent() {
  const { id } = Route.useParams()
  if (id === 'new') return <ReversingJournalView />

  const { data: reverseJournal } = useSuspenseQuery(
    reverseJournalQueryOptions(id),
  )
  return <ReversingJournalView currentRow={reverseJournal?.data} />
}
