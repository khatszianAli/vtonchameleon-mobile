/**
 * In-memory replacements for the website's sessionStorage keys
 * (2FA challenge token, remember-session flag). Native has no session storage;
 * these only need to live for the duration of one login flow.
 */
let twoFactorChallengeToken: string | null = null
let rememberSession = false

export function storeTwoFactorChallengeToken(token: string): void {
  twoFactorChallengeToken = token
}
export function readTwoFactorChallengeToken(): string | null {
  return twoFactorChallengeToken
}
export function clearTwoFactorChallengeToken(): void {
  twoFactorChallengeToken = null
}
export function storeRememberSession(value: boolean): void {
  rememberSession = value
}
export function readRememberSession(): boolean {
  return rememberSession
}
export function clearRememberSession(): void {
  rememberSession = false
}
