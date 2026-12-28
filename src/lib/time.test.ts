import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatDuration, isLate, minutesBetween, workedMinutes } from './time.ts'
import type { Shift } from '../types.ts'

const night: Shift = {
  id: 'n',
  name: 'กะดึก',
  code: 'ด',
  start: '23:00',
  end: '07:00',
  color: '#000',
  isDayOff: false,
}

describe('time helpers', () => {
  it('calculates same-day hours', () => {
    assert.equal(minutesBetween('07:00', '15:00'), 480)
    assert.equal(workedMinutes({ checkIn: '07:02', checkOut: '15:01' }), 479)
  })

  it('handles overnight shifts and same-minute punches', () => {
    assert.equal(minutesBetween('23:00', '07:00'), 480)
    assert.equal(workedMinutes({ checkIn: '23:05', checkOut: '07:10' }), 485)
    assert.equal(workedMinutes({ checkIn: '03:06', checkOut: '03:06' }), 0)
    assert.equal(formatDuration(485), '8 ชม. 5 น.')
    assert.equal(formatDuration(0), '0 ชม.')
  })

  it('detects lateness for day and night shifts', () => {
    const morning = { ...night, start: '07:00', end: '15:00' }
    assert.equal(isLate('07:00', morning), false)
    assert.equal(isLate('07:10', morning), false)
    assert.equal(isLate('07:11', morning), true)
    assert.equal(isLate('23:00', night), false)
    assert.equal(isLate('23:10', night), false)
    assert.equal(isLate('23:11', night), true)
    assert.equal(isLate('00:15', night), true)
  })
})
