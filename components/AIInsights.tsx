import React from 'react';
import { SparklesIcon } from './icons';

interface AIInsightsProps {
    insights: string;
    isLoading: boolean;
    error: string | null;
    onClose: () => void;
}

const AIInsights: React.FC<AIInsightsProps> = ({ insights, isLoading, error, onClose }) => {
    
    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center h-48">
                    <svg className="animate-spin h-8 w-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="mt-4 text-gray-600">Analyzing data, please wait...</p>
                </div>
            );
        }

        if (error) {
            return (
                <div className="p-4 bg-red-50 border-l-4 border-red-400 text-red-700">
                    <p className="font-bold">Analysis Failed</p>
                    <p>{error}</p>
                </div>
            );
        }

        if (insights) {
            let html = '';
            let inList = false;

            const lines = insights.split('\n');

            lines.forEach(line => {
                // Process markdown within the line first
                let processedLine = line
                    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                    .replace(/\*(.*?)\*/g, '<em>$1</em>');

                // Handle list items
                if (processedLine.trim().startsWith('- ')) {
                    if (!inList) {
                        html += '<ul class="list-disc pl-5 space-y-1">';
                        inList = true;
                    }
                    html += `<li>${processedLine.substring(processedLine.indexOf('- ') + 2)}</li>`;
                } else {
                    if (inList) {
                        html += '</ul>';
                        inList = false;
                    }
                    // Handle paragraphs and line breaks
                    if (processedLine.trim().length > 0) {
                        html += `<p>${processedLine}</p>`;
                    } else if (html.length > 0) { // Avoid adding <br> at the beginning
                        html += '<br />';
                    }
                }
            });

            // Close any list that's still open at the end
            if (inList) {
                html += '</ul>';
            }
            
            return <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: html }} />;
        }

        return null;
    };

    return (
        <div className="mt-6 bg-white p-6 rounded-lg shadow-md border border-blue-200">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-gray-700 flex items-center">
                    <SparklesIcon className="h-6 w-6 text-blue-500 mr-2"/>
                    AI-Powered Analysis
                </h3>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            <div className="text-gray-600 space-y-2">
                {renderContent()}
            </div>
        </div>
    );
};

export default AIInsights;