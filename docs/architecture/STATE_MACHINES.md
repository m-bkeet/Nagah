# Nagah Domain State Machines & Lifecycle Specifications v3
**Official System:** Nagah (النجاح للتدريب والاستشارات)

---

## 1. Session Lifecycle State Machine (14-Stage Studio Flow)

```
[ PREPARATION ] 
      │ (Trainer opens Kiosk & preloads lab assets)
      ▼
[ OPENING ]
      │ (Session goals & daily momentum streak shown)
      ▼
[ ATTENDANCE_CHECK ]
      │ (Kiosk login, QR scan, Teacher Radar activated)
      ▼
[ THEORETICAL_EXPLANATION ]
      │ (Screen broadcast, annotations, interactive pointers)
      ▼
[ BUZZER_COMPETITION ]
      │ (Millisecond-accurate first-press competition)
      ▼
[ INTERACTIVE_QUIZ ]
      │ (Kahoot-like timed question rounds & combo multiplier)
      ▼
[ PRACTICAL_ACTIVITY ]
      │ (Synchronized lab timer, code review, first finisher)
      ▼
[ TEAM_BATTLE ]
      │ (Collaborative lab challenges raising Class Energy)
      ▼
[ SMART_WHEEL ]
      │ (Random selections, lucky rewards, question spin)
      ▼
[ STUDENT_REVIEW ]
      │ (Broadcast exemplary student screens to all devices)
      ▼
[ AWARDS_AND_BADGES ]
      │ (Distribute stars, improvement awards, custom badges)
      ▼
[ SESSION_ENDING_WARNING ]
      │ (5-minute & 1-minute audio/visual countdowns)
      ▼
[ CLOSING_CEREMONY ]
      │ (Confetti, applause audio FX, top 3 podium reveal)
      ▼
[ CONCLUDED ]
      │ (Automated AI report draft & parent summary dispatched)
```

---

## 2. Smart Attendance State Machine

```
               ┌───────────[ SCHEDULED ]───────────┐
               │                                   │
               │ (Kiosk / QR / Check-in)           │ (No Check-in)
               ▼                                   ▼
        [ CHECKED_IN ]                         [ ABSENT ]
               │
               ▼
          [ ACTIVE ] ◄──────────┐
               │                │
          (Idle > 5m)      (Resumes work)
               ▼                │
           [ IDLE ] ────────────┘
               │
               │ (Session Completed)
               ▼
         [ COMPLETED ]
               │
               ▼
        [ CHECKED_OUT ]
```

---

## 3. Student Help Beacon State Machine

```
[ NONE ] ──► (Student presses SOS) ──► [ REQUESTED ] (Radar flashes red)
                                             │
                       (Trainer clicks) ─────┤
                                             ▼
                                     [ ACKNOWLEDGED ] ("المدرب في طريقه إليك")
                                             │
                       (Trainer attends) ────┤
                                             ▼
                                     [ IN_PROGRESS ] (Assisting student)
                                             │
                       (Issue solved) ───────┤
                                             ▼
                                       [ RESOLVED ] (Response time logged)
```

---

## 4. Double-Review Homework State Machine

```
[ ASSIGNED ]
     │ (Student submits file/code)
     ▼
[ SUBMITTED ]
     │ (Asynchronous AI background analysis)
     ▼
[ AI_PRELIMINARY_REVIEW ] (Draft score + error feedback prepared)
     │ (Trainer inspects & validates/overrides)
     ▼
[ TRAINER_REVIEWED ] (Authoritative final score & feedback confirmed)
     │ (Points ledger updated & parent notified)
     ▼
[ GRADED_AND_DELIVERED ] ──(Student requested revision)──► [ RESUBMITTED ]
```

---

## 5. Payment Installment Lifecycle State Machine

```
[ PENDING ] ──► (Due date arrives) ──► [ DUE_TODAY ] ──► (Grace period ends) ──► [ OVERDUE ]
     │                                      │                                      │
     └──────────────────────────────────────┼──────────────────────────────────────┘
                                            │
                                  (Payment processed)
                                            ▼
                                         [ PAID ] ──► (Receipt generated & sent)
                                            │
                                (Authorized refund)
                                            ▼
                                       [ REFUNDED ]
```

