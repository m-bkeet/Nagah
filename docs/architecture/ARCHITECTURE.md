# Nagah Master Platform Architecture Specification v3
**Official System Name:** Nagah  
**Arabic Name:** النجاح للتدريب والاستشارات  
**Target Domain:** Educational Operating System (Training Center ERP + Smart Lab Operating Layer + LMS + Interactive Classroom Live Studio + Multi-Portal Learning Ecosystem + AI Learning Assistant + Communication Hub)

---

## 1. Master System Vision & Core Pillars
Nagah is an integrated educational operating ecosystem designed for technology and computer training centers. It merges administrative ERP operations with live classroom interaction, hardware-level lab control, multi-tenant live meetings, AI learning brains, social learning communities, multi-portal experiences, and rigorous financial audit controls.

### Core Architecture Pillars:
1. **Single Canonical Source of Truth:** PostgreSQL (Durable, transactional relational cloud database for all business domain entities; external services like WhatsApp, Google Meet, Facebook, and AI are adapters only, never competing sources of truth).
2. **Offline-First Smart Lab Operating Layer:** Independent local edge gateway communicating via LAN WebSockets/WebRTC with Windows Student Lab Agents, ensuring full lab operation (screen broadcast, lock, buzzer, teacher radar, help beacon) during WAN/internet outages.
3. **Backend-Authoritative AI & Provider Abstraction:** Zero client-side API keys. Multi-model AI abstraction supporting Gemini (document understanding, PDF analysis, curriculum planning) and OpenAI/ChatGPT (creative writing, campaigns, content generation). AI remains strictly advisory and evidence-based until approved by Trainer/Admin.
4. **Domain Event-Driven Core:** Asynchronous, decoupled event publishing across 70+ Domain Events orchestrating Gamification, Multi-Channel Notifications, Audit Logging, Teacher Radar, Real-time Telemetry, and Automation.
5. **Strict Capability-Based Security:** Every sensitive hardware, academic, moderation, or financial action requires an explicit capability token (`VIEW_SCREEN`, `REMOTE_INPUT`, `LOCK_DEVICE`, `VIEW_SECRET_VAULT`, `CLOSE_FINANCIAL_PERIOD`, `ISSUE_CERTIFICATE`, `MANAGE_FINANCE`), never granted implicitly by role alone.
6. **Multi-Portal Experience with Unified Domain Model:** Admin, Trainer, Student, Parent, Lab Gateway, Student Agent, Mobile Apps, Public Portal, and Communication Bots all interface through the same canonical domain definitions.
7. **Manager Secret Vault & Audited Financial Settlement:** Financial resets are strictly handled as period closings with immutable opening/closing balances and audit hashes—never deletions.

---

## 2. Layered Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                           NAGAH MULTI-PORTAL INTERFACES                                          │
│  ┌─────────────────────────┬─────────────────────────┬─────────────────────────┬──────────────────────────────┐  │
│  │   Admin / ERP Portal    │   Trainer Live Studio   │  Student Learning Wall  │     Parent Insight Hub       │  │
│  │ (Command Center & Vault)│ (14-Stage Flow & Radar) │ (Passport & Skill Tree) │ (Family Dashboard & Reports) │  │
│  ├─────────────────────────┼─────────────────────────┼─────────────────────────┼──────────────────────────────┤  │
│  │    Mobile Student App   │    Mobile Parent App    │ Public Registration Web │ Social Bots (WA / Messenger) │  │
│  │ (Push & Smart Missions) │ (Arrival & Installments)│ & Certificate Verifier  │ (Meta & WhatsApp Adapters)   │  │
│  ├─────────────────────────┴─────────────────────────┴─────────────────────────┴──────────────────────────────┤  │
│  │ Unified Voice-First AI & Natural Language UI Customizer (Voice Search, Commands, Summaries & Pinned Views) │  │
│  └────────────────────────────────────────────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┬─────────────────────────────────────────────────────────┘
                                                         │ HTTPS / WSS / REST APIs
