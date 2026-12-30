using System;
using System.IO;
using System.IO.Pipes;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Nagah.WindowsAgent.Contracts;

namespace Nagah.WindowsAgent.Core.Services
{
    public static class NamedPipeClientService
    {
        private const string PipeName = "NagahInteractivePipe_ActiveSession";

        public static async Task<InteractiveIpcResponse?> SendMessageAsync(string messageType, string payloadJson, int timeoutMs = 2000)
        {
            try
            {
                using (var clientStream = new NamedPipeClientStream(".", PipeName, PipeDirection.InOut, PipeOptions.Asynchronous))
                {
                    await clientStream.ConnectAsync(timeoutMs);

                    var msg = new InteractiveIpcMessage
                    {
                        MessageType = messageType,
                        PayloadJson = payloadJson,
                        Timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()
                    };

                    string jsonRequest = JsonSerializer.Serialize(msg);

                    using (var writer = new StreamWriter(clientStream, Encoding.UTF8, leaveOpen: true))
                    using (var reader = new StreamReader(clientStream, Encoding.UTF8, leaveOpen: true))
                    {
                        await writer.WriteLineAsync(jsonRequest);
                        await writer.FlushAsync();

                        string? line = await reader.ReadLineAsync();
                        if (!string.IsNullOrEmpty(line))
                        {
                            return JsonSerializer.Deserialize<InteractiveIpcResponse>(line);
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[NamedPipeClientService] Error communicating with interactive helper: {ex.Message}");
            }
            return null;
        }
    }
}
