using System;
using System.Text.Json;
using Nagah.WindowsAgent.Contracts;

namespace Nagah.WindowsAgent.Core.Services
{
    public static class InteractiveCommandDispatcher
    {
        public static InteractiveIpcResponse Dispatch(InteractiveIpcMessage? message)
        {
            if (message == null)
            {
                return new InteractiveIpcResponse { Success = false, Status = "REJECTED", ErrorMessage = "Null message received." };
            }

            try
            {
                switch (message.MessageType.ToUpper())
                {
                    case "PING":
                        return new InteractiveIpcResponse { RequestId = message.RequestId, Success = true, Status = "EXECUTED" };

                    case "INJECT_INPUT":
                        if (string.IsNullOrEmpty(message.PayloadJson))
                        {
                            return new InteractiveIpcResponse { RequestId = message.RequestId, Success = false, Status = "REJECTED", ErrorMessage = "Empty payload." };
                        }
                        var ev = JsonSerializer.Deserialize<RemoteInputEventDto>(message.PayloadJson);
                        if (ev != null)
                        {
                            RemoteInputService.InjectEvent(ev);
                            return new InteractiveIpcResponse { RequestId = message.RequestId, Success = true, Status = "EXECUTED" };
                        }
                        return new InteractiveIpcResponse { RequestId = message.RequestId, Success = false, Status = "FAILED", ErrorMessage = "Failed to deserialize input event." };

                    default:
                        return new InteractiveIpcResponse { RequestId = message.RequestId, Success = false, Status = "REJECTED", ErrorMessage = $"Unknown message type: {message.MessageType}" };
                }
            }
            catch (Exception ex)
            {
                return new InteractiveIpcResponse { RequestId = message.RequestId, Success = false, Status = "FAILED", ErrorMessage = ex.Message };
            }
        }
    }
}
