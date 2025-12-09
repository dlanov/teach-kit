import React from 'react';

const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
  if (!content) return null;

  // Helper to parse formatting including bold and math
  const renderFormattedText = (text: string) => {
    // Regex explanation:
    // 1. Block math: \$\$([\s\S]*?)\$\$  (Matches content between $$...$$)
    // 2. Inline math: \$([^$]+?)\$      (Matches content between $...$)
    // 3. Bold: \*\*(.*?)\*\*            (Matches content between **...**)
    const parts = text.split(/(\$\$[\s\S]*?\$\$|\$[^$]+?\$|\*\*.*?\*\*)/g);
    
    return parts.map((part, i) => {
      // Block Math
      if (part.startsWith('$$') && part.endsWith('$$')) {
        const math = part.slice(2, -2);
        try {
          if ((window as any).katex) {
            const html = (window as any).katex.renderToString(math, { displayMode: true, throwOnError: false });
            return <div key={i} className="my-2" dangerouslySetInnerHTML={{ __html: html }} />;
          }
        } catch (e) { console.error(e); }
        return <div key={i} className="my-2 p-2 bg-gray-50 border-l-4 border-gray-300 font-mono text-sm overflow-x-auto">{math}</div>;
      }
      
      // Inline Math
      if (part.startsWith('$') && part.endsWith('$')) {
        const math = part.slice(1, -1);
        try {
          if ((window as any).katex) {
            const html = (window as any).katex.renderToString(math, { displayMode: false, throwOnError: false });
            return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
          }
        } catch (e) { console.error(e); }
        return <span key={i} className="font-mono bg-gray-100 px-1 rounded text-sm text-blue-800">{math}</span>;
      }

      // Bold
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-bold text-gray-900">{part.slice(2, -2)}</strong>;
      }
      
      // Regular text
      return <span key={i}>{part}</span>;
    });
  };

  // Split by newlines
  const lines = content.split('\n');

  return (
    <div className="space-y-4 text-gray-800 leading-relaxed">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        
        // Headers
        if (trimmed.startsWith('### ')) {
          return <h3 key={index} className="text-xl font-bold text-indigo-700 mt-6 mb-2">{trimmed.replace('### ', '')}</h3>;
        }
        if (trimmed.startsWith('## ')) {
            return <h2 key={index} className="text-2xl font-bold text-gray-900 mt-8 mb-4 border-b pb-2">{trimmed.replace('## ', '')}</h2>;
        }
        if (trimmed.startsWith('# ')) {
            return <h1 key={index} className="text-3xl font-extrabold text-gray-900 mb-6">{trimmed.replace('# ', '')}</h1>;
        }

        // List items (bullets)
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={index} className="flex items-start ml-4">
              <span className="mr-2 text-blue-500 mt-1">•</span>
              <span className="text-gray-700">{renderFormattedText(trimmed.substring(2))}</span>
            </div>
          );
        }
        
        // Numbered lists
        if (/^\d+\./.test(trimmed)) {
            const spaceIndex = trimmed.indexOf(' ');
            if (spaceIndex > -1) {
              const number = trimmed.substring(0, spaceIndex);
              const text = trimmed.substring(spaceIndex + 1);
              return (
                  <div key={index} className="flex items-start ml-4">
                      <span className="mr-2 text-gray-600 font-medium mt-0.5">{number}</span>
                      <span className="text-gray-700">{renderFormattedText(text)}</span>
                  </div>
              );
            }
        }

        // Empty lines
        if (trimmed === '') return <div key={index} className="h-2"></div>;

        // Regular paragraphs (with math/bold parsing)
        return (
          <p key={index} className="text-gray-700">
            {renderFormattedText(trimmed)}
          </p>
        );
      })}
    </div>
  );
};

export default MarkdownRenderer;