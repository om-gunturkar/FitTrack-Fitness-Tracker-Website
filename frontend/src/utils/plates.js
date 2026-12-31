export const BAR_WEIGHT = 20

export const PLATES = [
  { weight: 25, height: 84, width: 13, color: '#c62f2f' },
  { weight: 20, height: 84, width: 11, color: '#2a5fc4' },
  { weight: 15, height: 72, width: 10, color: '#e8b923' },
  { weight: 10, height: 60, width: 9, color: '#2f8f4e' },
  { weight: 5, height: 46, width: 8, color: '#f4f4f4' },
  { weight: 2.5, height: 38, width: 7, color: '#c62f2f' },
  { weight: 1.25, height: 30, width: 6, color: '#9aa0ab' },
]

export const getPlates = (total) => {
  let left = (total - BAR_WEIGHT) / 2
  const plates = []
  for (const plate of PLATES) {
    while (left >= plate.weight) {
      plates.push(plate)
      left -= plate.weight
    }
  }
  return { plates, missing: Math.max(0, left * 2) }
}
