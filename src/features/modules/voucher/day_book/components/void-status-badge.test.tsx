import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import VoidStatusBadge from './void-status-badge'
import type { DayBookSchema } from '../data/schema'

// The chip navigates to the Reversing Journal; the router itself is not under
// test here, only the path it is asked to open.
const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }))
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
}))

const makeRow = (overrides: Record<string, unknown> = {}): DayBookSchema =>
  ({
    id: 10153,
    voucherNo: 'DLNT-9038',
    voucherDate: new Date('2026-06-15T00:00:00'),
    voucherTypeId: 2001,
    voucherType: { id: 2001, name: 'Delivery Note' },
    voucherEntries: [],
    isVoided: true,
    ...overrides,
  }) as unknown as DayBookSchema

describe('Day Book voided row status', () => {
  beforeEach(() => {
    navigate.mockClear()
  })

  it('shows the Void badge and links to the reversing journal that cancelled it', () => {
    render(
      <VoidStatusBadge
        row={makeRow({
          reversalVoucherId: 10155,
          reversalVoucherNo: 'RVJL-1',
          voidReason: 'Duplicate delivery note',
          voidedAt: '2026-12-06T10:15:00',
        })}
      />,
    )

    expect(screen.getByText('Void')).toBeTruthy()

    const reversal = screen.getByRole('button', { name: /RVJL-1/ })
    expect(reversal.getAttribute('title')).toBe(
      'Open the reversing journal that cancelled this voucher',
    )

    fireEvent.click(reversal)
    expect(navigate).toHaveBeenCalledOnce()
    expect(navigate).toHaveBeenCalledWith({
      to: '/transactions/vouchers/reversing_journal/10155',
    })
  })

  it('falls back to a generic label when the reversal number is missing', () => {
    render(<VoidStatusBadge row={makeRow({ reversalVoucherId: 10155 })} />)

    const reversal = screen.getByRole('button', { name: /Reversal/ })
    fireEvent.click(reversal)

    expect(navigate).toHaveBeenCalledWith({
      to: '/transactions/vouchers/reversing_journal/10155',
    })
  })

  it('renders the badge alone when no reversal was posted', () => {
    render(<VoidStatusBadge row={makeRow()} />)

    expect(screen.getByText('Void')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
