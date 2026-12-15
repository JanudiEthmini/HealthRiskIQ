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

export default function Claims() {

  const [year, setYear] = useState(2025)
  const [plan, setPlan] = useState('')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {

    const controller = new AbortController()

    setData(null)
    setError('')

    const params = new URLSearchParams({
      year: String(year)
    })

    if (plan) params.set('plan', plan)

    getJSON(
      `/api/claims-analysis?${params}`,
      controller.signal
    )
      .then(setData)
      .catch(error => {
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

  const format = value =>
    value == null
      ? '—'
      : Number(value).toLocaleString('en-US', {
          maximumFractionDigits: 2
        })

  const chartData = data?.by_type.map(item => ({
    type: item.claim_type,
    Paid: Number(item.paid) / 1000000,
    Outstanding: Number(item.outstanding) / 1000000
  })) || []

  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ]

  const monthlyData = months.map((month, index) => {

    const item = data?.monthly.find(
      row => Number(row.month) === index + 1
    )

    return {
      month,
      Incurred: Number(item?.incurred || 0) / 1000000
    }
  })

  return (
    <div>

      <div className="flex flex-wrap justify-between
        items-center gap-4 mb-6">

        <div>
          <h2 className="text-2xl font-bold">
            Claims Analytics
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Claims experience and cost analysis
          </p>
        </div>

        <div className="flex gap-3">

          <select
            aria-label="Policy year"
            value={year}
            onChange={e => setYear(Number(e.target.value))}
            className="bg-white rounded-lg border border-slate-200 p-3"
          >
            <option>2023</option>
            <option>2024</option>
            <option>2025</option>
          </select>

          <select
            aria-label="Insurance plan"
            value={plan}
            onChange={e => setPlan(e.target.value)}
            className="bg-white rounded-lg border border-slate-200 p-3"
          >
            <option value="">All Plans</option>
            <option>Basic</option>
            <option>Standard</option>
            <option>Premium</option>
          </select>

        </div>
      </div>

      {error && (
        <p className="bg-red-100 text-red-700 p-4 rounded-lg">
          {error}
        </p>
      )}

      {!data && !error && <p>Loading claims data...</p>}

      {data && (
        <>

          <div className="grid grid-cols-1 sm:grid-cols-2
            xl:grid-cols-4 gap-4 mb-6">

            <KpiCard
              title="Total Claims"
              value={format(data.summary.total_claims)}
            />

            <KpiCard
              title="Paid Claims"
              value={money(data.summary.paid_claims)}
              subtitle="LKR"
            />

            <KpiCard
              title="Outstanding Claims"
              value={money(data.summary.outstanding_claims)}
              subtitle="LKR"
            />

            <KpiCard
              title="PMPM Claim Cost"
              value={format(data.summary.pmpm_claim_cost)}
              subtitle="LKR per member-month"
            />

          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2
            gap-4 mb-6">

            <div className="bg-white rounded-xl border
              border-slate-200 p-5">

              <h3 className="font-semibold mb-4">
                Claims Cost by Claim Type — LKR M
              </h3>

              <ResponsiveContainer width="100%" height={300}>

                <BarChart data={chartData}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="type" />
                  <YAxis />

                  <Tooltip
                    formatter={v => Number(v).toFixed(2) + 'M'}
                  />

                  <Legend />

                  <Bar
                    dataKey="Paid"
                    stackId="claims"
                    fill="#142a46"
                  />

                  <Bar
                    dataKey="Outstanding"
                    stackId="claims"
                    fill="#D99532"
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

            <div className="bg-white rounded-xl border
              border-slate-200 p-5">

              <h3 className="font-semibold mb-4">
                Monthly Incurred Claims — LKR M
              </h3>

              <ResponsiveContainer width="100%" height={300}>

                <LineChart data={monthlyData}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="month" />
                  <YAxis />

                  <Tooltip
                    formatter={v => Number(v).toFixed(2) + 'M'}
                  />

                  <Line
                    type="linear"
                    dataKey="Incurred"
                    stroke="#267C83"
                    strokeWidth={3}
                  />

                </LineChart>

              </ResponsiveContainer>

            </div>

          </div>

          <div className="bg-white rounded-xl border
            border-slate-200 p-5">

            <h3 className="font-semibold mb-4">
              Claims Performance by Type
            </h3>

            <div className="overflow-x-auto">

              <table className="w-full text-sm text-left">

                <thead className="bg-[#142a46] text-white">

                  <tr>
                    <th className="p-3">Claim Type</th>
                    <th className="p-3">Claim Count</th>
                    <th className="p-3">Incurred (LKR)</th>
                    <th className="p-3">Paid (LKR)</th>
                    <th className="p-3">Outstanding (LKR)</th>
                    <th className="p-3">Severity (LKR)</th>
                  </tr>

                </thead>

                <tbody>

                  {data.by_type.map(row => (

                    <tr
                      key={row.claim_type}
                      className="border-b border-slate-200
                        hover:bg-slate-50"
                    >
                      <td className="p-3">{row.claim_type}</td>
                      <td className="p-3">{format(row.claim_count)}</td>
                      <td className="p-3">{format(row.incurred)}</td>
                      <td className="p-3">{format(row.paid)}</td>
                      <td className="p-3">{format(row.outstanding)}</td>
                      <td className="p-3">{format(row.average_severity)}</td>
                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </div>

        </>
      )}

    </div>
  )
}