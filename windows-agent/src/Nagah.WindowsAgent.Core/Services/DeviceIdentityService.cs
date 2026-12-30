using System.Management;
using System.Security.Cryptography;
using System.Text;

namespace Nagah.WindowsAgent.Core.Services
{
    public class DeviceIdentityService
    {
        private static string? _cachedFingerprint;

        public static string GenerateDeviceFingerprint(string deviceId)
        {
            if (!string.IsNullOrEmpty(_cachedFingerprint))
            {
                return _cachedFingerprint;
            }

            try
            {
                string rawHardwareInfo = $"{Environment.MachineName}-{Environment.ProcessorCount}-{Environment.OSVersion.VersionString}-{deviceId}";
                using var sha256 = SHA256.Create();
                byte[] hashBytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(rawHardwareInfo));
                _cachedFingerprint = "HWFP-" + Convert.ToHexString(hashBytes).Substring(0, 16);
                return _cachedFingerprint;
            }
            catch
            {
                _cachedFingerprint = "HWFP-" + Guid.NewGuid().ToString("N").Substring(0, 16).ToUpper();
                return _cachedFingerprint;
            }
        }

        public static string GetLocalIpAddress()
        {
            try {
                var host = System.Net.Dns.GetHostEntry(System.Net.Dns.GetHostName());
                foreach (var ip in host.AddressList) {
                    if (ip.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork) {
                        return ip.ToString();
                    }
                }
            } catch { }
            return "192.168.1.100";
        }
    }
}
