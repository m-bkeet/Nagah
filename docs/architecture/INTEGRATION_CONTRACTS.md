# Nagah Integration Contracts & Provider-Agnostic Adapters v3
**Official System:** Nagah (النجاح للتدريب والاستشارات)

---

## 1. Provider-Agnostic Interface Specifications

```
                     ┌──────────────────────────────────────────────┐
                     │          NAGAH APPLICATION CORE              │
                     └───────┬──────────────┬──────────────┬────────┘
                             │              │              │
         ┌───────────────────┘              │              └────────────────────┐
         ▼                                  ▼                                   ▼
┌─────────────────────────┐    ┌──────────────────────────┐    ┌─────────────────────────────────┐
│   AiProviderInterface   │    │ CommunicationAdapterIF   │    │     MeetingProviderInterface   │
└────────────┬────────────┘    └────────────┬─────────────┘    └────────────────┬────────────────┘
             │                              │                                   │
      ┌──────┴──────┐                ┌──────┴──────┐                     ┌──────┴──────┐
      ▼             ▼                ▼             ▼                     ▼             ▼
[ GeminiAdapter ] [ OpenAIAdapter ] [ MetaAdapter ] [ WhatsAppAdapter ] [ GoogleMeet ] [ LocalWebRTC ]
```

---

## 2. AI Provider Adapter Matrix

| Capability Category | Recommended Adapter Engine | Fallback Engine | Rationale |
| :--- | :--- | :--- | :--- |
| **PDF Curriculum Parsing** | Google Gemini 2.5 Pro | Gemini 2.5 Flash | Massive context window & native multimodal document comprehension. |
| **Code Challenge Generation** | Gemini 2.5 Flash | OpenAI GPT-4o Mini | Low-latency structured JSON generation for real-time classroom activities. |
| **Homework Code Analysis** | Gemini 2.5 Flash | OpenAI GPT-4o Mini | Rapid AST & syntax error pattern recognition. |
| **Creative Storytelling/Reports**| OpenAI GPT-4o / Gemini | Either | Fluid, culturally nuanced Arabic prose generation for parent summaries. |
| **Bot Intent Extraction** | Gemini 2.5 Flash | Lightweight rule-engine | Sub-second webhook NLP classification. |

---

## 3. Communication Adapter Matrix

| Channel | Outbound Capabilities | Inbound Webhooks | Security Verification |
| :--- | :--- | :--- | :--- |
| **WhatsApp Cloud API** | Template HSMs, Session alerts, Receipts, Reports | Inbound text, media, buttons | SHA-256 HMAC Signature validation |
| **Facebook Messenger** | Rich cards, Carousel responses, Quick replies | Messaging postbacks, text | Meta App Secret verification |
| **In-App Push / Web** | Instant toasts, Audio chimes, Radar alerts | Real-time WebSocket acknowledgments | JWT Bearer & Sensitive Capability tokens |
| **Email SMTP** | Official receipts, Transcripts, PDF certificates | N/A | SPF / DKIM signed headers |

---

## 4. Local Lab Gateway Protocol (Offline-First LAN Sync)
- **Transport:** WSS (WebSocket Secure) over local IPv4 / mDNS.
- **Heartbeat:** 3000ms ping-pong telemetry cycle.
- **Payload Compression:** Binary packed message frame with JSON metadata.
- **WAN Outage Resiliency:** Lab stations continue local broadcast, buzzer events, lock states, and local storage. On WAN restoration, the local gateway replays the event delta to PostgreSQL cloud SOT.
