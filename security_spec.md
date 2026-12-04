# Security Specification — E-Procurement PT Bidakara Indah Sejahtera

## 1. Data Invariants
1. **Tender**: Only verified Admin (`info.bidakaraindahsejahtera@gmail.com` or `admins/{uid}`) may create, update, or delete tenders. `createdAt` is server-timestamped and immutable. `deadline` matches `YYYY-MM-DD`.
2. **Vendor (`pendaftar/{vendorUid}`)**: One profile per authenticated Google user (`vendorUid == request.auth.uid`). On create, `verified` MUST be `false` and `ownerUid == request.auth.uid`. Vendors can edit only their company details (`namaPerusahaan`, `whatsapp`, `bidangUsaha`, `alamat`, `updatedAt`) and can NEVER modify `verified`, `ownerUid`, `email`, or `tanggalDaftar`. Only Admin can verify/unverify or delete vendors. PII (`email`, `whatsapp`, `alamat`) is never publicly readable.
3. **Proposal (`proposals/{proposalId}`)**: Composite ID `{tenderId}_{vendorUid}` prevents duplicate submissions for the same tender by the same vendor. Only a `verified === true` vendor may submit a proposal for an existing tender that does not yet have a winner. Initial `status` MUST be `'Dikirim'`. Only Admin can update `status` or delete proposals, and vendors can read/list only their own proposals.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Self-Verify Vendor on Create**: `{ ownerUid: "u1", verified: true, ... }` -> `PERMISSION_DENIED`
2. **Self-Verify Vendor on Update**: Vendor updates `{ verified: true }` -> `PERMISSION_DENIED`
3. **Spoofed OwnerUid on Vendor Create**: `{ ownerUid: "otherUser", ... }` under `u1` -> `PERMISSION_DENIED`
4. **Shadow Field Injection**: Vendor create with extra field `{ isAdmin: true }` -> `PERMISSION_DENIED`
5. **PII Blanket Read**: Vendor `u1` reads `pendaftar/u2` or lists `pendaftar` without `ownerUid == u1` -> `PERMISSION_DENIED`
6. **Unverified Vendor Proposal**: Unverified vendor submits to `proposals/{tenderId}_{u1}` -> `PERMISSION_DENIED`
7. **Duplicate / Non-Composite Proposal ID**: Verified vendor submits to `proposals/randomId` -> `PERMISSION_DENIED`
8. **Orphan Proposal (Missing Tender)**: Verified vendor submits for nonexistent `tenderId` -> `PERMISSION_DENIED`
9. **Closed/Won Tender Proposal**: Vendor submits to tender that already has `winner` -> `PERMISSION_DENIED`
10. **Vendor Self-Winning Proposal**: Vendor creates proposal with `status: "Pemenang"` or updates `status` -> `PERMISSION_DENIED`
11. **Unverified Email Admin Spoof**: Token with `email: "info.bidakaraindahsejahtera@gmail.com", email_verified: false` -> `PERMISSION_DENIED`
12. **Client Timestamp Tampering / ID Poisoning**: Creating tender with client-forged `createdAt` or `tenderId` > 128 chars -> `PERMISSION_DENIED`
