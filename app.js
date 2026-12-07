// 화면 구성과 입력 처리

// 과목별 아이콘 (색상은 style.css의 [data-subject]에서 지정)
const ICONS = {
  korean: '📚',
  english: '🔤',
  math: '📐',
  social: '🌏',
  science: '🔬',
};

const STATUS_TEXT = {
  impossible: '이번엔 어려워요 🥲',
  passed: '걱정 없어요 ✨',
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function rangeText(row) {
  if (row.status !== 'range') return STATUS_TEXT[row.status];
  if (row.high === 100) return row.low === 0 ? '벌써 확보! 🎉' : `${row.low}점 이상`;
  if (row.low === row.high) return `${row.low}점`;
  return `${row.low} ~ ${row.high}점`;
}

// 받을 수 있는 가장 높은 성취도를 크게 보여준다.
function createGoal(rows) {
  const best = rows.find((row) => row.status === 'range');
  const goal = el('div', 'goal');
  goal.append(el('span', `badge badge-${best.grade}`, best.grade));

  const text = el('p');
  if (best.grade === 'E') {
    text.append(el('strong', null, '끝까지 화이팅! 💪'), el('span', null, '다음 기회가 또 있어요'));
  } else if (best.low === 0) {
    text.append(el('strong', null, `${best.grade} 벌써 확보! 🎉`), el('span', null, '정말 잘했어요'));
  } else {
    text.append(
      el('strong', null, `시험 ${best.low}점 이상이면 ${best.grade}!`),
      el('span', null, '지금 도전할 수 있는 가장 높은 목표예요'),
    );
  }
  goal.append(text);
  return goal;
}

// 과목별 입력 상태: { status: 'ok', total } | { status: 'empty' } | { status: 'error' }
const scores = {};

function createCard(subject) {
  const card = el('section', 'card');
  card.dataset.subject = subject.id;

  const header = el('div', 'card-header');
  header.append(
    el('h2', null, `${ICONS[subject.id]} ${subject.name}`),
    el('span', 'ratio', `시험 ${subject.examWeight}% + 수행 ${100 - subject.examWeight}%`),
  );
  card.append(header);

  const inputs = subject.areas.map((area, index) => {
    const id = `${subject.id}-${index}`;
    const field = el('div', 'field');

    const label = el('label');
    label.htmlFor = id;
    label.append(el('strong', null, area.type), el('span', null, area.topic));

    const input = el('input');
    input.id = id;
    input.type = 'number';
    input.inputMode = 'decimal';
    input.min = 0;
    input.max = area.max;
    input.step = 'any';
    input.placeholder = '?';

    const box = el('div', 'input-box');
    box.append(input, el('span', 'max', `/ ${area.max}`));
    field.append(label, box);
    card.append(field);
    return { input, area };
  });

  const result = el('div', 'result');
  result.setAttribute('aria-live', 'polite');
  card.append(result);

  function update() {
    result.replaceChildren();
    let total = 0;
    let missing = false;
    let error = '';

    for (const { input, area } of inputs) {
      const value = Number(input.value);
      const invalid = input.validity.badInput || (input.value !== '' && (value < 0 || value > area.max));
      input.setAttribute('aria-invalid', String(invalid));
      if (invalid) error = `앗! ${area.type} 점수는 0 ~ ${area.max} 사이로 적어주세요 🙏`;
      else if (input.value === '') missing = true;
      else total += value;
    }

    if (error) {
      scores[subject.id] = { status: 'error' };
      result.append(el('p', 'message error', error));
      return;
    }
    if (missing) {
      scores[subject.id] = { status: 'empty' };
      result.append(el('p', 'message', '✏️ 두 칸을 모두 채우면 결과가 짠! 하고 나타나요'));
      return;
    }

    scores[subject.id] = { status: 'ok', total };
    const rows = calculate(total, subject.examWeight);

    const summary = el('p', 'total', '수행평가 합계 ');
    summary.append(el('strong', null, `${clean(total)}점`), ` / ${100 - subject.examWeight}점`);

    const table = el('table');
    const head = table.createTHead().insertRow();
    head.append(el('th', null, '성취도'), el('th', null, '필요한 정기시험 점수'));
    const body = table.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      tr.className = row.status;
      const th = el('th');
      th.append(el('span', `badge badge-${row.grade}`, row.grade));
      tr.append(th, el('td', null, rangeText(row)));
    }
    result.append(createGoal(rows), summary, table);
  }

  card.addEventListener('input', update);
  update();
  return card;
}

