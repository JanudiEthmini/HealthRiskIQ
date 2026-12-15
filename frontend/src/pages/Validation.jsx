import { useEffect, useState } from 'react'
import KpiCard from '../components/KpiCard'
import { getJSON } from '../api'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts'

export default function Validation() {

  const [metrics, setMetrics] = useState(null)
  const [validation, setValidation] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {

    const controller = new AbortController()

    Promise.all([
      getJSON('/api/model-metrics', controller.signal),
      getJSON('/api/model-validation', controller.signal)
    ])

      .then(([modelMetrics, modelValidation]) => {
        setMetrics(modelMetrics)
        setValidation(modelValidation)
      })

      .catch(error => {
        if (error.name !== 'AbortError') {
          setError(error.message)
        }
      })

    return () => controller.abort()

  }, [])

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

  const chartData = validation.map(row => ({
    plan: row.plan,
    Actual: Number(row.actual_claims) / 1000000,
    Predicted: Number(row.predicted_claims) / 1000000,
    Bias: row.Bias_pct == null
      ? null
      : Number(row.Bias_pct)
  }))

  return (
    <div>

      <h2 className="text-2xl font-bold">
        Model Validation
      </h2>

      <p className="text-sm text-slate-500 mt-1 mb-6">
        Poisson-Gamma GLM backtesting and forecast accuracy
      </p>

      {error && (
        <p className="bg-red-100 text-red-700
          rounded-lg p-4">
          {error}
        </p>
      )}

      {!metrics && !error && (
        <p>Loading model performance...</p>
      )}

      {metrics && (
        <>

          {/* KPI Cards */}

          <div className="grid grid-cols-1 sm:grid-cols-2
            xl:grid-cols-4 gap-4 mb-6">

            <KpiCard
              title="Mean Absolute Error"
              value={money(metrics.MAE)}
              subtitle="LKR per policy"
            />

            <KpiCard
              title="Root Mean Squared Error"
              value={money(metrics.RMSE)}
              subtitle="LKR per policy"
            />

            <KpiCard
              title="WAPE"
              value={percent(metrics.WAPE_pct)}
              subtitle="Weighted Absolute Percentage Error"
            />

            <KpiCard
              title="Forecast Bias"
              value={percent(metrics.Bias_pct)}
              subtitle="Portfolio-level prediction bias"
            />

          </div>

          {/* Charts */}

          <div className="grid grid-cols-1
            xl:grid-cols-2 gap-4 mb-6">

            <div className="bg-white rounded-xl
              border border-slate-200 p-5">

              <h3 className="font-semibold mb-4">
                Actual vs. Predicted Claims — LKR M
              </h3>

              <ResponsiveContainer width="100%" height={300}>

                <BarChart data={chartData}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="plan" />
                  <YAxis />

                  <Tooltip
                    formatter={v => Number(v).toFixed(2) + 'M'}
                  />

                  <Legend />

                  <Bar
                    dataKey="Actual"
                    fill="#142a46"
                    radius={[4, 4, 0, 0]}
                  />

                  <Bar
                    dataKey="Predicted"
                    fill="#267C83"
                    radius={[4, 4, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

            <div className="bg-white rounded-xl
              border border-slate-200 p-5">

              <h3 className="font-semibold mb-4">
                Forecast Bias by Insurance Plan
              </h3>

              <ResponsiveContainer width="100%" height={300}>

                <BarChart data={chartData}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="plan" />
                  <YAxis unit="%" />

                  <Tooltip
                    formatter={v => percent(v)}
                  />

                  <ReferenceLine
                    y={0}
                    stroke="#64748B"
                    strokeDasharray="4 4"
                  />

                  <Bar
                    dataKey="Bias"
                    fill="#D99532"
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

          </div>

          {/* Performance Table */}

          <div className="bg-white rounded-xl
            border border-slate-200 p-5 mb-6">

            <h3 className="font-semibold mb-4">
              Model Performance by Insurance Plan
            </h3>

            <div className="overflow-x-auto">

              <table className="w-full text-sm text-left">

                <thead className="bg-[#142a46] text-white">

                  <tr>
                    <th className="p-3">Insurance Plan</th>
                    <th className="p-3">Actual Claims (LKR)</th>
                    <th className="p-3">Predicted Claims (LKR)</th>
                    <th className="p-3">Difference (LKR)</th>
                    <th className="p-3">WAPE</th>
                    <th className="p-3">Bias</th>
                  </tr>

                </thead>

                <tbody>

                  {validation.map(row => (

                    <tr
                      key={row.plan}
                      className="border-b border-slate-200
                        hover:bg-slate-50"
                    >
                      <td className="p-3">{row.plan}</td>

                      <td className="p-3">
                        {money(row.actual_claims)}
                      </td>

                      <td className="p-3">
                        {money(row.predicted_claims)}
                      </td>

                      <td className="p-3">
                        {money(row.difference)}
                      </td>

                      <td className="p-3">
                        {percent(row.WAPE_pct)}
                      </td>

                      <td className="p-3">
                        {percent(row.Bias_pct)}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </div>

          {/* Validation Methodology */}

          <div className="bg-white rounded-xl
            border border-slate-200 p-5">

            <h3 className="font-semibold mb-4">
              Model Validation Methodology
            </h3>

            <div className="grid grid-cols-1
              sm:grid-cols-3 gap-4 text-sm">

              <div>
                <p className="text-slate-500">
                  Training Period
                </p>
                <strong>2023–2024</strong>
              </div>

              <div>
                <p className="text-slate-500">
                  Testing Period
                </p>
                <strong>{metrics.test_year}</strong>
              </div>

              <div>
                <p className="text-slate-500">
                  Statistical Model
                </p>
                <strong>Poisson-Gamma GLM</strong>
              </div>

            </div>

            <p className="text-xs text-slate-500 mt-4">
              Performance evaluated using a chronological
              holdout dataset. All results are based on
              synthetic insurance data.
            </p>

          </div>

        </>
      )}

    </div>
  )
}