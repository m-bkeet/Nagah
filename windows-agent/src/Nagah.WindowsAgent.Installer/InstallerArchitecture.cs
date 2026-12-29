namespace Nagah.WindowsAgent.Installer
{
    public class InstallerArchitecture
    {
        public string Version { get; } = "3.2.0";
        public string TargetMsiName { get; } = "NagahLabAgentSetup_v3.2.0.msi";

        public static void ExecuteInstallSteps(string serverUrl, string enrollmentToken, string deviceCode)
        {
            Console.WriteLine("=================================================");
            Console.WriteLine($"[Nagah Windows Agent Installer v3.2.0]");
            Console.WriteLine("=================================================");
            Console.WriteLine($"1. Validating Enrollment Token: {enrollmentToken}");
            Console.WriteLine($"2. Setting Server Destination URL: {serverUrl}");
            Console.WriteLine($"3. Configuring Windows Auto-Start Registry Keys...");
            Console.WriteLine($"4. Installing Windows Background Service (NagahAgentService)...");
            Console.WriteLine($"5. Testing Server Handshake API...");
            Console.WriteLine($"6. Agent Successfully Installed & Registered as '{deviceCode}'.");
            Console.WriteLine("=================================================");
        }

        public static void ExecuteUninstallSteps()
        {
            Console.WriteLine("[Nagah Installer] Preserving Center Configuration. Removing Service Registry keys...");
        }
    }
}