┌────────────────────────────────────────────────────────▼─────────────────────────────────────────────────────────┐
│                                          NAGAH BACKEND APPLICATION CORE                                          │
│  ┌────────────────────────────────────────────────────────────────────────────────────────────────────────────┐  │
│  │ Core Services: Academic • Curriculum • Buzzer • Wheel • Live Studio • Gamification • Finance • Certificate │  │
│  ├────────────────────────────────────────────────────────────────────────────────────────────────────────────┤  │
│  │ Domain Event Bus (100+ Decoupled Domain Events)                                                            │  │
│  ├────────────────────────────────────────────────────────────────────────────────────────────────────────────┤  │
│  │ Unified AI Assistant Ecosystem (Student, Trainer, Manager, Dev Assistant, Curriculum, Finance, Content)    │  │
│  ├────────────────────────────────────────────────────────────────────────────────────────────────────────────┤  │
│  │ AI Developer Assistant & Architecture Doctor (Dependency Analyzer, Diff Preview, Safe Rollback)           │  │
│  ├────────────────────────────────────────────────────────────────────────────────────────────────────────────┤  │
│  │ Lecture Recording Intelligence Engine (Audio Capture, Speaker Diarization, Multi-Audience Summaries)       │  │
│  ├────────────────────────────────────────────────────────────────────────────────────────────────────────────┤  │
│  │ Unified Report Factory (PDF, Excel, CSV, Printable HTML, Digital Dashboard with Official Nagah Branding)   │  │
│  ├────────────────────────────────────────────────────────────────────────────────────────────────────────────┤  │
│  │ Multi-Channel Notification Engine (In-App, Push, Email, WhatsApp Business, Messenger)                      │  │
│  ├────────────────────────────────────────────────────────────────────────────────────────────────────────────┤  │
│  │ Synchronization Center & Disaster Recovery (PostgreSQL SOT, Local Lab Gateway, Google Drive, OneDrive)     │  │
│  ├────────────────────────────────────────────────────────────────────────────────────────────────────────────┤  │
│  │ Manager Secret Vault & Immutable Audit Logger                                                              │  │
│  └────────────────────────────────────────────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────┬─────────────────────────────────────────────────────────────┬───────────────────────┘
                             │ SQL Transactions (SOT)                                      │ LAN Protocol / WSS Sync
┌────────────────────────────▼────────────────────────────┐               ┌────────────────▼───────────────────────┐
│                   POSTGRESQL DATABASE                   │               │            LOCAL LAB GATEWAY           │
│   (Relational DB + SOT + Audit Logs + Points Ledger)    │               │         (Edge Daemon / LAN WSS)        │
└─────────────────────────────────────────────────────────┘               └────────────────┬───────────────────────┘
                                                                                           │ WSS / WebRTC (LAN)
                                                                          ┌────────────────▼───────────────────────┐
                                                                          │        NAGAH LAB STUDENT AGENTS        │
                                                                          │   (Windows Service / Kiosk Station)    │
                                                                          └────────────────────────────────────────┘
```

---

## 3. Preservation of Legacy Nagah Features
The architecture fully preserves and modernizes all features from the legacy system:
- **Branches:** Nagah Branch (`BRANCH_NAGAH`), Badr Branch (`BRANCH_BADR`), and future branch scaling.
- **Student & Trainer Records:** Registration, active/stopped status, assignments, schedules.
- **Treasury & Accounting:** Revenue, expenses, net treasury, trainer dues/commission share, center share, outstanding student fees, installment schedules.
- **Academic & Evaluation:** Courses, groups, attendances, assessments, honor board, points override, reward policies.
- **Data Lifecycle:** JSON export/import, automated cloud backups, Google Drive and Sheets integration contracts.

---

## 4. Multi-Portal Domain Model Integration v3
1. **Admin Portal & Command Center:** Comprehensive center management, multi-branch treasury, Manager Secret Vault, AI executive daily briefs, and audit inspection.
2. **Trainer Live Studio & Wall:** 14-stage session lifecycle, interactive buzzer, smart wheel, teacher radar, live leaderboard, screen broadcast, AI co-trainer, trainer profile wall, and teaching statistics.
3. **Student Portal & Mobile App:** Student learning wall, digital achievement passport, skill tree, interactive book reflow, learning missions, double-reviewed homework submissions, customizable themes, and reward store.
4. **Parent Family Dashboard & Mobile App:** Multi-child switcher, real-time arrival alerts, session completion reports, learning progress, skills radar, installment payment history and receipts.
5. **Smart Lab Gateway & Agents:** Kiosk login, screen broadcast, remote control, teacher pointer, attention telemetry, help beacons, and LAN offline-first resilience.
6. **Social & Communication Bots:** Authorized FAQs, schedule lookups, homework reminders, report delivery (Never acting as a source of truth).
7. **Certificate Engine & Verification:** Official templates, AI suggested layouts, Appreciation/Excellence certificates, high-res downloads, and public QR verification.
8. **Unified Report Factory:** Official standardized reporting engine exporting PDF, Excel XLSX, CSV, and printable documents stamped with official Nagah visual branding.
9. **Natural Language UI Customizer:** Adaptive reusable view configurations allowing instant sorting, filtering, and permanent layout pinning across tables, cards, and dashboards without hardcoding duplicate screens.
10. **AI Developer Assistant & Architecture Doctor:** Automated health audits, dependency inspection, non-breaking schema evolution, code diff preview, and 1-click safe rollback.
