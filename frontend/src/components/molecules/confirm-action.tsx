'use client';

import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Feedback } from './feedback';

/** A focused confirmation sheet for actions that are hard to undo. */
export function ConfirmAction({ open, title, description, actionLabel, cancelLabel = 'Cancel', destructive = false, pending, error, onConfirm, onClose }: {
  open: boolean;
  title: string;
  description: string;
  actionLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  pending: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return <Drawer open={open} onOpenChange={(value) => { if (!value && !pending) onClose(); }}>
    <DrawerContent className="mx-auto max-w-lg">
      <DrawerHeader className="items-center gap-2 px-6 pt-6 text-center md:items-start md:text-left">
        {destructive && <span className="mb-2 flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600"><TriangleAlert className="size-5" /></span>}
        <DrawerTitle className="text-lg font-semibold">{title}</DrawerTitle>
        <DrawerDescription>{description}</DrawerDescription>
      </DrawerHeader>
      {error && <div className="px-6 pt-4"><Feedback message={error} /></div>}
      <DrawerFooter className="flex-col-reverse gap-2 px-6 pb-6 pt-6 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>{cancelLabel}</Button>
        <Button
          type="button"
          disabled={pending}
          onClick={onConfirm}
          className={destructive ? 'bg-red-600 text-white hover:bg-red-700' : undefined}
        >
          {pending ? 'Working…' : actionLabel}
        </Button>
      </DrawerFooter>
    </DrawerContent>
  </Drawer>;
}
