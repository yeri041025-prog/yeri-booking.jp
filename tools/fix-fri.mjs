// 2026-12-30 요청: 1월 회화 시간표 금요일 수정. DRY=1 이면 계획만 출력.
//  금 18:20 노아센세(자유회화) → 패턴회화 18:20~19:40 (211-4호)
//  금 18:35 말랑센세 패턴회화 → 19:45~21:05 (206호)
import admin from 'firebase-admin';
import fs from 'fs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'))), projectId: 'yeris-class-book' });
const db = admin.firestore(), DRY = process.env.DRY === '1';
const ref = db.doc('config/schedule'); const sched = (await ref.get()).data(); const next = JSON.parse(JSON.stringify(sched));
const fri = Object.entries(next.slots).filter(([, s]) => s.from === '2027-01-01' && s.days.length === 1 && s.days[0] === 5);
for (const [id, s] of fri) console.log('FRI', id, s.teacher, s.start + '-' + s.end, s.name, s.room || '', s.cat || '');
const a = fri.find(([, s]) => s.teacher === 'noa' && s.start === '18:20'), b = fri.find(([, s]) => s.teacher === 'tmw7q4zlfo1e' && s.start === '18:35');
if (!a || !b) throw new Error('대상 수업을 찾지 못했습니다');
let nb = 0;
for (const [id] of [a, b]) for (const x of (await db.collection('bookings').where('slot', '==', id).get()).docs) { nb++; const v = x.data(); console.log('BOOKED', id, v.date, v.name); }
Object.assign(a[1], { name: '일본어회화 패턴연습', cat: 'pattern', end: '19:40', cap: 10 });
Object.assign(b[1], { start: '19:45', end: '21:05', room: '206호' });
console.log('CHANGE', a[0], JSON.stringify(a[1])); console.log('CHANGE', b[0], JSON.stringify(b[1]));
console.log('SUMMARY 대상 예약', nb, '건', DRY ? '(DRY)' : '');
if (!DRY) { await db.doc('config/backup_schedule_20261230').set({ saved: Date.now(), schedule: JSON.stringify(sched) }); await ref.set(next); console.log('SUMMARY 반영 완료'); }
