# Nagah Smart Lab Protocol & Contract Specification
**Scope:** High-Risk Device Control, Buzzer Triggers, Teacher Radar, and Offline-First Classroom Architecture

---

## 1. Network Topology & Edge Isolation

```
           Trainer Dashboard (PC / Tablet)
                         │ WSS (Secure LAN WebSocket)
                         ▼
             [ Local Lab Gateway ]  <─── Sync Cloud State (When WAN Online)
                         │
        ┌────────────────┴────────────────┐
        │ LAN Broadcast / WebSockets     │
        ▼                                 ▼
[ Student Agent #01 ]            [ Student Agent #02 ]
  (Kiosk / Windows Service)        (Kiosk / Windows Service)
```

1. **Security Isolation:** Student PC agents never expose unauthenticated inbound ports to the public WAN.
2. **Local Authority:** The Local Lab Gateway manages LAN sessions (Locks, Screen Broadcast, Buzzer presses, Help beacons) locally so class activities continue during internet outages.
3. **Cloud Synchronization:** When internet connectivity is active, local telemetry and audit logs sync back to the main PostgreSQL cloud instance.

---

## 2. Agent Capabilities & Contract Matrix

| Capability Token | Direction | Protocol | Description & Safety Guarantee |
| :--- | :--- | :--- | :--- |
| `DEVICE_IDENTITY` | Agent ➔ Gateway | WSS | Transmits MAC, IP, Hostname, Workstation Number, and Student Binding. |
| `BUZZER_INPUT` | Agent ➔ Gateway | WSS | Transmits raw key/mouse press with local high-res counter; Server validates timestamp. |
| `HELP_BEACON` | Agent ➔ Gateway | WSS | Sends "SOS Help" beacon with activity context to Teacher Radar. |
| `TEACHER_RADAR` | Agent ➔ Gateway | WSS | Heartbeat telemetry with meaningful events (Active, Idle, Completed, Help). |
| `SCREEN_VIEW` | Agent ➔ Gateway | WebRTC | Trainer monitors student desktop (Permission-based, strictly logged). |
| `SCREEN_BROADCAST` | Gateway ➔ Agents | WebRTC | Trainer desktop or selected student screen broadcasted to all monitors. |
| `REMOTE_INPUT` | Trainer ➔ Agent | WSS | Trainer controls mouse/keyboard for educational guidance (Audit logged). |
| `TEACHER_POINTER` | Trainer ➔ Agent | WSS | Non-intrusive animated pointer highlighting concepts on student screen. |
| `DEVICE_LOCK` | Gateway ➔ Agent | WSS | Fullscreen kiosk lock with customized focus message. |
| `FILE_TRANSFER` | Gateway ➔ Agent | HTTPS/WSS| Distribution of course starter files or activity assets to student desktop. |
| `RESTART_DEVICE` | Gateway ➔ Agent | WSS | Admin-only OS restart after session conclusion. |
| `SHUTDOWN_DEVICE`| Gateway ➔ Agent | WSS | Admin-only lab shutdown sequence. |

---

## 3. WebSocket Message Schemas

### A. Trainer -> Gateway -> Agent (`TrainerLabCommandPayload`)
```json
{
  "protocolVersion": "2.0",
  "commandId": "cmd_9921ab",
  "target": {
    "type": "ALL | GROUP | DEVICE",
    "deviceIds": ["PC-LAB-01"]
  },
  "capability": "LOCK_DEVICE | BROADCAST_SCREEN | REMOTE_INPUT | FILE_TRANSFER | TEACHER_POINTER",
  "payload": {
    "lockMessage": "يرجى الانتباه لشرح المدرب الآن",
    "allowEmergencyUnlock": false,
    "pointerCoordinates": { "x": 450, "y": 280 }
  },
  "issuedByTrainerId": "usr_trainer_001",
  "timestamp": 1724623800000
}
```

### B. Agent -> Gateway Buzzer Press (`AgentBuzzerPressPayload`)
```json
{
  "protocolVersion": "2.0",
  "roundId": "bzz_round_44",
  "deviceId": "PC-LAB-01",
  "deviceNumber": 1,
  "studentId": "stu_991823",
  "triggerInputType": "KEYBOARD | MOUSE",
  "triggerKey": "Space",
  "clientTimestampMs": 1724623810150
}
```

### C. Agent -> Gateway SOS Help Beacon (`AgentHelpBeaconPayload`)
```json
{
  "protocolVersion": "2.0",
  "requestId": "help_req_109",
  "sessionId": "ses_8829",
  "deviceId": "PC-LAB-01",
  "deviceNumber": 1,
  "studentId": "stu_991823",
  "activityId": "act_python_loop_03",
  "urgency": "NORMAL | URGENT",
  "timestamp": 1724623812000
}
```

---

## 4. Security & Audit Logging Rules

1. Every remote command must validate the caller's `explicitCapabilities` token.
2. Direct remote input (`REMOTE_INPUT`) or screen monitoring (`SCREEN_VIEW`) is immutably appended to `lab_audit_logs`.
3. All buzzer ranking decisions are calculated using **Server Arrival Timestamps** to eliminate client clock manipulation.
