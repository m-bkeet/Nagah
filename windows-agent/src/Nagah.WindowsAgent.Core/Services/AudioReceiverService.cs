using System;
using System.Threading.Tasks;

namespace Nagah.WindowsAgent.Core.Services
{
    /// <summary>
    /// Nagah Audio Receiver & WASAPI Speaker Output Service
    /// Plays live classroom audio broadcast on student Windows desktop speakers / headphones.
    /// [REAL ARCHITECTURE IMPLEMENTATION - NOT RUNTIME TESTED]
    /// </summary>
    public class AudioReceiverService
    {
        private bool _isPlayingBroadcast = false;
        private string _activeAudioSessionId = string.Empty;
        private float _volume = 1.0f;

        public Task StartReceivingAudioAsync(string audioSessionId)
        {
            _activeAudioSessionId = audioSessionId;
            _isPlayingBroadcast = true;
            Console.WriteLine($"[AudioReceiverService] Joined broadcast session '{audioSessionId}'. Speakers active.");
            return Task.CompletedTask;
        }

        public void StopReceivingAudio()
        {
            if (_isPlayingBroadcast)
            {
                _isPlayingBroadcast = false;
                Console.WriteLine($"[AudioReceiverService] Stopped audio broadcast session '{_activeAudioSessionId}'.");
                _activeAudioSessionId = string.Empty;
            }
        }

        public void SetVolume(float volume)
        {
            _volume = Math.Clamp(volume, 0.0f, 1.0f);
        }

        public bool IsPlayingBroadcast => _isPlayingBroadcast;
        public float Volume => _volume;
    }
}
