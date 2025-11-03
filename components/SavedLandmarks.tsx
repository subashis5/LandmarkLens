import React, { useState, useEffect, useMemo } from 'react';
import type { SavedLandmark } from '../types';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { decode } from '../utils/audioUtils';
import { getSavedLandmarks, deleteLandmark } from '../utils/db';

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

const SourceIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
    </svg>
);

const TrashIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path fillRule="evenodd" d="M16.5 4.478v.227a48.816 48.816 0 013.878.512.75.75 0 11-.256 1.478l-.209-.035-1.005 13.006a.75.75 0 01-.75.742H5.625a.75.75 0 01-.75-.742L3.87 6.66l-.209.035a.75.75 0 01-.256-1.478A48.567 48.567 0 017.5 4.705v-.227c0-1.564 1.213-2.9 2.816-2.951a52.662 52.662 0 013.369 0c1.603.051 2.815 1.387 2.815 2.951zm-6.136-1.452a51.196 51.196 0 013.273 0C14.39 3.05 15 3.684 15 4.478v.113a49.488 49.488 0 00-6 0v-.113c0-.794.609-1.428 1.364-1.452z" clipRule="evenodd" />
  </svg>
);

const CloseIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clipRule="evenodd" />
  </svg>
);

const MapIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path fillRule="evenodd" d="M8.25 3.75a3.75 3.75 0 00-3.75 3.75v.51c0 .414.336.75.75.75h6a.75.75 0 00.75-.75v-.51a3.75 3.75 0 00-3.75-3.75h-1.5zM8.25 4.5a.75.75 0 00-.75.75v.51a.75.75 0 00.75.75h1.5a.75.75 0 00.75-.75v-.51a.75.75 0 00-.75-.75h-1.5z" clipRule="evenodd" />
        <path d="M3 9.75a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75a.75.75 0 01-.75-.75zM3 12.75a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75a.75.75 0 01-.75-.75zM3 15.75a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75a.75.75 0 01-.75-.75zM4.5 19.5a.75.75 0 01.75-.75h13.5a.75.75 0 010 1.5H5.25a.75.75 0 01-.75-.75z" />
    </svg>
);


