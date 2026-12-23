import { useState, type ChangeEvent } from 'react'
import { Upload } from 'lucide-react'

interface BankFilePickerProps {
  /** Resolves to an error message, or null when the file was read. */
  onFile: (file: File) => Promise<string | null>
}

export function BankFilePicker({ onFile }: BankFilePickerProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleChange = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    setError(null)
    setIsLoading(true)
    const message = await onFile(file)
    // Lets the same file be chosen again after an error.
    input.value = ''
    setError(message)
    setIsLoading(false)
  }

  return (
    <div className="border border-dashed border-white/20 rounded-xl bg-[#111418] px-6 py-16 text-center">
      <Upload size={34} strokeWidth={1.75} className="mx-auto text-slate-300" />
      <h2 className="font-display text-xl font-bold text-white mt-4 mb-1.5">Izaberi izvod iz C24</h2>
      <p className="text-sm text-slate-400 mb-6">U banci izaberi format CSV (Semikolon-separiert).</p>
      <label className={`inline-flex items-center justify-center min-h-11 px-5 rounded-xl bg-orange-500 text-[#2d1600] font-bold transition-colors focus-within:ring-2 focus-within:ring-orange-300 ${
        isLoading ? 'opacity-60 cursor-wait' : 'cursor-pointer hover:bg-orange-600'
      }`}>
        {isLoading ? 'Čitam izvod...' : 'Izaberi fajl'}
        <input type="file" accept=".csv,text/csv" disabled={isLoading} onChange={handleChange} className="sr-only" />
      </label>
      {error && <p role="alert" className="text-sm text-red-400 mt-5">{error}</p>}
    </div>
  )
}
