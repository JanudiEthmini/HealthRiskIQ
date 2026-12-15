export default function KpiCard({ title, value, subtitle }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200
      p-5 shadow-sm">

      <p className="text-sm text-slate-500">
        {title}
      </p>

      <h2 className="text-3xl font-bold text-[#142a46] mt-3">
        {value}
      </h2>

      {subtitle && (
        <p className="text-xs text-slate-400 mt-2">
          {subtitle}
        </p>
      )}

    </div>
  )
}