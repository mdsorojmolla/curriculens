import { expect, it } from 'vitest'
import { RULES } from './rules'
it('stores the ten rules as records', () => expect(RULES.map((r) => r.id)).toEqual(['R1','R2','R3','R4','R5','R6','R7','R8','R9','R10']))
