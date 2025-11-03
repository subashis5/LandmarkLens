
import React, { useState, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ResultDisplay } from './components/ResultDisplay';
import { SavedLandmarks } from './components/SavedLandmarks';
import { analyzeImage, fetchLandmarkHistoryStream, generateSpeech } from './services/geminiService';
// FIX: Import `Status` as a value because it is used at runtime, while `AppState` is a type.
import { Status, type AppState } from './types';

const CollectionIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path fillRule="evenodd" d="M1.5 6.375c0-1.036.84-1.875 1.875-1.875h17.25c1.035 0 1.875.84 1.875 1.875v11.25c0 1.035-.84 1.875-1.875-1.875H3.375A1.875 1.875 0 011.5 17.625V6.375zM6 12a.75.75 0 01.75-.75h.008a.75.75 0 01.75.75v.008a.75.75 0 01-.75.75H6.75a.75.75 0 01-.75-.75V12zm2.25 0a.75.75 0 01.75-.75h3a.75.75 0 010 1.5h-3a.75.75 0 01-.75-.75z" clipRule="evenodd" />
    <path d="M3 3.75A2.25 2.25 0 00.75 6v11.25c0 .966.784 1.75 1.75 1.75h17.5A2.25 2.25 0 0022.5 15V6a2.25 2.25 0 00-2.25-2.25H3.75z" />
  </svg>
);


const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>({ status: Status.IDLE });
  const [view, setView] = useState<'capture' | 'saved'>('capture');

  const handleReset = () => {
    setAppState({ status: Status.IDLE });
    setView('capture');
  };

  const handleImageUpload = useCallback(async (file: File) => {
    // FIX: Define image here so it's available in the catch block.
    let image: { url: string; file: File } | undefined;
    try {
      const imageDataUrl = URL.createObjectURL(file);
      image = { url: imageDataUrl, file };

      setAppState({ status: Status.ANALYZING, image });

      const { landmarkName, location } = await analyzeImage(file);
      if (!landmarkName) {
        throw new Error('Could not identify the landmark.');
      }
      
      // Initialize history as an empty string for streaming
      setAppState({ status: Status.FETCHING_HISTORY, image, landmark: landmarkName, location, history: '' });
      
      let accumulatedHistory = '';
      const onStream = (textChunk: string) => {
          accumulatedHistory += textChunk;
          setAppState(prev => {
              if (prev.status === Status.FETCHING_HISTORY) {
                  return { ...prev, history: (prev.history ?? '') + textChunk };
              }
              return prev;
          });
      };
      
      const { sources } = await fetchLandmarkHistoryStream(landmarkName, onStream);
      
      setAppState({ status: Status.GENERATING_AUDIO, image, landmark: landmarkName, location, history: accumulatedHistory, sources });

      const audioData = await generateSpeech(accumulatedHistory);
      
      setAppState({ status: Status.COMPLETE, image, landmark: landmarkName, location, history: accumulatedHistory, sources, audioData });

    } catch (error) {
      console.error("An error occurred during the process:", error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      // FIX: Construct a valid ERROR state object. Spreading `prev` is not type-safe
      // as it could include properties not defined in the ERROR state type.
      setAppState({
        status: Status.ERROR,
        error: `Failed to process image. ${errorMessage}`,
        image,
      });
    }
  }, []);

  const renderContent = () => {
    if (view === 'saved') {
        return <SavedLandmarks />;
    }

    if (appState.status === Status.IDLE) {
        return <ImageUploader onImageUpload={handleImageUpload} />;
    }

    return <ResultDisplay state={appState} onReset={handleReset} />;
  }

  return (
    <div className="min-h-screen bg-gray-900 font-sans text-white flex flex-col items-center justify-start p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-2xl mx-auto">
        <header className="flex items-center justify-between mb-8">
            <div className="text-left">
                <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-teal-300">
                    Landmark Lens
                </h1>
                <p className="text-gray-400 mt-2">Discover the stories behind the sights.</p>
            </div>
            <button
                onClick={() => setView(v => v === 'capture' ? 'saved' : 'capture')}
                title={view === 'capture' ? 'View Saved Landmarks' : 'Capture New Landmark'}
                className="p-2 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors flex-shrink-0"
            >
                <CollectionIcon className="w-6 h-6" />
            </button>
        </header>


        <main className="w-full bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl overflow-hidden border border-gray-700">
            {renderContent()}
        </main>
        
        <footer className="text-center mt-8 text-gray-500 text-sm">
            <p>
                Made by Subashis |
                <a href="https://www.instagram.com/subashis.__/" target="_blank" rel="noopener noreferrer" className="hover:text-gray-300 transition-colors mx-1 underline">Instagram</a> |
                <a href="https://www.linkedin.com/in/subashis-palai-27798429b/" target="_blank" rel="noopener noreferrer" className="hover:text-gray-300 transition-colors mx-1 underline">LinkedIn</a> |
                <a href="https://github.com/subashis5" target="_blank" rel="noopener noreferrer" className="hover:text-gray-300 transition-colors mx-1 underline">GitHub</a>
            </p>
        </footer>
      </div>
    </div>
  );
};

export default App;