const container = document.getElementById('subjects');
const cards = SUBJECTS.map(createCard);
container.append(...cards);

// ── 모아보기(종합 결과지): 입력 없이 결과만 보여준다 ──

// 결과지 표의 한 칸. 숫자는 그 성취도에 필요한 최소 점수, E는 최대 점수.
function cellText(row) {
  if (row.status === 'impossible') return '✕';
  if (row.status === 'passed') return '–';
  if (row.grade === 'E') return `~${row.high}`;
  return row.low === 0 ? '확보' : `${row.low}↑`;
}

function goalText(best) {
  if (best.grade === 'E') return '끝까지 화이팅! 💪';
  return best.low === 0 ? '벌써 확보! 🎉' : `${best.low}점 이상`;
}

function createGoalItem(subject, rows) {
  const item = el('li');
  item.dataset.subject = subject.id;

  const name = el('div', 'report-name');
  name.append(el('strong', null, `${ICONS[subject.id]} ${subject.name}`));
  item.append(name);

  if (!rows) {
    const button = el('button', 'go', scores[subject.id].status === 'error' ? '점수 확인하기' : '점수 입력하기');
    button.type = 'button';
    button.addEventListener('click', () => select(subject.id));
    item.append(button);
    return item;
  }

  name.append(el('span', null, `수행 ${clean(scores[subject.id].total)} / ${100 - subject.examWeight}점`));
  const best = rows.find((row) => row.status === 'range');
  const goal = el('div', 'report-goal');
  goal.append(el('span', `badge badge-${best.grade}`, best.grade), el('span', null, goalText(best)));
  item.append(goal);
  return item;
}

function createReportTable(results) {
  const table = el('table', 'report-table');
  const head = table.createTHead().insertRow();
  head.append(el('th', null, '과목'));
  for (const { grade } of CUTOFFS) {
    const th = el('th');
    th.append(el('span', `badge badge-${grade}`, grade));
    head.append(th);
  }

  const body = table.createTBody();
  for (const { subject, rows } of results) {
    const tr = body.insertRow();
    tr.append(el('th', null, subject.name));
    if (!rows) {
      const td = el('td', 'blank', '입력 전');
      td.colSpan = CUTOFFS.length;
      tr.append(td);
      continue;
    }
    const best = rows.find((row) => row.status === 'range');
    for (const row of rows) {
      const td = el('td', row.status);
      // 최고 목표는 칸 전체가 아니라 글자 주변의 작은 상자로 강조한다.
      if (row === best) td.append(el('span', `best badge-${row.grade}`, cellText(row)));
      else td.textContent = cellText(row);
      tr.append(td);
    }
  }
  return table;
}

// 결과지(sheet) 영역만 이미지로 저장하고, 저장 버튼은 이미지에 넣지 않는다.
const report = el('section', 'card');
report.dataset.subject = 'summary';

const sheet = el('div', 'sheet');
sheet.append(report);

const saveButton = el('button', 'save', '📸 이미지로 저장하기');
saveButton.type = 'button';
saveButton.addEventListener('click', requestSave);

// 입력하지 않은 과목이 있으면 저장하기 전에 한 번 더 묻는다.
const confirmDialog = el('dialog', 'confirm');
const confirmText = el('p');
const backButton = el('button', 'confirm-back', '더 입력할게요');
backButton.type = 'button';
backButton.addEventListener('click', () => confirmDialog.close());
const forceButton = el('button', 'confirm-save', '그래도 저장하기');
forceButton.type = 'button';
forceButton.addEventListener('click', () => {
  confirmDialog.close();
  saveReport();
});
const confirmButtons = el('div', 'confirm-buttons');
confirmButtons.append(backButton, forceButton);
confirmDialog.append(el('h2', null, '아직 다 입력하지 않았어요!'), confirmText, confirmButtons);
document.body.append(confirmDialog);

