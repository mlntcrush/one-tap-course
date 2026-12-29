'use client'

import { XIcon } from 'lucide-react'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { cn } from '@/lib/utils'

export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  bodyClassName,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: React.ReactNode
  children?: React.ReactNode
  footer?: React.ReactNode
  bodyClassName?: string
}) {
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      showSwipeHandle
    >
      <DrawerContent className="mx-auto w-full max-w-[480px]">
        <DrawerHeader className="flex-row items-start justify-between gap-2 px-4 pt-2 group-data-[swipe-axis=y]/drawer-popup:text-left">
          <div className="flex min-w-0 flex-col gap-1 pt-2">
            <DrawerTitle className="text-lg font-bold text-balance">{title}</DrawerTitle>
            {description ? (
              <DrawerDescription className="text-left text-sm leading-relaxed text-pretty text-muted-foreground">
                {description}
              </DrawerDescription>
            ) : null}
          </div>
          <DrawerClose
            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            aria-label="닫기"
          >
            <XIcon className="size-5" aria-hidden="true" />
          </DrawerClose>
        </DrawerHeader>
        <div data-sheet-body className={cn('min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-4', bodyClassName)}>
          {children}
        </div>
        {footer ? (
          <div className="flex shrink-0 gap-2 border-t border-border px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : null}
      </DrawerContent>
    </Drawer>
  )
}
