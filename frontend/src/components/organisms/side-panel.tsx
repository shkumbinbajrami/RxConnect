'use client';

import type { CSSProperties } from 'react';
import { X } from 'lucide-react';
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';

/**
 * A right-hand panel for viewing a record or filling in a form without leaving the list.
 * Keeps the list visible behind it, so people never lose their place.
 */
export function SidePanel({ open, onClose, title, description, badge, width = '40rem', footer, children }: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  width?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const style = { '--drawer-content-width': `min(100vw, ${width})` } as CSSProperties;
  return <Drawer open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }} swipeDirection="right">
    <DrawerContent style={style}>
      <DrawerHeader className="border-b border-slate-200 px-5 py-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <DrawerTitle className="text-lg font-semibold sm:text-xl">{title}</DrawerTitle>
            {description && <DrawerDescription>{description}</DrawerDescription>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {badge}
            <DrawerClose className="flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Close panel">
              <X className="size-5" />
            </DrawerClose>
          </div>
        </div>
      </DrawerHeader>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      {footer && <div className="shrink-0 border-t border-slate-200 bg-slate-50/60 px-5 py-4 sm:px-6">{footer}</div>}
    </DrawerContent>
  </Drawer>;
}
