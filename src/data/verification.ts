import raw from '../content/verification.json'

export type ClaimStatus = 'Working' | 'Partly working' | 'Not built'
export interface Check { name: string; group: string; result: 'Pass' | 'Fail' | 'Not run'; detail: string; time: string }
export interface Verification { target: string | null; environment?: string; startedAt: string | null; claims: { id: string; status: ClaimStatus; detail: string; time: string }[]; checks: Check[] }

/** Written by scripts/verify.mjs after it drives a real browser. Never edited by hand. */
export const VERIFICATION = raw as Verification
export const statusOfClaim = (id: string) => VERIFICATION.claims.find((c) => c.id === id) ?? null
