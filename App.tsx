import React, { useState } from 'react';
import { ApiKeyGuard } from './components/ApiKeyGuard';
import { Button } from './components/Button';
import { PhotoCard } from './components/PhotoCard';
import { parseMenuText, generateFoodImage } from './services/geminiService';
import { Dish, GeneratedImage, GenerationConfig, PhotoStyle, ImageSize } from './types';

function App() {
  // State
  const [menuText, setMenuText] = useState('');
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [config, setConfig] = useState<GenerationConfig>({
    style: PhotoStyle.RUSTIC,
    size: ImageSize.SIZE_1K,
  });
  
  // Status flags
  const [isParsing, setIsParsing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Handlers
  const handleParseMenu = async () => {
    if (!menuText.trim()) return;
    setIsParsing(true);
    try {
      const parsedDishes = await parseMenuText(menuText);
      setDishes(parsedDishes);
      // Reset generated images if menu changes? Or keep append? Let's clear for clarity.
      setGeneratedImages([]);
    } catch (e) {
      console.error(e);
      alert("Failed to parse menu. Please try again.");
    } finally {
      setIsParsing(false);
    }
  };

  const handleToggleDish = (id: string) => {
    setDishes(prev => prev.map(d => d.id === id ? { ...d, selected: !d.selected } : d));
  };

  const handleGenerate = async () => {
    const selectedDishes = dishes.filter(d => d.selected);
    if (selectedDishes.length === 0) return;

    setIsGenerating(true);

    // Initialize placeholders
    const newPlaceholders: GeneratedImage[] = selectedDishes.map(d => ({
      id: d.id,
      dishName: d.name,
      imageUrl: '',
      status: 'loading',
      history: []
    }));
    
    // Check if image already exists, if so, we might want to regenerate. 
    // For simplicity, we filter out existing ones from the UI list if they are being regenerated, 
    // or we can update them. Let's replace.
    setGeneratedImages(prev => {
      const existingIds = new Set(selectedDishes.map(d => d.id));
      const kept = prev.filter(img => !existingIds.has(img.id));
      return [...newPlaceholders, ...kept];
    });

    // Process concurrently (with a limit if needed, but for now simple Promise.all)
    // Note: In production, queue this. Gemini quota might get hit.
    // We'll do one by one to be safe and show progress.
    
    for (const dish of selectedDishes) {
      try {
        const url = await generateFoodImage(dish, config);
        setGeneratedImages(prev => prev.map(img => 
          img.id === dish.id 
            ? { ...img, imageUrl: url, status: 'success', history: [url] } 
            : img
        ));
      } catch (e) {
        console.error(`Failed to generate ${dish.name}`, e);
        setGeneratedImages(prev => prev.map(img => 
          img.id === dish.id 
            ? { ...img, status: 'error', error: 'Failed to generate' } 
            : img
        ));
      }
    }

    setIsGenerating(false);
  };

  const handleUpdateImage = (id: string, newUrl: string) => {
    setGeneratedImages(prev => prev.map(img => 
      img.id === id 
        ? { ...img, imageUrl: newUrl, history: [...img.history, newUrl] } 
        : img
    ));
  };

  return (
    <ApiKeyGuard>
      <div className="min-h-screen bg-stone-950 text-stone-200 flex flex-col md:flex-row">
        
        {/* Sidebar Controls */}
        <div className="w-full md:w-96 border-r border-stone-800 bg-stone-900/50 p-6 flex flex-col h-auto md:h-screen overflow-y-auto sticky top-0">
          
          <header className="mb-8">
            <h1 className="text-2xl font-serif font-bold text-white tracking-tight">
              Virtual Food Photographer
            </h1>
            <p className="text-stone-500 text-sm mt-1">AI-Powered Culinary Visualization</p>
          </header>

          <div className="space-y-8 flex-grow">
            {/* Step 1: Input */}
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">1. Menu Input</h2>
              <textarea
                className="w-full bg-stone-950 border border-stone-800 rounded-lg p-3 text-sm text-stone-300 focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none resize-y min-h-[120px]"
                placeholder="Paste your menu here..."
                value={menuText}
                onChange={(e) => setMenuText(e.target.value)}
              />
              <Button 
                onClick={handleParseMenu} 
                isLoading={isParsing} 
                disabled={!menuText}
                className="w-full mt-3"
                variant="secondary"
              >
                Analyze Menu
              </Button>
            </section>

            {/* Step 2: Dish Selection */}
            {dishes.length > 0 && (
              <section className="animate-fadeIn">
                <div className="flex justify-between items-center mb-3">
                   <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500">2. Select Dishes</h2>
                   <button 
                     onClick={() => setDishes(d => d.map(x => ({...x, selected: true})))}
                     className="text-xs text-orange-500 hover:text-orange-400"
                   >
                     Select All
                   </button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                  {dishes.map(dish => (
                    <div 
                      key={dish.id} 
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        dish.selected 
                          ? 'bg-orange-900/20 border-orange-500/50' 
                          : 'bg-stone-950 border-stone-800 hover:border-stone-700'
                      }`}
                      onClick={() => handleToggleDish(dish.id)}
                    >
                      <div className="flex items-start gap-3">
                        <input 
                          type="checkbox" 
                          checked={dish.selected}
                          readOnly
                          className="mt-1 accent-orange-500"
                        />
                        <div>
                          <p className={`text-sm font-medium ${dish.selected ? 'text-orange-100' : 'text-stone-400'}`}>
                            {dish.name}
                          </p>
                          <p className="text-xs text-stone-600 line-clamp-1">{dish.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Step 3: Config */}
            {dishes.length > 0 && (
              <section className="animate-fadeIn pb-24 md:pb-0">
                <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">3. Art Direction</h2>
                
                <div className="space-y-4">
                  {/* Style */}
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">Aesthetic</label>
                    <div className="grid grid-cols-1 gap-2">
                      {Object.values(PhotoStyle).map((style) => (
                        <button
                          key={style}
                          onClick={() => setConfig(prev => ({ ...prev, style }))}
                          className={`px-3 py-2 text-sm rounded-md text-left transition-all ${
                            config.style === style
                              ? 'bg-stone-100 text-stone-900 font-medium'
                              : 'bg-stone-950 text-stone-500 hover:text-stone-300'
                          }`}
                        >
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Size */}
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5">Resolution</label>
                    <div className="flex gap-2">
                       {Object.values(ImageSize).map((size) => (
                        <button
                          key={size}
                          onClick={() => setConfig(prev => ({ ...prev, size }))}
                          className={`flex-1 px-2 py-1.5 text-xs rounded border transition-all ${
                            config.size === size
                              ? 'bg-orange-500/10 border-orange-500 text-orange-500'
                              : 'bg-stone-950 border-stone-800 text-stone-500 hover:border-stone-600'
                          }`}
                        >
                          {size}
                        </button>
                       ))}
                    </div>
                  </div>

                  <Button 
                    onClick={handleGenerate} 
                    isLoading={isGenerating} 
                    className="w-full py-3 text-lg shadow-lg shadow-orange-900/20"
                  >
                    Generate Photos
                  </Button>
                </div>
              </section>
            )}
          </div>
        </div>

        {/* Main Gallery Area */}
        <main className="flex-1 p-6 md:p-10 h-auto md:h-screen overflow-y-auto bg-stone-950">
          {generatedImages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-stone-600 border-2 border-dashed border-stone-900 rounded-3xl p-10">
              <svg className="w-16 h-16 mb-4 opacity-20" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/>
              </svg>
              <p className="text-lg">No photos generated yet</p>
              <p className="text-sm opacity-50">Upload a menu to get started</p>
            </div>
          ) : (
            <div>
               <div className="flex justify-between items-end mb-8">
                  <h2 className="text-3xl font-serif text-white">Gallery</h2>
                  <span className="text-stone-500 text-sm">{generatedImages.length} shots</span>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                 {generatedImages.map((img) => (
                   <div key={img.id} className="aspect-[4/5]">
                     <PhotoCard image={img} onUpdate={handleUpdateImage} />
                   </div>
                 ))}
               </div>
            </div>
          )}
        </main>

      </div>
    </ApiKeyGuard>
  );
}

export default App;