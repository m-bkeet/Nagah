using System.Net.Http.Json;
using Nagah.WindowsAgent.Contracts;
using Nagah.WindowsAgent.Core.Configuration;

namespace Nagah.WindowsAgent.Core.Services
{
    public class StudentSessionService
    {
        private readonly HttpClient _httpClient;
        private readonly AgentConfiguration _config;

        public StudentSessionService(HttpClient httpClient, AgentConfiguration config)
        {
            _httpClient = httpClient;
            _config = config;
        }

        public async Task<StudentCheckinResult> CheckInStudentAsync(string studentCode)
        {
            try
            {
                var payload = new StudentCheckinPayload
                {
                    StudentCode = studentCode,
                    DeviceId = _config.DeviceId
                };

                var res = await _httpClient.PostAsJsonAsync($"{_config.ServerUrl}/api/devices/checkin", payload);
                if (res.IsSuccessStatusCode)
                {
                    var result = await res.Content.ReadFromJsonAsync<ApiResponse<StudentCheckinResult>>();
                    if (result != null && result.Success && result.Data != null)
                    {
                        return result.Data;
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[StudentSession] CheckIn Error: {ex.Message}");
            }

            return new StudentCheckinResult { Success = false, ErrorMessage = "الاتصال بالخادم الرئيسي غير متوفر حالياً" };
        }

        public async Task<bool> CheckOutStudentAsync(string reason = "MANUAL")
        {
            try
            {
                var res = await _httpClient.PostAsJsonAsync($"{_config.ServerUrl}/api/devices/checkout", new
                {
                    deviceId = _config.DeviceId,
                    reason
                });
                return res.IsSuccessStatusCode;
            }
            catch
            {
                return false;
            }
        }
    }

    public class SessionBaselineResetService
    {
        public static void ResetSessionSafely(AgentConfiguration config)
        {
            try
            {
                // Safe baseline cleanup - ONLY cleans temp files and closes allowlisted training apps
                string tempPath = Path.GetTempPath();
                if (Directory.Exists(tempPath))
                {
                    foreach (var file in Directory.GetFiles(tempPath))
                    {
                        try { File.Delete(file); } catch { }
                    }
                }

                // Close running allowlist apps
                foreach (var app in config.ApplicationAllowlist)
                {
                    string processName = app.Replace(".exe", "");
                    foreach (var proc in System.Diagnostics.Process.GetProcessesByName(processName))
                    {
                        try { proc.Kill(); } catch { }
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BaselineReset] Safe reset completed with warnings: {ex.Message}");
            }
        }
    }

    public class ApiResponse<T>
    {
        public bool Success { get; set; }
        public T? Data { get; set; }
        public string? Error { get; set; }
    }

    public class StudentCheckinResult
    {
        public bool Success { get; set; }
        public string? Event { get; set; }
        public StudentDetails? Student { get; set; }
        public string? SessionId { get; set; }
        public bool ParentNotified { get; set; }
        public string? ErrorMessage { get; set; }
    }

    public class StudentDetails
    {
        public string StudentCode { get; set; } = string.Empty;
        public string StudentName { get; set; } = string.Empty;
        public string CourseName { get; set; } = string.Empty;
        public string GroupName { get; set; } = string.Empty;
        public string TrainerName { get; set; } = string.Empty;
        public string EntryTime { get; set; } = string.Empty;
    }
}
