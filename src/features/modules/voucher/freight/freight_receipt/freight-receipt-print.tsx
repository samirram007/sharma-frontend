import { IconPrinter } from '@tabler/icons-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { numberToWords } from '@/utils/helper'
import { date_format } from '@/utils/removeEmptyStrings'
import type { FreightVoucherSchema } from '../data/schema'
import type { VoucherSchema } from '../../data-schema/voucher-schema'

type Props = {
  receipt: VoucherSchema
  freight: FreightVoucherSchema
  /** All receipts recorded against this bill, including this one. */
  totalReceipts: number
}

type StatementProps = {
  receipts: VoucherSchema[]
  freight: FreightVoucherSchema
  /** All receipts recorded against this bill. */
  totalReceipts: number
}

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

const money = (value: unknown) => Number(value ?? 0).toFixed(2)

const paymentModeOf = (receipt: VoucherSchema) =>
  String(
    (receipt as any).paymentMode ?? (receipt as any).payment_mode ?? '-',
  ).replaceAll('_', ' ')

const printStyles = `
  @page { size: A5 portrait; margin: 10mm; }
  * { box-sizing: border-box; }
  body {
    font-family: "Courier New", Courier, monospace;
    color: #111;
    margin: 0;
    font-size: 13px;
  }
  .sheet { width: 100%; }
  .company { text-align: center; font-size: 20px; font-weight: 700; }
  .title {
    text-align: center;
    font-size: 15px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 2px;
    border-top: 2px solid #111;
    border-bottom: 2px solid #111;
    padding: 4px 0;
    margin: 6px 0 10px;
  }
  .row { display: flex; justify-content: space-between; gap: 12px; margin: 3px 0; }
  .label { color: #444; }
  .value { font-weight: 700; text-align: right; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th, td { border: 1px solid #111; padding: 5px 8px; text-align: left; }
  th { background: #eee; font-size: 12px; }
  td.amount, th.amount { text-align: right; font-weight: 700; }
  tfoot td { font-weight: 700; background: #f4f4f4; }
  .summary { margin-top: 12px; }
  .summary td { border: none; border-bottom: 1px dotted #999; padding: 4px 0; }
  .summary td.amount { border-bottom: 1px dotted #999; }
  .status {
    margin-top: 12px;
    border: 2px solid #111;
    padding: 6px;
    text-align: center;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 1px;
  }
  .words { margin-top: 10px; font-style: italic; }
  .footer {
    margin-top: 34px;
    display: flex;
    justify-content: space-between;
    font-size: 12px;
  }
  .sign { border-top: 1px solid #111; padding-top: 4px; width: 45%; text-align: center; }
`

const openPrintWindow = (html: string) => {
  const printWindow = window.open('', '_blank', 'width=700,height=900')
  if (!printWindow) {
    toast.error('Allow pop-ups to print the receipt')
    return
  }
  printWindow.document.open()
  printWindow.document.write(html)
  printWindow.document.close()
}

/**
 * Prints one receipt against a freight bill. The printed slip carries the
 * receipt details plus the bill's paid / due position so it can be handed to
 * the party as proof of payment.
 */
