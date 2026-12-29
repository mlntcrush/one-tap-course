'use client'

import { useEffect } from 'react'
import { AppProvider, useApp } from './app-state'
import { InputScreen } from './input-screen'
import { ResultScreen } from './result-screen'
import { AiResultSheet } from './sheets/ai-result-sheet'
import {
  AiUnavailableSheet,
  DepartureSheet,
  PasteSheet,
  PlaceSettingsSheet,
} from './sheets/input-sheets'
import { ReorderSheet } from './sheets/reorder-sheet'
import { NoLocationSheet, SegmentSheet, VisitedSheet } from './sheets/result-sheets'
import { SearchSheet } from './sheets/search-sheet'
import { Toast } from './toast'
import { kakaoSearch } from '@/lib/places/kakao-search'

export function CourseApp() {
  return (
    <AppProvider search={kakaoSearch}>
      <Shell />
    </AppProvider>
  )
}

function Shell() {
  const { state, patch } = useApp()

  useEffect(() => {
    if (!state.toast) return
    const t = window.setTimeout(() => patch({ toast: null }), 3500)
    return () => window.clearTimeout(t)
  }, [state.toast, patch])

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px] bg-background">
      {state.screen === 'input' ? <InputScreen /> : null}
      {state.screen === 'result' ? <ResultScreen /> : null}

      <SearchSheet />
      <PlaceSettingsSheet />
      <DepartureSheet />
      <PasteSheet />
      <AiResultSheet />
      <AiUnavailableSheet />
      <SegmentSheet />
      <ReorderSheet />
      <VisitedSheet />
      <NoLocationSheet />

      <Toast />
    </div>
  )
}
