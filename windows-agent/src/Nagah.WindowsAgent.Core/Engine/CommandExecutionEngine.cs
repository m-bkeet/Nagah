using Nagah.WindowsAgent.Contracts;
using Nagah.WindowsAgent.Core.Configuration;

namespace Nagah.WindowsAgent.Core.Engine
{
    public class CommandExecutionEngine
    {
        private readonly Dictionary<string, ICommandHandler> _handlers = new();
        private readonly HashSet<string> _executedCommandIds = new();
        private readonly object _lock = new();

        public CommandExecutionEngine(IEnumerable<ICommandHandler> handlers)
        {
            foreach (var handler in handlers)
            {
                _handlers[handler.CommandType] = handler;
            }
        }

        public async Task<CommandResultPayload> ProcessCommandAsync(CommandRequestPayload request, AgentConfiguration config)
        {
            // Security Verification 1: Replay Protection
            lock (_lock)
            {
                if (_executedCommandIds.Contains(request.CommandId))
                {
                    return new CommandResultPayload
                    {
                        CommandId = request.CommandId,
                        Success = false,
                        Status = "REJECTED",
                        Error = "Command Replay Attack Prevented: CommandId has already been executed."
                    };
                }
                _executedCommandIds.Add(request.CommandId);
            }

            // Security Verification 2: Command Expiration (Max 5 minutes old)
            if (DateTime.TryParse(request.IssuedAt, out var issuedAtUtc))
            {
                if (DateTime.UtcNow.Subtract(issuedAtUtc).TotalMinutes > 5)
                {
                    return new CommandResultPayload
                    {
                        CommandId = request.CommandId,
                        Success = false,
                        Status = "EXPIRED",
                        Error = "Command Expired: Issued timestamp is older than 5 minutes."
                    };
                }
            }

            // Route to Command Handler
            if (!_handlers.TryGetValue(request.Command, out var handler))
            {
                return new CommandResultPayload
                {
                    CommandId = request.CommandId,
                    Success = false,
                    Status = "UNSUPPORTED",
                    Error = $"Unsupported protocol command type '{request.Command}'."
                };
            }

            return await handler.ExecuteAsync(request, config);
        }
    }
}
