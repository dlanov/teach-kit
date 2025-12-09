import React, { useState, useEffect } from 'react';
import InputForm from './components/InputForm';
import ResultsDisplay from './components/ResultsDisplay';
import HistorySidebar from './components/HistorySidebar';
import { FormState, GeneratedContent } from './types';
import { generateMaterials } from './services/geminiService';

const LOADING_MESSAGES = [
  "Creating lesson plan outline...",
  "Creating practice questions...",
  "Developing study guide...",
  "Designing discussion topics...",
  "Drafting visual diagrams...",
  "Generating educational illustrations...",
  "Formatting your teaching kit..."
];

// Safe ID generator that works in all contexts
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

const App: React.FC = () => {
  const [currentContent, setCurrentContent] = useState<GeneratedContent | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [history, setHistory] = useState<GeneratedContent[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('teachkit_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const validHistory = Array.isArray(parsed) 
          ? parsed.filter((item: any) => item && item.inputs && item.timestamp) 
          : [];
        setHistory(validHistory);
      } catch (e) {
        console.error("Failed to parse history");
        // If history is corrupt, clear it to prevent future crashes
        localStorage.removeItem('teachkit_history');
      }
    }
  }, []);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('teachkit_history', JSON.stringify(history));
    } catch (e: any) {
      // Handle QuotaExceededError
      if (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014) {
        console.warn("Local storage quota exceeded. Saving history without images.");
        try {
          // Create a "lite" version of history without the heavy base64 images
          const liteHistory = history.map(item => ({
            ...item,
            generatedImages: [] // Strip images to save space
          }));
          localStorage.setItem('teachkit_history', JSON.stringify(liteHistory));
        } catch (retryError) {
          console.error("Failed to save history even without images:", retryError);
        }
      } else {
        console.error("Failed to save history:", e);
      }
    }
  }, [history]);

  // Cycle loading messages
  useEffect(() => {
    let interval: number;
    if (isGenerating) {
      interval = window.setInterval(() => {
        setLoadingMessageIndex(prev => (prev + 1) % LOADING_MESSAGES.length);
      }, 4000); // Slower cycle to allow reading
    } else {
      setLoadingMessageIndex(0);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  const handleGenerate = async (formData: FormState) => {
    setIsGenerating(true);
    setError(null);
    try {
      // Small delay to ensure UI updates before heavy processing if synchronous
      await new Promise(resolve => setTimeout(resolve, 100));

      const generatedParts = await generateMaterials(formData);
      
      const newContent: GeneratedContent = {
        id: generateId(),
        timestamp: Date.now(),
        inputs: formData,
        ...generatedParts
      };

      setCurrentContent(newContent);
      setHistory(prev => [newContent, ...prev].slice(0, 5)); // Keep last 5
      
      // Scroll to results
      setTimeout(() => {
        window.scrollTo({ top: 500, behavior: 'smooth' });
      }, 100);

    } catch (err: any) {
      setError(err.message || "We couldn't generate materials. Please check your API key or try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleHistorySelect = (item: GeneratedContent) => {
    setCurrentContent(item);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-gray-900 pb-20 font-sans">
      
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-30 shadow-sm no-print">
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white text-2xl shadow-blue-200 shadow-lg">
              🎓
            </div>
            <div>
              <h1 className="font-bold text-xl tracking-tight text-slate-800">TeachKit</h1>
              <p className="text-xs text-slate-500 hidden sm:block">Generate Complete Teaching Materials in Seconds</p>
            </div>
          </div>
          <button 
            onClick={() => setIsHistoryOpen(true)}
            className="text-sm font-medium text-gray-600 hover:text-blue-600 flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <span>📜</span> Recent <span className="hidden sm:inline">Materials</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 md:px-8 py-8 md:py-12">
        
        {/* Intro - Only show if no content yet or if specifically wanting to create new */}
        {!currentContent && (
          <div className="text-center mb-10 max-w-2xl mx-auto animate-fadeIn">
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">
              Your AI Teaching Assistant
            </h1>
            <p className="text-lg text-slate-600 leading-relaxed">
              Create comprehensive lesson plans, quizzes, and study guides tailored to your specific grade level and subject needs in seconds.
            </p>
          </div>
        )}

        <div className="relative">
          {isGenerating && (
            <div className="absolute inset-0 bg-white/50 z-10 rounded-xl flex items-center justify-center backdrop-blur-sm">
               <div className="bg-white p-8 rounded-2xl shadow-2xl border border-blue-100 flex flex-col items-center max-w-sm text-center">
                  <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                  <h3 className="text-lg font-bold text-gray-800 mb-2">Generating Materials...</h3>
                  <p className="text-gray-500 text-sm animate-pulse transition-all duration-300">
                    {LOADING_MESSAGES[loadingMessageIndex]}
                  </p>
                  <p className="text-xs text-gray-400 mt-4">Creating content and diagrams...</p>
               </div>
            </div>
          )}

          <InputForm 
            onSubmit={handleGenerate} 
            isGenerating={isGenerating} 
            initialState={currentContent?.inputs}
          />
        </div>

        {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-3 animate-fadeIn">
                <span className="text-xl">⚠️</span>
                {error}
            </div>
        )}

        {currentContent && !isGenerating && (
          <div className="animate-slideUp">
             <ResultsDisplay 
                content={currentContent} 
                onUpdate={(updated) => {
                    setCurrentContent(updated);
                    setHistory(prev => prev.map(h => h.id === updated.id ? updated : h));
                }}
             />
          </div>
        )}
      </main>

      <HistorySidebar 
        history={history}
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelect={handleHistorySelect}
        onClear={() => {
            if(window.confirm("Clear all history?")) {
              setHistory([]);
              localStorage.removeItem('teachkit_history');
            }
        }}
      />

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out;
        }
        .animate-slideUp {
          animation: slideUp 0.6s ease-out;
        }
      `}</style>
    </div>
  );
};

export default App;