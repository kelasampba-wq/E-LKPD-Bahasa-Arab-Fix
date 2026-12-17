# Security Specification — E-LKPD Bahasa Arab Kelas VII

## 1. Data Invariants
1. **Student Identity Ownership**: A student profile `/students/{studentUid}` can only be created, read, or updated by the verified authenticated user whose `request.auth.uid == studentUid`, or read by a verified teacher admin (`isAdmin()`).
2. **Progress Ownership**: A `/progress/{progressId}` document must belong to `request.auth.uid` (`studentUid == request.auth.uid`), with `darsId` in `[1, 2, 3]` and `level` in `['low', 'middle', 'high']`.
3. **Evaluation Submission Integrity & Duplicate Prevention**:
   - Every `/evaluations/{evalId}` document must be owned by `request.auth.uid` (`studentUid == request.auth.uid`) and reference an existing student profile (`/students/$(request.auth.uid)`).
   - Once a maharah flag (`istimaSubmitted`, `qiraahSubmitted`, `kalamSubmitted`, `kitabahSubmitted`) becomes `true`, the student cannot re-submit or overwrite that maharah's score/answers (`existing().istimaSubmitted == true` locks `istimaScore`, `istimaAnswers`, `istimaSubmitted`).
   - Students can never write or alter `teacherNote`.
4. **Teacher-Only Grading & Full Roster Read**:
   - Only `isAdmin()` (verified `kelasampba@gmail.com` or UID in `/admins/{uid}`) may list all students/evaluations or update `kalamScore`, `kitabahScore`, `averageScore`, `kalamNeedsReview`, `teacherNote`, `kalamResponses`, and `kitabahResponses`.
5. **Strict Server Timestamps & Schema Keys**:
   - All `createdAt`, `submittedAt`, and `updatedAt` timestamps must equal `request.time`.
   - Unknown ("ghost") fields are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Student Create**: Creating `/students/u1` with `request.auth == null`.
2. **Unverified Email Write**: Creating `/students/u1` when `request.auth.token.email_verified == false`.
3. **Identity Spoofing on Student Profile**: Creating `/students/otherUid` while signed in as `u1`.
4. **Shadow/Ghost Field Injection**: Creating `/students/u1` with extra `isAdmin: true` or `role: "teacher"` field.
5. **Invalid Class Enum**: Creating `/students/u1` with `className: "XII Z"`.
6. **Oversized Document ID Poisoning**: Accessing `/evaluations/${'a'.repeat(200)}`.
7. **Orphaned Evaluation Without Student Profile**: Creating `/evaluations/u1_dars1_low` when `/students/u1` does not exist.
8. **Score Out-of-Range Attack**: Submitting `istimaScore: 999` or `-10`.
9. **Duplicate Submission Tampering**: Updating `istimaScore` or `istimaAnswers` by student after `istimaSubmitted == true`.
10. **Student Writing Teacher Note**: Student attempting to set `teacherNote: "Nilai saya 100"` on create or update.
11. **Non-Admin List All Evaluations**: Student `u1` querying `/evaluations` without `where('studentUid', '==', 'u1')` (or attempting to list `u2`'s records).
12. **Email Spoofing Admin Bypass**: User with `email: "kelasampba@gmail.com"` and `email_verified: false` attempting to list `/evaluations`.
