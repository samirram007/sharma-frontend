import { requireAnyRoleOrPermission } from '@/lib/auth'
import { FEATURES } from '@/data/features'
import ReversingJournalList from '@/features/modules/voucher/reversing_journal/list'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/_protected/transactions/_provider/vouchers/_layout/reversing_journal/',
)({
  beforeLoad: requireAnyRoleOrPermission(
    ['SUPER_ADMIN', 'ADMIN', 'DEVELOPER'],
    [FEATURES.REVERSING_JOURNAL_VIEW, FEATURES.VOUCHERS_MENU_VIEW],
  ),
  component: ReversingJournalList,
})
