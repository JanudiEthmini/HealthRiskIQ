import {
  LayoutDashboard,
  Activity,
  Calculator,
  BrainCircuit,
  ShieldCheck,
  ChartNoAxesCombined
} from 'lucide-react'

const pages = [
  { name: 'Executive Overview', icon: LayoutDashboard },
  { name: 'Claims Analytics', icon: Activity },
  { name: 'Premium Pricing', icon: Calculator },
  { name: 'Predictive Risk', icon: BrainCircuit },
  { name: 'Model Validation', icon: ShieldCheck },
  { name: 'Sensitivity Analysis', icon: ChartNoAxesCombined }
]

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="w-full md:w-64 md:h-screen md:sticky md:top-0
      bg-[#142a46] text-white p-5 flex flex-col shrink-0">

      <div className="mb-10">
        <h1 className="text-2xl font-bold">HealthRiskIQ</h1>
        <p className="mt-2 text-xs text-slate-300">
          Insurance Risk Analytics
        </p>
      </div>

      <nav className="space-y-2">
        {pages.map(({ name, icon: Icon }) => (
          <button
            key={name}
            onClick={() => setActivePage(name)}
            className={`flex items-center gap-3 w-full rounded-lg
              px-3 py-3 text-left text-sm transition
              ${activePage === name
                ? 'bg-[#267C83] text-white'
                : 'text-slate-300 hover:bg-[#203E5D]'
              }`}
          >
            <Icon size={19} />
            {name}
          </button>
        ))}
      </nav>

      <div className="mt-auto pt-10 text-xs text-slate-300">
        <p>Synthetic Insurance Data</p>
        <p className="mt-2">Developed by Janudi Ethmini</p>
      </div>

    </aside>
  )
}