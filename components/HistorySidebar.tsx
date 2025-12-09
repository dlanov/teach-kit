import React from 'react';
import { GeneratedContent } from '../types';

interface HistorySidebarProps {
  history: GeneratedContent[];
  onSelect: (item: GeneratedContent) => void;
  onClear: () => void;
  isOpen: boolean;
  onClose: () => void;
}

const HistorySidebar: React.FC<HistorySidebarProps> = ({ history, onSelect, onClear, isOpen, onClose }) => {
  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={onClose}
        ></div>
      )}

      <div className={`fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-800">Recent Materials</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl">&times;</button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4">
            {history.length === 0 ? (
              <p className="text-gray-400 text-center py-10">No recent generations.</p>
            ) : (
              history.map(item => (
                <div 
                  key={item.id} 
                  onClick={() => { onSelect(item); onClose(); }}
                  className="p-4 rounded-lg border border-gray-200 hover:border-blue-500 hover:shadow-md cursor-pointer transition-all group"
                >
                  <h3 className="font-semibold text-gray-800 group-hover:text-blue-600 mb-1 line-clamp-2">
                    {item.inputs.topic}
                  </h3>
                  <div className="text-xs text-gray-500 flex justify-between">
                    <span>{item.inputs.gradeLevel}</span>
                    <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {history.length > 0 && (
            <button 
              onClick={onClear}
              className="mt-4 w-full py-2 text-sm text-red-600 border border-red-200 rounded hover:bg-red-50"
            >
              Clear History
            </button>
          )}
        </div>
      </div>
    </>
  );
};

export default HistorySidebar;
