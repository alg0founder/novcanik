import { useEffect, useRef, useState } from 'react'

import { useFirstStepsVisibility } from '../../hooks/useFirstStepsVisibility'
import { FirstStepsCard } from './FirstStepsCard'

const UNDO_VISIBLE_MS = 15000

interface FirstStepsProps {
  refreshKey: number
  onAddIncome: () => void
}

/** Getting-started card for new accounts. Renders nothing once it was closed or finished. */
export function FirstSteps({ refreshKey, onAddIncome }: FirstStepsProps) {
  const { isVisible, error, setVisible } = useFirstStepsVisibility()
  const [canUndo, setCanUndo] = useState(false)
  const undoButton = useRef<HTMLButtonElement>(null)

  // Moves the keyboard to the undo button, since the closed card took the focus with it,
  // and hides the message after a while.
  useEffect(() => {
    if (!canUndo) return
    undoButton.current?.focus({ preventScroll: true })
    const timer = setTimeout(() => setCanUndo(false), UNDO_VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [canUndo])

  const dismiss = async (): Promise<void> => {
    if (await setVisible(false)) setCanUndo(true)
  }

  const undo = (): void => {
    setCanUndo(false)
    void setVisible(true)
  }

  return (
    <>
      {error && <p role="alert" className="text-sm text-red-400 px-1">{error}</p>}
      {isVisible && (
        <FirstStepsCard refreshKey={refreshKey} onAddIncome={onAddIncome}
          onDismiss={() => void dismiss()} onFinish={() => void setVisible(false)} />
      )}
      {canUndo && !isVisible && (
        <div role="status" className="fixed z-40 inset-x-4 bottom-22 md:bottom-7 md:left-[calc(50%+8rem)] md:right-auto md:-translate-x-1/2 flex items-center justify-between gap-2 min-h-11 pl-4 pr-1.5 rounded-xl bg-[#2a3138] border border-white/10 shadow-xl text-sm">
          <span>Prvi koraci su zatvoreni.</span>
          <button ref={undoButton} type="button" onClick={undo} className="min-h-11 px-3 font-semibold text-orange-400 hover:text-orange-300">Vrati</button>
        </div>
      )}
    </>
  )
}
