const weeks = ['日', '月', '火', '水', '木', '金', '土'];
const date = new Date();
let year = date.getFullYear(), month = date.getMonth() + 1;
const config = { show: 2 };

// 第n月曜日の日付を返す
function getNthMonday(year, month, nth) {
  const firstDay = new Date(year, month - 1, 1).getDay();
  const offset = (1 - firstDay + 7) % 7;
  return 1 + offset + (nth - 1) * 7;
}

// 春分の日（3月）
function getVernalEquinoxDay(year) {
  return Math.floor(20.8431 + 0.242194 * (year - 1980)) - Math.floor((year - 1980) / 4);
}

// 秋分の日（9月）
function getAutumnalEquinoxDay(year) {
  return Math.floor(23.2488 + 0.242194 * (year - 1980)) - Math.floor((year - 1980) / 4);
}

function formatKey(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// 指定年の祝日マップ（'YYYY-MM-DD' => 祝日名）を生成
function getJapaneseHolidays(targetYear) {
  const map = new Map();
  const addHoliday = (m, d, name) => {
    const key = formatKey(targetYear, m, d);
    if (!map.has(key)) map.set(key, name);
  };

  // 固定祝日
  addHoliday(1, 1, '元日');
  addHoliday(2, 11, '建国記念の日');
  addHoliday(2, 23, '天皇誕生日');
  addHoliday(4, 29, '昭和の日');
  addHoliday(5, 3, '憲法記念日');
  addHoliday(5, 4, 'みどりの日');
  addHoliday(5, 5, 'こどもの日');
  addHoliday(8, 11, '山の日');
  addHoliday(11, 3, '文化の日');
  addHoliday(11, 23, '勤労感謝の日');

  // ハッピーマンデー
  addHoliday(1, getNthMonday(targetYear, 1, 2), '成人の日');
  addHoliday(7, getNthMonday(targetYear, 7, 3), '海の日');
  addHoliday(9, getNthMonday(targetYear, 9, 3), '敬老の日');
  addHoliday(10, getNthMonday(targetYear, 10, 2), 'スポーツの日');

  // 春分の日・秋分の日
  addHoliday(3, getVernalEquinoxDay(targetYear), '春分の日');
  addHoliday(9, getAutumnalEquinoxDay(targetYear), '秋分の日');

  // 振替休日（日曜が祝日の場合、直後の祝日でない平日を休日にする）
  const baseDates = Array.from(map.keys()).sort();
  for (const key of baseDates) {
    const [y, m, d] = key.split('-').map(Number);
    const cur = new Date(y, m - 1, d);
    if (cur.getDay() === 0) {
      const next = new Date(y, m - 1, d + 1);
      while (next.getFullYear() === targetYear) {
        const nextKey = formatKey(next.getFullYear(), next.getMonth() + 1, next.getDate());
        if (!map.has(nextKey)) {
          map.set(nextKey, '振替休日');
          break;
        }
        next.setDate(next.getDate() + 1);
      }
    }
  }

  return map;
}

const holidayCache = new Map();
function getHolidayName(y, m, d) {
  if (!holidayCache.has(y)) {
    holidayCache.set(y, getJapaneseHolidays(y));
  }
  return holidayCache.get(y).get(formatKey(y, m, d)) || '';
}

function showCalendar(year, month) {
  for (let i = 0; i < config.show; i++) {
    const sec = document.createElement('section');
    sec.innerHTML = createCalendar(year, month);
    document.querySelector('#calendar').appendChild(sec);
    month++;
    if (month > 12) {
      year++;
      month = 1;
    }
  }
}

function createCalendar(year, month) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);
  const endDayCount = endDate.getDate();
  const lastMonthEndDate = new Date(year, month - 1, 0);
  const lastMonthendDayCount = lastMonthEndDate.getDate();
  const startDay = startDate.getDay();

  let dayCount = 1;
  let calendarHtml = '<h1>' + year + '/' + month + '</h1><table><tbody><tr>';
  for (let i = 0; i < weeks.length; i++) {
    calendarHtml += '<td>' + weeks[i] + '</td>';
  }
  calendarHtml += '</tr>';

  for (let w = 0; w < 6; w++) {
    calendarHtml += '<tr>';
    for (let d = 0; d < 7; d++) {
      if (w === 0 && d < startDay) {
        const prevDay = lastMonthendDayCount - startDay + d + 1;
        const prevDate = new Date(year, month - 1, prevDay);
        const hName = getHolidayName(prevDate.getFullYear(), prevDate.getMonth() + 1, prevDate.getDate());
        const titleAttr = hName ? ` title="${hName}"` : '';
        calendarHtml += `<td class="is-disabled${hName ? ' is-holiday' : ''}"${titleAttr}>${prevDay}</td>`;
      } else if (dayCount > endDayCount) {
        const nextDay = dayCount - endDayCount;
        const nextDate = new Date(year, month, nextDay);
        const hName = getHolidayName(nextDate.getFullYear(), nextDate.getMonth() + 1, nextDate.getDate());
        const titleAttr = hName ? ` title="${hName}"` : '';
        calendarHtml += `<td class="is-disabled${hName ? ' is-holiday' : ''}"${titleAttr}>${nextDay}</td>`;
        dayCount++;
      } else {
        const isToday = year === date.getFullYear() && month === date.getMonth() + 1 && dayCount === date.getDate();
        const hName = getHolidayName(year, month, dayCount);
        const classes = [];
        if (isToday) classes.push('today');
        if (hName) classes.push('is-holiday');
        const classAttr = classes.length ? ` class="${classes.join(' ')}"` : '';
        const titleAttr = hName ? ` title="${hName}"` : '';
        calendarHtml += `<td${classAttr}${titleAttr}>${dayCount}</td>`;
        dayCount++;
      }
    }
    calendarHtml += '</tr>';
  }
  calendarHtml += '</tbody></table>';
  return calendarHtml;
}

showCalendar(year, month);