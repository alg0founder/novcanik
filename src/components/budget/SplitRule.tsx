/** Explains the 50/20/20/10 rule and how the sliders express it. */
export function SplitRule() {
  return (
    <div className="p-5 bg-[#111418] border-l-4 border-orange-500 rounded-xl flex gap-4 items-start">
      <div className="w-5 h-5 rounded-full bg-orange-500/20 flex items-center justify-center shrink-0 mt-0.5">
        <div className="w-2 h-2 rounded-full bg-orange-500" />
      </div>
      <div>
        <h4 className="text-sm font-bold text-white mb-1">Pravilo podele (50/20/20/10)</h4>
        <p className="text-xs text-slate-400 leading-relaxed">
          <span className="text-orange-400 font-bold">50%</span> → računi i obaveze,{' '}
          <span className="text-orange-400 font-bold">20%</span> → trošenje,{' '}
          <span className="text-orange-400 font-bold">20%</span> → investiranje/štednja,{' '}
          <span className="text-orange-400 font-bold">10%</span> → davanje.
        </p>
        <p className="text-xs text-slate-500 leading-relaxed mt-1">
          Slajderi dele ono što ostane posle računa. Isto pravilo izraženo od ostatka:{' '}
          <span className="text-orange-400 font-bold">40%</span> trošenje,{' '}
          <span className="text-orange-400 font-bold">40%</span> investiranje,{' '}
          <span className="text-orange-400 font-bold">20%</span> davanje.
        </p>
      </div>
    </div>
  )
}
