import React, { useEffect, useState } from 'react';
import { Button } from './Button';

// Mock types for window.aistudio - Removed to avoid conflict with global definition
// declare global {
//   interface Window {
//     aistudio?: {
//       hasSelectedApiKey: () => Promise<boolean>;
//       openSelectKey: () => Promise<void>;
//     };
//   }
// }

export const ApiKeyGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hasKey, setHasKey] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkKey = async () => {
    try {
      const win = window as any;
      if (win.aistudio) {
        const has = await win.aistudio.hasSelectedApiKey();
        setHasKey(has);
      } else {
        // Fallback for dev environments without the special window object
        // In a real scenario following the prompt strictly, we assume it exists.
        // But for safety in unknown envs, we'll assume true if env var exists, else false.
        setHasKey(!!process.env.API_KEY);
      }
    } catch (e) {
      console.error("Error checking API key", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    const win = window as any;
    if (win.aistudio) {
      try {
        await win.aistudio.openSelectKey();
        // Assume success as per prompt instructions
        setHasKey(true);
      } catch (e) {
        console.error("Selection failed", e);
        // Prompt says: If "Requested entity was not found", reset.
        setHasKey(false);
      }
    } else {
      alert("AI Studio environment not detected. Please ensure process.env.API_KEY is set.");
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-stone-950 text-stone-400">
        Initializing...
      </div>
    );
  }

  if (!hasKey) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-stone-950 p-4 text-center">
        <h1 className="text-3xl font-serif text-white mb-4">Virtual Food Photographer</h1>
        <p className="text-stone-400 max-w-md mb-8">
          This application generates high-quality food photography using Gemini Pro Vision models. 
          To proceed, you must select a valid paid API key associated with a Google Cloud Project.
        </p>
        <Button onClick={handleSelectKey} className="w-full max-w-xs">
          Select API Key
        </Button>
        <div className="mt-6 text-sm text-stone-600">
          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noopener noreferrer"
            className="underline hover:text-stone-400"
          >
            Billing Documentation
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};