import assert from 'node:assert/strict'
import test from 'node:test'
import { calendar, costumeAt } from '../src/pingo/calendar.ts'

const at = when => costumeAt(new Date(when + '-03:00'))

test('midnight in São Paulo and annual labels', () => {
  assert.equal(at('2026-11-30T23:59:59').theme, 'normal')
  assert.equal(at('2026-12-01T00:00:00').theme, 'natal')
  assert.equal(at('2026-12-26T23:59:59').theme, 'natal')
  assert.equal(at('2026-12-27T00:00:00').theme, 'normal')
  assert.deepEqual(at('2026-12-31T00:00:00'), { theme: 'ano-novo', year: 2027 })
  assert.deepEqual(at('2027-01-02T23:59:59'), { theme: 'ano-novo', year: 2027 })
  assert.equal(at('2027-01-03T00:00:00').theme, 'normal')
  assert.equal(at('2022-01-04T12:00:00').theme, 'normal')
  assert.deepEqual(at('2027-01-04T00:00:00'), { theme: 'aniversario', year: 2027 })
  assert.equal(at('2027-01-05T00:00:00').theme, 'normal')
  assert.equal(costumeAt(new Date('2026-12-27T12:00:00Z'), 'aniversario').year, 2027)
})

test('moving holidays, including leap years', () => {
  for (const [theme, first, last] of [
    ['carnaval', '2027-02-06', '2027-02-09'],
    ['pascoa', '2027-03-26', '2027-03-28'],
    ['carnaval', '2028-02-26', '2028-02-29'],
    ['pascoa', '2028-04-14', '2028-04-16'],
    ['black-friday', '2026-11-27', '2026-11-27'],
    ['black-friday', '2029-11-23', '2029-11-23'],
  ]) {
    const start = Date.parse(first + 'T00:00:00-03:00')
    const end = Date.parse(last + 'T23:59:59.999-03:00')
    assert.equal(costumeAt(new Date(start - 1)).theme, 'normal')
    assert.equal(costumeAt(new Date(start)).theme, theme)
    assert.equal(costumeAt(new Date(end)).theme, theme)
    assert.equal(costumeAt(new Date(end + 1)).theme, 'normal')
  }
})

test('maintenance priority, disabled campaigns and invalid inputs', () => {
  const day = new Date('2026-12-25T12:00:00Z')
  assert.equal(costumeAt(day, 'pascoa', { ...calendar, maintenance: true }).theme, 'manutencao')
  assert.equal(costumeAt(day, null, { ...calendar, disabled: ['natal'] }).theme, 'normal')
  assert.equal(costumeAt(day, 'unknown').theme, 'normal')
  assert.equal(costumeAt(new Date(NaN)).theme, 'normal')
})
