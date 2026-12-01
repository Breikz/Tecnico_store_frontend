import test from 'node:test'
import assert from 'node:assert/strict'
import { getBookingHours } from '../src/utils/bookingHours.js'

const before = new Date('2026-11-29T00:00:00Z')

test('offers one-hour appointments from Monday through Saturday', () => {
  const hours = getBookingHours('2026-11-30', before)
  assert.equal(hours.length, 12)
  assert.equal(hours[0], '09:00')
  assert.equal(hours.at(-1), '20:00')
  assert.equal(getBookingHours('2026-12-05', before).length, 12)
})

test('offers only 11:00 and 12:00 on Sundays', () => {
  assert.deepEqual(getBookingHours('2026-12-06', before), ['11:00', '12:00'])
})

test('hides hours that have already started in Peru', () => {
  const hours = getBookingHours('2026-11-30', new Date('2026-11-30T15:00:00Z'))
  assert.equal(hours[0], '11:00')
  assert.equal(hours.includes('10:00'), false)
})
