import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Search } from 'lucide-react'

import { renderCategoryIcon } from '../../lib/renderCategoryIcon'
import type { Category } from '../../types'

const FALLBACK_COLOR = '#64748b'
/** Tallest the open list gets, plus the fixed bar it must not slide under. */
const MENU_SPACE_PX = 380

interface CategoryDropdownProps {
  categories: Category[]
  value: string
  onChange: (id: string) => void
  /** Opens over the page instead of pushing the content below it down. */
  isFloating?: boolean
  /** Without it, a category is required and "Bez kategorije" is not offered. */
  hasNoneOption?: boolean
  placeholder?: string
  ariaLabel?: string
}

function CategoryLabel({ category }: { category: Category }) {
  const color = category.color ?? FALLBACK_COLOR
  return (
    <>
      <span className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center" style={{ backgroundColor: color + '33' }}>
        {renderCategoryIcon(category.icon, 12, color)}
      </span>
      <span className="truncate">{category.name}</span>
    </>
  )
}

export function CategoryDropdown({
  categories, value, onChange, isFloating = false, hasNoneOption = true, placeholder = 'Bez kategorije', ariaLabel,
}: CategoryDropdownProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [opensUp, setOpensUp] = useState(false)
  const [search, setSearch] = useState('')
  const selected = categories.find(c => c.id === value)

  // Clears the search each time the list closes.
  useEffect(() => {
    if (!open) setSearch('')
  }, [open])

  // A floating list closes on a click elsewhere or on Escape.
  useEffect(() => {
    if (!open || !isFloating) return
    const handlePointer = (e: PointerEvent): void => {
      if (e.target instanceof Node && !rootRef.current?.contains(e.target)) setOpen(false)
    }
    const handleKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open, isFloating])

  const toggle = (): void => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect) setOpensUp(window.innerHeight - rect.bottom < MENU_SPACE_PX && rect.top > MENU_SPACE_PX / 2)
    setOpen(v => !v)
  }

  const choose = (id: string): void => {
    onChange(id)
    setOpen(false)
    if (isFloating) buttonRef.current?.focus()
  }

  const query = search.trim().toLowerCase()
  const filtered = query ? categories.filter(c => c.name.toLowerCase().includes(query)) : categories
  const showNone = hasNoneOption && (!query || 'bez kategorije'.includes(query))
  const isMissing = !hasNoneOption && !selected
  const menuPosition = isFloating ? `absolute z-40 inset-x-0 ${opensUp ? 'bottom-full mb-1' : 'top-full mt-1'}` : 'mt-1'

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={ariaLabel && `${ariaLabel}: ${selected?.name ?? placeholder}`}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 border rounded-xl bg-slate-800/50 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 ${
          isMissing ? 'border-orange-400/60 hover:border-orange-400' : 'border-slate-700 hover:border-slate-600'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 text-[#e1e2e7]">
          {selected
            ? <CategoryLabel category={selected} />
            : <span className={isMissing ? 'text-orange-400' : 'text-slate-500'}>{placeholder}</span>}
        </span>
        {open
          ? <ChevronUp size={15} className="text-slate-500 shrink-0" />
          : <ChevronDown size={15} className="text-slate-500 shrink-0" />}
      </button>

      {open && (
        <div className={`${menuPosition} bg-slate-800 border border-slate-700 rounded-xl overflow-hidden shadow-xl`}>
          <div className="px-3 py-2 border-b border-slate-700">
            <div className="flex items-center gap-2 px-2 py-1.5 bg-slate-700/50 rounded-lg">
              <Search size={13} className="text-slate-500 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Pretraži kategorije..."
                className="flex-1 min-w-0 bg-transparent text-base sm:text-sm text-[#e1e2e7] placeholder-slate-500 focus:outline-none"
              />
            </div>
          </div>
          <div className={`${isFloating ? 'max-h-60' : 'max-h-44'} overflow-y-auto [color-scheme:dark]`}>
            {showNone && (
              <button
                type="button"
                onClick={() => choose('')}
                className={`w-full flex items-center gap-2 px-3 py-2.5 text-sm transition-colors hover:bg-slate-700 ${
                  !value ? 'text-orange-400 bg-orange-500/10' : 'text-slate-400'
                }`}
              >
                Bez kategorije
              </button>
            )}
            {filtered.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => choose(c.id)}
                className={`w-full flex items-center gap-2 px-3 py-2.5 text-sm text-left transition-colors hover:bg-slate-700 ${
                  value === c.id ? 'text-orange-400 bg-orange-500/10' : 'text-[#e1e2e7]'
                }`}
              >
                <CategoryLabel category={c} />
              </button>
            ))}
            {filtered.length === 0 && !showNone && (
              <p className="px-3 py-3 text-sm text-slate-500 text-center">Nema rezultata</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