export const FreightReceiptPrintButton = ({
  receipt,
  freight,
  totalReceipts,
}: Props) => {
  const handlePrint = () => {
    const billAmount = Number(freight.amount ?? 0)
    const paid = Number(totalReceipts ?? 0)
    const due = Math.max(billAmount - paid, 0)
    const status = due <= 0.005 ? 'PAID' : paid > 0 ? 'PARTLY PAID' : 'DUE'
    const paymentMode = paymentModeOf(receipt)
    const amount = Number(receipt.amount ?? 0)
    const companyName = freight.company?.name ?? ''
    const voucherDate = receipt.voucherDate
      ? date_format(receipt.voucherDate)
      : ''

    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Freight Receipt ${escapeHtml(receipt.voucherNo)}</title>
<style>${printStyles}</style>
</head>
<body>
  <div class="sheet">
    ${companyName ? `<div class="company">${escapeHtml(companyName)}</div>` : ''}
    <div class="title">Freight Receipt</div>

    <div class="row">
      <span class="label">Receipt No:</span>
      <span class="value">${escapeHtml(receipt.voucherNo)}</span>
    </div>
    <div class="row">
      <span class="label">Receipt Date:</span>
      <span class="value">${escapeHtml(voucherDate)}</span>
    </div>
    <div class="row">
      <span class="label">Freight Bill No:</span>
      <span class="value">${escapeHtml(freight.voucherNo)}</span>
    </div>
    <div class="row">
      <span class="label">Party:</span>
      <span class="value">${escapeHtml(freight.partyLedger?.name)}</span>
    </div>

    <table>
      <thead>
        <tr><th>Description</th><th class="amount" style="width:90px">Amount</th></tr>
      </thead>
      <tbody>
        <tr>
          <td>Freight charges received (${escapeHtml(paymentMode)})</td>
          <td class="amount">${money(amount)}</td>
        </tr>
      </tbody>
    </table>

    <table class="summary">
      <tbody>
        <tr>
          <td>Bill Amount</td>
          <td class="amount">${money(billAmount)}</td>
        </tr>
        <tr>
          <td>Total Paid</td>
          <td class="amount">${money(paid)}</td>
        </tr>
        <tr>
          <td><strong>Balance Due</strong></td>
          <td class="amount"><strong>${money(due)}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="status">${status} &nbsp;|&nbsp; DUE: ${money(due)}</div>

    <div class="words">
      Rupees ${escapeHtml(numberToWords(amount))} only
    </div>

    <div class="footer">
      <div class="sign">Receiver's Signature</div>
      <div class="sign">For ${escapeHtml(companyName || 'the Company')}</div>
    </div>
  </div>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`

    openPrintWindow(html)
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="h-7 w-7"
      title="Print receipt"
      onClick={handlePrint}
    >
      <IconPrinter className="h-4 w-4" />
    </Button>
  )
}

/**
 * Prints every receipt recorded against a freight bill, with the bill amount,
 * total paid and balance due at the bottom.
 */
export const FreightReceiptStatementPrintButton = ({
  receipts,
  freight,
  totalReceipts,
}: StatementProps) => {
  const handlePrint = () => {
    const billAmount = Number(freight.amount ?? 0)
    const paid = Number(totalReceipts ?? 0)
    const due = Math.max(billAmount - paid, 0)
    const status = due <= 0.005 ? 'PAID' : paid > 0 ? 'PARTLY PAID' : 'DUE'
    const companyName = freight.company?.name ?? ''

    const rows = receipts
      .map((receipt, index) => {
        const receiptDate = receipt.voucherDate
          ? date_format(receipt.voucherDate)
          : ''
        return `<tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(receipt.voucherNo)}</td>
          <td>${escapeHtml(receiptDate)}</td>
          <td>${escapeHtml(paymentModeOf(receipt))}</td>
          <td class="amount">${money(receipt.amount)}</td>
        </tr>`
      })
      .join('')

    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Freight Receipt Statement ${escapeHtml(freight.voucherNo)}</title>
<style>${printStyles}</style>
</head>
<body>
  <div class="sheet">
    ${companyName ? `<div class="company">${escapeHtml(companyName)}</div>` : ''}
    <div class="title">Freight Receipt Statement</div>

    <div class="row">
      <span class="label">Freight Bill No:</span>
      <span class="value">${escapeHtml(freight.voucherNo)}</span>
    </div>
    <div class="row">
      <span class="label">Party:</span>
      <span class="value">${escapeHtml(freight.partyLedger?.name)}</span>
    </div>
    <div class="row">
      <span class="label">Receipts:</span>
      <span class="value">${receipts.length}</span>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:28px">#</th>
          <th>Receipt No</th>
          <th>Date</th>
          <th>Mode</th>
          <th class="amount" style="width:80px">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rows || '<tr><td colspan="5">No receipts recorded</td></tr>'}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="4">Total Paid</td>
          <td class="amount">${money(paid)}</td>
        </tr>
      </tfoot>
    </table>

    <table class="summary">
      <tbody>
        <tr>
          <td>Bill Amount</td>
          <td class="amount">${money(billAmount)}</td>
        </tr>
        <tr>
          <td><strong>Balance Due</strong></td>
          <td class="amount"><strong>${money(due)}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="status">${status} &nbsp;|&nbsp; DUE: ${money(due)}</div>

    <div class="words">
      Rupees ${escapeHtml(numberToWords(paid))} only received
    </div>

    <div class="footer">
      <div class="sign">Receiver's Signature</div>
      <div class="sign">For ${escapeHtml(companyName || 'the Company')}</div>
    </div>
  </div>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`

    openPrintWindow(html)
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-7 gap-1 text-xs"
      title="Print statement of all receipts"
      disabled={receipts.length === 0}
      onClick={handlePrint}
    >
      <IconPrinter className="h-4 w-4" />
      Print Statement
    </Button>
  )
}
