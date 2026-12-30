using System;
using System.IO;
using System.IO.Pipes;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Nagah.WindowsAgent.Contracts;
using Nagah.WindowsAgent.Core.Services;

namespace Nagah.WindowsAgent.Interactive
{
    class Program
    {
        private const string PipeName = "NagahInteractivePipe_ActiveSession";

        static async Task Main(string[] args)
        {
            Console.WriteLine("[Nagah.WindowsAgent.Interactive] Starting interactive session helper...");

            while (true)
            {
                try
                {
                    using (var serverStream = new NamedPipeServerStream(PipeName, PipeDirection.InOut, 1, PipeTransmissionMode.Message, PipeOptions.Asynchronous))
                    {
                        Console.WriteLine("[Nagah.WindowsAgent.Interactive] Waiting for connection from Windows Service...");
                        await serverStream.WaitForConnectionAsync();
                        Console.WriteLine("[Nagah.WindowsAgent.Interactive] Client connected via Named Pipe.");

                        using (var reader = new StreamReader(serverStream, Encoding.UTF8, leaveOpen: true))
                        using (var writer = new StreamWriter(serverStream, Encoding.UTF8, leaveOpen: true))
                        {
                            string? line = await reader.ReadLineAsync();
                            if (!string.IsNullOrEmpty(line))
                            {
                                var request = JsonSerializer.Deserialize<InteractiveIpcMessage>(line);
                                var response = InteractiveCommandDispatcher.Dispatch(request);

                                string jsonResponse = JsonSerializer.Serialize(response);
                                await writer.WriteLineAsync(jsonResponse);
                                await writer.FlushAsync();
                            }
                        }
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[Nagah.WindowsAgent.Interactive] Pipe error: {ex.Message}");
                    await Task.Delay(1000);
                }
            }
        }
    }
}
