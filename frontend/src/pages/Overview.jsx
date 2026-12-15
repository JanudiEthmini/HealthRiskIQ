import { useEffect, useState } from 'react'
import KpiCard from '../components/KpiCard'
import { getJSON } from '../api'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts'

const plans = ['Basic', 'Standard', 'Premium']
const years = [2023, 2024, 2025]

export default function Overview() {

  const [year, setYear] = useState(2025)
  const [plan, setPlan] = useState('')
  const [data, setData] = useState(null)
  const [comparison, setComparison] = useState([])
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {

    const controller = new AbortController()

    setData(null)
    setError('')

    const loadSummary = (y, p) => {
      const params = new URLSearchParams({ year: String(y) })

      if (p) params.set('plan', p)

      return getJSON(
        `/api/summary?${params}`,
        controller.signal
      )
    }

    const selectedPlans = plan ? [plan] : plans

    Promise.all([
      loadSummary(year, plan),

      Promise.all(selectedPlans.map(async p => {
        const result = await loadSummary(year, p)

        return {
          plan: p,
          Premium: Number(result.earned_premium) / 1000000,
          Claims: Number(result.incurred_claims) / 1000000
        }
      })),

      Promise.all(years.map(async y => {
        const result = await loadSummary(y, plan)

        return {
          year: String(y),
          lossRatio: result.loss_ratio_pct == null
            ? null
            : Number(result.loss_ratio_pct)
        }
      }))

    ]).then(([summary, planData, yearData]) => {

      setData(summary)
      setComparison(planData)
      setHistory(yearData)

    }).catch(error => {
      if (error.name !== 'AbortError') {
        setError(error.message)
      }
    })

    return () => controller.abort()

  }, [year, plan])

  const money = value =>
    value == null
      ? '—'
      : (Number(value) / 1000000).toFixed(2) + 'M'

  const number = (value, digits = 2) =>
    value == null ? '—' : Number(value).toFixed(digits)

  return (
    <div>

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

        <div>
          <h2 className="text-2xl font-bold">
            Executive Overview
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Health insurance portfolio performance
          </p>
        </div>

        <div className="flex gap-3">

          <select
            aria-label="Policy year"
            value={year}
            onChange={e => setYear(Number(e.target.value))}
            className="bg-white rounded-lg border border-slate-200 p-3"
          >
            {years.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <select
            aria-label="Insurance plan"
            value={plan}
            onChange={e => setPlan(e.target.value)}
            className="bg-white rounded-lg border border-slate-200 p-3"
          >
            <option value="">All Plans</option>
            {plans.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

        </div>
      </div>

      {error && (
        <p className="bg-red-100 text-red-700 rounded-lg p-4">
          {error}
        </p>
      )}

      {!data && !error && <p>Loading insurance data...</p>}

      {data && (
        <>

          <div className="grid grid-cols-1 sm:grid-cols-2
            xl:grid-cols-3 gap-4 mb-6">

            <KpiCard
              title="Earned Premium"
              value={money(data.earned_premium)}
              subtitle="LKR"
            />

            <KpiCard
              title="Incurred Claims"
              value={money(data.incurred_claims)}
              subtitle="LKR"
            />

            <KpiCard
              title="Loss Ratio"
              value={data.loss_ratio_pct == null
                ? '—'
                : number(data.loss_ratio_pct) + '%'}
            />

            <KpiCard
              title="Total Claims"
              value={Number(data.total_claims).toLocaleString()}
            />

            <KpiCard
              title="Claim Frequency"
              value={number(data.claim_frequency)}
              subtitle="Per earned member-year"
            />

            <KpiCard
              title="Average Claim Severity"
              value={Number(data.claim_severity).toLocaleString(
                'en-US', { maximumFractionDigits: 2 }
              )}
              subtitle="LKR per claim"
            />

          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

            <div className="bg-white rounded-xl border
              border-slate-200 p-5">

              <h3 className="font-semibold mb-4">
                Premium vs. Claims by Plan — LKR M
              </h3>

              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={comparison}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="plan" />
                  <YAxis />
                  <Tooltip formatter={v => Number(v).toFixed(2) + 'M'} />
                  <Legend />
                  <Bar dataKey="Premium" fill="#142a46" radius={[4,4,0,0]} />
                  <Bar dataKey="Claims" fill="#267C83" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>

            </div>

            <div className="bg-white rounded-xl border
              border-slate-200 p-5">

              <h3 className="font-semibold mb-4">
                Historical Loss Ratio — 2023–2025
              </h3>

              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="year" />
                  <YAxis unit="%" />
                  <Tooltip formatter={v => Number(v).toFixed(2) + '%'} />
                  <Line
                    dataKey="lossRatio"
                    name="Loss Ratio"
                    type="linear"
                    stroke="#267C83"
                    strokeWidth={3}
                    dot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>

            </div>

          </div>

        </>
      )}

    </div>
  )
}