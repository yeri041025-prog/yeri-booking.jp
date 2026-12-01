// 읽기 전용: 현재 시간표(config/schedule)를 출력합니다.
import admin from 'firebase-admin';
import fs from 'fs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'))), projectId: 'yeris-class-book' });
const db = admin.firestore();
const s = (await db.doc('config/schedule').get()).data();
const T = s.teachers || {};
console.log('TEACHERS', JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v.name]))));
for (const [id, v] of Object.entries(s.slots || {}).sort((a, b) => (a[1].name + a[1].start).localeCompare(b[1].name + b[1].start)))
  console.log(id, '|', v.name, '|', (v.days || []).join(''), v.start + '-' + v.end, '|', T[v.teacher]?.name || v.teacher, '| cap', v.cap, v.from ? '| from ' + v.from : '', v.to ? '| to ' + v.to : '', v.room ? '| room ' + v.room : '');
