using Nagah.WindowsAgent.Core.Configuration;
using Nagah.WindowsAgent.Core.Engine;
using Nagah.WindowsAgent.Core.Services;

namespace Nagah.WindowsAgent.Service
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            Console.WriteLine("Starting Nagah Windows Lab Agent Service v3.2.0...");

            var config = new AgentConfiguration();
            var httpClient = new HttpClient();

            // Initialize Command Handlers
            var handlers = new List<ICommandHandler>
            {
                new LockCommandHandler(),
                new RestartCommandHandler(),
                new ShutdownCommandHandler(),
                new OpenApplicationCommandHandler(),
                new CloseApplicationCommandHandler(),
                new OpenUrlCommandHandler(),
                new SendMessageCommandHandler()
            };

            var commandEngine = new CommandExecutionEngine(handlers);
            var registrationService = new AgentRegistrationService(httpClient);
            var heartbeatService = new HeartbeatService(httpClient, config, commandEngine);

            Console.WriteLine($"Registering Agent '{config.DeviceId}' at {config.ServerUrl}...");
            bool registered = await registrationService.RegisterAgentAsync(config);
            Console.WriteLine($"Registration Result: {(registered ? "SUCCESS" : "STANDALONE_FALLBACK")}");

            Console.WriteLine("Starting Heartbeat and Command Polling Loop (Interval: 8 seconds)...");
            heartbeatService.StartHeartbeatLoop();

            var remoteControlService = new RemoteControlSessionService(config.ServerUrl, config.DeviceId);
            remoteControlService.StartPolling();
            Console.WriteLine("Remote Control Session & Input Polling Service active.");

            Console.WriteLine("Nagah Windows Agent Service is Running. Press Ctrl+C to terminate.");
            
            // Keep service process alive in background
            var tcs = new TaskCompletionSource();
            AppDomain.CurrentDomain.ProcessExit += (s, e) => tcs.SetResult();
            await tcs.Task;
        }
    }
}
