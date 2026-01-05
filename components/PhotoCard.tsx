import React, { useState } from 'react';
import { GeneratedImage } from '../types';
import { Button } from './Button';
import { editFoodImage } from '../services/geminiService';

interface PhotoCardProps {
  image: GeneratedImage;
  onUpdate: (id: string, newUrl: string) => void;
}

export const PhotoCard: React.FC<PhotoCardProps> = ({ image, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editPrompt, setEditPrompt] = useState('');
  const [isProcessingEdit, setIsProcessingEdit] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEdit = async () => {
    if (!editPrompt.trim()) return;

    setIsProcessingEdit(true);
    setError(null);

    try {
      const newImageUrl = await editFoodImage(image.imageUrl, editPrompt);
      onUpdate(image.id, newImageUrl);
      setIsEditing(false);
      setEditPrompt('');
    } catch (err) {
      console.error(err);
      setError("Failed to edit image. Try again.");
    } finally {
      setIsProcessingEdit(false);
    }
  };

  return (
    <div className="bg-stone-900 rounded-xl overflow-hidden shadow-xl border border-stone-800 flex flex-col h-full group">
      {/* Image Area */}
      <div className="relative aspect-square bg-stone-950">
        {image.status === 'loading' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-stone-500">
            <svg className="animate-spin h-8 w-8 mb-4 text-orange-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="text-sm font-medium">Developing photo...</span>
          </div>
        ) : image.status === 'error' ? (
          <div className="absolute inset-0 flex items-center justify-center text-red-400 p-4 text-center">
            {image.error || 'Generation failed'}
          </div>
        ) : (
          <img 
            src={image.imageUrl} 
            alt={image.dishName} 
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        )}
        
        {/* Quick Actions Overlay (only if success and not editing) */}
        {image.status === 'success' && !isEditing && (
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2">
            <button 
              onClick={() => setIsEditing(true)}
              className="bg-white/90 hover:bg-white text-black px-4 py-2 rounded-full font-medium text-sm transform translate-y-4 group-hover:translate-y-0 transition-all duration-200"
            >
              Edit Photo
            </button>
            <a 
              href={image.imageUrl} 
              download={`${image.dishName.replace(/\s+/g, '-').toLowerCase()}.png`}
              className="bg-stone-800/90 hover:bg-stone-800 text-white px-4 py-2 rounded-full font-medium text-sm transform translate-y-4 group-hover:translate-y-0 transition-all duration-200"
            >
              Download
            </a>
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="p-4 flex flex-col flex-grow bg-stone-900">
        <h3 className="text-lg font-serif font-bold text-stone-100 mb-1 truncate" title={image.dishName}>
          {image.dishName}
        </h3>
        
        {/* Edit Mode Panel */}
        {isEditing ? (
          <div className="mt-2 animate-fadeIn">
             <label className="block text-xs font-medium text-stone-400 mb-1">
               AI Editor (Gemini 2.5 Flash)
             </label>
             <textarea
               className="w-full bg-stone-950 border border-stone-700 rounded-lg p-2 text-sm text-stone-200 focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none resize-none mb-2"
               rows={2}
               placeholder='e.g., "Add steam", "Make lighting warmer"'
               value={editPrompt}
               onChange={(e) => setEditPrompt(e.target.value)}
               disabled={isProcessingEdit}
             />
             {error && <p className="text-xs text-red-400 mb-2">{error}</p>}
             <div className="flex gap-2">
               <Button 
                 onClick={handleEdit} 
                 isLoading={isProcessingEdit} 
                 className="flex-1 text-xs py-1.5"
                 disabled={!editPrompt.trim()}
               >
                 Apply Edit
               </Button>
               <Button 
                 variant="secondary" 
                 onClick={() => setIsEditing(false)} 
                 disabled={isProcessingEdit}
                 className="px-3 text-xs py-1.5"
               >
                 Cancel
               </Button>
             </div>
          </div>
        ) : (
          <div className="mt-auto pt-2">
             <p className="text-xs text-stone-500">
               {image.status === 'success' ? '1K Resolution • Generated by Gemini' : 'Waiting in queue...'}
             </p>
          </div>
        )}
      </div>
    </div>
  );
};