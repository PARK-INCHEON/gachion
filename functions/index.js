const {initializeApp} = require('firebase-admin/app');
const {getFirestore, FieldValue} = require('firebase-admin/firestore');
const {getMessaging} = require('firebase-admin/messaging');
const {onDocumentCreated} = require('firebase-functions/v2/firestore');
const {onCall, HttpsError} = require('firebase-functions/v2/https');
const {defineString} = require('firebase-functions/params');
const logger = require('firebase-functions/logger');

initializeApp();
const db = getFirestore();
const region = 'asia-northeast3';
const devices = db.collection('approvalPushDevices');
const users = db.collection('users');
const vapidKey = defineString('APPROVAL_PUSH_VAPID_KEY', {default: ''});
const callableOptions = {region, maxInstances: 2};
const appUrl = 'https://park-incheon.github.io/gachion/';
const invalidTokens = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

async function requireAdmin(request) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const user = await users.doc(request.auth.uid).get();
  if (user.data()?.admin !== true) throw new HttpsError('permission-denied', 'Administrator required.');
}

exports.getApprovalPushConfig = onCall(callableOptions, async request => {
  await requireAdmin(request);
  return {vapidKey: vapidKey.value()};
});

exports.saveApprovalPushDevice = onCall(callableOptions, async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const {deviceId, token} = request.data || {};
  if (typeof deviceId !== 'string' || !/^[a-f0-9-]{36}$/.test(deviceId)) {
    throw new HttpsError('invalid-argument', 'Invalid device ID.');
  }
  const uid = request.auth.uid;
  const device = devices.doc(deviceId);
  if (token === undefined) {
    await db.runTransaction(async tx => {
      const saved = await tx.get(device);
      if (saved.data()?.uid === uid) tx.delete(device);
    });
    return {enabled: false};
  }
  if (typeof token !== 'string' || token.length < 20 || token.length > 4096 || /\s/.test(token)) {
    throw new HttpsError('invalid-argument', 'Invalid messaging token.');
  }
  await requireAdmin(request);
  if (!vapidKey.value()) throw new HttpsError('failed-precondition', 'Push is not configured.');
  await device.set({uid, token, updatedAt: FieldValue.serverTimestamp()});
  return {enabled: true};
});

exports.notifyApprovalRequest = onDocumentCreated({
  region, document: 'requests/{uid}', maxInstances: 2,
}, async event => {
  if (!event.data || !vapidKey.value()) return;
  const [adminList, deviceList, pending] = await Promise.all([
    users.where('admin', '==', true).get(),
    devices.get(),
    event.data.ref.get(),
  ]);
  if (!pending.exists) return;
  const admins = new Set(adminList.docs.map(doc => doc.id));
  const byToken = new Map();
  for (const device of deviceList.docs) {
    const {uid, token} = device.data();
    if (admins.has(uid) && typeof token === 'string') {
      const copies = byToken.get(token) || [];
      copies.push(device);
      byToken.set(token, copies);
    }
  }
  const tokens = [...byToken.keys()];
  for (let offset = 0; offset < tokens.length; offset += 500) {
    const batch = tokens.slice(offset, offset + 500);
    const sent = await getMessaging().sendEachForMulticast({
      tokens: batch,
      notification: {title: '다보 라이온스', body: '새 가입 요청이 도착했어요.'},
      webpush: {
        headers: {TTL: '900'},
        notification: {icon: appUrl + 'icon-192.png', tag: 'approval-' + event.id},
        fcmOptions: {link: appUrl + '#approve'},
      },
    });
    const cleanup = [];
    sent.responses.forEach((response, index) => {
      if (invalidTokens.has(response.error?.code)) {
        for (const device of byToken.get(batch[index])) {
          cleanup.push(device.ref.delete({lastUpdateTime: device.updateTime}).catch(() => {}));
        }
      } else if (!response.success) {
        logger.warn('Could not deliver an approval notification', {code: response.error?.code});
      }
    });
    await Promise.all(cleanup);
  }
});
