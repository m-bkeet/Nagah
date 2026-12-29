namespace Nagah.WindowsAgent.Contracts
{
    public enum AgentMessageType
    {
        AGENT_REGISTER,
        AGENT_HEARTBEAT,
        AGENT_STATUS,
        COMMAND_REQUEST,
        COMMAND_ACK,
        COMMAND_RESULT,
        STUDENT_CHECKIN,
        STUDENT_CHECKOUT,
        SCREEN_FRAME,
        SESSION_STARTED,
        SESSION_ENDED,
        AGENT_ERROR
    }

    public enum ProtocolCommandType
    {
        LOCK,
        UNLOCK,
        RESTART,
        SHUTDOWN,
        SIGN_OUT,
        SEND_MESSAGE,
        OPEN_URL,
        OPEN_APPLICATION,
        CLOSE_APPLICATION,
        SCREENSHOT,
        START_SCREEN_STREAM,
        STOP_SCREEN_STREAM,
        START_MONITORING,
        STOP_MONITORING,
        CAPTURE_SCREENSHOT,
        REQUEST_STUDENT_SCREENSHOT,
        START_EXAM_RECORDING,
        PAUSE_EXAM_RECORDING,
        RESUME_EXAM_RECORDING,
        STOP_EXAM_RECORDING
    }

    public class MonitoringProfileConfiguration
    {
        public string Mode { get; set; } = "IDLE"; // IDLE, SCREEN_WALL, FOCUS, EXAM_RECORDING
        public int TargetFps { get; set; } = 0;
        public int TargetWidth { get; set; } = 640;
        public int Quality { get; set; } = 65;
    }

    public class ScreenshotPayload
    {
        public string ScreenshotId { get; set; } = string.Empty;
        public string DeviceId { get; set; } = string.Empty;
        public string Source { get; set; } = "ON_DEMAND"; // ON_DEMAND, STUDENT_REQUEST, STUDENT_SUBMISSION
        public string CapturedAt { get; set; } = DateTime.UtcNow.ToString("o");
        public string Base64Image { get; set; } = string.Empty;
        public int Width { get; set; } = 1280;
        public int Height { get; set; } = 720;
    }

    public class ExamRecordingConfiguration
    {
        public string RecordingId { get; set; } = string.Empty;
        public string ExamId { get; set; } = string.Empty;
        public string StudentId { get; set; } = string.Empty;
        public string DeviceId { get; set; } = string.Empty;
        public string StoragePolicy { get; set; } = "DELETE_AFTER_7_DAYS"; // AUTO_DELETE_AFTER_UPLOAD, DELETE_AFTER_7_DAYS, MANUAL_REVIEW_REQUIRED
    }

    public class DeviceCapabilities
    {
        public bool RemoteControl { get; set; } = true;
        public bool ScreenStreaming { get; set; } = true;
        public bool Lock { get; set; } = true;
        public bool OpenApplication { get; set; } = true;
        public bool CloseApplication { get; set; } = true;
        public bool Screenshot { get; set; } = true;
        public bool Restart { get; set; } = true;
        public bool Shutdown { get; set; } = true;
        public bool WebRtcSupported { get; set; } = false;
    }

    public class AgentMessage<T>
    {
        public string MessageId { get; set; } = Guid.NewGuid().ToString("N");
        public string Type { get; set; } = string.Empty;
        public string DeviceId { get; set; } = string.Empty;
        public string Timestamp { get; set; } = DateTime.UtcNow.ToString("o");
        public T? Payload { get; set; }
        public string? Signature { get; set; }
    }

    public class AgentRegisterPayload
    {
        public string DeviceId { get; set; } = string.Empty;
        public string DeviceName { get; set; } = string.Empty;
        public string BranchId { get; set; } = string.Empty;
        public string LabId { get; set; } = string.Empty;
        public string IpAddress { get; set; } = string.Empty;
        public string MacAddress { get; set; } = string.Empty;
        public string OperatingSystem { get; set; } = string.Empty;
        public string AgentVersion { get; set; } = string.Empty;
        public DeviceCapabilities Capabilities { get; set; } = new();
        public string HardwareFingerprint { get; set; } = string.Empty;
    }

    public class AgentHeartbeatPayload
    {
        public string Status { get; set; } = "ONLINE";
        public string? CurrentStudentCode { get; set; }
        public string? CurrentSessionId { get; set; }
        public TelemetrySpecs Specs { get; set; } = new();
    }

    public class TelemetrySpecs
    {
        public double CpuUsage { get; set; }
        public double RamUsageGb { get; set; }
        public double RamTotalGb { get; set; }
        public double DiskUsageGb { get; set; }
        public double DiskTotalGb { get; set; }
        public double TempFilesSizeMb { get; set; }
        public double NetworkLatencyMs { get; set; }
    }

    public class CommandRequestPayload
    {
        public string CommandId { get; set; } = string.Empty;
        public string Command { get; set; } = string.Empty;
        public string ActorId { get; set; } = string.Empty;
        public string ActorRole { get; set; } = string.Empty;
        public Dictionary<string, object>? Params { get; set; }
        public string IssuedAt { get; set; } = string.Empty;
    }

    public class CommandAckPayload
    {
        public string CommandId { get; set; } = string.Empty;
        public string ReceivedAt { get; set; } = DateTime.UtcNow.ToString("o");
        public string Status { get; set; } = "ACCEPTED"; // ACCEPTED or REJECTED
        public string? Reason { get; set; }
    }

    public class CommandResultPayload
    {
        public string CommandId { get; set; } = string.Empty;
        public string CompletedAt { get; set; } = DateTime.UtcNow.ToString("o");
        public bool Success { get; set; }
        public string Status { get; set; } = "SUCCESS"; // SUCCESS, FAILED, REJECTED, EXPIRED, UNSUPPORTED
        public string? Output { get; set; }
        public string? Error { get; set; }
    }

    public class StudentCheckinPayload
    {
        public string StudentCode { get; set; } = string.Empty;
        public string DeviceId { get; set; } = string.Empty;
        public string? SessionId { get; set; }
    }
}
