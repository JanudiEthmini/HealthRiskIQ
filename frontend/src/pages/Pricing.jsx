import { useEffect, useState } from 'react'
import KpiCard from '../components/KpiCard'
import { getJSON } from '../api'

const defaults = {
  year: '2025',
  plan: '',
  age_min: '18',
  age_max: '100',
  trend_pct: '6',
  projection_years: '1',
  expense_pct: '20',
  profit_pct: '5'
}

function NumberField({ label, name, value, onChange, min, max, step = 1 }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>

      <input
        type="number"
        name={name}
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        step={step}
        required
        className="mt-2 w-full rounded-lg border
          border-slate-200 bg-white p-3"
      />
    </label>
  )
}

export default function Pricing() {

  const [form, setForm] = useState(defaults)
  const [submitted, setSubmitted] = useState(defaults)
  const [result, setResult] = useState(null)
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
    setError('')

    if (Number(form.age_min) > Number(form.age_max)) {
      setError('Minimum age cannot exceed maximum age.')
      return
    }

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

    setResult(null)
    setError('')

    const params = new URLSearchParams(submitted)

    if (!submitted.plan) params.delete('plan')

    getJSON(
      `/api/pricing?${params}`,
      controller.signal
    )
      .then(setResult)
      .catch(error => {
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

  return (
    <div>

      <h2 className="text-2xl font-bold">
        Premium Pricing
      </h2>

      <p className="text-sm text-slate-500 mt-1 mb-6">
        Experience-based actuarial premium calculator
      </p>

      {error && (
        <p className="bg-red-100 text-red-700
          rounded-lg p-4 mb-4">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1
        xl:grid-cols-[320px_1fr] gap-6">

        {/* Pricing assumptions */}

        <form
          onSubmit={calculate}
          className="bg-white rounded-xl border
            border-slate-200 p-5 space-y-5"
        >

          <h3 className="font-semibold text-lg">
            Pricing Assumptions
          </h3>

          <label className="block">

            <span className="text-sm font-medium">
              Historical Year
            </span>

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
              <option value="">All Plans</option>
              <option>Basic</option>
              <option>Standard</option>
              <option>Premium</option>
            </select>

          </label>

          <div className="grid grid-cols-2 gap-3">

            <NumberField
              label="Minimum Age"
              name="age_min"
              value={form.age_min}
              onChange={handleChange}
              min={18}
              max={100}
            />

            <NumberField
              label="Maximum Age"
              name="age_max"
              value={form.age_max}
              onChange={handleChange}
              min={18}
              max={100}
            />

          </div>

          <NumberField
            label="Medical Inflation (%)"
            name="trend_pct"
            value={form.trend_pct}
            onChange={handleChange}
            min={-50}
            max={100}
            step={0.1}
          />

          <NumberField
            label="Projection Years"
            name="projection_years"
            value={form.projection_years}
            onChange={handleChange}
            min={0}
            max={10}
          />

          <NumberField
            label="Expense Ratio (%)"
            name="expense_pct"
            value={form.expense_pct}
            onChange={handleChange}
            min={0}
            max={99}
            step={0.1}
          />

          <NumberField
            label="Profit Margin (%)"
            name="profit_pct"
            value={form.profit_pct}
            onChange={handleChange}
            min={0}
            max={99}
            step={0.1}
          />

          <button
            type="submit"
            className="w-full rounded-lg bg-[#267C83]
              hover:bg-[#1E656B] text-white p-3 font-semibold"
          >
            Calculate Premium
          </button>

        </form>

        {/* Pricing results */}

        <div>

          {!result && !error && (
            <p>Calculating premium...</p>
          )}

          {result && (
            <>

              <p className="text-sm text-slate-500 mb-3">
                Results: {result.plan} · {result.year} base year
              </p>

              {result.warning && (
                <p className="bg-amber-100 text-amber-800
                  rounded-lg p-3 mb-4">
                  {result.warning}
                </p>
              )}

              <div className="grid grid-cols-1
                sm:grid-cols-2 gap-4 mb-6">

                <KpiCard
                  title="Claim Frequency"
                  value={Number(result.claim_frequency).toFixed(4)}
                  subtitle="Per earned member-year"
                />

                <KpiCard
                  title="Claim Severity"
                  value={money(result.claim_severity)}
                  subtitle="LKR per claim"
                />

                <KpiCard
                  title="Pure Premium"
                  value={money(result.pure_premium)}
                  subtitle="LKR per year"
                />

                <KpiCard
                  title="Projected Pure Premium"
                  value={money(result.projected_pure_premium)}
                  subtitle="LKR per year"
                />

              </div>

              <div className="grid grid-cols-1
                sm:grid-cols-2 gap-4 mb-6">

                <div className="bg-[#142a46]
                  rounded-xl text-white p-6">

                  <p className="text-sm text-slate-300">
                    Gross Annual Premium
                  </p>

                  <h2 className="text-3xl font-bold mt-3">
                    {money(result.gross_annual_premium)}
                  </h2>

                  <p className="text-sm mt-2">LKR</p>

                </div>

                <div className="bg-[#267C83]
                  rounded-xl text-white p-6">

                  <p className="text-sm">
                    Monthly Premium
                  </p>

                  <h2 className="text-3xl font-bold mt-3">
                    {money(result.monthly_premium)}
                  </h2>

                  <p className="text-sm mt-2">LKR</p>

                </div>

              </div>

              {/* Premium composition */}

              <div className="bg-white rounded-xl border
                border-slate-200 p-5 mb-6">

                <h3 className="font-semibold mb-5">
                  Gross Premium Composition
                </h3>

                <div className="flex h-10 rounded-lg
                  overflow-hidden">

                  <div
                    style={{
                      width: `${100 - result.expense_pct - result.profit_pct}%`
                    }}
                    className="bg-[#142a46]"
                  />

                  <div
                    style={{ width: `${result.expense_pct}%` }}
                    className="bg-[#267C83]"
                  />

                  <div
                    style={{ width: `${result.profit_pct}%` }}
                    className="bg-[#D99532]"
                  />

                </div>

                <div className="mt-5 space-y-3 text-sm">

                  <div className="flex justify-between">
                    <span>🔵 Expected Claim Cost</span>
                    <strong>
                      {money(result.projected_pure_premium)}
                    </strong>
                  </div>

                  <div className="flex justify-between">
                    <span>🟢 Expenses</span>
                    <strong>
                      {money(
                        result.gross_annual_premium *
                        result.expense_pct / 100
                      )}
                    </strong>
                  </div>

                  <div className="flex justify-between">
                    <span>🟠 Profit Margin</span>
                    <strong>
                      {money(
                        result.gross_annual_premium *
                        result.profit_pct / 100
                      )}
                    </strong>
                  </div>

                </div>

              </div>

              <div className="bg-white rounded-xl border
                border-slate-200 p-5">

                <h3 className="font-semibold mb-3">
                  Historical Experience
                </h3>

                <p className="text-sm">
                  Total Claims: {result.total_claims}
                </p>

                <p className="text-sm mt-2">
                  Earned Exposure: {money(result.earned_exposure)}
                  {' '}member-years
                </p>

              </div>

            </>
          )}

        </div>

      </div>

    </div>
  )
}