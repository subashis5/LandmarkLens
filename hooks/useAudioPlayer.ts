import { useState, useEffect, useRef } from 'react';
import { createAudioBuffer } from '../utils/audioUtils';

/**
 * A custom hook to manage Web Audio API playback for raw PCM audio data.
 * @param audioData The raw audio data (Uint8Array) to be played.
 * @returns An object with playback state and controls:
 *  - `isPlaying`: boolean, true if audio is currently playing.
 *  - `isReady`: boolean, true if the audio has been decoded and is ready to play.
 *  - `togglePlayPause`: function to start or stop playback.
 */
export const useAudioPlayer = (audioData?: Uint8Array) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);

  // Refs for Web Audio API objects to persist them across re-renders
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  // Effect to initialize AudioContext and decode audio data
  useEffect(() => {
    // Initialize AudioContext once. The sample rate must match the source audio.
    if (!audioContextRef.current) {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContext) {
            audioContextRef.current = new AudioContext({ sampleRate: 24000 });
        } else {
            console.error("Web Audio API is not supported in this browser.");
            return;
        }
    }
    const audioContext = audioContextRef.current;

    // Decode audio data when it's provided.
    let isCancelled = false;
    if (audioData) {
        setIsReady(false);
        try {
            const buffer = createAudioBuffer(audioData, audioContext);
            if (!isCancelled) {
                audioBufferRef.current = buffer;
                setIsReady(true);
            }
        } catch (error) {
            console.error("Failed to decode audio data:", error);
            setIsReady(false);
        }
    } else {
        audioBufferRef.current = null;
        setIsReady(false);
    }
    
    // Cleanup function to stop audio and prevent state updates on unmount
    return () => {
      isCancelled = true;
      if (sourceNodeRef.current) {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
        sourceNodeRef.current = null;
      }
      setIsPlaying(false);
    };
  }, [audioData]); // Re-run effect if audioData changes

  const togglePlayPause = () => {
    const audioContext = audioContextRef.current;
    if (!audioContext || !audioBufferRef.current) return;

    if (isPlaying) {
      // Stop current playback
      if (sourceNodeRef.current) {
        sourceNodeRef.current.stop();
        // onended will fire and set isPlaying to false
      }
    } else {
      // Start new playback
      const source = audioContext.createBufferSource();
      source.buffer = audioBufferRef.current;
      source.connect(audioContext.destination);
      source.onended = () => {
        setIsPlaying(false);
        sourceNodeRef.current = null;
      };
      source.start();
      sourceNodeRef.current = source;
      setIsPlaying(true);
    }
  };

  return { isPlaying, isReady, togglePlayPause };
};
