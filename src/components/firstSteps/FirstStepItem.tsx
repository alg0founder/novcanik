import type { ReactNode } from 'react'
import { Check, ChevronRight } from 'lucide-react'

interface FirstStepItemProps {
  number: number
  title: string
  description: string
  /** Replaces the description once the step is done. */
  result: string
  isDone: boolean
  isCurrent: boolean
  /** Makes the whole unfinished step a button. Leave out when `children` holds the controls. */
  onOpen?: () => void
  children?: ReactNode
}

const LAYOUT = 'grid w-full text-left content-start gap-x-3.5 grid-cols-[28px_minmax(0,1fr)_20px] px-4.5 @md:px-6 py-3.5 @4xl:h-full @4xl:grid-cols-[28px_minmax(0,1fr)] @4xl:gap-y-3 @4xl:py-5'

function markClass(isDone: boolean, isCurrent: boolean): string {
  if (isDone) return 'bg-green-400/15 text-green-400'
  return isCurrent ? 'border-[1.5px] border-orange-500 text-orange-400' : 'border-[1.5px] border-slate-600 text-slate-400'
}

export function FirstStepItem({
  number, title, description, result, isDone, isCurrent, onOpen, children,
}: FirstStepItemProps) {
  const isLater = !isDone && !isCurrent
  const content = (
    <>
      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-semibold ${markClass(isDone, isCurrent)}`}>
        {isDone ? <><Check size={15} aria-hidden="true" /><span className="sr-only">Završeno</span></> : number}
      </span>
      <span className="block @4xl:col-span-2 @4xl:row-start-2">
        <span className={`block leading-7 text-[15px] ${isDone ? 'font-medium text-slate-400' : 'font-semibold text-white'}`}>{title}</span>
        <span className={`block text-sm ${isDone ? 'text-[#e1e2e7]' : 'text-slate-400'} ${isLater ? '@max-md:hidden' : ''}`}>
          {isDone ? result : description}
        </span>
        {children}
      </span>
      {!isDone && onOpen && (
        <ChevronRight size={20} aria-hidden="true"
          className={`mt-1 @4xl:row-start-1 @4xl:col-start-2 @4xl:justify-self-end ${isCurrent ? 'text-orange-400' : 'text-slate-500'}`} />
      )}
    </>
  )

  return (
    <li aria-current={isCurrent ? 'step' : undefined}
      className="border-t first:border-t-0 border-white/5 @4xl:border-t-0 @4xl:border-l @4xl:first:border-l-0">
      {!isDone && onOpen
        ? <button type="button" onClick={onOpen} className={`${LAYOUT} hover:bg-white/5 transition-colors`}>{content}</button>
        : <div className={LAYOUT}>{content}</div>}
    </li>
  )
}
