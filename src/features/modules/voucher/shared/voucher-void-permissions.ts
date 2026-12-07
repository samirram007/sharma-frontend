import { FEATURES } from '@/data/features'
import { useAuth } from '@/features/auth/contexts/AuthContext'

/**
 * Roles that bypass feature checks — mirrors
 * App\Http\Middleware\RequireFeaturePermission::SUPERADMIN_ROLE_CODES, so the
 * UI never hides an action the backend would still allow.
 */
const BYPASS_ROLE_CODES = new Set(['SUPER_ADMIN', 'ADMIN', 'DEVELOPER'])

/**
 * Whether the signed-in user may delete (void) vouchers from the day book.
 *
 * The backend enforces the same code (`VOUCHER_VOID`) on the void preview and
 * void POST routes; this flag only decides whether the row action is offered.
 * Developer, Super Admin, and Admin always get it, every other role needs the grant
 * from Roles & Permissions.
 */
export function useVoucherVoidPermission(): boolean {
  const { permissions, user } = useAuth()

  const bypass = !!user?.roles?.some(
    (role) => !!role.code && BYPASS_ROLE_CODES.has(role.code),
  )

  return bypass || permissions.includes(FEATURES.VOUCHER_VOID)
}
