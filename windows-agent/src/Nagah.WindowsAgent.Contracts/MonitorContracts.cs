using System;
using System.Collections.Generic;

namespace Nagah.WindowsAgent.Contracts
{
    public class MonitorInfo
    {
        public int MonitorId { get; set; }
        public string DeviceName { get; set; } = string.Empty;
        public int Width { get; set; }
        public int Height { get; set; }
        public bool IsPrimary { get; set; }
        public int Left { get; set; }
        public int Top { get; set; }
    }

    public class MonitorDiscoveryResult
    {
        public bool Success { get; set; }
        public List<MonitorInfo> Monitors { get; set; } = new();
    }
}
