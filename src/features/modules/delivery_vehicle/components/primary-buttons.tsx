import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { ActionDialog } from './action-dialog'
import type { DeliveryVehicle } from '../data/schema'
import { Route as TransporterDetailRoute } from '@/routes/_protected/masters/party/_layout/transporter/_layout/$id'

import { IconPlus } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'

type DeliveryVehicleDialogType = 'invite' | 'add' | 'edit' | 'delete'

interface PrimaryButtonsProps {
  isModal?: boolean
  type?: 'icon' | 'text'
  /** Called with the created vehicle (modal mode only). */
  onCreated?: (vehicle: DeliveryVehicle) => void
}

export function PrimaryButtons({
  isModal = false,
  type = 'text',
  onCreated,
}: PrimaryButtonsProps) {
  const [open, setOpen] = useState<DeliveryVehicleDialogType | null>(null)
  return (
    <div className="flex gap-2">
      {isModal ? (
        <DeliveryVehicleModalPrimaryButtons type={type} setOpen={setOpen} />
      ) : (
        <Button asChild className="space-x-1">
          <Link to={TransporterDetailRoute.to} params={{ id: 'new' }}>
            <span>Add Delivery Vehicle</span>
            <IconPlus size={18} />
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

export const DeliveryVehicleModalPrimaryButtons = ({
  type,
  setOpen,
}: {
  type?: 'icon' | 'text'
  setOpen: React.Dispatch<React.SetStateAction<DeliveryVehicleDialogType | null>>
}) => {
  return (
    <div className="flex gap-2">
      <Button
        className="space-x-1"
        size={"sm"}
        variant={"outline"}
        title="Add Delivery Vehicle"
        onClick={() => setOpen('add')}
      >
        {type === 'icon' ? (
          <IconPlus />
        ) : (
          <>
            <span>Add Delivery Vehicle</span> <IconPlus size={18} />
          </>
        )}
      </Button>
    </div>
  )
}