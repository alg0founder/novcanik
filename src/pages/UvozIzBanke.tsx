import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

import { BankFilePicker } from '../components/bankImport/BankFilePicker'
import { DraftReview } from '../components/bankImport/DraftReview'
import { useAuth } from '../hooks/useAuth'
import { useBankImport } from '../hooks/useBankImport'
import { useCategories } from '../hooks/useCategories'
import { loadDraft } from '../lib/bankImport/api'
import { BankFileError } from '../lib/bankImport/c24Csv'

const BANK_CURRENCY = '€'
const LINK_CLASS = 'inline-flex items-center gap-1 min-h-11 text-sm text-slate-400 hover:text-slate-200 transition-colors'

function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return `${day}. ${month}. ${year}.`
}

export function UvozIzBanke() {
  const navigate = useNavigate()
  const { currency } = useAuth()
  const { hasAccess, draft, dispatch, isSaving, saveError, importDraft } = useBankImport()
  const { categories, loading, error: categoriesError } = useCategories()
  const [isPicking, setIsPicking] = useState(false)
  const isMounted = useRef(true)

  // A save can finish after the user opened another page; it must not pull them back.
  useEffect(() => {
    isMounted.current = true
    return () => { isMounted.current = false }
  }, [])

  // A category may have been deleted in Podešavanja while the draft was open.
  useEffect(() => {
    if (!loading && !categoriesError) dispatch({ type: 'dropMissingCategories', categories })
  }, [categories, loading, categoriesError, dispatch])

  if (hasAccess === false) return <Navigate to="/transakcije" replace />
  if (hasAccess === null || loading) {
    return <div className="w-6 h-6 mx-auto mt-24 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
  }

  const handleFile = async (file: File): Promise<string | null> => {
    if (currency !== BANK_CURRENCY) return 'Izvod je u evrima. Prvo u Podešavanjima izaberi valutu €.'
    try {
      dispatch({ type: 'start', ...await loadDraft(file) })
      setIsPicking(false)
      return null
    } catch (e) {
      return e instanceof BankFileError ? e.message : 'Izvod nije učitan. Proveri internet i pokušaj ponovo.'
    }
  }

  const handleImport = async (): Promise<void> => {
    const importResult = await importDraft()
    if (importResult && isMounted.current) navigate('/transakcije', { state: { importResult } })
  }

  const showReview = draft !== null && !isPicking
  return (
    <div>
      <div className="flex items-center justify-between">
        <Link to="/transakcije" className={LINK_CLASS}><ChevronLeft size={16} />Transakcije</Link>
        {draft && (
          <button type="button" onClick={() => setIsPicking(v => !v)} disabled={isSaving} className={LINK_CLASS}>
            {isPicking ? 'Nazad na pregled' : 'Izaberi drugi fajl'}
          </button>
        )}
      </div>
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-white">Uvoz iz banke</h1>
        {showReview && (
          <p className="text-sm text-slate-400 mt-1">
            Izvod od {formatDate(draft.rows[draft.rows.length - 1].date)} do {formatDate(draft.rows[0].date)}
            {draft.skippedCount > 0 && ` Preskočene su stavke koje su već obrađene: ${draft.skippedCount}.`}
          </p>
        )}
      </div>
      {categoriesError && <p role="alert" className="text-sm text-red-400 mb-4">{categoriesError}</p>}
      {showReview
        ? <DraftReview draft={draft} dispatch={dispatch} categories={categories} currency={currency} isSaving={isSaving} error={saveError} onImport={handleImport} />
        : <BankFilePicker onFile={handleFile} />}
    </div>
  )
}
