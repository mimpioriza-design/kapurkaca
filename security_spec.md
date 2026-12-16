# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **Default Deny**: Any unmatched path is denied (`allow read, write: if false;`).
2. **School Isolation (Master Gate)**: All subcollections under `/schools/{schoolId}/*` verify active membership or ownership of `/schools/{schoolId}` using `get()` / `exists()` on `/schools/{schoolId}/members/{uid}` or `school.ownerId`.
3. **No Self-Assigned Roles**: Users creating `/users/{userId}` may only initialize `role == 'siswa'` unless verified as Super Admin (`admins/{uid}` or bootstrapped verified admin email). Users cannot escalate `role` or reassign `schoolId` on update.
4. **Immutable Ownership & Timestamps**: `ownerId`, `schoolId`, `submitterUid`, and `createdAt` are immutable after create. `createdAt == request.time` on create and `updatedAt == request.time` on update.
5. **Terminal State Locking**: Once a `CbtSubmission` is created (`status == 'submitted'`), students cannot alter their score; once a `HomeworkSubmission` reaches `status == 'graded'`, students cannot overwrite answers or grades.
6. **Strict Keys & Size Limits**: Every write validates required + allowed keys via `hasAll` and `hasOnly`, enforces `isValidId()` regex `^[a-zA-Z0-9_\-]+$` on document IDs, and bounds every string and list.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Role Self-Escalation on Create**: Non-admin creates `/users/{uid}` with `role: "super_admin"`.
2. **Role Self-Escalation on Update**: Existing `siswa` updates `/users/{uid}` changing `role` to `"kepala_sekolah"`.
3. **Shadow Field Injection**: Teacher creates student with extra ghost field `isVerified: true`.
4. **Cross-School Data Read**: Member of `school-A` attempts `get` on `/schools/school-B/students/stu-1`.
5. **Unverified Email Admin Spoof**: Attacker with `email_verified == false` attempts admin write.
6. **ID Poisoning**: Creating `/schools/../../evil$id` or 200-char ID string.
7. **Timestamp Forgery**: Creating a `CbtExam` with client-forged `createdAt` instead of `request.time`.
8. **CBT Score Tampering**: Student updates `/schools/{schoolId}/cbtSubmissions/{id}` to raise `score` from 60 to 100.
9. **Graded Homework Tampering**: Student edits `answerText` after teacher set `status: "graded"`.
10. **Owner Hijacking**: Teacher updates `StudentRecord` changing `ownerId` to another UID.
11. **Oversized String DoW**: Student submits 10,000-character `answerText` exceeding 4,000 limit.
12. **Blanket List Scraping**: Unauthenticated or non-member executes `list` on `/schools/{schoolId}/students`.
