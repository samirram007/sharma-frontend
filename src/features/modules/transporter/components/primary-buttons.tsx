import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { ActionDialog } from './action-dialog'
import type { Transporter } from '../data/schema'
import { Route as TransporterDetailRoute } from '@/routes/_protected/masters/party/_layout/transporter/_layout/$id'

import { IconPlus, IconTransformPoint, IconUserPlus } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'

type TransporterDialogType = 'invite' | 'add' | 'edit' | 'delete'

interface PrimaryButtonsProps {
  isModal?: boolean
  type?: 'icon' | 'text'
  /** Called with the created transporter (modal mode only). */
  onCreated?: (transporter: Transporter) => void
}

export function PrimaryButtons({
  isModal = false,
  type = 'text',
  onCreated,
}: PrimaryButtonsProps) {
  const [open, setOpen] = useState<TransporterDialogType | null>(null)
  return (
    <div className="flex gap-2">
      {isModal ? (
        <TransporterModalPrimaryButtons type={type} setOpen={setOpen} />
      ) : (
        <Button asChild className="space-x-1">
          <Link to={TransporterDetailRoute.to} params={{ id: 'new' }}>
            <span>Add Transporter</span>
            <IconUserPlus size={18} />
          </Link>
        </Button>
      )}
      {isModal && (
        <ActionDialog
          open={open === 'add'}
          onOpenChange={(state) => setOpen(state ? 'add' : null)}
          onCreated={onCreated}
        />
      )}
    </div>
  )
}

export const TransporterModalPrimaryButtons = ({
  type,
  setOpen,
}: {
  type?: 'icon' | 'text'
  setOpen: React.Dispatch<React.SetStateAction<TransporterDialogType | null>>
}) => {
  return (
    <div className="flex gap-2">
      <Button
        className="space-x-1"
        size={"sm"}
        variant={"outline"}
        title="Add Transporter"
        onClick={() => setOpen('add')}
      >
        {type === 'icon' ? (
          <IconPlus size={18} className="h-4" />
        ) : (
          <>
            <span>Add Transporter</span> <IconTransformPoint size={18} />
          </>
        )}
      </Button>
    </div>
  )
}