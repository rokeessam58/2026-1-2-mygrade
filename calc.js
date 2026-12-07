// 평가 설정: 2026학년도 2학기 1학년 (가정통신문 기준)
// 반영비율이나 성취도 구간이 바뀌면 이 부분만 수정하면 됩니다.

// 성취도별 최종 점수 하한 (높은 순)
const CUTOFFS = [
  { grade: 'A', min: 90 },
  { grade: 'B', min: 80 },
  { grade: 'C', min: 70 },
  { grade: 'D', min: 60 },
  { grade: 'E', min: 0 },
];

// examWeight: 정기시험 반영비율(%), areas[].max: 수행평가 영역별 반영비율(= 만점)
const SUBJECTS = [
  { id: 'korean', name: '국어', examWeight: 50, areas: [
    { type: '프로젝트', topic: '문학 탐구', max: 30 },
    { type: '논술형', topic: '주장하는 글 쓰기', max: 20 },
  ] },
  { id: 'english', name: '영어', examWeight: 50, areas: [
    { type: '말하기', topic: '예술작품 소개하기', max: 20 },
    { type: '논술형', topic: '위인 소개하기', max: 30 },
  ] },
  { id: 'math', name: '수학', examWeight: 50, areas: [
    { type: '프로젝트', topic: '실생활 속 통계', max: 20 },
    { type: '논술형', topic: '기본 도형과 작도', max: 30 },
  ] },
  { id: 'social', name: '사회', examWeight: 50, areas: [
    { type: '주제탐구', topic: '차별 금지를 위한 공익광고 스토리보드 작성하기', max: 25 },
    { type: '논술형', topic: '문화 이해 태도 탐구하기', max: 25 },
  ] },
  { id: 'science', name: '과학', examWeight: 50, areas: [
    { type: '탐구논술형', topic: '마찰력과 부력의 특성 분석하기', max: 30 },
    { type: '논술형', topic: '행성을 분류하고 태양활동에 대해 설명하기', max: 20 },
  ] },
];

// 부동소수점 오차(예: 93.0000000001 → 94)를 없앤다.
function clean(value) {
  return Math.round(value * 1e6) / 1e6;
}

// 최종 점수는 소수 첫째 자리에서 반올림한 뒤 성취도를 매기므로, (cutoff - 0.5)점부터 해당 성취도가 된다.
// 수행평가 합계 + 정기시험 점수 × 반영비율 >= cutoff - 0.5 를 만족하는 최소 정기시험 점수(올림)
function requiredScore(cutoff, performanceTotal, examWeight) {
  return Math.ceil(clean((cutoff - 0.5 - performanceTotal) * 100 / examWeight));
}

// 성취도별 정기시험 점수 구간을 계산한다.
// status: 'range'(해당 구간 있음) | 'impossible'(100점으로도 불가) | 'passed'(이미 더 높은 성취도 확보)
function calculate(performanceTotal, examWeight) {
  let higherNeeds = 101;
  return CUTOFFS.map(({ grade, min }) => {
    const needs = min === 0 ? 0 : requiredScore(min, performanceTotal, examWeight);
    const low = Math.max(0, needs);
    const high = Math.min(100, higherNeeds - 1);
    higherNeeds = needs;

    if (low > 100) return { grade, status: 'impossible' };
    if (high < low) return { grade, status: 'passed' };
    return { grade, status: 'range', low, high };
  });
}

// 테스트(Node)에서 불러올 수 있도록 내보낸다. 브라우저에서는 무시된다.
if (typeof module !== 'undefined') {
  module.exports = { CUTOFFS, SUBJECTS, clean, requiredScore, calculate };
}
