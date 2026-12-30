using System;
using System.Runtime.InteropServices;
using Nagah.WindowsAgent.Contracts;

namespace Nagah.WindowsAgent.Core.Services
{
    public static class RemoteInputService
    {
        [DllImport("user32.dll")]
        private static extern bool SetCursorPos(int x, int y);

        [DllImport("user32.dll")]
        private static extern int GetSystemMetrics(int nIndex);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);

        private const int SM_CXSCREEN = 0;
        private const int SM_CYSCREEN = 1;

        private const uint INPUT_MOUSE = 0;
        private const uint INPUT_KEYBOARD = 1;

        private const uint MOUSEEVENTF_MOVE = 0x0001;
        private const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
        private const uint MOUSEEVENTF_LEFTUP = 0x0004;
        private const uint MOUSEEVENTF_RIGHTDOWN = 0x0008;
        private const uint MOUSEEVENTF_RIGHTUP = 0x0010;
        private const uint MOUSEEVENTF_MIDDLEDOWN = 0x0020;
        private const uint MOUSEEVENTF_MIDDLEUP = 0x0040;
        private const uint MOUSEEVENTF_WHEEL = 0x0800;
        private const uint MOUSEEVENTF_ABSOLUTE = 0x8000;

        private const uint KEYEVENTF_KEYUP = 0x0002;

        [StructLayout(LayoutKind.Sequential)]
        private struct INPUT
        {
            public uint type;
            public InputUnion u;
        }

        [StructLayout(LayoutKind.Explicit)]
        private struct InputUnion
        {
            [FieldOffset(0)] public MOUSEINPUT mi;
            [FieldOffset(0)] public KEYBDINPUT ki;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct MOUSEINPUT
        {
            public int dx;
            public int dy;
            public uint mouseData;
            public uint dwFlags;
            public uint time;
            public IntPtr dwExtraInfo;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct KEYBDINPUT
        {
            public ushort wVk;
            public ushort wScan;
            public uint dwFlags;
            public uint time;
            public IntPtr dwExtraInfo;
        }

        public static void InjectEvent(RemoteInputEventDto ev)
        {
            int screenWidth = GetSystemMetrics(SM_CXSCREEN);
            int screenHeight = GetSystemMetrics(SM_CYSCREEN);

            if (ev.XNormalized.HasValue && ev.YNormalized.HasValue)
            {
                int targetX = (int)(ev.XNormalized.Value * screenWidth);
                int targetY = (int)(ev.YNormalized.Value * screenHeight);
                SetCursorPos(targetX, targetY);
            }

            switch (ev.EventType.ToLower())
            {
                case "mousemove":
                    // Already moved cursor via SetCursorPos
                    break;

                case "mousedown":
                case "mouseup":
                case "click":
                case "dblclick":
                    InjectMouseClick(ev);
                    break;

                case "wheel":
                    if (ev.DeltaY.HasValue)
                    {
                        InjectMouseWheel((int)ev.DeltaY.Value);
                    }
                    break;

                case "keydown":
                case "keyup":
                    InjectKeyboard(ev);
                    break;
            }
        }

        private static void InjectMouseClick(RemoteInputEventDto ev)
        {
            uint flagsDown = MOUSEEVENTF_LEFTDOWN;
            uint flagsUp = MOUSEEVENTF_LEFTUP;

            if (ev.Button == "right")
            {
                flagsDown = MOUSEEVENTF_RIGHTDOWN;
                flagsUp = MOUSEEVENTF_RIGHTUP;
            }
            else if (ev.Button == "middle")
            {
                flagsDown = MOUSEEVENTF_MIDDLEDOWN;
                flagsUp = MOUSEEVENTF_MIDDLEUP;
            }

            INPUT[] inputs = new INPUT[2];
            inputs[0].type = INPUT_MOUSE;
            inputs[0].u.mi.dwFlags = flagsDown;

            inputs[1].type = INPUT_MOUSE;
            inputs[1].u.mi.dwFlags = flagsUp;

            if (ev.EventType == "mousedown")
            {
                SendInput(1, ref inputs[0], Marshal.SizeOf(typeof(INPUT)));
            }
            else if (ev.EventType == "mouseup")
            {
                SendInput(1, ref inputs[1], Marshal.SizeOf(typeof(INPUT)));
            }
            else
            {
                // Full click
                SendInput(2, inputs, Marshal.SizeOf(typeof(INPUT)));
            }
        }

        private static void InjectMouseWheel(int delta)
        {
            INPUT input = new INPUT();
            input.type = INPUT_MOUSE;
            input.u.mi.dwFlags = MOUSEEVENTF_WHEEL;
            input.u.mi.mouseData = (uint)delta;
            SendInput(1, ref input, Marshal.SizeOf(typeof(INPUT)));
        }

        private static void InjectKeyboard(RemoteInputEventDto ev)
        {
            if (string.IsNullOrEmpty(ev.Key)) return;

            ushort vk = GetVirtualKeyCode(ev.Key);
            if (vk == 0) return;

            INPUT input = new INPUT();
            input.type = INPUT_KEYBOARD;
            input.u.ki.wVk = vk;
            input.u.ki.dwFlags = ev.EventType == "keyup" ? KEYEVENTF_KEYUP : 0;

            SendInput(1, ref input, Marshal.SizeOf(typeof(INPUT)));
        }

        private static ushort GetVirtualKeyCode(string key)
        {
            if (key.Length == 1)
            {
                char c = char.ToUpper(key[0]);
                if (c >= 'A' && c <= 'Z' || c >= '0' && c <= '9')
                {
                    return (ushort)c;
                }
            }

            switch (key.ToLower())
            {
                case "enter": return 0x0D;
                case "escape": return 0x1B;
                case "backspace": return 0x08;
                case "tab": return 0x09;
                case "space": return 0x20;
                case "arrowup": return 0x26;
                case "arrowdown": return 0x28;
                case "arrowleft": return 0x25;
                case "arrowright": return 0x27;
                case "delete": return 0x2E;
                case "shift": return 0x10;
                case "control": return 0x11;
                case "alt": return 0x12;
                default: return 0;
            }
        }
    }
}
