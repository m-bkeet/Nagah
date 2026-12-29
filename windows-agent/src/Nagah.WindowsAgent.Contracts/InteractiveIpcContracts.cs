using System;
using System.Collections.Generic;

namespace Nagah.WindowsAgent.Contracts
{
    public class InteractiveIpcMessage
    {
        public string RequestId { get; set; } = Guid.NewGuid().ToString();
        public string MessageType { get; set; } = string.Empty; // MOUSE_EVENT, KEYBOARD_EVENT, SCREEN_CAPTURE, NOTIFICATION, PING
        public long Timestamp { get; set; } = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        public string PayloadJson { get; set; } = string.Empty;
    }

    public class InteractiveIpcResponse
    {
        public string RequestId { get; set; } = string.Empty;
        public bool Success { get; set; }
        public string Status { get; set; } = "EXECUTED"; // RECEIVED, EXECUTED, FAILED, SESSION_NOT_AVAILABLE, REJECTED
        public string? ErrorMessage { get; set; }
        public string? ResponsePayloadJson { get; set; }
    }
}
