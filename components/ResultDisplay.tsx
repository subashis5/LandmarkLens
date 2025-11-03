import React, { useState, useRef } from 'react';
import type { AppState, SavedLandmark } from '../types';
import { Status } from '../types';
import { encode } from '../utils/audioUtils';
import { saveLandmark } from '../utils/db';
import { useAudioPlayer } from '../hooks/useAudioPlayer';

// Since html2canvas is loaded from a script tag, we need to declare it to use it in TypeScript
declare var html2canvas: any;

interface ResultDisplayProps {
  state: AppState;
  onReset: () => void;
}

const Loader: React.FC<{ text: string }> = ({ text }) => (
  <div className="flex items-center space-x-3">
    <div className="w-5 h-5 border-2 border-t-blue-400 border-gray-600 rounded-full animate-spin"></div>
    <span className="text-gray-300">{text}</span>
  </div>
);

const SourceIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
    </svg>
);

const PlayIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6" {...props}>
        <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.647c1.295.742 1.295 2.545 0 3.286L7.279 20.99c-1.25.717-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
    </svg>
);

const PauseIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6" {...props}>
        <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 00-.75.75v12a.75.75 0 00.75.75h2.25a.75.75 0 00.75-.75v-12a.75.75 0 00-.75-.75H6.75zm8.25 0a.75.75 0 00-.75.75v12a.75.75 0 00.75.75h2.25a.75.75 0 00.75-.75v-12a.75.75 0 00-.75-.75H15z" clipRule="evenodd" />
    </svg>
);

const SaveIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path fillRule="evenodd" d="M6.32 2.577a49.255 49.255 0 0111.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 01-1.085.67L12 18.082l-6.854 3.588A.75.75 0 014.25 21V5.507c0-1.47 1.073-2.756 2.57-2.93z" clipRule="evenodd" />
  </svg>
);

const SnapshotIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M1.5 6a3 3 0 013-3h15a3 3 0 013 3v12a3 3 0 01-3-3H4.5a3 3 0 01-3-3V6zm19.5 0a1.5 1.5 0 00-1.5-1.5H4.5A1.5 1.5 0 003 6v12a1.5 1.5 0 001.5 1.5h15a1.5 1.5 0 001.5-1.5V6z" />
    <path d="M6.75 9a.75.75 0 000 1.5h10.5a.75.75 0 000-1.5H6.75z" />
  </svg>
);

const TargetIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v15m6-15v15m-10.5-6h15m-15-3h15" />
  </svg>
);

const MapIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path fillRule="evenodd" d="M8.25 3.75a3.75 3.75 0 00-3.75 3.75v.51c0 .414.336.75.75.75h6a.75.75 0 00.75-.75v-.51a3.75 3.75 0 00-3.75-3.75h-1.5zM8.25 4.5a.75.75 0 00-.75.75v.51a.75.75 0 00.75.75h1.5a.75.75 0 00.75-.75v-.51a.75.75 0 00-.75-.75h-1.5z" clipRule="evenodd" />
        <path d="M3 9.75a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75a.75.75 0 01-.75-.75zM3 12.75a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75a.75.75 0 01-.75-.75zM3 15.75a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75a.75.75 0 01-.75-.75zM4.5 19.5a.75.75 0 01.75-.75h13.5a.75.75 0 010 1.5H5.25a.75.75 0 01-.75-.75z" />
    </svg>
);


const ArOverlay: React.FC = () => (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="relative w-1/2 h-1/2 animate-pulse-border">
            {/* Corners */}
            <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-blue-400 rounded-tl-lg"></div>
            <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-blue-400 rounded-tr-lg"></div>
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-blue-400 rounded-bl-lg"></div>
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-blue-400 rounded-br-lg"></div>
        </div>
    </div>
);


