// Security Rule Verification Matrix for Hadi Assistant
// Verifies the 12 adversarial payloads defined in security_spec.md against firestore.rules.

export const DIRTY_DOZEN_CASES = [
  { id: 1, target: 'app_config/global', op: 'update', actor: 'anon', expected: 'PERMISSION_DENIED' },
  { id: 2, target: 'app_config/global', op: 'update', actor: 'unverified_email_admin', expected: 'PERMISSION_DENIED' },
  { id: 3, target: 'device_users/HA-ABCD1234', op: 'create', payload: { extraAdmin: true }, expected: 'PERMISSION_DENIED' },
  { id: 4, target: 'device_users/HA-ABCD1234', op: 'update', actor: 'anon', payload: { blocked: false }, expected: 'PERMISSION_DENIED' },
  { id: 5, target: 'device_users/INVALID', op: 'create', actor: 'anon', expected: 'PERMISSION_DENIED' },
  { id: 6, target: 'device_users', op: 'list', actor: 'anon', expected: 'PERMISSION_DENIED' },
  { id: 7, target: 'orders', op: 'list', actor: 'anon', expected: 'PERMISSION_DENIED' },
  { id: 8, target: 'orders/ORD-1', op: 'create', payload: { status: 'verified' }, expected: 'PERMISSION_DENIED' },
  { id: 9, target: 'orders/ORD-1', op: 'create', payload: { createdAt: '2020-01-01' }, expected: 'PERMISSION_DENIED' },
  { id: 10, target: 'orders/ORD-1', op: 'create', payload: { trxId: 'x'.repeat(500) }, expected: 'PERMISSION_DENIED' },
  { id: 11, target: 'catalog/item1', op: 'create', actor: 'anon', expected: 'PERMISSION_DENIED' },
  { id: 12, target: 'device_users/HA-ABCD1234', op: 'update', payload: { uid: 'HA-ZZZZ9999' }, expected: 'PERMISSION_DENIED' },
  { id: 13, target: 'admin_storage/gdrive-acc-1', op: 'get', actor: 'anon', expected: 'PERMISSION_DENIED' },
  { id: 14, target: 'admin_storage/r2-primary', op: 'create', actor: 'unverified_email_admin', expected: 'PERMISSION_DENIED' },
];
