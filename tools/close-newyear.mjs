// 2026-12-24 요청: 1/1~1/3 전 센세 수업 휴강. DRY=1 이면 계획만 출력. (해당 날짜 예약이 있으면 횟수 돌려주고 취소)
import admin from 'firebase-admin';
import fs from 'fs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'))), projectId: 'yeris-class-book' });
const db = admin.firestore(), DRY = process.env.DRY === '1';
const ref = db.doc('config/schedule'); const sched = (await ref.get()).data(); const next = JSON.parse(JSON.stringify(sched));
const dates = ['2027-01-01', '2027-01-02', '2027-01-03'], dow = d => new Date(d + 'T00:00:00Z').getUTCDay();
let n = 0, nb = 0; const F = admin.firestore.FieldValue; const batch = db.batch();
for (const [id, s] of Object.entries(next.slots)) for (const d of dates) {
  if (!s.days.includes(dow(d)) || (s.from && d < s.from) || (s.to && d > s.to)) continue;
  s.off = s.off || []; if (!s.off.includes(d)) { s.off.push(d); s.off.sort(); n++; }
  for (const x of (await db.collection('bookings').where('slot', '==', id).where('date', '==', d).get()).docs) {
    const b = x.data(); nb++; console.log('CANCEL', x.id, b.name);
    batch.delete(x.ref); batch.delete(db.doc('seats/' + x.id)); if (b.onceKey) batch.delete(db.doc('once/' + b.onceKey));
    if (b.memberId) { batch.delete(db.doc('members/' + b.memberId + '/mine/' + x.id)); batch.update(db.doc('members/' + b.memberId), { credits: F.increment(b.cost || 1), lastRef: x.id }); }
  }
}
console.log('SUMMARY 새로 휴강 처리', n, '건, 취소 예약', nb, '건', DRY ? '(DRY)' : '');
if (!DRY) { batch.set(ref, next); await batch.commit(); console.log('SUMMARY 반영 완료'); }
