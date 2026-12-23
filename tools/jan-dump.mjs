// 읽기 전용: 1월 이후 예약 현황
import admin from 'firebase-admin';
import fs from 'fs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'))), projectId: 'yeris-class-book' });
const db = admin.firestore();
const sched = (await db.doc('config/schedule').get()).data();
const sn = await db.collection('bookings').where('date', '>=', '2027-01-01').get();
console.log('JANBK total', sn.size);
const by = {}; sn.docs.forEach(d => { const b = d.data(); const s = sched.slots[b.slot]; const k = (s ? s.name + ' ' + s.start : b.slot); by[k] = (by[k] || 0) + 1; });
console.log('JANBK', JSON.stringify(by));
for (const [id, s] of Object.entries(sched.slots)) console.log('SLOT', id, s.teacher, JSON.stringify(s.days), s.start + '-' + s.end, s.name, s.one ? '1:1' : '', s.from || '', s.to || '');
