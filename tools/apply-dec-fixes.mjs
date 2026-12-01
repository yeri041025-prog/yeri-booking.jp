// 2026-12-01 요청: (1) 월요일 18:30 패턴연습, 화요일 18:30 테마회화 담당 사라→노아센세 (그 요일만 분리)
// (2) 이름이 비슷한 수업을 하나의 이름으로 통일.  DRY=1 이면 계획만 출력.
import admin from 'firebase-admin';
import fs from 'fs';
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'))), projectId: 'yeris-class-book' });
const db = admin.firestore(), DRY = process.env.DRY === '1';
const ref = db.doc('config/schedule'); const sched = (await ref.get()).data();
const log = (...a) => console.log('PLAN', ...a);
const dow = d => new Date(d + 'T00:00:00Z').getUTCDay();
const next = JSON.parse(JSON.stringify(sched));
const writes = []; // {type, ref, data}

// 백업
writes.push({ type: 'set', ref: db.doc('config/backup_schedule_20261201'), data: { saved: Date.now(), schedule: JSON.stringify(sched) } });

// (1) 분리
const SPLITS = [{ old: 'smwx3vw8lzj1', day: 1, id: 'smwx3vw8mon1', label: '월 18:30 패턴연습' }, { old: 'smwx3vw8lmqg', day: 2, id: 'smwx3vw8tue1', label: '화 18:30 테마회화' }];
for (const sp of SPLITS) {
  const o = next.slots[sp.old];
  if (!o || !o.days.includes(sp.day) || o.teacher !== 'sara' || o.start !== '18:30') { log('건너뜀(이미 바뀌었거나 다름)', sp.label, JSON.stringify(o)); continue; }
  next.slots[sp.id] = { ...o, days: [sp.day], teacher: 'noa' };
  o.days = o.days.filter(d => d !== sp.day);
  log('분리', sp.label, '→ 새 수업', sp.id, JSON.stringify(next.slots[sp.id]), '| 기존 수업 요일', JSON.stringify(o.days));
  // 해당 요일 날짜의 예약·좌석·주제·링크를 새 수업으로 옮김
  const move = async (col, idOf, patch) => {
    const sn = await db.collection(col).where('slot', '==', sp.old).get();
    for (const d of sn.docs) { const v = d.data(); if (!v.date || dow(v.date) !== sp.day) continue; const nid = idOf(d.id, v); log('이동', col, d.id, '→', nid); writes.push({ type: 'set', ref: db.collection(col).doc(nid), data: { ...v, slot: sp.id, ...patch(v) } }); writes.push({ type: 'delete', ref: d.ref }); if (col === 'bookings' && v.memberId) { const m = db.doc('members/' + v.memberId + '/mine/' + d.id); const ms = await m.get(); if (ms.exists) { writes.push({ type: 'set', ref: db.doc('members/' + v.memberId + '/mine/' + nid), data: { ...ms.data(), slot: sp.id } }); writes.push({ type: 'delete', ref: m }); } } }
  };
  const re = (id, v) => v.date + '_' + sp.id + id.slice((v.date + '_' + sp.old).length);
  await move('seats', re, () => ({}));
  await move('bookings', re, () => ({ teacher: 'noa' }));
  await move('topics', (id, v) => v.date + '_' + sp.id, () => ({}));
  for (const d of (await db.collection('links').where('slot', '==', sp.old).get()).docs) { const v = d.data(); if (v.date && dow(v.date) === sp.day) { log('이동 links', d.id); writes.push({ type: 'set', ref: db.collection('links').doc(v.date + '_' + sp.id), data: { ...v, slot: sp.id } }); writes.push({ type: 'delete', ref: d.ref }); } }
}

// (2) 이름 통일
const RENAME = { '일본어 구문 반복훈련반': '일본어회화 패턴연습', '원어민 일본어 테마회화': '일본어 테마회화', 'JPOP&애니 회화': '일본애니&JPOP회화', '日本語フリートーク': 'フリートークラウンジ(上級編)' };
for (const [id, s] of Object.entries(next.slots)) if (RENAME[s.name]) { log('이름', id, s.name, '→', RENAME[s.name]); s.name = RENAME[s.name]; }

writes.push({ type: 'set', ref, data: next });
log('총 쓰기', writes.length, DRY ? '(DRY: 실제 반영 안 함)' : '');
if (!DRY) {
  // 시간표 문서는 맨 마지막에, 500건 단위로 나눠 반영
  for (let i = 0; i < writes.length; i += 400) { const b = db.batch(); writes.slice(i, i + 400).forEach(w => w.type === 'set' ? b.set(w.ref, w.data) : b.delete(w.ref)); await b.commit(); }
  console.log('PLAN 반영 완료');
}