function requestSave() {
  const missing = SUBJECTS.filter((subject) => scores[subject.id].status !== 'ok');
  if (missing.length === 0) {
    saveReport();
    return;
  }
  // 문장마다 줄을 나눠 어절 중간이나 문장 중간에서 어색하게 끊기지 않게 한다.
  confirmText.replaceChildren(
    el('span', null, `${missing.map((subject) => subject.name).join(', ')} 점수가 비어 있어요.`),
    el('span', null, '정말 이대로 저장할까요?'),
  );
  confirmDialog.showModal();
}

const saveError = el('p', 'message error');
saveError.setAttribute('role', 'alert');
saveError.hidden = true;

const summaryView = el('div');
summaryView.append(sheet, saveButton, saveError);
container.append(summaryView);

async function saveReport() {
  saveButton.disabled = true;
  saveButton.textContent = '이미지를 만드는 중...';
  saveError.hidden = true;

  // 이미지에는 버튼 대신 '입력 전'으로 보이게 한다.
  const today = new Date();
  for (const button of report.querySelectorAll('.go')) button.textContent = '입력 전';
  sheet.classList.add('capturing');

  try {
    const options = { pixelRatio: 2, backgroundColor: '#fff6f9' };
    // 일부 브라우저(Safari)는 첫 번째 결과에 글꼴이 빠질 수 있어 두 번 만든다.
    await htmlToImage.toBlob(sheet, options);
    const blob = await htmlToImage.toBlob(sheet, options);

    const link = el('a');
    link.href = URL.createObjectURL(blob);
    link.download = `정기시험_목표_${today.getMonth() + 1}월${today.getDate()}일.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  } catch (error) {
    console.error(error);
    saveError.textContent = '이미지를 만들지 못했어요. 인터넷 연결을 확인하고 다시 눌러주세요 🙏';
    saveError.hidden = false;
  } finally {
    sheet.classList.remove('capturing');
    renderReport();
    saveButton.disabled = false;
    saveButton.textContent = '📸 이미지로 저장하기';
  }
}

function renderReport() {
  const results = SUBJECTS.map((subject) => {
    const score = scores[subject.id];
    const rows = score.status === 'ok' ? calculate(score.total, subject.examWeight) : null;
    return { subject, rows };
  });
  const done = results.filter(({ rows }) => rows).length;

  const header = el('div', 'card-header');
  header.append(el('span', 'ratio', `${done} / ${SUBJECTS.length} 과목 입력`));

  const list = el('ul', 'report-list');
  list.append(...results.map(({ subject, rows }) => createGoalItem(subject, rows)));

  report.replaceChildren(
    el('p', 'stamp', '나의 정기시험 목표'),
    header,
    el('h3', null, '과목별 최고 목표'),
    list,
    el('h3', null, '필요한 정기시험 점수'),
    createReportTable(results),
  );
}

// ── 탭: 점수 입력은 과목 탭에서만 한다. 입력한 점수는 탭을 옮겨도 유지된다. ──
const SUMMARY = { id: 'summary', name: '모아보기' };
ICONS[SUMMARY.id] = '📋';

const tabs = [...SUBJECTS, SUMMARY].map((subject) => {
  const tab = el('button', 'tab');
  tab.type = 'button';
  tab.dataset.subject = subject.id;
  tab.append(el('span', 'tab-icon', ICONS[subject.id]), el('span', null, subject.name));
  tab.addEventListener('click', () => select(subject.id));
  return tab;
});
document.getElementById('tabs').append(...tabs);

function select(id) {
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.subject === id));
  for (const card of cards) card.hidden = card.dataset.subject !== id;
  summaryView.hidden = id !== SUMMARY.id;
  if (id === SUMMARY.id) renderReport();
}
select(SUBJECTS[0].id);

document.getElementById('cutoffs').textContent = CUTOFFS
  .map(({ grade, min }, i) => (min === 0 ? `${grade} ${CUTOFFS[i - 1].min}점 미만` : `${grade} ${min}점 이상`))
  .join(' · ');
