import { formatNumber } from '../utils/format'
import { BAR_WEIGHT, getPlates } from '../utils/plates'

const CENTER = 160
const INNER = 62

const Barbell = ({ weight }) => {
  if (!(weight >= BAR_WEIGHT) || weight > 420) return null
  const { plates, missing } = getPlates(weight)
  const side = plates.map((plate) => plate.weight).join(' + ')
  const text = plates.length ? `${BAR_WEIGHT} kg bar, ${side} on each side` : `Just the ${BAR_WEIGHT} kg bar`

  let offset = INNER
  const drawn = plates.map((plate) => {
    const x = offset
    offset += plate.width + 1.5
    return { ...plate, x }
  })
  const half = Math.max(CENTER, offset + 24)

  return (
    <figure className="max-w-xs">
      <svg viewBox={`${-half} -46 ${half * 2} 92`} role="img" aria-label={text} className="w-full h-20">
        <rect x={-half + 4} y="-3" width={half * 2 - 8} height="6" rx="3" fill="var(--control)" />
        {[-1, 1].map((direction) => (
          <g key={direction} transform={`scale(${direction} 1)`}>
            <rect x={INNER - 7} y="-9" width="6" height="18" rx="1.5" fill="var(--control)" />
            {drawn.map(({ x, width, height, color }, index) => (
              <rect key={index} x={x} y={-height / 2} width={width} height={height} rx="2.5" fill={color} stroke="var(--control)" strokeWidth="0.75" />
            ))}
          </g>
        ))}
      </svg>
      <figcaption className="text-sm text-muted">
        {text}
        {missing > 0 && `, ${formatNumber(missing)} kg short of ${formatNumber(weight)}`}
      </figcaption>
    </figure>
  )
}

export default Barbell
