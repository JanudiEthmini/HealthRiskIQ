import { useEffect, useState } from 'react'
import KpiCard from '../components/KpiCard'
import { getJSON } from '../api'

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip
} from 'recharts'

const plans = ['Basic', 'Standard', 'Premium']

const defaults = {
  age: '40',
  plan: 'Standard',
  year: '2025'
}

export default function Risk() {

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

  useEffect(() => {

    const controller = new AbortController()

    setData(null)
    setError('')

    const predict = (age, plan, year) => {

      const params = new URLSearchParams({
        age: String(age),
        plan,
        year: String(year)
      })

      return getJSON(
        `/api/predict?${params}`,
        controller.signal
      )
    }

    Promise.all([

      predict(
        submitted.age,
        submitted.plan,
        submitted.year
      ),

      Promise.all(
        [20, 30, 40, 50, 60, 70].map(async age => {

          const result = await predict(
            age,
            submitted.plan,
            submitted.year
          )

          return {
            age,
            cost: result.expected_annual_claim_cost
          }
        })
      ),

      Promise.all(
        plans.map(async plan => {

          const result = await predict(
            submitted.age,
            plan,
            submitted.year
          )

          return {
            plan,
            cost: result.expected_annual_claim_cost
          }
        })
      )

    ]).then(([prediction, ageProfile, planComparison]) => {

      setData({
        prediction,
        ageProfile,
        planComparison
      })

    }).catch(error => {
      if (error.name !== 'AbortError') {
        setError(error.message)
      }
    })

    return () => controller.abort()

  }, [submitted])

  const money = value =>
    Number(value).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  return (
    <div>

      <h2 className="text-2xl font-bold">
        Predictive Risk Analytics
      </h2>

      <p className="text-sm text-slate-500 mt-1 mb-6">
        Poisson-Gamma Generalized Linear Models
      </p>

      {/* Input Controls */}

      <form
        onSubmit={event => {
          event.preventDefault()
          setSubmitted({ ...form })
        }}
        className="bg-white rounded-xl border
          border-slate-200 p-5 mb-6 grid
          grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >

        <label className="block">

          <span className="text-sm font-medium">
            Member Age
          </span>

          <input
            type="number"
            name="age"
            value={form.age}
            onChange={handleChange}
            min={18}
            max={100}
            required
            className="mt-2 w-full border border-slate-200
              rounded-lg p-3"
          />

        </label>

        <label className="block">

          <span className="text-sm font-medium">
            Insurance Plan
          </span>

          <select
            name="plan"
            value={form.plan}
            onChange={handleChange}
            className="mt-2 w-full rounded-lg
              border border-slate-200 p-3"
          >
            {plans.map(plan => (
              <option key={plan}>{plan}</option>
            ))}
          </select>

        </label>

        <label className="block">

          <span className="text-sm font-medium">
            Prediction Year
          </span>

          <select
            name="year"
            value={form.year}
            onChange={handleChange}
            className="mt-2 w-full rounded-lg
              border border-slate-200 p-3"
          >
            {[2023, 2024, 2025, 2026, 2027, 2028,
              2029, 2030].map(year => (
              <option key={year}>{year}</option>
            ))}
          </select>

        </label>

        <button
          type="submit"
          className="self-end bg-[#267C83]
            hover:bg-[#1E656B] text-white
            rounded-lg p-3 font-semibold"
        >
          Generate Prediction
        </button>

      </form>

      {error && (
        <p className="bg-red-100 text-red-700
          rounded-lg p-4">
          {error}
        </p>
      )}

      {!data && !error && <p>Generating predictions...</p>}

      {data && (
        <>

          <p className="text-sm text-slate-500 mb-4">
            Age {data.prediction.age} ·
            {' '}{data.prediction.plan} Plan ·
            {' '}{data.prediction.year}
          </p>

          {/* KPI Cards */}

          <div className="grid grid-cols-1 sm:grid-cols-2
            xl:grid-cols-4 gap-4 mb-6">

            <KpiCard
              title="Predicted Frequency"
              value={Number(
                data.prediction.predicted_frequency
              ).toFixed(4)}
              subtitle="Claims per member-year"
            />

            <KpiCard
              title="Predicted Severity"
              value={money(
                data.prediction.predicted_severity
              )}
              subtitle="LKR per claim"
            />

            <KpiCard
              title="Expected Annual Claim Cost"
              value={money(
                data.prediction.expected_annual_claim_cost
              )}
              subtitle="LKR"
            />

            <KpiCard
              title="Expected Monthly Claim Cost"
              value={money(
                data.prediction.expected_monthly_claim_cost
              )}
              subtitle="LKR"
            />

          </div>

          {/* Charts */}

          <div className="grid grid-cols-1
            xl:grid-cols-2 gap-4 mb-6">

            <div className="bg-white rounded-xl
              border border-slate-200 p-5">

              <h3 className="font-semibold mb-4">
                Expected Annual Claim Cost by Age
              </h3>

              <ResponsiveContainer width="100%" height={300}>

                <LineChart data={data.ageProfile}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="age" />

                  <YAxis
                    tickFormatter={v => (v / 1000) + 'K'}
                  />

                  <Tooltip
                    formatter={v => 'LKR ' + money(v)}
                  />

                  <Line
                    type="linear"
                    dataKey="cost"
                    name="Expected Claim Cost"
                    stroke="#267C83"
                    strokeWidth={3}
                    dot={{ r: 5 }}
                  />

                </LineChart>

              </ResponsiveContainer>

            </div>

            <div className="bg-white rounded-xl
              border border-slate-200 p-5">

              <h3 className="font-semibold mb-4">
                Expected Annual Claim Cost by Plan
              </h3>

              <ResponsiveContainer width="100%" height={300}>

                <BarChart data={data.planComparison}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="plan" />

                  <YAxis
                    tickFormatter={v => (v / 1000) + 'K'}
                  />

                  <Tooltip
                    formatter={v => 'LKR ' + money(v)}
                  />

                  <Bar
                    dataKey="cost"
                    name="Expected Claim Cost"
                    fill="#142a46"
                    radius={[4, 4, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

          </div>

          {/* Model Information */}

          <div className="bg-white rounded-xl
            border border-slate-200 p-5">

            <h3 className="font-semibold mb-4">
              Predictive Model Information
            </h3>

            <div className="grid grid-cols-1
              md:grid-cols-3 gap-4 text-sm">

              <div>
                <p className="text-slate-500">
                  Frequency Model
                </p>
                <strong>Poisson Regression</strong>
              </div>

              <div>
                <p className="text-slate-500">
                  Severity Model
                </p>
                <strong>Gamma Regression</strong>
              </div>

              <div>
                <p className="text-slate-500">
                  Training Period
                </p>
                <strong>2023–2024</strong>
              </div>

            </div>

            <p className="mt-4 text-xs text-slate-500">
              Educational model based on synthetic data.
              Predictions beyond the training period or observed
              age range involve extrapolation.
            </p>

          </div>

        </>
      )}

    </div>
  )
}