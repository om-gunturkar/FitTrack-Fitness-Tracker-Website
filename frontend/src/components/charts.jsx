import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const TICK = { fill: 'var(--muted)', fontSize: 13 }

const PlotTooltip = ({ active, payload, label, describe, formatValue }) =>
  active && payload?.length ? (
    <div className="px-3 py-2 rounded-md bg-card border border-line shadow-lg text-sm">
      <p className="text-muted">{describe(label)}</p>
      <p className="font-semibold">{formatValue(payload[0].value)}</p>
    </div>
  ) : null

const Figure = ({ title, summary, children }) => (
  <figure className="card p-5 min-w-0">
    <figcaption>
      <h2 className="text-2xl">{title}</h2>
      <p className="text-muted">{summary}</p>
    </figcaption>
    <div role="img" aria-label={`${title}. ${summary}`} className="h-60 mt-4">
      <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
    </div>
  </figure>
)

const MARGIN = { top: 8, right: 8, bottom: 0, left: 0 }

export const BarPlot = ({ title, summary, data, x, y, formatX, describe, formatValue, formatY }) => (
  <Figure title={title} summary={summary}>
    <BarChart data={data} margin={MARGIN} accessibilityLayer={false}>
      <CartesianGrid vertical={false} stroke="var(--line)" />
      <XAxis dataKey={x} tickFormatter={formatX} tick={TICK} tickLine={false} axisLine={{ stroke: 'var(--control)' }} minTickGap={12} />
      <YAxis width={44} tickFormatter={formatY} tick={TICK} tickLine={false} axisLine={false} />
      <Tooltip cursor={{ fill: 'var(--soft)' }} content={<PlotTooltip describe={describe} formatValue={formatValue} />} />
      <Bar dataKey={y} fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
    </BarChart>
  </Figure>
)

export const LinePlot = ({ title, summary, data, x, y, formatX, describe, formatValue }) => (
  <Figure title={title} summary={summary}>
    <LineChart data={data} margin={MARGIN} accessibilityLayer={false}>
      <CartesianGrid vertical={false} stroke="var(--line)" />
      <XAxis dataKey={x} tickFormatter={formatX} tick={TICK} tickLine={false} axisLine={{ stroke: 'var(--control)' }} minTickGap={24} />
      <YAxis width={44} domain={['auto', 'auto']} tick={TICK} tickLine={false} axisLine={false} />
      <Tooltip cursor={{ stroke: 'var(--control)' }} content={<PlotTooltip describe={describe} formatValue={formatValue} />} />
      <Line dataKey={y} type="linear" stroke="var(--accent)" strokeWidth={2} dot={data.length < 25 ? { r: 4, fill: 'var(--accent)', stroke: 'var(--card)', strokeWidth: 2 } : false} activeDot={{ r: 6 }} isAnimationActive={false} />
    </LineChart>
  </Figure>
)
