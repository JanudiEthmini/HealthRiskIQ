import { useEffect, useState } from 'react'
import KpiCard from '../components/KpiCard'
import { getJSON } from '../api'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine
} from 'recharts'

const defaults = {
  year: '2025',
  plan: '',
  trend_pct: '6',
  trend_shock_pct: '3',
  frequency_shock_pct: '10',
  projection_years: '1',
  expense_pct: '20',
  profit_pct: '5'
}

const fields = [
  ['trend_pct', 'Medical Inflation (%)', -20, 40, 0.1],
  ['trend_shock_pct', 'Inflation Shock (pp)', 0, 20, 0.1],
  ['frequency_shock_pct', 'Frequency Shock (%)', 0, 50, 0.1],
  ['projection_years', 'Projection Years', 1, 5, 1],
  ['expense_pct', 'Expense Ratio (%)', 0, 99, 0.1],
  ['profit_pct', 'Profit Margin (%)', 0, 99, 0.1]
]

export default function Sensitivity() {

  const [form, setForm] = useState(defaults)
  const [submitted, setSubmitted] = useState(defaults)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const handleChange = event => {

    const { name, value } = event.target

    setForm(previous => ({
      ...previous,
      [name]: value
    }))
  }

  const calculate = event => {

    event.preventDefault()

    if (
      Number(form.expense_pct) +
      Number(form.profit_pct) >= 100
    ) {
      setError('Expense ratio and profit margin must total less than 100%.')
      return
    }

    setSubmitted({ ...form })
  }

  useEffect(() => {

    const controller = new AbortController()

    setData(null)
    setError('')

    const params = new URLSearchParams(submitted)

    if (!submitted.plan) params.delete('plan')

    const trendParams = new URLSearchParams()

    if (submitted.plan) {
      trendParams.set('plan', submitted.plan)
    }

    Promise.all([

      getJSON(
        `/api/scenarios?${params}`,
        controller.signal
      ),

      getJSON(
        `/api/trend?${trendParams}`,
        controller.signal
      )

    ]).then(([scenarios, trend]) => {

      setData({ scenarios, trend })

    }).catch(error => {
      if (error.name !== 'AbortError') {
        setError(error.message)
      }
    })

    return () => controller.abort()

  }, [submitted])

  const money = value =>
    value == null
      ? '—'
      : Number(value).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })

  const percent = value =>
    value == null
      ? '—'
      : Number(value).toFixed(2) + '%'

  const base = data?.scenarios.find(
    row => row.scenario === 'Base Case'
  )

  const adverse = data?.scenarios.find(
    row => row.scenario === 'Adverse Scenario'
  )

  return (
    <div>

      <h2 className="text-2xl font-bold">
        Sensitivity Analysis
      </h2>

      <p className="text-sm text-slate-500 mt-1 mb-6">
        Medical cost trend and actuarial stress testing
      </p>

      {error && (
        <p className="bg-red-100 text-red-700
          p-4 rounded-lg mb-4">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1
        xl:grid-cols-[280px_1fr] gap-5">

        {/* Assumptions */}

        <form
          onSubmit={calculate}
          className="bg-white rounded-xl border
            border-slate-200 p-5 space-y-4"
        >

          <h3 className="font-semibold text-lg">
            Scenario Assumptions
          </h3>

          <label className="block text-sm">

            Historical Year

            <select
              name="year"
              value={form.year}
              onChange={handleChange}
              className="mt-2 w-full rounded-lg
                border border-slate-200 p-3"
            >
              <option>2023</option>
              <option>2024</option>
              <option>2025</option>
            </select>

          </label>

          <label className="block text-sm">

            Insurance Plan

            <select
              name="plan"
              value={form.plan}
              onChange={handleChange}
              className="mt-2 w-full rounded-lg
                border border-slate-200 p-3"
            >
              <option value="">All Plans</option>
              <option>Basic</option>
              <option>Standard</option>
              <option>Premium</option>
            </select>

          </label>

          {fields.map(([name, label, min, max, step]) => (

            <label key={name} className="block text-sm">

              {label}

              <input
                type="number"
                name={name}
                value={form[name]}
                onChange={handleChange}
                min={min}
                max={max}
                step={step}
                required
                className="mt-2 w-full rounded-lg
                  border border-slate-200 p-3"
              />

            </label>

          ))}

          <button
            type="submit"
            className="w-full bg-[#267C83]
              hover:bg-[#1E656B] text-white
              rounded-lg p-3 font-semibold"
          >
            Run Scenario Analysis
          </button>

        </form>

        {/* Scenario Results */}

        <div>

          {!data && !error && (
            <p>Calculating sensitivity scenarios...</p>
          )}

          {data && (
            <>

              <p className="text-sm text-slate-500 mb-4">
                {submitted.plan || 'All Plans'} ·
                {' '}{submitted.year} base year ·
                {' '}{submitted.projection_years} year projection
              </p>

              <div className="grid grid-cols-1
                sm:grid-cols-2 gap-4 mb-6">

                <KpiCard
                  title="Base Annual Premium"
                  value={money(base?.gross_premium)}
                  subtitle="LKR"
                />

                <KpiCard
                  title="Adverse Scenario Premium"
                  value={money(adverse?.gross_premium)}
                  subtitle="LKR"
                />

                <KpiCard
                  title="Premium Increase"
                  value={money(adverse?.premium_change)}
                  subtitle="LKR"
                />

                <KpiCard
                  title="Percentage Increase"
                  value={percent(adverse?.premium_change_pct)}
                />

              </div>

              {/* Sensitivity Chart */}

              <div className="bg-white rounded-xl
                border border-slate-200 p-5 mb-6">

                <h3 className="font-semibold mb-4">
                  Premium Change by Scenario (%)
                </h3>

                <ResponsiveContainer width="100%" height={330}>

                  <BarChart
                    data={data.scenarios}
                    layout="vertical"
                  >

                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                    />

                    <XAxis type="number" unit="%" />

                    <YAxis
                      type="category"
                      dataKey="scenario"
                      width={130}
                    />

                    <Tooltip formatter={v => percent(v)} />

                    <ReferenceLine
                      x={0}
                      stroke="#64748B"
                      strokeDasharray="4 4"
                    />

                    <Bar
                      dataKey="premium_change_pct"
                      name="Premium Change"
                    >

                      {data.scenarios.map(row => (

                        <Cell
                          key={row.scenario}
                          fill={
                            row.premium_change_pct > 0
                              ? '#D99532'
                              : '#267C83'
                          }
                        />

                      ))}

                    </Bar>

                  </BarChart>

                </ResponsiveContainer>

              </div>

              {/* Historical Trend */}

              <div className="bg-white rounded-xl
                border border-slate-200 p-5 mb-6">

                <h3 className="font-semibold mb-4">
                  Historical Claim Severity — 2023–2025
                </h3>

                <ResponsiveContainer width="100%" height={280}>

                  <LineChart data={data.trend}>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />

                    <XAxis dataKey="year" />

                    <YAxis
                      tickFormatter={v => (v / 1000) + 'K'}
                    />

                    <Tooltip
                      formatter={v => 'LKR ' + money(v)}
                    />

                    <Line
                      type="linear"
                      dataKey="claim_severity"
                      name="Claim Severity"
                      stroke="#267C83"
                      strokeWidth={3}
                      dot={{ r: 5 }}
                    />

                  </LineChart>

                </ResponsiveContainer>

              </div>

              {/* Scenario Table */}

              <div className="bg-white rounded-xl
                border border-slate-200 p-5">

                <h3 className="font-semibold mb-4">
                  Scenario Comparison
                </h3>

                <div className="overflow-x-auto">

                  <table className="w-full text-sm text-left">

                    <thead className="bg-[#142a46] text-white">

                      <tr>
                        <th className="p-3">Scenario</th>
                        <th className="p-3">Inflation</th>
                        <th className="p-3">Frequency Change</th>
                        <th className="p-3">Premium (LKR)</th>
                        <th className="p-3">Change %</th>
                      </tr>

                    </thead>

                    <tbody>

                      {data.scenarios.map(row => (

                        <tr
                          key={row.scenario}
                          className={`border-b border-slate-200
                          ${row.scenario === 'Adverse Scenario'
                            ? 'bg-amber-50'
                            : ''}`}
                        >

                          <td className="p-3">{row.scenario}</td>

                          <td className="p-3">
                            {percent(row.medical_inflation_pct)}
                          </td>

                          <td className="p-3">
                            {percent(row.frequency_change_pct)}
                          </td>

                          <td className="p-3">
                            {money(row.gross_premium)}
                          </td>

                          <td className="p-3">
                            {percent(row.premium_change_pct)}
                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              </div>

            </>
          )}

        </div>

      </div>

    </div>
  )
}