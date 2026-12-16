import { describe, expect, it } from 'vitest'
import { CHILE_REGIONS } from '../chile-regions'

describe('CHILE_REGIONS', () => {
  it('lists the 346 communes, once each', () => {
    expect(CHILE_REGIONS.map((region) => region.cities.length)).toEqual([
      4, 7, 9, 9, 15, 38, 52, 33, 30, 21, 33, 32, 12, 30, 10, 11,
    ])
    expect(new Set(CHILE_REGIONS.flatMap((region) => region.cities)).size).toBe(346)
  })
})