---

## 6. Financial Settlement Period State Machine (Manager Secret Vault)

```
[ ACTIVE_PERIOD ]
       │ (Daily operations: Revenue collected, Expenses logged, Trainer dues accrued)
       ▼
[ PERIOD_CLOSING_REQUESTED ]
       │ (Manager reviews snapshot: Opening Balance, Net Collections, Disbursed Dues)
       ▼
[ SETTLEMENT_AUDIT_LOCKED ]
       │ (Immutable audit hash generated; opening balance for new period established)
       ▼
[ ARCHIVED_SETTLEMENT_RECORD ] (Immutable permanent history)
```

---

## 7. Community Post Moderation State Machine

```
[ DRAFT ] ──► (User submits post) ──► [ PENDING_MODERATION ]
                                             │
                       ┌─────────────────────┴─────────────────────┐
                       ▼                                           ▼
                  [ APPROVED ]                                [ REJECTED ]
                       │                                           │
          (Visible on feed & wall)                         (Feedback to author)
                       │
             (Reported by users)
                       ▼
                   [ FLAGGED ] ──► (Investigated) ──► [ ARCHIVED / REMOVED ]
```

---

## 8. Social Bot Conversation & Handoff State Machine

```
[ INCOMING_MESSAGE ]
        │
        ├─(Public Inquiry)──► [ PUBLIC_AI_INTENT_MATCHED ] ──► [ OUTGOING_ANSWER ]
        │
        ├─(Private Data Request)──► [ AUTHENTICATION_REQUIRED ]
        │                                    │
        │                       (PIN / Phone verified)
        │                                    ▼
        │                       [ AUTHENTICATED_INTENT ] ──► [ MASKED_DATA_RESPONSE ]
        │
        └─(Unresolved / Complex)──► [ BOT_HANDOFF_REQUESTED ] ──► [ HUMAN_STAFF_ASSIGNED ]
```

---

## 9. Learning Mission Lifecycle State Machine

```
[ ASSIGNED ] ──► (Student starts) ──► [ IN_PROGRESS ] ──► (Steps completed) ──► [ COMPLETED ]
     │                                                                                │
     └────────────────(Deadline passed without completion)──► [ EXPIRED ]             ▼
                                                                             [ REWARD_AWARDED ]
```

---

## 10. Skill Tree Node Mastery State Machine

```
[ LOCKED ] ──(Prerequisites met)──► [ LEARNING ] ──(Exercises submitted)──► [ PRACTICING ]
                                                                                   │
                                                          (Quiz / Challenge score ≥ 85%)
                                                                                   ▼
                                                                              [ MASTERED ]
```

---

## 11. Executable AI Command & Action State Machine

```
[ USER_PROMPT / VOICE_INTENT ]
            │
            ▼
[ INTENT_CLASSIFICATION ]
      │             │
      │ (Read-Only) │ (State Mutating Action)
      ▼             ▼
[ DIRECT_ANSWER ] [ CAPABILITY_AUTHORIZATION_CHECK ]
                         │
                         ├─(Capability Missing)─► [ ACCESS_DENIED_EXPLANATION ]
                         │
                         ▼ (Authorized)
                  [ PARAMETER_VALIDATION & PREVIEW_GENERATION ]
                         │
                         ├─(High Risk Action: Finance/Code/Bulk)
                         │           ▼
                         │  [ REQUIRES_HUMAN_CONFIRMATION ] (Preview with Diff/Details)
                         │           │
                         │           ├─(Rejected by User)─► [ ACTION_CANCELLED ]
                         │           │
                         │           ▼ (Confirmed by User)
                         └───────────► [ EXECUTING_CANONICAL_TRANSACTION ]
                                             │
                                             ├─(Error / Invariant Violation)─► [ TRANSACTION_FAILED_ALERT ]
                                             │
                                             ▼ (Success)
                                       [ COMPLETED_AND_AUDITED ] (Audit Hash & Domain Event Emitted)
```

