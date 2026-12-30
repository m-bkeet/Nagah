using System.Drawing;
using System.Drawing.Imaging;

namespace Nagah.WindowsAgent.Core.Services
{
    public class ScreenCaptureConfiguration
    {
        public int ThumbnailWidth { get; set; } = 640;
        public int QualityJpeg { get; set; } = 65;
        public int ScreenWallFps { get; set; } = 1;
        public int FocusModeFps { get; set; } = 6;
        public string ActiveMode { get; set; } = "SCREEN_WALL"; // SCREEN_WALL | FOCUS | REMOTE_CONTROL
    }

    public class ScreenFrame
    {
        public string FrameId { get; set; } = Guid.NewGuid().ToString("N");
        public string DeviceId { get; set; } = string.Empty;
        public string Timestamp { get; set; } = DateTime.UtcNow.ToString("o");
        public int Width { get; set; }
        public int Height { get; set; }
        public string Encoding { get; set; } = "JPEG";
        public int Quality { get; set; }
        public long SequenceNumber { get; set; }
        public string Mode { get; set; } = "SCREEN_WALL";
        public string Base64Image { get; set; } = string.Empty;
    }

    public interface IScreenFrameTransport
    {
        Task<bool> SendFrameAsync(ScreenFrame frame, string serverUrl);
    }

    public class HttpScreenFrameTransport : IScreenFrameTransport
    {
        private readonly HttpClient _httpClient;

        public HttpScreenFrameTransport(HttpClient httpClient)
        {
            _httpClient = httpClient;
        }

        public async Task<bool> SendFrameAsync(ScreenFrame frame, string serverUrl)
        {
            try
            {
                var payload = new
                {
                    frameId = frame.FrameId,
                    deviceId = frame.DeviceId,
                    timestamp = frame.Timestamp,
                    width = frame.Width,
                    height = frame.Height,
                    encoding = frame.Encoding,
                    quality = frame.Quality,
                    sequenceNumber = frame.SequenceNumber,
                    mode = frame.Mode,
                    base64Image = frame.Base64Image
                };

                var response = await _httpClient.PostAsJsonAsync($"{serverUrl}/api/devices/{frame.DeviceId}/screen-frame", payload);
                return response.IsSuccessStatusCode;
            }
            catch
            {
                return false;
            }
        }
    }

    public class ScreenCaptureService
    {
        private long _sequenceCounter = 0;

        public ScreenFrame? CapturePrimaryScreen(string deviceId, ScreenCaptureConfiguration config)
        {
            // IDLE Mode Guard: do not capture or transmit continuously if mode is IDLE
            if (config.ActiveMode == "IDLE")
            {
                return null;
            }

            try
            {
                // Native System.Drawing Screen Capture for Windows Primary Monitor
                var bounds = System.Windows.Forms.Screen.PrimaryScreen?.Bounds ?? new Rectangle(0, 0, 1920, 1080);
                using var bitmap = new Bitmap(bounds.Width, bounds.Height, PixelFormat.Format32bppArgb);
                using (var g = Graphics.FromImage(bitmap))
                {
                    g.CopyFromScreen(bounds.X, bounds.Y, 0, 0, bounds.Size, CopyPixelOperation.SourceCopy);
                }

                // Adaptive Thumbnail Resizing for Bandwidth Preservation
                int targetWidth = config.ActiveMode == "FOCUS" ? 1280 : config.ThumbnailWidth;
                int targetHeight = (int)(bounds.Height * ((double)targetWidth / bounds.Width));

                using var resized = new Bitmap(targetWidth, targetHeight);
                using (var gResized = Graphics.FromImage(resized))
                {
                    gResized.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
                    gResized.DrawImage(bitmap, 0, 0, targetWidth, targetHeight);
                }

                // Compress JPEG to Base64
                using var ms = new MemoryStream();
                var jpegEncoder = GetEncoder(ImageFormat.Jpeg);
                using var encoderParameters = new EncoderParameters(1);
                encoderParameters.Param[0] = new EncoderParameter(Encoder.Quality, (long)config.QualityJpeg);

                resized.Save(ms, jpegEncoder, encoderParameters);
                byte[] imageBytes = ms.ToArray();
                string base64 = "data:image/jpeg;base64," + Convert.ToBase64String(imageBytes);

                _sequenceCounter++;

                return new ScreenFrame
                {
                    DeviceId = deviceId,
                    Width = targetWidth,
                    Height = targetHeight,
                    Encoding = "JPEG",
                    Quality = config.QualityJpeg,
                    SequenceNumber = _sequenceCounter,
                    Mode = config.ActiveMode,
                    Base64Image = base64
                };
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[ScreenCapture] Warning: {ex.Message}");
                return null;
            }
        }

        /// <summary>
        /// On-Demand Screenshot Capture (returns full or high resolution frame)
        /// [REAL IMPLEMENTATION - ARCHITECTURE READY - REQUIRES WINDOWS RUNTIME TESTING]
        /// </summary>
        public ScreenFrame? CaptureScreenshot(string deviceId, int width = 1920, int quality = 85)
        {
            var config = new ScreenCaptureConfiguration
            {
                ThumbnailWidth = width,
                QualityJpeg = quality,
                ActiveMode = "FOCUS"
            };
            return CapturePrimaryScreen(deviceId, config);
        }

        private ImageCodecInfo GetEncoder(ImageFormat format)
        {
            ImageCodecInfo[] codecs = ImageCodecInfo.GetImageEncoders();
            foreach (ImageCodecInfo codec in codecs)
            {
                if (codec.FormatID == format.Guid)
                {
                    return codec;
                }
            }
            return codecs[0];
        }
    }
}
