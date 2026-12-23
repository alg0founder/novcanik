import { useEffect } from 'react'

import type { DraftNotice } from '../../lib/bankImport/draftReducer'

const VISIBLE_MS = 6000

interface UndoNoticeProps {
  notice: DraftNotice
  onUndo: () => void
  onExpire: () => void
}

export function UndoNotice({ notice, onUndo, onExpire }: UndoNoticeProps) {
  // Hides the message after a while; a new message restarts the clock.
  useEffect(() => {
    const timer = setTimeout(onExpire, VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [notice, onExpire])

  return (
    <div role="status" className="fixed z-40 inset-x-4 bottom-44 md:bottom-28 lg:bottom-24 md:left-[calc(50%+8rem)] md:right-auto md:-translate-x-1/2 flex items-center justify-between gap-2 min-h-11 pl-4 pr-1.5 rounded-xl bg-[#2a3138] border border-white/10 shadow-xl text-sm">
      <span>{notice.text}</span>
      <button type="button" onClick={onUndo} className="min-h-11 px-3 font-semibold text-orange-400 hover:text-orange-300">Poništi</button>
    </div>
  )
}
