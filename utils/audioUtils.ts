export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}


export function createAudioBuffer(
  data: Uint8Array,
  ctx: AudioContext,
): AudioBuffer {
  // The TTS model returns single-channel (mono), 16-bit PCM audio at a 24000 Hz sample rate.
  const sampleRate = 24000;
  const numChannels = 1;

  // The raw data is 16-bit PCM, so we need to create an Int16Array view.
  // Use byteOffset and byteLength to ensure correct view even if the underlying buffer is larger.
  const pcmData = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2);
  
  const frameCount = pcmData.length / numChannels;
  const audioBuffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  
  const channelData = audioBuffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    // Convert 16-bit signed integer to floating point in the range [-1.0, 1.0]
    channelData[i] = pcmData[i] / 32768.0;
  }
  
  return audioBuffer;
}