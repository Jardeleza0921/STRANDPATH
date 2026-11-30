import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRADES,
  normalizeGrade,
  gradeNumber,
  nextGrade,
  canChangeGrade,
  grade9Expiration,
  accountExpiration,
  isExpired
} from '../../shared/grades.js';

test('only Grade 6 to Grade 9 are supported', () => {
  assert.deepEqual(GRADES, ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9']);
  for (const grade of GRADES) assert.equal(normalizeGrade(grade), grade);
  for (const grade of ['Grade 5', 'Grade 10', 'Grade 11', 'Grade 12', '', null, 'Six']) {
    assert.equal(normalizeGrade(grade), null);
  }
  assert.equal(gradeNumber('grade 7'), 7);
});

test('grade progression stops at Grade 9', () => {
  assert.equal(nextGrade('Grade 6'), 'Grade 7');
  assert.equal(nextGrade('Grade 8'), 'Grade 9');
  assert.equal(nextGrade('Grade 9'), null);
  assert.equal(canChangeGrade('Grade 6', 'Grade 7'), true);
  assert.equal(canChangeGrade('Grade 7', 'Grade 7'), true);
  assert.equal(canChangeGrade('Grade 8', 'Grade 6'), false);
  assert.equal(canChangeGrade('Grade 9', 'Grade 8'), false);
});

test('Grade 9 accounts expire on 30 April of the following year', () => {
  assert.equal(grade9Expiration(2026), '2027-04-30T23:59:59.999Z');
  assert.equal(grade9Expiration(2029), '2030-04-30T23:59:59.999Z');
  assert.equal(accountExpiration('Grade 9', 2026), '2027-04-30T23:59:59.999Z');
  assert.equal(accountExpiration('Grade 8', 2026), null);
  assert.equal(accountExpiration('Grade 6', 2026), null);
});

test('expiration is evaluated against the supplied date', () => {
  assert.equal(isExpired('2027-04-30T23:59:59.999Z', new Date('2027-04-30T23:59:59.999Z')), false);
  assert.equal(isExpired('2027-04-30T23:59:59.999Z', new Date('2027-05-01T00:00:00.000Z')), true);
  assert.equal(isExpired(null), false);
});
