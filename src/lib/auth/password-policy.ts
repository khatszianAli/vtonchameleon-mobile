/** Client-side password rules — mirrors backend password_policy.py */

export const PASSWORD_MIN_LENGTH = 6

export type PasswordStrengthKey =
  | "minLength"
  | "digit"
  | "uppercase"
  | "symbol"

export function passwordStrengthChecks(password: string): Record<PasswordStrengthKey, boolean> {
  return {
    minLength: password.length >= PASSWORD_MIN_LENGTH,
    digit: /\d/.test(password),
    uppercase: /[A-ZА-ЯЁ]/.test(password),
    symbol: /[^A-Za-zА-Яа-яЁё0-9]/.test(password),
  }
}

export function passwordStrengthErrors(password: string): PasswordStrengthKey[] {
  const checks = passwordStrengthChecks(password)
  return (Object.keys(checks) as PasswordStrengthKey[]).filter((key) => !checks[key])
}

export function isPasswordStrong(password: string): boolean {
  return passwordStrengthErrors(password).length === 0
}

export function passwordsMatch(password: string, passwordConfirm: string): boolean {
  return password === passwordConfirm
}
