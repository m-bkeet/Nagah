using System;
using System.Collections.Generic;
using System.Drawing;
using System.Windows.Forms;
using Nagah.WindowsAgent.Contracts;

namespace Nagah.WindowsAgent.Core.Services
{
    public static class MonitorDiscoveryService
    {
        public static MonitorDiscoveryResult DiscoverMonitors()
        {
            var result = new MonitorDiscoveryResult { Success = true };
            try
            {
                int id = 1;
                foreach (Screen screen in Screen.AllScreens)
                {
                    result.Monitors.Add(new MonitorInfo
                    {
                        MonitorId = id++,
                        DeviceName = screen.DeviceName,
                        Width = screen.Bounds.Width,
                        Height = screen.Bounds.Height,
                        IsPrimary = screen.Primary,
                        Left = screen.Bounds.Left,
                        Top = screen.Bounds.Top
                    });
                }
            }
            catch (Exception ex)
            {
                result.Success = false;
                Console.WriteLine($"[MonitorDiscovery] Error discovering monitors: {ex.Message}");
            }
            return result;
        }
    }
}
