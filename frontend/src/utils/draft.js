import { toast } from 'react-toastify'

const getKey = (userId) => `draft-${userId}`

export const loadDraft = (userId) => {
  try {
    return JSON.parse(localStorage.getItem(getKey(userId)))
  } catch {
    return null
  }
}

export const saveDraft = (userId, draft) => localStorage.setItem(getKey(userId), JSON.stringify(draft))

export const clearDraft = (userId) => localStorage.removeItem(getKey(userId))

export const emptySets = (count) => Array.from({ length: count }, () => ({ weight: '', reps: '', done: false }))

const toNumber = (value) => (String(value).trim() === '' ? NaN : Number(String(value).replace(',', '.')))

export const parseSet = ({ weight, reps }, equipment) => {
  const set = { weight: equipment === 'Bodyweight' && String(weight).trim() === '' ? 0 : toNumber(weight), reps: toNumber(reps) }
  if (!(set.weight >= 0)) toast.error('Enter the weight first')
  else if (!Number.isInteger(set.reps) || set.reps < 1) toast.error('Enter whole reps first')
  else return set
  return null
}
