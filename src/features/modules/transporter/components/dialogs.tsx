import { ActionDialog } from './action-dialog'
import { useState } from 'react'

type TransporterDialogType = 'invite' | 'add' | 'edit' | 'delete'

interface DialogsProps {
  initialOpen?: TransporterDialogType
}

export function Dialogs({ initialOpen }: DialogsProps = {}) {
  // If initialOpen is provided, use it; otherwise, dialog starts closed
  const openValue = initialOpen ?? null
  const [open, setOpen] = useState<TransporterDialogType | null>(openValue)

  return (
    <>
      {/* Dialog only renders when explicitly opened */}
      {open !== null && open === 'add' && (
        <ActionDialog
          key="dialogs-add"
          open={open === 'add'}
          onOpenChange={() => setOpen('add')}
        />
      )}
    </>
  )
}