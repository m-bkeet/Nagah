using System;
using System.Collections.Generic;

namespace Nagah.WindowsAgent.Contracts
{
    public class RemoteInputEventDto
    {
        public string EventId { get; set; } = string.Empty;
        public string SessionId { get; set; } = string.Empty;
        public string DeviceId { get; set; } = string.Empty;
        public string EventType { get; set; } = string.Empty; // mousemove, mousedown, mouseup, click, dblclick, wheel, keydown, keyup
        public double? XNormalized { get; set; }
        public double? YNormalized { get; set; }
        public string? Button { get; set; } // left, right, middle
        public int? ClickCount { get; set; }
        public double? DeltaX { get; set; }
        public double? DeltaY { get; set; }
        public string? Key { get; set; }
        public string? Code { get; set; }
        public ModifierFlags? Modifiers { get; set; }
        public long SequenceNumber { get; set; }
        public long Timestamp { get; set; }
    }

    public class ModifierFlags
    {
        public bool Ctrl { get; set; }
        public bool Shift { get; set; }
        public bool Alt { get; set; }
    }

    public class RemoteEventsResponse
    {
        public bool Active { get; set; }
        public string? SessionId { get; set; }
        public List<RemoteInputEventDto> Events { get; set; } = new();
    }
}
