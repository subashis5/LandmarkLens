import { File } from 'buffer';

export enum Status {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  FETCHING_HISTORY = 'FETCHING_HISTORY',
  GENERATING_AUDIO = 'GENERATING_AUDIO',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR',
}

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface LandmarkLocation {
  latitude: number;
  longitude: number;
}

export interface SavedLandmark {
  id: string; // Unique ID, can be a timestamp or UUID
  landmark: string;
  history: string;
  sources: GroundingSource[];
  imageFile: File; // Store the raw File object for efficiency
  audioDataB64: string; // The audio data as a base64 string
  location: LandmarkLocation;
  timestamp: number;
}

interface BaseState {
  status: Status;
  image?: {
    url: string;
    file: File;
  };
  landmark?: string;
  location?: LandmarkLocation;
  history?: string;
  sources?: GroundingSource[];
  audioData?: Uint8Array;
  error?: string;
}

export type AppState =
  | { status: Status.IDLE }
  | { status: Status.ANALYZING; image: { url: string; file: File } }
  | { status: Status.FETCHING_HISTORY; image: { url: string; file: File }; landmark: string; location: LandmarkLocation; history?: string }
  | { status: Status.GENERATING_AUDIO; image: { url: string; file: File }; landmark: string; location: LandmarkLocation; history: string; sources: GroundingSource[] }
  | { status: Status.COMPLETE; image: { url: string; file: File }; landmark: string; location: LandmarkLocation; history: string; sources: GroundingSource[]; audioData: Uint8Array }
  | { status: Status.ERROR; error: string; image?: { url: string; file: File } };