---

## 12. AI Developer Assistant Change Lifecycle State Machine

```
[ CHANGE_PROMPT_SUBMITTED ]
            │
            ▼
[ ARCHITECTURE_DOCTOR_SCAN ] (Dependency analysis, contract check, schema validation)
            │
            ├─(Blocking Invariant Error)─► [ REJECTED_WITH_EXPLANATION ]
            │
            ▼ (Safe)
[ DIFF_PREVIEW_GENERATED ] (Precise target/replacement blocks & affected modules)
            │
            ▼
[ DEVELOPER_APPROVAL_REQUIRED ]
            │
            ├─(Declined)─► [ PROPOSAL_DISCARDED ]
            │
            ▼ (Approved)
[ PRE_CHANGE_BACKUP_SNAPSHOT ] (Automated state & code checkpoint saved)
            │
            ▼
[ CODE_CHANGE_APPLIED ]
            │
            ▼
[ RUNTIME_COMPILATION_AND_TEST ]
            │
            ├─(Build / Test Failure)─► [ AUTOMATIC_ROLLBACK_TO_SNAPSHOT ]
            │
            ▼ (Verified Success)
[ PRODUCTION_READY_AND_COMMITTED ]
```

---

## 13. Synchronization & Backup State Machine

```
[ SYNC_TRIGGERED ] (Scheduled / Manual / Event-Driven)
        │
        ▼
[ LOCK_ACQUIRED ] (Prevent concurrent conflicting sync jobs)
        │
        ▼
[ DELTA_STATE_EXTRACTION ] (Extract changes since last sync timestamp)
        │
        ▼
[ TARGET_PROVIDER_ADAPTER ] (Google Drive / Sheets / Local Gateway / OneDrive)
        │
        ├─(Network / Auth Error)─► [ RETRY_EXPONENTIAL_BACKOFF ] ──(Max Retries Exceeded)─► [ FAILED_ALERT ]
        │
        ▼ (Success)
[ CHECKSUM_INTEGRITY_VERIFICATION ]
        │
        ▼
[ TIMESTAMP_AND_METRICS_UPDATED ] ──► [ SYNC_COMPLETED_SUCCESS ]
```

---

## 14. Lecture Recording Intelligence State Machine

```
[ RECORDING_INITIALIZED ] ──(Trainer clicks Start)──► [ AUDIO_STREAMING_ACTIVE ]
                                                              │
                                                   (Trainer clicks Stop)
                                                              ▼
                                                    [ AUDIO_CAPTURE_CLOSED ]
                                                              │
                                                              ▼
                                                  [ SPEECH_TO_TEXT_WORKER ] (Arabic Diarization)
                                                              │
                                                              ▼
                                                   [ RAW_TRANSCRIPT_READY ]
                                                              │
                                                              ▼
                                                  [ AI_INTELLIGENCE_EXTRACTION ]
                                       (Concepts, Q&A, Timestamps, Homework, Objectives)
                                                              │
                                                              ▼
                                                  [ MULTI_AUDIENCE_SUMMARIES_GENERATED ]
                                            (Student, Trainer, Parent, Management)
                                                              │
                                                              ▼
                                                   [ TRAINER_REVIEW_AND_APPROVAL ]
                                                              │
                                                              ▼
                                                   [ DISPATCHED_TO_ALL_PORTALS ]
```

---

## 15. Voice-To-Intent Processing Pipeline State Machine

```
[ AUDIO_STREAM_CAPTURED ]
            │
            ▼
[ NOISE_SUPPRESSION_AND_WAV_ENCODING ]
            │
            ▼
[ HIGH_PRECISION_ARABIC_ASR ]
            │
            ▼
[ TRANSCRIPT_TEXT_NORMALIZATION ]
            │
            ▼
[ INTENT_AND_ENTITY_PARSER ] ──► [ SPEECH_TO_INTENT_RESULT ] ──► [ ROUTED_TO_CORRESPONDING_AI_ASSISTANT ]
```

