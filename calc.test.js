// 실행: node --test
const test = require('node:test');
const assert = require('node:assert');
const { SUBJECTS, requiredScore, calculate } = require('./calc.js');

const ranges = (total) => calculate(total, 50)
  .map((r) => (r.status === 'range' ? `${r.grade}:${r.low}-${r.high}` : `${r.grade}:${r.status}`));

test('모든 과목의 정기시험 + 수행평가 비율 합은 100', () => {
  for (const s of SUBJECTS) {
    assert.strictEqual(s.examWeight + s.areas.reduce((sum, a) => sum + a.max, 0), 100, s.name);
  }
});

test('소수 결과는 올림한다', () => {
  assert.strictEqual(requiredScore(90, 43.7, 50), 92); // 91.6
  assert.strictEqual(requiredScore(90, 43.5, 50), 92); // 92.0
});

test('부동소수점 오차로 1점이 더 올라가지 않는다', () => {
  assert.strictEqual(requiredScore(90, 14.1 + 29.2, 50), 93); // 92.4
  assert.strictEqual(requiredScore(80, 10.1 + 20.2, 50), 99); // 98.4
  assert.strictEqual(requiredScore(70, 0.1 + 0.2 + 29.7, 50), 79);
});

test('반올림하여 90점이 되는 89.5점부터 A', () => {
  assert.strictEqual(requiredScore(90, 39.5, 50), 100);
  assert.strictEqual(calculate(39.4, 50)[0].status, 'impossible');
});

test('중간 점수', () => {
  assert.deepStrictEqual(ranges(45), ['A:89-100', 'B:69-88', 'C:49-68', 'D:29-48', 'E:0-28']);
});

test('수행평가 만점이면 79점으로 A', () => {
  assert.deepStrictEqual(ranges(50), ['A:79-100', 'B:59-78', 'C:39-58', 'D:19-38', 'E:0-18']);
});

test('수행평가가 낮으면 상위 성취도는 불가능', () => {
  assert.deepStrictEqual(ranges(20), ['A:impossible', 'B:impossible', 'C:99-100', 'D:79-98', 'E:0-78']);
  assert.deepStrictEqual(ranges(0), ['A:impossible', 'B:impossible', 'C:impossible', 'D:impossible', 'E:0-100']);
});
