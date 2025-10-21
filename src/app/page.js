'use client';

import { useState } from 'react';
import SearchableDropdown from './components/SearchableDropdown';
import owners from './owners.json';

export default function Home() {
  const [factSheet, setFactSheet] = useState(null);
  const [selectedOwner, setSelectedOwner] = useState(null);
  const [factCheckResult, setFactCheckResult] = useState(null);
  const [generatedContent, setGeneratedContent] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  // State to hold the original content from the webpage
  const [originalContent, setOriginalContent] = useState('');

  const handleFileChange = (e) => {
    setFactSheet(e.target.files[0]);
  };

  const handleFactCheck = async () => {
    if (!factSheet || !selectedOwner) {
      alert('Please upload a fact sheet and select a person.');
      return;
    }

    setIsLoading(true);
    setGeneratedContent(null);
    setOriginalContent(''); // Reset previous content

    const formData = new FormData();
    formData.append('file', factSheet);
    formData.append('url', selectedOwner.url);

    try {
      const response = await fetch('/api/fact-check', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      setFactCheckResult(data.comparison);
      // Save the original content for the next step
      setOriginalContent(data.originalContent);
    } catch (error) {
      console.error('Error during fact check:', error);
      alert('An error occurred during the fact-checking process.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateContent = async () => {
    if (!factSheet || !originalContent) {
      alert('Please perform a fact-check first to load the original content.');
      return;
    }

    setIsLoading(true);
    setFactCheckResult(null);

    const formData = new FormData();
    formData.append('file', factSheet);
    // Append the original content to the form data
    formData.append('originalContent', originalContent);

    try {
      const response = await fetch('/api/generate-content', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      setGeneratedContent(data.newContent);
    } catch (error) {
      console.error('Error generating content:', error);
      alert('An error occurred while generating new content.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-between p-24">
      <div className="z-10 w-full max-w-5xl items-center justify-between font-mono text-sm lg:flex flex-col">
        <h1 className="text-4xl font-bold mb-8">AI Fact-Checker</h1>
        <div className="w-full space-y-4">
          <div>
            <label className="block mb-2 text-sm font-medium text-gray-900">
              Upload Fact Sheet (.docx)
            </label>
            <input
              type="file"
              accept=".docx"
              onChange={handleFileChange}
              className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 focus:outline-none"
            />
          </div>
          <SearchableDropdown
            options={owners}
            onSelect={(owner) => setSelectedOwner(owner)}
          />
          <button
            onClick={handleFactCheck}
            disabled={isLoading || !factSheet || !selectedOwner}
            className="w-full bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded disabled:bg-gray-400"
          >
            {isLoading ? 'Checking...' : 'Fact Check'}
          </button>
        </div>

        {factCheckResult && (
          <div className="w-full mt-8 p-4 border rounded">
            <h2 className="text-2xl font-bold mb-4">Fact-Check Results</h2>
            {factCheckResult.map((item, index) => (
              <div
                key={index}
                className="border rounded-lg p-4 bg-gray-50 shadow-sm m-2"
              >
                <p className='text-red-700'>
                  <strong>Incorrect:</strong> {item.incorrect_statement}
                </p>
                <p className='text-green-600'>
                  <strong>Correct:</strong> {item.correct_statement}
                </p>
                <p className="text-gray-600">
                  <strong>Explanation:</strong> {item.explanation}
                </p>
              </div>
            ))}
            <button
              onClick={handleGenerateContent}
              disabled={isLoading}
              className="mt-4 w-full bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded disabled:bg-gray-400"
            >
              {isLoading ? 'Generating...' : 'Generate New Content'}
            </button>
          </div>
        )}


        {generatedContent && (
          <div className="w-full mt-8 p-4 border rounded">
            <h2 className="text-2xl font-bold mb-4">Generated Content</h2>
            <pre className="whitespace-pre-wrap bg-gray-100 p-4 rounded font-sans">
              {generatedContent}
            </pre>
          </div>
        )}
      </div>
    </main>
  );
}