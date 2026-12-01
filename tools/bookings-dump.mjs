// 읽기 전용: 12월 이후 특정 수업의 예약 현황을 출력합니다.
import admin from 'firebase-admin';
import fs from 'fs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'))), projectId: 'yeris-class-book' });
const db = admin.firestore();
for (const slot of ['smwx3vw8lzj1', 'smwx3vw8lmqg']) {
  const sn = await db.collection('bookings').where('slot', '==', slot).get();
  const rows = sn.docs.map(d => d.data()).filter(b => b.date >= '2026-12-01').map(b => b.date + ' ' + b.name);
  console.log('BK', slot, sn.size, 'total;', rows.length, 'from-dec:', JSON.stringify(rows));
}