export const ResultDisplay: React.FC<ResultDisplayProps> = ({ state, onReset }) => {
  const [saveStatus, setSaveStatus] = useState<'IDLE' | 'SAVING' | 'SAVED'>('IDLE');
  const [snapshotStatus, setSnapshotStatus] = useState<'IDLE' | 'CAPTURING'>('IDLE');
  const [isArOverlayVisible, setIsArOverlayVisible] = useState(false);
  
  const snapshotRef = useRef<HTMLDivElement | null>(null);

  const audioData = state.status === Status.COMPLETE ? state.audioData : undefined;
  const { isPlaying, togglePlayPause, isReady } = useAudioPlayer(audioData);


  const handleSave = async () => {
    if (state.status !== Status.COMPLETE) return;
    setSaveStatus('SAVING');
    try {
      const audioDataB64 = encode(state.audioData);

      const newLandmark: SavedLandmark = {
        id: Date.now().toString(),
        landmark: state.landmark,
        history: state.history,
        sources: state.sources,
        location: state.location,
        imageFile: state.image.file,
        audioDataB64,
        timestamp: Date.now(),
      };

      await saveLandmark(newLandmark);

      setSaveStatus('SAVED');
      setTimeout(() => setSaveStatus('IDLE'), 2000); // Reset after 2 seconds

    } catch (error) {
      console.error("Failed to save landmark:", error);
      setSaveStatus('IDLE'); // Reset on error
    }
  };
  
  const handleSnapshot = async () => {
    if (!snapshotRef.current || snapshotStatus === 'CAPTURING' || typeof html2canvas === 'undefined') {
        if (typeof html2canvas === 'undefined') console.error("html2canvas script not loaded.");
        return;
    }
    
    setSnapshotStatus('CAPTURING');
    try {
        const canvas = await html2canvas(snapshotRef.current, {
            useCORS: true,
            allowTaint: true,
            logging: false,
            backgroundColor: '#1f2937' // Match a dark theme background
        });
        const imageURL = canvas.toDataURL('image/png');
        
        const link = document.createElement('a');
        link.href = imageURL;
        link.download = `landmark-lens-snapshot-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

    } catch (error) {
        console.error("Failed to capture snapshot:", error);
    } finally {
        setSnapshotStatus('IDLE');
    }
  };

  const getStatusComponent = () => {
    switch (state.status) {
      case Status.ANALYZING:
        return <Loader text="Identifying landmark..." />;
      case Status.FETCHING_HISTORY:
        return <Loader text="Researching history..." />;
      case Status.GENERATING_AUDIO:
        return <Loader text="Generating narration..." />;
      default:
        return null;
    }
  };

  return (
    <div ref={snapshotRef} className="w-full bg-gray-800 md:bg-black md:relative md:aspect-[4/3]">
      {/* Image container */}
      <div className="relative md:absolute md:inset-0">
        {'image' in state && state.image && <img src={state.image.url} alt="Uploaded landmark" className="w-full h-auto object-cover md:h-full" />}
        {isArOverlayVisible && <ArOverlay />}
        <button 
          onClick={onReset}
          className="absolute top-4 right-4 bg-black/50 hover:bg-black/75 text-white font-semibold py-2 px-4 rounded-full transition-colors text-sm"
        >
          Start Over
        </button>
      </div>

      {/* Content Overlay/Section */}
      <div className="p-4 sm:p-6 md:absolute md:inset-0 md:bg-gradient-to-t md:from-black/80 md:via-black/40 md:to-transparent md:flex md:flex-col md:justify-end">
        <div className="space-y-4">
            {'landmark' in state && state.landmark && (
                <h2 className="text-2xl md:text-3xl font-bold md:text-shadow-lg">{state.landmark}</h2>
            )}
            
            {state.status !== Status.COMPLETE && state.status !== Status.ERROR &&
                <div className="bg-black/50 backdrop-blur-md rounded-lg p-3 w-fit">
                    {getStatusComponent()}
                </div>
            }
            
            {'history' in state && state.history !== undefined && state.history.length > 0 && (
              <p className="text-sm md:text-base text-gray-200 pr-2 md:max-h-24 md:overflow-y-auto">
                {state.history}
                {state.status === Status.FETCHING_HISTORY && <span className="inline-block w-0.5 h-4 bg-blue-400 ml-1 caret-blink" />}
              </p>
            )}

            {state.status === Status.COMPLETE && (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                        <button 
                            onClick={togglePlayPause}
                            className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-500 hover:bg-blue-600 transition-colors text-white shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black/50 focus:ring-blue-400 disabled:bg-gray-500 disabled:cursor-not-allowed flex-shrink-0"
                            disabled={!isReady}
                        >
                            {isPlaying ? <PauseIcon /> : <PlayIcon />}
                        </button>

                        <button
                          onClick={handleSave}
                          disabled={saveStatus !== 'IDLE'}
                          className="flex items-center justify-center h-11 px-4 sm:h-12 sm:px-5 rounded-full bg-gray-600/70 hover:bg-gray-600 transition-colors text-white text-sm font-semibold shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black/50 focus:ring-gray-400 disabled:bg-gray-800 disabled:text-gray-400 disabled:cursor-wait"
                        >
                          {saveStatus === 'IDLE' && <><SaveIcon className="w-5 h-5 mr-2" /> Save</>}
                          {saveStatus === 'SAVING' && 'Saving...'}
                          {saveStatus === 'SAVED' && 'Saved!'}
                        </button>

                        {'location' in state && state.location && (
                            <a
                                href={`https://www.google.com/maps?q=${state.location.latitude},${state.location.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-center h-11 px-4 sm:h-12 sm:px-5 rounded-full bg-gray-600/70 hover:bg-gray-600 transition-colors text-white text-sm font-semibold shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black/50 focus:ring-gray-400"
                            >
                                <MapIcon className="w-5 h-5 mr-2" /> View on Map
                            </a>
                        )}

                         <button
                          onClick={handleSnapshot}
                          disabled={snapshotStatus !== 'IDLE'}
                          className="flex items-center justify-center h-11 px-4 sm:h-12 sm:px-5 rounded-full bg-gray-600/70 hover:bg-gray-600 transition-colors text-white text-sm font-semibold shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black/50 focus:ring-gray-400 disabled:bg-gray-800 disabled:text-gray-400 disabled:cursor-wait"
                        >
                          {snapshotStatus === 'IDLE' && <><SnapshotIcon className="w-5 h-5 mr-2" /> Snapshot</>}
                          {snapshotStatus === 'CAPTURING' && 'Capturing...'}
                        </button>

                        <button
                          onClick={() => setIsArOverlayVisible(prev => !prev)}
                          className="flex items-center justify-center h-11 px-4 sm:h-12 sm:px-5 rounded-full bg-gray-600/70 hover:bg-gray-600 transition-colors text-white text-sm font-semibold shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black/50 focus:ring-gray-400"
                        >
                          <TargetIcon className="w-5 h-5 mr-2" />
                          {isArOverlayVisible ? 'Hide AR' : 'AR View'}
                        </button>
                    </div>
                        
                    {state.sources && state.sources.length > 0 && (
                        <div className="w-full">
                            <h4 className="text-xs font-semibold text-gray-400 mb-1 flex items-center gap-1.5"><SourceIcon /> Sources</h4>
                            <div className="flex flex-wrap gap-x-3 gap-y-1">
                                {state.sources.map((source, index) => (
                                    <a key={index} href={source.uri} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-300 hover:underline truncate">{source.title}</a>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
            
            {state.status === Status.ERROR && (
                <div className="bg-red-500/20 border border-red-500 text-red-300 p-4 rounded-lg">
                    <p className="font-semibold">An Error Occurred</p>
                    <p className="text-sm">{state.error}</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};