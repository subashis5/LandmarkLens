import { GoogleGenAI, Modality, Type } from "@google/genai";
import { getBase64 } from "../utils/fileUtils";
import { decode } from '../utils/audioUtils';
import { GroundingSource, LandmarkLocation } from "../types";

// Assume process.env.API_KEY is configured in the environment
if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set.");
}
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeImage(file: File): Promise<{ landmarkName: string; location: LandmarkLocation }> {
  const base64Data = await getBase64(file);
  const imagePart = {
    inlineData: {
      mimeType: file.type || 'image/jpeg',
      data: base64Data,
    },
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [imagePart, { text: "Identify the landmark in this photo. Respond with a JSON object containing two keys: 'landmarkName' (e.g., 'Eiffel Tower, Paris, France') and 'location' (an object with 'latitude' and 'longitude')." }] },
    config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                landmarkName: { type: Type.STRING },
                location: {
                    type: Type.OBJECT,
                    properties: {
                        latitude: { type: Type.NUMBER },
                        longitude: { type: Type.NUMBER }
                    },
                    required: ["latitude", "longitude"]
                }
            },
            required: ["landmarkName", "location"]
        }
    }
  });
  
  const parsedResponse = JSON.parse(response.text);

  if (!parsedResponse.landmarkName || !parsedResponse.location) {
      throw new Error("Could not extract landmark name and location from response.");
  }

  return parsedResponse;
}

export async function fetchLandmarkHistoryStream(
  landmarkName: string, 
  onStream: (textChunk: string) => void
): Promise<{ sources: GroundingSource[] }> {
  const stream = await ai.models.generateContentStream({
    model: "gemini-2.5-flash",
    contents: `Tell me a concise and interesting history of ${landmarkName}. Focus on key facts and stories.`,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  let finalResponse;
  for await (const chunk of stream) {
      finalResponse = chunk;
      const text = chunk.text;
      if (text) {
          onStream(text);
      }
  }

  const rawSources = finalResponse?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const sources = rawSources
    .map((chunk: any) => ({
      uri: chunk.web?.uri,
      title: chunk.web?.title,
    }))
    .filter(source => source.uri && source.title);

  return { sources };
}

export async function generateSpeech(text: string): Promise<Uint8Array> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Narrate the following text in a clear and engaging voice: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' }, // A clear, pleasant voice
        },
      },
    },
  });
  
  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error("No audio data received from API.");
  }
  
  return decode(base64Audio);
}