const LandmarkDetailView: React.FC<{ landmark: SavedLandmark; imageUrl: string; onClose: () => void; onDelete: (id: string) => void; }> = ({ landmark, imageUrl, onClose, onDelete }) => {
    const audioData = decode(landmark.audioDataB64);
    const { isPlaying, isReady, togglePlayPause } = useAudioPlayer(audioData);

    const handleDelete = () => {
        if (window.confirm(`Are you sure you want to delete ${landmark.landmark}?`)) {
            onDelete(landmark.id);
        }
    }

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-lg z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="relative w-full max-w-2xl bg-gray-900 rounded-2xl shadow-xl overflow-y-auto max-h-full" onClick={e => e.stopPropagation()}>
                <div className="md:relative md:aspect-[4/3]">
                    {/* Image */}
                    <div className="md:absolute md:inset-0">
                         <img src={imageUrl} alt={landmark.landmark} className="w-full h-auto object-cover md:h-full" />
                    </div>

                    {/* Content */}
                    <div className="p-4 sm:p-6 md:absolute md:inset-0 md:bg-gradient-to-t md:from-black/80 md:via-black/40 md:to-transparent md:flex md:flex-col md:justify-end">
                        <div className="space-y-4">
                            <h2 className="text-2xl md:text-3xl font-bold md:text-shadow-lg">{landmark.landmark}</h2>
                            <p className="text-sm md:text-base text-gray-200 md:max-h-24 md:overflow-y-auto pr-2">{landmark.history}</p>
                             <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                                <button 
                                    onClick={togglePlayPause}
                                    className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-500 hover:bg-blue-600 transition-colors text-white shadow-lg disabled:bg-gray-500 flex-shrink-0"
                                    disabled={!isReady}
                                >
                                    {isPlaying ? <PauseIcon /> : <PlayIcon />}
                                </button>
                                <a
                                    href={`https://www.google.com/maps?q=${landmark.location.latitude},${landmark.location.longitude}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center h-11 px-4 sm:h-12 sm:px-5 rounded-full bg-gray-600/70 hover:bg-gray-600 transition-colors text-white text-sm font-semibold shadow-lg"
                                >
                                    <MapIcon className="w-5 h-5 mr-2" /> View on Map
                                </a>
                                 <button
                                    onClick={handleDelete}
                                    className="flex items-center justify-center h-11 px-4 sm:h-12 sm:px-5 rounded-full bg-red-600/70 hover:bg-red-600 transition-colors text-white text-sm font-semibold shadow-lg"
                                >
                                    <TrashIcon className="w-5 h-5 mr-2" /> Delete
                                </button>
                             </div>
                             {landmark.sources && landmark.sources.length > 0 && (
                                <div className="w-full mt-2">
                                    <h4 className="text-xs font-semibold text-gray-400 mb-1 flex items-center gap-1.5"><SourceIcon /> Sources</h4>
                                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                                        {landmark.sources.map((source, index) => (
                                            <a key={index} href={source.uri} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-300 hover:underline truncate">{source.title}</a>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                 <button onClick={onClose} className="absolute top-4 right-4 bg-black/50 hover:bg-black/75 rounded-full p-2 text-white z-10">
                    <CloseIcon className="w-5 h-5" />
                 </button>
            </div>
        </div>
    );
};

export const SavedLandmarks: React.FC = () => {
    const [savedItems, setSavedItems] = useState<SavedLandmark[]>([]);
    const [selectedLandmark, setSelectedLandmark] = useState<SavedLandmark | null>(null);

    // Create a memoized map of object URLs from the file blobs for efficient rendering
    const imageUrls = useMemo(() => {
        const urls: Record<string, string> = {};
        savedItems.forEach(item => {
            if (item.imageFile instanceof File || item.imageFile instanceof Blob) {
                 urls[item.id] = URL.createObjectURL(item.imageFile);
            }
        });
        return urls;
    }, [savedItems]);

    // Effect to load items from IndexedDB on component mount
    useEffect(() => {
        const loadItems = async () => {
            try {
                const items = await getSavedLandmarks();
                setSavedItems(items);
            } catch (error) {
                console.error("Failed to load saved landmarks:", error);
                setSavedItems([]);
            }
        };
        loadItems();

        // Cleanup object URLs when the component unmounts or items change
        return () => {
            Object.values(imageUrls).forEach(URL.revokeObjectURL);
        };
    }, []); // imageUrls is intentionally omitted to prevent re-running cleanup on every render

    const handleDelete = async (idToDelete: string) => {
        try {
            await deleteLandmark(idToDelete);
            const updatedItems = savedItems.filter(item => item.id !== idToDelete);
            setSavedItems(updatedItems);
            setSelectedLandmark(null); // Close the detail view
        } catch (error) {
            console.error("Failed to delete landmark:", error);
        }
    };

    if (savedItems.length === 0) {
        return (
            <div className="p-8 text-center text-gray-400">
                <h2 className="text-2xl font-bold mb-2 text-white">My Landmarks</h2>
                <p>You haven't saved any landmarks yet.</p>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-6">
            <h2 className="text-2xl font-bold mb-4 text-white text-center">My Landmarks</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {savedItems.map(item => (
                    <div key={item.id} className="group relative aspect-square rounded-lg overflow-hidden cursor-pointer shadow-lg" onClick={() => setSelectedLandmark(item)}>
                        <img src={imageUrls[item.id]} alt={item.landmark} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex items-end p-2">
                            <h3 className="text-sm font-semibold text-white truncate">{item.landmark}</h3>
                        </div>
                    </div>
                ))}
            </div>

            {selectedLandmark && (
                <LandmarkDetailView 
                    landmark={selectedLandmark}
                    imageUrl={imageUrls[selectedLandmark.id]}
                    onClose={() => setSelectedLandmark(null)}
                    onDelete={handleDelete}
                />
            )}
        </div>
    );
};