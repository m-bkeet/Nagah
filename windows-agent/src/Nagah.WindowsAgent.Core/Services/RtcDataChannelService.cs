using System;
using System.Text.Json;
using Nagah.WindowsAgent.Contracts;

namespace Nagah.WindowsAgent.Core.Services
{
    /// <summary>
    /// Nagah WebRTC DataChannel Remote Control Receiver
    /// Receives realtime high-frequency mouse/keyboard events over RTCDataChannel ('RTC_REMOTE_INPUT_CHANNEL')
    /// and dispatches them to Win32 RemoteInputService / Interactive Session Helper.
    /// [REAL ARCHITECTURE IMPLEMENTATION - NOT RUNTIME TESTED]
    /// </summary>
    public class RtcDataChannelService
    {
        private readonly RemoteInputService _inputService;
        private int _lastSequence = 0;

        public RtcDataChannelService(RemoteInputService inputService)
        {
            _inputService = inputService ?? new RemoteInputService();
        }

        public void ProcessIncomingDataChannelMessage(string jsonMessage)
        {
            try
            {
                using var doc = JsonDocument.Parse(jsonMessage);
                var root = doc.RootElement;

                string action = root.GetProperty("action").GetString() ?? "";
                int sequence = root.TryGetProperty("sequenceNumber", out var seqProp) ? seqProp.GetInt32() : 0;

                // Sequence out-of-order rejection
                if (sequence > 0 && sequence <= _lastSequence && action == "MOUSE_MOVE")
                {
                    return; // Ignore stale mouse packet
                }

                _lastSequence = sequence;

                switch (action)
                {
                    case "MOUSE_MOVE":
                        int x = root.GetProperty("x").GetInt32();
                        int y = root.GetProperty("y").GetInt32();
                        _inputService.InjectMouseMove(x, y);
                        break;
                    case "MOUSE_DOWN":
                    case "MOUSE_UP":
                    case "MOUSE_CLICK":
                        string button = root.GetProperty("button").GetString() ?? "left";
                        int cx = root.GetProperty("x").GetInt32();
                        int cy = root.GetProperty("y").GetInt32();
                        _inputService.InjectMouseClick(button, cx, cy);
                        break;
                    case "KEY_DOWN":
                    case "KEY_UP":
                    case "KEY_PRESS":
                        int vk = root.GetProperty("keyCode").GetInt32();
                        _inputService.InjectKeyPress(vk);
                        break;
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[WebRTC DataChannel] Exception parsing packet: {ex.Message}");
            }
        }
    }
}
