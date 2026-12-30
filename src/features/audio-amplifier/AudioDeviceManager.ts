// ============================================================================
// Nagah Smart AI Voice Amplifier - Audio Device Manager
// Real device enumeration & permissions via Web API
// ============================================================================

export interface AudioDeviceInfo {
  deviceId: string;
  label: string;
  kind: 'audioinput' | 'audiooutput';
}

export class AudioDeviceManager {
  /**
   * Request microphone permission and enumerate real audio input & output devices
   */
  static async requestPermissionAndEnumerate(): Promise<{
    inputs: AudioDeviceInfo[];
    outputs: AudioDeviceInfo[];
  }> {
    try {
      if (navigator?.mediaDevices?.getUserMedia) {
        const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        tempStream.getTracks().forEach(track => track.stop());
      }
    } catch (err) {
      console.warn('Microphone permission not granted or denied:', err);
    }

    try {
      if (!navigator?.mediaDevices?.enumerateDevices) {
        return {
          inputs: [{ deviceId: 'default', label: 'الميكروفون الافتراضي (Default System Mic)', kind: 'audioinput' }],
          outputs: [{ deviceId: 'default', label: 'مخرج الصوت الافتراضي (Default Speaker)', kind: 'audiooutput' }]
        };
      }

      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs: AudioDeviceInfo[] = [];
      const outputs: AudioDeviceInfo[] = [];

      devices.forEach((device) => {
        if (device.kind === 'audioinput') {
          inputs.push({
            deviceId: device.deviceId,
            label: device.label || `ميكروفون (${device.deviceId ? device.deviceId.slice(0, 5) + '...' : 'افتراضي'})`,
            kind: 'audioinput',
          });
        } else if (device.kind === 'audiooutput') {
          outputs.push({
            deviceId: device.deviceId,
            label: device.label || `مخرج صوت (${device.deviceId ? device.deviceId.slice(0, 5) + '...' : 'افتراضي'})`,
            kind: 'audiooutput',
          });
        }
      });

      if (inputs.length === 0) {
        inputs.push({
          deviceId: 'default',
          label: 'ميكروفون النظام / القناة الذكية',
          kind: 'audioinput'
        });
      }

      if (outputs.length === 0) {
        outputs.push({
          deviceId: 'default',
          label: 'مخرج الصوت الافتراضي',
          kind: 'audiooutput'
        });
      }

      return { inputs, outputs };
    } catch (err) {
      return {
        inputs: [{ deviceId: 'default', label: 'ميكروفون النظام الافتراضي', kind: 'audioinput' }],
        outputs: [{ deviceId: 'default', label: 'مخرج الصوت الافتراضي', kind: 'audiooutput' }]
      };
    }
  }

  static categorizeMicName(label: string): string {
    const l = label.toLowerCase();
    if (l.includes('k9') || l.includes('wireless') || l.includes('lavalier')) return 'K9 Wireless Microphone';
    if (l.includes('airpod') || l.includes('buds') || l.includes('bluetooth')) return 'AirPods / Bluetooth Headset';
    if (l.includes('usb') || l.includes('condenser') || l.includes('blue')) return 'USB Microphone';
    if (l.includes('headset') || l.includes('headphone')) return 'Headset';
    return 'Laptop / Built-in Microphone';
  }
}
