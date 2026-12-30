# Nagah Data Ownership, Privacy & Single Source of Truth Specification v3
**Official System:** Nagah (النجاح للتدريب والاستشارات)

---

## 1. Single Source of Truth (SOT) Invariant
The canonical, authoritative state of all Nagah entities lives exclusively within **PostgreSQL**:
- **Student Academic Records:** Attendance, Points, Badges, Grade History, Skills.
- **Financial Balances:** Receipts, Installments, Secret Vault, Settlements, Pricing Plans, Trainer Compensations.
- **Certificates:** Serial numbers, Verification hashes, Issue dates, Revocation status.
- **Curriculum & Sessions:** Courses, Groups, Agendas, Challenges, Missions.

### External System Integration Rules:
1. **WhatsApp & Messenger Bots:** Strictly **read-through / notify-only adapters**. They NEVER store or manipulate authoritative student or financial state.
2. **Google Meet:** Serves as a WebRTC video pipe. Attendance duration and participant logs are pulled and recorded authoritatively in PostgreSQL.
3. **AI Models (Gemini & OpenAI):** Pure analytical processing units. AI suggestions (curriculum, reports, challenge generation) are held in staging tables until explicitly approved by human trainers or managers.
4. **Local Lab Gateway:** Operates as a local edge cache and real-time pub/sub broker during LAN sessions. At session close, all aggregated telemetry and check-ins are durably committed to the PostgreSQL Cloud SOT.

---

## 2. Manager Secret Vault Data Isolation
- **Role Isolation:** Only users possessing the explicit `VIEW_SECRET_VAULT` capability (Super Admins, Directors) can query financial vault snapshots and period closings.
- **Period Closing Invariant:** Financial resets are strictly audited period closings. Previous periods are locked with an immutable SHA-256 cryptographic hash representing:
  - `OpeningBalance + GrossRevenueCollected - OperationalExpenses - TrainerDues - CenterShare = ClosingBalance`
- **Tamper Evidence:** Any modification to closed period records invalidates the historical audit chain.

---

## 3. Privacy Masking & Redaction Rules

| Portal / Context | National ID | Phone Number | Financial Balance | Health / Medical Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Public Certificate Verifier** | Redacted (e.g. `299****12`) | Hidden completely | Hidden completely | Hidden completely |
| **Public Honor Board** | Hidden completely | Hidden completely | Hidden completely | Hidden completely |
| **Student Wall** | Hidden completely | Hidden completely | Hidden completely | Hidden completely |
| **Parent Hub (Own Child)** | Full view | Full view | Full view of own child | Strictly forbidden in system |
| **Parent Hub (Other Students)**| Hidden completely | Hidden completely | Hidden completely | Hidden completely |
| **Trainer Studio** | Hidden completely | Contact icon only | Hidden completely | Learning preferences only |
| **Social Bots (WhatsApp/FB)** | Masked (last 4 digits) | Verified phone only| Masked installment totals | Hidden completely |
| **Admin ERP** | Full view | Full view | Full view | Strictly forbidden in system |

---

## 4. Absolute AI Constraint Mandate
- **No Medical or Psychological Labeling:** AI engines are strictly forbidden from generating, inferring, or storing psychological diagnoses, medical classifications, or clinical labels (such as ADHD, autism, intellectual deficiency).
- **Behavioral Objectivity:** All AI suggestions and summaries must use purely objective, educational performance metrics (e.g., *"Completed 4 out of 5 exercises on time"*, *"Exhibited high engagement during Python loops activity"*).
