# Security Specification — E-Procurement PT Bidakara Indah Sejahtera

## 1. Data Invariants
1. **Admin-Only Core Modifications**: Only verified Admin (`info.bidakaraindahsejahtera@gmail.com` or `admins/{uid}`) can create/edit/delete `tenders`, `tender_notifications`, answer `tender_questions`, evaluate `proposals` statuses, verify `pendaftar`, or read/create immutable `audit_logs`. Only the bootstrapped primary Admin (`info.bidakaraindahsejahtera@gmail.com`) can list/add/remove co-admins in `admins`.
2. **Vendor (`pendaftar/{vendorId}`)**: Vendors may self-register once (with `verified: false`, `ownerUid == request.auth.uid`, and `email == request.auth.token.email.lower()`) OR be added/imported by Admin. Verified vendors can self-update ONLY non-privileged contact/legal link fields (`whatsapp`, `alamat`, `legalDocUrl`, `updatedAt`) on their own record; `verified`, `ownerUid`, `email`, `bidangUsaha`, and `namaPerusahaan` remain locked to Admin only. PII (`email`, `whatsapp`, `alamat`) is readable only by Admin or the verified user matching that exact email/UID.
3. **Proposal (`proposals/{proposalId}`)**: Composite ID `{tenderId}_{vendorUid}` prevents duplicate submissions. Only a verified user whose `pendaftar/{vendorDocId}` record has `email == request.auth.token.email.lower()` and `verified == true` may submit a proposal for an active tender without a winner, with initial `status == 'Dikirim'`. Verified vendors may revise (`bidAmount`, `technicalNote`, `fileUrl`, `updatedAt`) or withdraw (`delete`) ONLY their own proposal while `status == 'Dikirim'` and the tender still has no `winner`. Only Admin can update `status` or assign a `performanceRating` (integer 1–5 with `ratedAt == request.time`).
4. **Tender Notifications (`tender_notifications/{notifId}`)**: Contains no PII; readable by signed-in verified users and writable/deletable only by Admin.
5. **Tender Questions (`tender_questions/{questionId}`)**: Aanwijzing Q&A contains no PII (`authorName` = company/panel name); readable and askable by verified signed-in users, answerable/deletable only by Admin.
6. **Audit Logs (`audit_logs/{logId}`)**: Immutable admin action trail (`update` and `delete` denied), readable and creatable only by Admin with `actorUid == request.auth.uid`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Self-Verify Vendor on Create**: `{ ownerUid: "u1", verified: true, ... }` -> `PERMISSION_DENIED`
2. **Vendor Attempts Self-Verify on Update**: Vendor sends `{ verified: true, updatedAt: request.time }` on own `pendaftar/{vendorId}` -> `PERMISSION_DENIED`
3. **Spoofed OwnerUid on Vendor Create**: `{ ownerUid: "otherUser", ... }` under `u1` -> `PERMISSION_DENIED`
4. **Shadow Field Injection**: Vendor create with extra field `{ isAdmin: true }` -> `PERMISSION_DENIED`
5. **PII Blanket Read**: Vendor `u1` reads `pendaftar/u2` or lists `pendaftar` without `email == token.email` -> `PERMISSION_DENIED`
6. **Unverified Vendor Proposal**: Unverified vendor submits to `proposals/{tenderId}_{u1}` -> `PERMISSION_DENIED`
7. **Vendor Revises Evaluated Proposal**: Vendor updates proposal after status changed to `'Ditinjau'` or `'Pemenang'` -> `PERMISSION_DENIED`
8. **Orphan Proposal or Question**: Verified user submits proposal/question for nonexistent `tenderId` -> `PERMISSION_DENIED`
9. **Closed/Won Tender Proposal Revision/Withdraw**: Vendor modifies or deletes proposal after `winner` is set on tender -> `PERMISSION_DENIED`
10. **Vendor Answers Own Question**: Non-admin tries to write `answer` field on `tender_questions/{qId}` -> `PERMISSION_DENIED`
11. **Co-Admin Escalation by Non-Primary Admin**: Non-bootstrapped user/co-admin tries to add UID to `admins/{uid}` -> `PERMISSION_DENIED`
12. **Audit Log Tampering**: Even Admin attempts `update` or `delete` on `audit_logs/{logId}` -> `PERMISSION_DENIED`
