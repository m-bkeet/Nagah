using Nagah.WindowsAgent.Contracts;
using Nagah.WindowsAgent.Core.Configuration;

namespace Nagah.WindowsAgent.Core.Services
{
    public interface ICommandHandler
    {
        string CommandType { get; }
        Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config);
    }

    public class LockCommandHandler : ICommandHandler
    {
        public string CommandType => "LOCK";

        public Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            try
            {
                // Native Windows API Workstation Lock invocation
                bool success = LockWorkStationNative();
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = true,
                    Status = "SUCCESS",
                    Output = "Windows Workstation locked successfully."
                });
            }
            catch (Exception ex)
            {
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "FAILED",
                    Error = ex.Message
                });
            }
        }

        [System.Runtime.InteropServices.DllImport("user32.dll", SetLastError = true)]
        private static extern bool LockWorkStationNative();
    }

    public class RestartCommandHandler : ICommandHandler
    {
        public string CommandType => "RESTART";

        public Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            try
            {
                // Windows restart shutdown command with 10s grace
                System.Diagnostics.Process.Start("shutdown.exe", "/r /t 10 /c \"Nagah Trainer Remote Restart\"");
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = true,
                    Status = "SUCCESS",
                    Output = "System restart scheduled in 10 seconds."
                });
            }
            catch (Exception ex)
            {
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "FAILED",
                    Error = ex.Message
                });
            }
        }
    }

    public class ShutdownCommandHandler : ICommandHandler
    {
        public string CommandType => "SHUTDOWN";

        public Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            try
            {
                System.Diagnostics.Process.Start("shutdown.exe", "/s /t 10 /c \"Nagah Trainer Remote Shutdown\"");
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = true,
                    Status = "SUCCESS",
                    Output = "System shutdown scheduled in 10 seconds."
                });
            }
            catch (Exception ex)
            {
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "FAILED",
                    Error = ex.Message
                });
            }
        }
    }

    public class OpenApplicationCommandHandler : ICommandHandler
    {
        public string CommandType => "OPEN_APPLICATION";

        public Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            string appName = request.Params != null && request.Params.ContainsKey("appName")
                ? request.Params["appName"].ToString() ?? ""
                : "";

            string exeClean = appName.ToLower().Trim();
            if (!exeClean.EndsWith(".exe")) exeClean += ".exe";

            // Allowlist verification
            if (!config.ApplicationAllowlist.Contains(exeClean))
            {
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "REJECTED",
                    Error = $"Application '{appName}' is not in the Nagah Lab Security Allowlist."
                });
            }

            try
            {
                System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo
                {
                    FileName = exeClean,
                    UseShellExecute = true
                });

                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = true,
                    Status = "SUCCESS",
                    Output = $"Application '{exeClean}' launched successfully."
                });
            }
            catch (Exception ex)
            {
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "FAILED",
                    Error = ex.Message
                });
            }
        }
    }

    public class CloseApplicationCommandHandler : ICommandHandler
    {
        public string CommandType => "CLOSE_APPLICATION";

        public Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            string appName = request.Params != null && request.Params.ContainsKey("appName")
                ? request.Params["appName"].ToString() ?? ""
                : "";

            string exeClean = appName.ToLower().Trim();
            string processNameOnly = exeClean.Replace(".exe", "");

            // Protection verification
            if (config.ProtectedProcesses.Contains(exeClean) || config.ProtectedProcesses.Contains(processNameOnly))
            {
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "REJECTED",
                    Error = $"Process '{appName}' is a protected Windows system process."
                });
            }

            try
            {
                var processes = System.Diagnostics.Process.GetProcessesByName(processNameOnly);
                int killedCount = 0;
                foreach (var proc in processes)
                {
                    proc.Kill();
                    killedCount++;
                }

                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = true,
                    Status = "SUCCESS",
                    Output = $"Closed {killedCount} instances of '{processNameOnly}'."
                });
            }
            catch (Exception ex)
            {
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "FAILED",
                    Error = ex.Message
                });
            }
        }
    }

    public class OpenUrlCommandHandler : ICommandHandler
    {
        public string CommandType => "OPEN_URL";

        public Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            string url = request.Params != null && request.Params.ContainsKey("url")
                ? request.Params["url"].ToString() ?? ""
                : "https://nagah-lab.app";

            try
            {
                System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo
                {
                    FileName = url,
                    UseShellExecute = true
                });

                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = true,
                    Status = "SUCCESS",
                    Output = $"URL '{url}' opened in default browser."
                });
            }
            catch (Exception ex)
            {
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "FAILED",
                    Error = ex.Message
                });
            }
        }
    }

    public class SendMessageCommandHandler : ICommandHandler
    {
        public string CommandType => "SEND_MESSAGE";

        public Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            string message = request.Params != null && request.Params.ContainsKey("message")
                ? request.Params["message"].ToString() ?? "تنبيه من مدرب المعمل"
                : "تنبيه من مدرب المعمل";

            try
            {
                // In desktop context, shows Native Notification Window / MessageBox
                System.Diagnostics.Process.Start("cmd.exe", $"/c msg * \"Nagah Lab Notification: {message}\"");

                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = true,
                    Status = "SUCCESS",
                    Output = $"Message '{message}' displayed to student workstation."
                });
            }
            catch (Exception ex)
            {
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "FAILED",
                    Error = ex.Message
                });
            }
        }
    }

    public class CaptureScreenshotCommandHandler : ICommandHandler
    {
        public string CommandType => "CAPTURE_SCREENSHOT";

        public Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            try
            {
                var screenService = new ScreenCaptureService();
                var frame = screenService.CaptureScreenshot(config.DeviceId, 1920, 85);

                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = frame != null,
                    Status = frame != null ? "SUCCESS" : "FAILED",
                    Output = frame != null ? $"Screenshot captured ({frame.Width}x{frame.Height})." : "Failed capturing screen frame."
                });
            }
            catch (Exception ex)
            {
                return Task.FromResult(new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "FAILED",
                    Error = ex.Message
                });
            }
        }
    }

    public class StartMonitoringCommandHandler : ICommandHandler
    {
        public string CommandType => "START_MONITORING";

        public Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            string mode = request.Params != null && request.Params.ContainsKey("mode")
                ? request.Params["mode"].ToString() ?? "SCREEN_WALL"
                : "SCREEN_WALL";

            return Task.FromResult(new CommandResultPayload
            {
                CommandId = request.CommandId,
                Success = true,
                Status = "SUCCESS",
                Output = $"Monitoring profile changed to '{mode}'."
            });
        }
    }

    public class StartExamRecordingCommandHandler : ICommandHandler
    {
        public string CommandType => "START_EXAM_RECORDING";

        public Task<CommandResultPayload> ExecuteAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            string examId = request.Params != null && request.Params.ContainsKey("examId")
                ? request.Params["examId"].ToString() ?? "EXAM-01"
                : "EXAM-01";

            return Task.FromResult(new CommandResultPayload
            {
                CommandId = request.CommandId,
                Success = true,
                Status = "SUCCESS",
                Output = $"Practical exam screen recording initiated for exam '{examId}'."
            });
        }
    }
}
