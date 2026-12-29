using System;
using System.Diagnostics;
using System.Threading;
using System.Threading.Tasks;

namespace Nagah.WindowsAgent.Core.Services
{
    public class InteractiveSessionManager
    {
        private readonly string _helperExecutablePath;
        private CancellationTokenSource? _cts;
        private Process? _currentHelperProcess;

        public InteractiveSessionManager(string helperExecutablePath = "Nagah.WindowsAgent.Interactive.exe")
        {
            _helperExecutablePath = helperExecutablePath;
        }

        public void StartMonitoring()
        {
            _cts = new CancellationTokenSource();
            Task.Run(async () =>
            {
                while (!_cts.Token.IsCancellationRequested)
                {
                    try
                    {
                        uint activeSessionId = InteractiveSessionBridge.GetActiveSessionId();
                        if (activeSessionId != 0xFFFFFFFF)
                        {
                            if (_currentHelperProcess == null || _currentHelperProcess.HasExited)
                            {
                                Console.WriteLine($"[InteractiveSessionManager] Detected active session {activeSessionId}. Launching interactive helper...");
                                bool launched = InteractiveSessionBridge.LaunchInteractiveHelper(_helperExecutablePath);
                                if (launched)
                                {
                                    // Give it a dummy handle or let process tracking handle it
                                }
                            }
                        }
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"[InteractiveSessionManager] Monitor error: {ex.Message}");
                    }

                    await Task.Delay(10000, _cts.Token);
                }
            }, _cts.Token);
        }

        public void StopMonitoring()
        {
            _cts?.Cancel();
        }
    }
}
