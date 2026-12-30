using System.Net.Http.Json;
using Nagah.WindowsAgent.Contracts;
using Nagah.WindowsAgent.Core.Configuration;

namespace Nagah.WindowsAgent.Core.Services
{
    public class AgentRegistrationService
    {
        private readonly HttpClient _httpClient;

        public AgentRegistrationService(HttpClient httpClient)
        {
            _httpClient = httpClient;
        }

        public async Task<bool> RegisterAgentAsync(AgentConfiguration config)
        {
            try
            {
                var payload = new AgentRegisterPayload
                {
                    DeviceId = config.DeviceId,
                    DeviceName = config.DeviceName,
                    BranchId = config.BranchId,
                    LabId = config.LabId,
                    IpAddress = DeviceIdentityService.GetLocalIpAddress(),
                    OperatingSystem = Environment.OSVersion.VersionString,
                    AgentVersion = config.AgentVersion,
                    HardwareFingerprint = DeviceIdentityService.GenerateDeviceFingerprint(config.DeviceId)
                };

                var response = await _httpClient.PostAsJsonAsync($"{config.ServerUrl}/api/devices/register", payload);
                if (response.IsSuccessStatusCode)
                {
                    config.AgentAuthToken = $"NAGAH-TOKEN-{Guid.NewGuid():N}";
                    return true;
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[NagahAgent] Registration Warning: {ex.Message}");
            }
            return false;
        }
    }
}
