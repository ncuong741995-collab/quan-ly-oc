export const minPasswordBytes = 12
export const maxPasswordBytes = 72
export const usernamePattern = '[a-zA-Z0-9][a-zA-Z0-9._\\-]{1,30}[a-zA-Z0-9]'
export const usernameHint = 'Dùng 3–32 ký tự gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.'

const pattern = new RegExp('^' + usernamePattern + '$')

export function usernameOf(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') return null
  const username = value.trim()
  return pattern.test(username) && !username.includes('..') ? username.toLowerCase() : null
}

export function accountAlias(username: string) {
  return username + '@accounts.nhaoc.invalid'
}

export function validPassword(password: string) {
  return password.length >= minPasswordBytes && new TextEncoder().encode(password).length <= maxPasswordBytes
}
