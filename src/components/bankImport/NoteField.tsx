import { useLayoutEffect, useRef } from 'react'

interface NoteFieldProps {
  value: string
  onChange: (value: string) => void
}

/** Note that reads like text and grows with it, so long bank names are never cut. */
export function NoteField({ value, onChange }: NoteFieldProps) {
  const ref = useRef<HTMLTextAreaElement>(null)

  // Fits the height to the text after every edit and on a width change.
  useLayoutEffect(() => {
    const fit = (): void => {
      const el = ref.current
      if (!el) return
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight + 2}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [value])

  return (
    <textarea
      ref={ref}
      rows={1}
      maxLength={500}
      aria-label="Beleška"
      placeholder="Bez opisa"
      value={value}
      onChange={e => onChange(e.target.value.replace(/\n/g, ' '))}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
      className="block w-full min-h-11 -ml-2.5 p-2.5 resize-none overflow-hidden rounded-lg border border-transparent bg-transparent text-base lg:text-sm leading-[22px] lg:leading-[22px] font-medium text-white placeholder-slate-600 underline decoration-dotted decoration-slate-500 underline-offset-[5px] hover:border-white/10 focus:no-underline focus:bg-slate-800/50 focus:border-orange-500 focus:outline-none"
    />
  )
}
