// 2026-12-23 요청: 사라·노아센세 수업 12/28~1/3 전부 휴강. DRY=1 이면 계획만 출력.
// (1) 해당 수업의 off 에 날짜 추가  (2) 이미 들어온 예약은 횟수를 돌려주고 취소
import admin from 'firebase-admin';
import fs from 'fs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'))), projectId: 'yeris-class-book' });
const db = admin.firestore(), DRY = process.env.DRY === '1';
const FROM = '2026-12-28', TO = '2027-01-03', TEACHERS = ['sara', 'noa'];
const ref = db.doc('config/schedule'); const sched = (await ref.get()).data();
const dates = []; for (let t = Date.parse(FROM + 'T00:00:00Z'); t <= Date.parse(TO + 'T00:00:00Z'); t += 864e5) dates.push(new Date(t).toISOString().slice(0, 10));
const dow = d => new Date(d + 'T00:00:00Z').getUTCDay();
console.log('TEACHERS', JSON.stringify(Object.fromEntries(Object.entries(sched.teachers).map(([k, v]) => [k, v.name]))));
const next = JSON.parse(JSON.stringify(sched)); const offs = []; // [slotId, date]
for (const [id, s] of Object.entries(next.slots)) {
  if (!TEACHERS.includes(s.teacher)) continue;
  for (const d of dates) {
    if (!s.days.includes(dow(d))) continue;
    if (s.from && d < s.from) continue; if (s.to && d > s.to) continue;
    s.off = s.off || []; if (!s.off.includes(d)) { s.off.push(d); s.off.sort(); }
    offs.push([id, d]); console.log('OFF', d, id, s.teacher, s.start, s.name);
  }
}
const writes = [{ t: 'set', ref: db.doc('config/backup_schedule_20261223'), data: { saved: Date.now(), schedule: JSON.stringify(sched) } }];
let nb = 0;
for (const [id, d] of offs) {
  const sn = await db.collection('bookings').where('slot', '==', id).where('date', '==', d).get();
  for (const x of sn.docs) {
    const b = x.data(); nb++; const mk = b.memberId; console.log('CANCEL', x.id, b.name, 'cost', b.cost || 1);
    writes.push({ t: 'del', ref: x.ref }, { t: 'del', ref: db.doc('seats/' + x.id) });
    if (b.onceKey) writes.push({ t: 'del', ref: db.doc('once/' + b.onceKey) });
    if (mk) { writes.push({ t: 'del', ref: db.doc('members/' + mk + '/mine/' + x.id) }); if ((await db.doc('members/' + mk).get()).exists) writes.push({ t: 'inc', ref: db.doc('members/' + mk), n: b.cost || 1, last: x.id }); else console.log('  (회원 없음, 횟수 복구 불가)'); }
  }
}
writes.push({ t: 'set', ref, data: next });
console.log('SUMMARY 휴강 수업-날짜', offs.length, '건, 취소 예약', nb, '건', DRY ? '(DRY)' : '');
if (!DRY) {
  const F = admin.firestore.FieldValue;
  for (let i = 0; i < writes.length; i += 400) { const b = db.batch(); writes.slice(i, i + 400).forEach(w => w.t === 'set' ? b.set(w.ref, w.data) : w.t === 'del' ? b.delete(w.ref) : b.update(w.ref, { credits: F.increment(w.n), lastRef: w.last })); await b.commit(); }
  console.log('SUMMARY 반영 완료');
}
