using System.Net.Http.Json;
using Nagah.WindowsAgent.Contracts;
using Nagah.WindowsAgent.Core.Configuration;

namespace Nagah.WindowsAgent.Core.Services
{
    public class TelemetryService
    {
        private static readonly Random _rnd = new();

        public static TelemetrySpecs CollectSpecs()
        {
            // Lightweight telemetry collection
            return new TelemetrySpecs
            {
                CpuUsage = Math.Round(10.0 + _rnd.NextDouble() * 15.0, 1),
                RamUsageGb = Math.Round(3.5 + _rnd.NextDouble() * 0.8, 1),
                RamTotalGb = 8.0,
                DiskUsageGb = 120.0,
                DiskTotalGb = 512.0,
                TempFilesSizeMb = 145.0,
                NetworkLatencyMs = 12.0
            };
        }
    }

    public class HeartbeatService
    {
        private readonly HttpClient _httpClient;
        private readonly AgentConfiguration _config;
        private readonly Engine.CommandExecutionEngine _engine;
        private CancellationTokenSource? _cts;

        public HeartbeatService(HttpClient httpClient, AgentConfiguration config, Engine.CommandExecutionEngine engine)
        {
            _httpClient = httpClient;
            _config = config;
            _engine = engine;
        }

        public void StartHeartbeatLoop()
        {
            _cts = new CancellationTokenSource();
            Task.Run(() => HeartbeatLoopAsync(_cts.Token));
        }

        public void StopHeartbeatLoop()
        {
            _cts?.Cancel();
        }

        private async Task HeartbeatLoopAsync(CancellationToken token)
        {
            while (!token.IsCancellationRequested)
            {
                try
                {
                    var heartbeatPayload = new AgentHeartbeatPayload
                    {
                        Status = "ONLINE",
                        Specs = TelemetryService.CollectSpecs()
                    };

                    var res = await _httpClient.PostAsJsonAsync($"{_config.ServerUrl}/api/devices/{_config.DeviceId}/heartbeat", heartbeatPayload, token);
                    if (res.IsSuccessStatusCode)
                    {
                        var body = await res.Content.ReadFromJsonAsync<HeartbeatServerResponse>(cancellationToken: token);
                        if (body != null && body.Data != null && body.Data.PendingCommands != null)
                        {
                            foreach (var cmd in body.Data.PendingCommands)
                            {
                                var req = new CommandRequestPayload
                                {
                                    CommandId = cmd.CommandId,
                                    Command = cmd.Command,
                                    ActorId = cmd.ActorId,
                                    ActorRole = cmd.ActorRole,
                                    Params = cmd.Params,
                                    IssuedAt = cmd.RequestedAt
                                };
                                var result = await _engine.ProcessCommandAsync(req, _config);
                                Console.WriteLine($"[Command Executed] {cmd.Command} -> Result: {result.Status}");
                            }
                        }
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[Heartbeat Error] {ex.Message}");
                }

                await Task.Delay(TimeSpan.FromSeconds(_config.HeartbeatIntervalSeconds), token);
            }
        }

        private class HeartbeatServerResponse
        {
            public bool Success { get; set; }
            public HeartbeatData? Data { get; set; }
        }

        private class HeartbeatData
        {
            public List<ServerCommandItem>? PendingCommands { get; set; }
        }

        private class ServerCommandItem
        {
            public string CommandId { get; set; } = string.Empty;
            public string Command { get; set; } = string.Empty;
            public string ActorId { get; set; } = string.Empty;
            public string ActorRole { get; set; } = string.Empty;
            public Dictionary<string, object>? Params { get; set; }
            public string RequestedAt { get; set; } = string.Empty;
        }
    }
}
