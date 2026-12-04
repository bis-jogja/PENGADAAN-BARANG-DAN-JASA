# Security Specification — E-Procurement PT Bidakara Indah Sejahtera

## 1. Data Invariants
1. **Admin-Only Modifications**: Only verified Admin (`info.bidakaraindahsejahtera@gmail.com` or `admins/{uid}`) can edit/update/delete `tenders`, `pendaftar` (vendors), `proposals`, and `tender_notifications`. Vendors have strictly read-only access to their profile, tender notifications, and their own submitted proposals.
2. **Vendor (`pendaftar/{vendorId}`)**: Vendors may self-register once (with `verified: false`, `ownerUid == request.auth.uid`, and `email == request.auth.token.email.lower()`) OR be added/imported by Admin. Vendors CANNOT update or delete any `pendaftar` document after creation. PII (`email`, `whatsapp`, `alamat`) is readable only by Admin or the verified user matching that exact email/UID.
3. **Proposal (`proposals/{proposalId}`)**: Composite ID `{tenderId}_{vendorUid}` prevents duplicate submissions for the same tender by the same vendor. Only a verified user whose `pendaftar/{vendorDocId}` record has `email == request.auth.token.email.lower()` and `verified == true` may submit a proposal for an active tender without a winner. Initial `status` MUST be `'Dikirim'`. Only Admin can update `status` or delete proposals, and vendors can read/list only their own proposals.
4. **Tender Notifications (`tender_notifications/{notifId}`)**: Contains no PII; readable by signed-in verified users and writable/deletable only by Admin.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Self-Verify Vendor on Create**: `{ ownerUid: "u1", verified: true, ... }` -> `PERMISSION_DENIED`
2. **Vendor Attempts Profile Edit**: Vendor sends `update` on `pendaftar/{vendorId}` -> `PERMISSION_DENIED`
3. **Spoofed OwnerUid on Vendor Create**: `{ ownerUid: "otherUser", ... }` under `u1` -> `PERMISSION_DENIED`
4. **Shadow Field Injection**: Vendor create with extra field `{ isAdmin: true }` -> `PERMISSION_DENIED`
5. **PII Blanket Read**: Vendor `u1` reads `pendaftar/u2` or lists `pendaftar` without `email == token.email` -> `PERMISSION_DENIED`
6. **Unverified Vendor Proposal**: Unverified vendor submits to `proposals/{tenderId}_{u1}` -> `PERMISSION_DENIED`
7. **Spoofed VendorDocId on Proposal**: Vendor references another company's `vendorDocId` -> `PERMISSION_DENIED`
8. **Orphan Proposal (Missing Tender)**: Verified vendor submits for nonexistent `tenderId` -> `PERMISSION_DENIED`
9. **Closed/Won Tender Proposal**: Vendor submits to tender that already has `winner` -> `PERMISSION_DENIED`
10. **Vendor Self-Winning Proposal**: Vendor creates proposal with `status: "Pemenang"` or updates `status` -> `PERMISSION_DENIED`
11. **Unverified Email Admin Spoof**: Token with `email: "info.bidakaraindahsejahtera@gmail.com", email_verified: false` -> `PERMISSION_DENIED`
12. **Client Timestamp Tampering / ID Poisoning**: Creating tender or notification with client-forged `createdAt` or ID > 128 chars -> `PERMISSION_DENIED`
