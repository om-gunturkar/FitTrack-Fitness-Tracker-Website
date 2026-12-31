import { format, parseISO } from 'date-fns'

export const getToday = () => format(new Date(), 'yyyy-MM-dd')

export const formatDate = (date, pattern = 'EEE d MMM') => format(parseISO(date), pattern)

export const formatNumber = (value) => value.toLocaleString('en-IN', { maximumFractionDigits: 1 })

export const formatWeight = (weight) => (weight > 0 ? `${formatNumber(weight)} kg` : 'Bodyweight')

export const formatSet = ({ weight, reps }) => (weight > 0 ? `${formatNumber(weight)} kg × ${reps}` : `${reps} reps`)

export const plural = (count, word) => `${formatNumber(count)} ${word}${count === 1 ? '' : 's'}`
