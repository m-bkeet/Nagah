/**
 * Nagah Smart Lab Event Bus & Insights Engine
 * Dispatches and records real-time classroom events (device online/offline, stream start/stop, audio, quiz, help).
 */

export type ClassroomEventType =
  | 'DEVICE_ONLINE'
  | 'DEVICE_OFFLINE'
  | 'STUDENT_CHECKIN'
  | 'STUDENT_CHECKOUT'
  | 'CLASSROOM_STARTED'
  | 'CLASSROOM_ENDED'
  | 'SCREEN_SESSION_STARTED'
  | 'SCREEN_SESSION_ENDED'
  | 'REMOTE_CONTROL_STARTED'
  | 'REMOTE_CONTROL_ENDED'
  | 'AUDIO_SESSION_STARTED'
  | 'AUDIO_SESSION_ENDED'
  | 'EXAM_STARTED'
  | 'EXAM_ENDED'
  | 'HELP_REQUESTED'
  | 'QUIZ_STARTED'
  | 'QUIZ_COMPLETED';

export interface ClassroomEvent {
  eventId: string;
  eventType: ClassroomEventType;
  sessionId?: string;
  branchId?: string;
  labId?: string;
  actorId?: string;
  actorRole?: string;
  deviceId?: string;
  studentId?: string;
  timestamp: string;
  details?: Record<string, any>;
}

export type EventSubscriber = (event: ClassroomEvent) => void;

class ClassroomEventBus {
  private subscribers: Map<ClassroomEventType | '*', Set<EventSubscriber>> = new Map();
  private eventHistory: ClassroomEvent[] = [];
  private maxHistory = 500;

  public subscribe(eventType: ClassroomEventType | '*', callback: EventSubscriber): () => void {
    let subs = this.subscribers.get(eventType);
    if (!subs) {
      subs = new Set();
      this.subscribers.set(eventType, subs);
    }
    subs.add(callback);

    return () => {
      this.subscribers.get(eventType)?.delete(callback);
    };
  }

  public publish(type: ClassroomEventType, details?: Record<string, any>, context?: Partial<ClassroomEvent>): ClassroomEvent {
    const event: ClassroomEvent = {
      eventId: 'EVT-' + Math.random().toString(36).substring(2, 9),
      eventType: type,
      timestamp: new Date().toISOString(),
      details,
      ...context,
    };

    // Store in history for auditing & analytics
    this.eventHistory.push(event);
    if (this.eventHistory.length > this.maxHistory) {
      this.eventHistory.shift();
    }

    // Notify specific subscribers
    const typeSubs = this.subscribers.get(type);
    if (typeSubs) {
      typeSubs.forEach((cb) => cb(event));
    }

    // Notify wildcard subscribers
    const allSubs = this.subscribers.get('*');
    if (allSubs) {
      allSubs.forEach((cb) => cb(event));
    }

    return event;
  }

  public getRecentEvents(limit = 50, filterType?: ClassroomEventType): ClassroomEvent[] {
    if (filterType) {
      return this.eventHistory.filter((e) => e.eventType === filterType).slice(-limit);
    }
    return this.eventHistory.slice(-limit);
  }
}

export const classroomEventBus = new ClassroomEventBus();
