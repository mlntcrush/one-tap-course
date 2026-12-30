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
      {/* 화면 끝에서 10px 띄운다. after는 시트를 화면 아래까지 이어 붙이는 바탕이라 끈다. */}
      <DrawerContent className="mx-auto w-[calc(100%-20px)] max-w-[460px] text-base [--drawer-inset:10px] after:hidden data-[swipe-direction=down]:rounded-4xl data-[swipe-direction=down]:border-0">
        <DrawerHeader className="flex-row items-start justify-between gap-2 px-5 pt-1 group-data-[swipe-axis=y]/drawer-popup:text-left">
          <div className="flex min-w-0 flex-col gap-1 pt-2">
            <DrawerTitle className="text-xl font-bold tracking-tight text-balance break-keep wrap-anywhere">{title}</DrawerTitle>
            {description ? (
              <DrawerDescription className="text-left text-base text-pretty break-keep text-muted-foreground">
                {description}
              </DrawerDescription>
            ) : null}
          </div>
          <DrawerClose
            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            aria-label="닫기"
          >
            <XIcon className="size-5" aria-hidden="true" />
          </DrawerClose>
        </DrawerHeader>
        <div data-sheet-body className={cn('min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-5', bodyClassName)}>
          {children}
        </div>
        {footer ? (
          <div className="flex shrink-0 gap-2 px-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : null}
      </DrawerContent>
    </Drawer>
  )
}
