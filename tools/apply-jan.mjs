// 2026-12-24 요청: 1월 시간표를 싹 비우고 새 시간표(1월 일본어 이미지 + 강의실 배정표 xlsx)로 교체. DRY=1 이면 계획만 출력.
// 기존 수업은 12/31 로 종료(예약 기록 보존), 새 수업은 1/1 부터. 사라·노아 수업은 1/1~1/3 휴강(앞서 요청한 12/28~1/3 휴강 유지).
import admin from 'firebase-admin';
import fs from 'fs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'))), projectId: 'yeris-class-book' });
const db = admin.firestore(), DRY = process.env.DRY === '1';
const ref = db.doc('config/schedule'); const sched = (await ref.get()).data();
const next = JSON.parse(JSON.stringify(sched));
const T = { sara: 'sara', noa: 'noa', yeri: 'yeri', malang: 'tmw7q4zlfo1e', jimni: 'jimni', tanuki: 'tanuki' };
if (!next.teachers.jimni) next.teachers.jimni = { name: '짐니센세' };
if (!next.teachers.tanuki) next.teachers.tanuki = { name: '타누키센세' };
const R = { r206: '206호', r2071: '207-1호', r2072: '207-2호', r209: '209호', r4: '211호-4호실', r5: '211호-5호실' };
const [BG, S1, S2, S3, S4, PT, TH, PK, FR, N] = ['일본어 기초 2달 끝내기', '일본어 원샷1', '일본어 원샷2', '일본어 원샷3', '일본어 원샷4', '일본어회화 패턴연습', '일본어 테마회화', '일본어 테마회화 | 회화포켓', 'フリートークラウンジ(上級編)', 'JLPT'];
// [이름, 분류, 센세, 요일, 시작, 길이(분), 강의실]
const ROWS = [
  [BG, 'oneshot', 'jimni', [1, 5], '13:30', 90, R.r4], [BG, 'oneshot', 'sara', [3], '13:30', 90, R.r4],
  [S1, 'oneshot', 'sara', [2], '19:55', 80, R.r5], [S1, 'oneshot', 'jimni', [4], '19:55', 80, R.r5], [S1, 'oneshot', 'jimni', [5], '18:45', 80, R.r209], [S1, 'oneshot', 'jimni', [5], '20:05', 80, R.r209], [S1, 'oneshot', 'malang', [6], '13:45', 80, R.r206],
  [S2, 'oneshot', 'sara', [1], '18:20', 80, R.r206], [S2, 'oneshot', 'yeri', [3], '18:20', 80, R.r206], [S2, 'oneshot', 'yeri', [6], '14:00', 80, R.r2071], [S2, 'oneshot', 'sara', [6], '15:30', 80, R.r2071],
  [S3, 'oneshot', 'yeri', [2], '19:55', 80, R.r209], [S3, 'oneshot', 'sara', [4], '19:55', 80, R.r209], [S3, 'oneshot', 'malang', [6], '11:00', 80, R.r206], [S3, 'oneshot', 'malang', [6], '12:20', 80, R.r206],
  [S4, 'oneshot', 'sara', [2], '18:25', 80, R.r209], [S4, 'oneshot', 'yeri', [4], '18:25', 80, R.r209],
  [PT, 'pattern', 'yeri', [1], '18:25', 80, R.r4], [PT, 'pattern', 'sara', [3], '18:25', 80, R.r4], [PT, 'pattern', 'malang', [5], '18:35', 80, R.r206], [PT, 'pattern', 'noa', [2, 4], '12:00', 50, R.r209], [PT, 'pattern', 'sara', [2, 4], '14:00', 80, R.r2071], [PT, 'pattern', 'malang', [2], '19:30', 80, R.r206], [PT, 'pattern', 'noa', [4], '19:40', 80, R.r2071], [PT, 'pattern', 'sara', [6], '13:00', 140, R.r2072], [PT, 'pattern', 'noa', [0], '13:45', 90, R.r4],
  [TH, 'theme', 'sara', [1], '12:00', 50, R.r209], [TH, 'theme', 'noa', [3], '12:00', 50, R.r209], [TH, 'theme', 'sara', [1], '14:00', 80, R.r209], [TH, 'theme', 'noa', [3], '14:00', 80, R.r209], [TH, 'theme', 'noa', [1], '20:00', 80, R.r4], [TH, 'theme', 'yeri', [3], '20:00', 80, R.r4],
  [TH, 'theme', 'noa', [2, 4], '10:20', 80, R.r209], [TH, 'theme', 'noa', [2], '18:10', 80, R.r2071], [TH, 'theme', 'sara', [4], '18:10', 80, R.r2071], [TH, 'theme', 'malang', [6], '16:15', 70, R.r206],
  [PK, 'theme', 'yeri', [5], '18:50', 140, R.r2071], [PK, 'theme', 'yeri', [6], '11:00', 120, R.r2071],
  [FR, 'free', 'noa', [5], '18:20', 90, R.r4], [FR, 'free', 'noa', [0], '11:00', 90, R.r4], [FR, 'free', 'noa', [1, 3], '10:30', 90, ''],
  [N + ' N3 입문', 'jlpt', 'jimni', [1, 3], '10:30', 105, R.r4], [N + ' N3 입문', 'jlpt', 'jimni', [1, 3], '19:10', 90, R.r2071], [N + ' N3 입문', 'jlpt', 'tanuki', [6], '11:00', 150, R.r209],
  [N + ' N2 입문', 'jlpt', 'tanuki', [6], '14:30', 150, R.r209],
  [N + ' N4 입문', 'jlpt', 'jimni', [2, 4], '10:30', 90, R.r4], [N + ' N4 입문 병행 (문법·독해)', 'jlpt', 'yeri', [1], '19:50', 90, R.r206], [N + ' N4 입문 병행 (어휘·청해)', 'jlpt', 'malang', [4], '19:30', 90, R.r206],
];
const hm = (s, m) => { const t = (+s.slice(0, 2)) * 60 + (+s.slice(3)) + m; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
const cap = m => (m >= 120 ? 14 : (m >= 70 ? 10 : 5));
const FROM = '2027-01-01', LAST = '2026-12-31', CLOSED = ['2027-01-01', '2027-01-02', '2027-01-03'];
const dow = d => new Date(d + 'T00:00:00Z').getUTCDay();
let ended = 0;
for (const [id, s] of Object.entries(next.slots)) if (!s.to || s.to > LAST) { s.to = LAST; ended++; if (s.from && s.from > LAST) delete next.slots[id]; }
let n = 0; const per = {};
for (const [name, cat, t, days, start, dur, room] of ROWS) {
  const id = 'jan' + String(++n).padStart(2, '0'), teacher = T[t];
  const s = { name, cat, teacher, cap: cap(dur), days, start, end: hm(start, dur), from: FROM };
  if (room) s.room = room;
  if (teacher === 'sara' || teacher === 'noa') { const off = CLOSED.filter(d => days.includes(dow(d))); if (off.length) s.off = off; }
  next.slots[id] = s; per[t] = (per[t] || 0) + 1;
  console.log('NEW', id, t, days.join(''), start + '-' + s.end, name, room, s.off ? 'off ' + s.off.join(',') : '');
}
console.log('SUMMARY 기존 수업 12/31 종료', ended, '건; 새 수업', n, '건', JSON.stringify(per), DRY ? '(DRY)' : '');
if (!DRY) {
  await db.doc('config/backup_schedule_20261224').set({ saved: Date.now(), schedule: JSON.stringify(sched) });
  await ref.set(next); console.log('SUMMARY 반영 완료');
}
