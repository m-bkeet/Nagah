using System;
using System.Diagnostics;
using System.Runtime.InteropServices;

namespace Nagah.WindowsAgent.Core.Services
{
    public static class InteractiveSessionBridge
    {
        [DllImport("kernel32.dll")]
        private static extern uint WTSGetActiveConsoleSessionId();

        [DllImport("wtsapi32.dll", SetLastError = true)]
        private static extern bool WTSQueryUserToken(uint sessionId, out IntPtr phToken);

        [DllImport("advapi32.dll", SetLastError = true, CharSet = CharSet.Auto)]
        private static extern bool CreateProcessAsUser(
            IntPtr hToken,
            string lpApplicationName,
            string lpCommandLine,
            IntPtr lpProcessAttributes,
            IntPtr lpThreadAttributes,
            bool bInheritHandles,
            uint dwCreationFlags,
            IntPtr lpEnvironment,
            string lpCurrentDirectory,
            ref STARTUPINFO lpStartupInfo,
            out PROCESS_INFORMATION lpProcessInformation
        );

        [StructLayout(LayoutKind.Sequential)]
        private struct STARTUPINFO
        {
            public int cb;
            public string lpReserved;
            public string lpDesktop;
            public string lpTitle;
            public int dwX;
            public int dwY;
            public int dwXSize;
            public int dwYSize;
            public int dwFlags;
            public short wShowWindow;
            public short cbReserved2;
            public IntPtr lpReserved2;
            public IntPtr lpFiles;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct PROCESS_INFORMATION
        {
            public IntPtr hProcess;
            public IntPtr hThread;
            public int dwId;
            public int dwThreadId;
        }

        public static uint GetActiveSessionId()
        {
            return WTSGetActiveConsoleSessionId();
        }

        public static bool LaunchInteractiveHelper(string helperExecutablePath)
        {
            try
            {
                uint sessionId = GetActiveSessionId();
                if (sessionId == 0xFFFFFFFF)
                {
                    Console.WriteLine("[InteractiveSessionBridge] No active interactive console session found.");
                    return false;
                }

                if (!WTSQueryUserToken(sessionId, out IntPtr hToken))
                {
                    Console.WriteLine($"[InteractiveSessionBridge] Failed to query user token for session {sessionId}. Error: {Marshal.GetLastWin32Error()}");
                    return false;
                }

                STARTUPINFO si = new STARTUPINFO();
                si.cb = Marshal.SizeOf(si);
                si.lpDesktop = "winsta0\\default";

                PROCESS_INFORMATION pi;
                uint NORMAL_PRIORITY_CLASS = 0x00000020;

                bool success = CreateProcessAsUser(
                    hToken,
                    null,
                    helperExecutablePath,
                    IntPtr.Zero,
                    IntPtr.Zero,
                    false,
                    NORMAL_PRIORITY_CLASS,
                    IntPtr.Zero,
                    null,
                    ref si,
                    out pi
                );

                if (success)
                {
                    Console.WriteLine($"[InteractiveSessionBridge] Successfully launched interactive helper in session {sessionId} (PID: {pi.dwId})");
                }
                else
                {
                    Console.WriteLine($"[InteractiveSessionBridge] Failed to launch CreateProcessAsUser. Error: {Marshal.GetLastWin32Error()}");
                }

                return success;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[InteractiveSessionBridge] Exception launching helper: {ex.Message}");
                return false;
            }
        }
    }
}
