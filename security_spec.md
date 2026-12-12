# Security Specification — Hadi Assistant Firestore Rules

## 1. Data Invariants
1. `app_config/{configId}` can only be created, updated, or deleted by a verified Admin (`mdabhadi2@gmail.com`). Public clients may `get` `app_config/global` read-only.
2. `catalog/{itemId}` can only be mutated by a verified Admin. Queries (`allow list`) enforce `resource.data.enabled == true || isAdmin()`.
3. `device_users/{deviceUid}` contains zero PII (`uid`, `blocked`, `createdAt`, `lastActiveAt` only). New devices can register with `blocked == false` and server timestamps; only Admin can change `blocked` or `list` all devices.
4. `orders/{orderId}` contains customer payment contact (`senderNumber`) and optional screenshot; therefore `read` (`get`, `list`) is strictly restricted to `isAdmin()`. Public clients can only `create` with `status == 'pending'` and `createdAt == request.time`.
5. `admin_storage/{accountId}` holds connected Google Drive OAuth metadata/tokens and Cloudflare R2 credentials; every read and write (`get`, `list`, `create`, `update`, `delete`) is strictly restricted to `isAdmin()`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated write to `app_config/global` -> `PERMISSION_DENIED`
2. Unverified-email admin spoof write to `app_config/global` -> `PERMISSION_DENIED`
3. Shadow key injection (`extraAdmin: true`) in `device_users` create -> `PERMISSION_DENIED`
4. Self-unblock (`blocked: false` -> update `blocked`) by non-admin -> `PERMISSION_DENIED`
5. Registering `device_users/BADID` without `HA-` format -> `PERMISSION_DENIED`
6. Non-admin `list` on `device_users` -> `PERMISSION_DENIED`
7. Non-admin `get` or `list` on `orders` (PII protection) -> `PERMISSION_DENIED`
8. Order creation with `status: 'verified'` (state shortcutting) -> `PERMISSION_DENIED`
9. Client-forged `createdAt` timestamp on `orders` or `device_users` -> `PERMISSION_DENIED`
10. Oversized 1MB string injected into `trxId` or `orderId` -> `PERMISSION_DENIED`
11. Non-admin write to `catalog/{itemId}` -> `PERMISSION_DENIED`
12. Modifying `deviceUid` or `createdAt` on `device_users` update -> `PERMISSION_DENIED`
13. Non-admin `get`, `list`, or `write` on `admin_storage/{accountId}` -> `PERMISSION_DENIED`
14. Unverified admin write to `admin_storage/{accountId}` with shadow keys -> `PERMISSION_DENIED`
