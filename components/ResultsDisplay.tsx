import React, { useState } from 'react';
import { GeneratedContent, ContentType } from '../types';
import { CONTENT_TYPE_LABELS, CONTENT_TYPE_ICONS } from '../constants';
import MarkdownRenderer from './MarkdownRenderer';
import { refineMaterials } from '../services/geminiService';

interface ResultsDisplayProps {
  content: GeneratedContent;
  onUpdate: (updatedContent: GeneratedContent) => void;
}

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ content, onUpdate }) => {
  // Determine available tabs based on generated content
  const availableTabs = Object.values(ContentType).filter(type => content[type]);
  const [activeTab, setActiveTab] = useState<ContentType>(availableTabs[0] || ContentType.LESSON_PLAN);
  const [isRefining, setIsRefining] = useState(false);
  const [refineText, setRefineText] = useState('');

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    // Check if jsPDF is loaded
    const jspdf = (window as any).jspdf;
    if (!jspdf) {
      alert('PDF generation library not loaded. Please try again in a moment or use the Print button.');
      return;
    }

    const { jsPDF } = jspdf;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const maxLineWidth = pageWidth - margin * 2;

    let cursorY = 20;

    // Header
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text(content.inputs.topic, margin, cursorY);
    cursorY += 10;
    
    doc.setFontSize(11);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(100);
    doc.text(`Grade: ${content.inputs.gradeLevel} | Subject: ${content.inputs.subject}`, margin, cursorY);
    cursorY += 6;
    doc.text(`Duration: ${content.inputs.duration}`, margin, cursorY);
    cursorY += 15;
    doc.setTextColor(0);

    // Iterate through sections
    availableTabs.forEach((tab) => {
      // Check for page break before section title
      if (cursorY > pageHeight - 40) {
        doc.addPage();
        cursorY = 20;
      }

      // Section Title
      doc.setFontSize(14);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(0, 50, 150); // Dark blue
      doc.text(CONTENT_TYPE_LABELS[tab].toUpperCase(), margin, cursorY);
      cursorY += 10;
      doc.setFont(undefined, 'normal');
      doc.setTextColor(0);
      doc.setFontSize(10);

      // If Visuals section, handle images
      if (tab === ContentType.VISUALS && content.generatedImages && content.generatedImages.length > 0) {
        content.generatedImages.forEach((imgBase64, idx) => {
          // Calculate image dimensions to fit width while maintaining aspect ratio
          // Assuming 16:9 for generated images
          const imgAspect = 16 / 9;
          const imgWidth = Math.min(maxLineWidth, 140); // Max 140mm width
          const imgHeight = imgWidth / imgAspect;

          // Check for page break
          if (cursorY + imgHeight + 10 > pageHeight - 20) {
            doc.addPage();
            cursorY = 20;
          }

          if (imgBase64) {
            try {
              // Try adding as JPEG first (Gemini default)
              doc.addImage(
                `data:image/jpeg;base64,${imgBase64}`,
                'JPEG',
                margin + (maxLineWidth - imgWidth) / 2, // Center
                cursorY,
                imgWidth,
                imgHeight
              );
            } catch (e) {
              try {
                // Fallback to PNG
                doc.addImage(
                    `data:image/png;base64,${imgBase64}`,
                    'PNG',
                    margin + (maxLineWidth - imgWidth) / 2, // Center
                    cursorY,
                    imgWidth,
                    imgHeight
                  );
              } catch (e2) {
                console.error('Failed to add image to PDF');
                // Draw placeholder
                doc.setDrawColor(200);
                doc.setFillColor(250);
                doc.rect(margin, cursorY, imgWidth, imgHeight, 'FD');
                doc.text('Image not available', margin + 5, cursorY + 10);
              }
            }
            cursorY += imgHeight + 5;
            doc.setFontSize(9);
            doc.setTextColor(100);
            doc.text(`Figure ${idx + 1}: Generated Visual Aid`, margin + (maxLineWidth - imgWidth) / 2, cursorY);
            doc.setTextColor(0);
            doc.setFontSize(10);
            cursorY += 10;
          }
        });
        cursorY += 5;
      }

      // Process Text Content
      const body = content[tab] || '';
      // Clean up markdown markers for plain text PDF
      const cleanBody = body
        .replace(/\*\*/g, '') // remove bold markers
        .replace(/## /g, '') // remove header markers
        .replace(/### /g, '')
        .replace(/&nbsp;/g, ' ');

      const lines = doc.splitTextToSize(cleanBody, maxLineWidth);
      
      lines.forEach((line: string) => {
        if (cursorY > pageHeight - 20) {
          doc.addPage();
          cursorY = 20;
        }
        doc.text(line, margin, cursorY);
        cursorY += 6;
      });

      cursorY += 15; // Space between sections
    });
    
    doc.save(`${content.inputs.topic.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_materials.pdf`);
  };

  const handleDownloadWord = () => {
    const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>${content.inputs.topic}</title></head><body>`;
    
    // Simple conversion of markdown-like text to basic HTML for Word
    const body = availableTabs.map(tab => {
        let sectionContent = content[tab] || '';
        
        // Convert Markdown to basic HTML
        sectionContent = sectionContent
            .replace(/\n/g, '<br/>')
            .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
            .replace(/### (.*?)(<br\/>|$)/g, '<h3>$1</h3>')
            .replace(/## (.*?)(<br\/>|$)/g, '<h2>$1</h2>')
            .replace(/# (.*?)(<br\/>|$)/g, '<h1>$1</h1>')
            .replace(/- (.*?)(<br\/>|$)/g, '<li>$1</li>'); // Lists

        let imagesHtml = '';
        // If this is the Visuals section, include the images
        if (tab === ContentType.VISUALS && content.generatedImages && content.generatedImages.length > 0) {
          imagesHtml = content.generatedImages.map((img, idx) => {
            if (img) {
                // Use JPEG data URI
                return `<div style="text-align:center; margin: 20px 0;"><img src="data:image/jpeg;base64,${img}" width="500" style="max-width:100%; height:auto;" /><br/><i>Figure ${idx + 1}</i></div><br/>`;
            } else {
                return `<div style="width:500px; height:200px; background:#f5f5f5; border:1px solid #ddd; margin: 20px auto; display:flex; align-items:center; justify-content:center; color:#888;">[Image generation failed]</div><br/>`;
            }
          }).join('');
        }

        return `<h1>${CONTENT_TYPE_LABELS[tab]}</h1>${imagesHtml}${sectionContent}<br/><br/><hr/><br/>`;
    }).join('');

    const footer = "</body></html>";
    const sourceHTML = header + body + footer;
    
    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = `${content.inputs.topic.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_materials.doc`;
    fileDownload.click();
    document.body.removeChild(fileDownload);
  };

  const handleCopy = () => {
    const textToCopy = availableTabs.map(tab => 
      `=== ${CONTENT_TYPE_LABELS[tab]} ===\n\n${content[tab]}`
    ).join('\n\n');
    
    navigator.clipboard.writeText(textToCopy);
    alert('All materials copied to clipboard!');
  };

  const handleRefine = async (preset?: string) => {
    const text = preset || refineText;
    if (!text) return;

    setIsRefining(true);
    try {
      const updatedParts = await refineMaterials(content, text);
      onUpdate({
        ...content,
        ...updatedParts,
        timestamp: Date.now()
      });
      if (!preset) setRefineText('');
    } catch (e) {
      alert('Failed to refine materials. Please try again.');
    } finally {
      setIsRefining(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden mt-8 print:shadow-none print:border-none">
      
      {/* Header / Actions - Hidden on print */}
      <div className="p-6 border-b bg-gray-50 flex flex-col xl:flex-row justify-between items-center gap-4 no-print">
        <div className="text-center xl:text-left">
            <h2 className="text-xl font-bold text-gray-800">Generated Materials</h2>
            <p className="text-sm text-gray-500">Ready for class • {new Date(content.timestamp).toLocaleDateString()}</p>
        </div>
        <div className="export-buttons flex flex-wrap gap-2 justify-center">
          <button onClick={handlePrint} className="px-3 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-sm flex items-center gap-2">
            🖨️ Print
          </button>
          
          <button onClick={handleDownloadPDF} className="px-3 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 flex items-center gap-2">
            📄 Download as PDF
          </button>

          <button onClick={handleDownloadWord} className="px-3 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 flex items-center gap-2">
            📝 Download as Word Doc
          </button>

          <button onClick={handleCopy} className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
            📋 Copy
          </button>
        </div>
      </div>

      {/* Tabs - Hidden on print */}
      <div className="flex border-b overflow-x-auto no-print bg-white">
        {availableTabs.map(type => (
          <button
            key={type}
            onClick={() => setActiveTab(type)}
            className={`flex items-center gap-2 px-6 py-4 font-medium text-sm whitespace-nowrap transition-colors border-b-2 ${
              activeTab === type 
                ? 'text-blue-600 border-blue-600 bg-blue-50/30' 
                : 'text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <span>{CONTENT_TYPE_ICONS[type]}</span>
            {CONTENT_TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="p-6 md:p-10 min-h-[400px]">
        {/* Screen View: Single Tab */}
        <div className="no-print animate-fadeIn">
          {activeTab === ContentType.VISUALS && content.generatedImages && content.generatedImages.length > 0 && (
            <div className="mb-10">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <span>🎨</span> Generated Visual Aids
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {content.generatedImages.map((imgBase64, idx) => (
                  <div key={idx} className="group relative rounded-xl overflow-hidden shadow-md border border-gray-200 bg-gray-50 aspect-video">
                    {imgBase64 ? (
                        <>
                            <img 
                            src={`data:image/png;base64,${imgBase64}`} 
                            alt={`Visual Aid ${idx + 1}`}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                                <span className="text-white text-sm font-medium">Visual Aid {idx + 1}</span>
                            </div>
                        </>
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 text-gray-400 p-4 text-center">
                            <span className="text-2xl mb-2">⚠️</span>
                            <span className="text-sm font-medium">Image generation failed</span>
                            <span className="text-xs">Try regenerating</span>
                        </div>
                    )}
                  </div>
                ))}
              </div>
              <hr className="my-8 border-gray-100"/>
            </div>
          )}
          
          {content[activeTab] && <MarkdownRenderer content={content[activeTab]!} />}
        </div>

        {/* Print View: All Content */}
        <div id="output-content" className="print-only space-y-12">
            <h1 className="text-4xl font-bold mb-4">{content.inputs.topic}</h1>
            <div className="text-sm text-gray-600 mb-8 border-b pb-4">
                Grade: {content.inputs.gradeLevel} | Subject: {content.inputs.subject} | Duration: {content.inputs.duration}
            </div>

            {availableTabs.map(type => (
                <div key={type} className="break-inside-avoid lesson-section">
                    <h2 className="text-2xl font-bold uppercase tracking-wider text-gray-600 border-b-2 border-gray-200 mb-6 pb-2">
                        {CONTENT_TYPE_LABELS[type]}
                    </h2>
                    
                    {/* Print images if in visuals section */}
                    {type === ContentType.VISUALS && content.generatedImages && (
                       <div className="grid grid-cols-2 gap-4 mb-6">
                          {content.generatedImages.map((img, idx) => (
                            <div key={idx} className="border p-2 break-inside-avoid">
                               {img ? (
                                   <img src={`data:image/png;base64,${img}`} className="w-full h-auto" alt={`Visual ${idx+1}`} />
                               ) : (
                                   <div className="w-full h-48 bg-gray-100 flex items-center justify-center text-gray-400 border border-dashed border-gray-300">
                                      Image generation failed
                                   </div>
                               )}
                               <p className="text-center text-xs mt-1 text-gray-500">Figure {idx+1}</p>
                            </div>
                          ))}
                       </div>
                    )}

                    <MarkdownRenderer content={content[type]!} />
                    <div className="h-8"></div>
                    <div className="page-break" style={{pageBreakAfter: 'always'}}></div>
                </div>
            ))}
        </div>
      </div>

      {/* Refinement Toolbar - Hidden on Print */}
      <div className="bg-gray-50 p-6 border-t no-print">
        <h3 className="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide flex items-center gap-2">
            ✨ Refine Materials
        </h3>
        <div className="flex flex-col md:flex-row gap-4">
            <div className="flex flex-wrap gap-2">
                <button 
                    disabled={isRefining}
                    onClick={() => handleRefine("Make the language simpler and concepts easier to understand for struggling students.")}
                    className="px-3 py-2 text-xs font-medium bg-white border border-gray-300 rounded shadow-sm hover:bg-gray-100 disabled:opacity-50 transition-all"
                >
                    📉 Make Easier
                </button>
                <button 
                    disabled={isRefining}
                    onClick={() => handleRefine("Increase the complexity and add advanced critical thinking questions for advanced learners.")}
                    className="px-3 py-2 text-xs font-medium bg-white border border-gray-300 rounded shadow-sm hover:bg-gray-100 disabled:opacity-50 transition-all"
                >
                    📈 Make More Challenging
                </button>
                {activeTab === ContentType.LESSON_PLAN && (
                    <button 
                        disabled={isRefining}
                        onClick={() => handleRefine("Add more concrete examples to the Guided Practice and Independent Practice sections.")}
                        className="px-3 py-2 text-xs font-medium bg-white border border-gray-300 rounded shadow-sm hover:bg-gray-100 disabled:opacity-50 transition-all"
                    >
                        ➕ Add More Examples
                    </button>
                )}
            </div>
            <div className="flex-1 flex gap-2">
                <input 
                    type="text" 
                    value={refineText}
                    onChange={(e) => setRefineText(e.target.value)}
                    placeholder="Refine your request... (e.g., 'Focus more on group activities')"
                    className="flex-1 px-4 py-2 text-sm border border-gray-300 rounded shadow-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    onKeyDown={(e) => e.key === 'Enter' && handleRefine()}
                />
                <button 
                    disabled={isRefining || !refineText.trim()}
                    onClick={() => handleRefine()}
                    className="px-4 py-2 text-sm font-bold text-white bg-indigo-600 rounded shadow hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    {isRefining ? 'Updating...' : 'Update Materials'}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ResultsDisplay;