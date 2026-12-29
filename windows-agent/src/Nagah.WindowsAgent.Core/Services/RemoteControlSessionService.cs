using System;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading;
using System.Threading.Tasks;
using Nagah.WindowsAgent.Contracts;

namespace Nagah.WindowsAgent.Core.Services
{
    public class RemoteControlSessionService
    {
        private readonly HttpClient _httpClient;
        private readonly string _deviceId;
        private readonly string _serverBaseUrl;
        private CancellationTokenSource? _cts;

        public RemoteControlSessionService(string serverBaseUrl, string deviceId)
        {
            _serverBaseUrl = serverBaseUrl.TrimEnd('/');
            _deviceId = deviceId;
            _httpClient = new HttpClient();
        }

        public void StartPolling()
        {
            _cts = new CancellationTokenSource();
            Task.Run(async () =>
            {
                while (!_cts.Token.IsCancellationRequested)
                {
                    try
                    {
                        var response = await _httpClient.GetFromJsonAsync<AgentMessage<RemoteEventsResponse>>(
                            $"{_serverBaseUrl}/api/devices/{_deviceId}/remote-control/events",
                            _cts.Token
                        );

                        if (response?.Payload != null && response.Payload.Active && response.Payload.Events != null)
                        {
                            foreach (var ev in response.Payload.Events)
                            {
                                try
                                {
                                    RemoteInputService.InjectEvent(ev);
                                }
                                catch (Exception ex)
                                {
                                    Console.WriteLine($"[RemoteControl] Error injecting event {ev.EventType}: {ex.Message}");
                                }
                            }
                        }
                    }
                    catch
                    {
                        // Suppress network poll errors silently when server is restarting or offline
                    }

                    await Task.Delay(100, _cts.Token); // poll every 100ms for responsive input
                }
            }, _cts.Token);
        }

        public void StopPolling()
        {
            _cts?.Cancel();
        }
    }
}
