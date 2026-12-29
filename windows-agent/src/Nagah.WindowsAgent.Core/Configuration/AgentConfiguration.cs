namespace Nagah.WindowsAgent.Core.Configuration
{
    public class AgentConfiguration
    {
        public string DeviceId { get; set; } = "PC-NAGAH-LAB1-001";
        public string DeviceName { get; set; } = "جهاز معمل النجاح 001";
        public string BranchId { get; set; } = "BRANCH_NAGAH";
        public string LabId { get; set; } = "LAB-A";
        public string ServerUrl { get; set; } = "https://nagah-lab.app";
        public string AgentVersion { get; set; } = "3.2.0";
        public string EnrollmentToken { get; set; } = "NG-9842-MAIN-A";
        public string? AgentAuthToken { get; set; }
        public int HeartbeatIntervalSeconds { get; set; } = 8;
        
        // Allowlisted Executables for Open/Close Application Command
        public List<string> ApplicationAllowlist { get; set; } = new()
        {
            "code.exe",
            "chrome.exe",
            "msedge.exe",
            "notepad.exe",
            "mspaint.exe",
            "python.exe",
            "powerpnt.exe",
            "winword.exe",
            "excel.exe",
            "calc.exe"
        };

        // Protected system executables that CANNOT be force closed by remote commands
        public List<string> ProtectedProcesses { get; set; } = new()
        {
            "explorer.exe",
            "system",
            "svchost.exe",
            "csrss.exe",
            "winlogon.exe",
            "services.exe",
            "lsass.exe",
            "Nagah.WindowsAgent.Service.exe"
        };
    }
}
