import React, { useState, useEffect, useRef } from 'react';
import { getPDFPageCount, mergePDFs, formatFileSize } from './utils/pdfMerger';

interface FileWithMeta {
  id: string;
  file: File;
  pageCount: number;
  sizeStr: string;
}

// Extend Window interface for modern File System Access APIs
declare global {
  interface Window {
    showOpenFilePicker?: (options?: any) => Promise<FileSystemFileHandle[]>;
    showSaveFilePicker?: (options?: any) => Promise<FileSystemFileHandle>;
  }
}

export default function App() {
  const [files, setFiles] = useState<FileWithMeta[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [mergeStatus, setMergeStatus] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Monitor PWA Installation availability
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent standard browser promotion
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
      // Update UI to notify user app can be installed
      setShowInstallBtn(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  // Process selected file list and load page counts
  const handleAddFiles = async (fileList: FileList | File[]) => {
    setErrorMessage('');
    setSuccessMessage('');
    const newFilesWithMeta: FileWithMeta[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setErrorMessage('Only PDF files are supported.');
        continue;
      }

      // Check if file is already added
      const exists = files.some(f => f.file.name === file.name && f.file.size === file.size);
      if (exists) {
        continue;
      }

      const id = `${file.name}-${file.size}-${Date.now()}-${i}`;
      // Load page count asynchronously
      const pageCount = await getPDFPageCount(file);

      newFilesWithMeta.push({
        id,
        file,
        pageCount,
        sizeStr: formatFileSize(file.size),
      });
    }

    if (newFilesWithMeta.length > 0) {
      setFiles(prev => [...prev, ...newFilesWithMeta]);
    }
  };

  // Select files using Modern File System Access API or standard fallback
  const triggerFilePicker = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (window.showOpenFilePicker) {
      try {
        const fileHandles = await window.showOpenFilePicker({
          multiple: true,
          types: [{
            description: 'PDF Documents',
            accept: { 'application/pdf': ['.pdf'] }
          }]
        });

        const selectedFiles: File[] = [];
        for (const handle of fileHandles) {
          const file = await handle.getFile();
          selectedFiles.push(file);
        }
        await handleAddFiles(selectedFiles);
      } catch (err: any) {
        // User aborted the file picker
        if (err.name !== 'AbortError') {
          console.error('Error opening file picker:', err);
          setErrorMessage('Failed to open file picker.');
        }
      }
    } else {
      // Fallback to classic hidden file input
      fileInputRef.current?.click();
    }
  };

  // Native input change handler
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleAddFiles(e.target.files);
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      await handleAddFiles(e.dataTransfer.files);
    }
  };

  // Move a file up in prioritization
  const moveUp = (index: number) => {
    if (index === 0) return;
    setFiles(prev => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index - 1];
      updated[index - 1] = temp;
      return updated;
    });
  };

  // Move a file down in prioritization
  const moveDown = (index: number) => {
    if (index === files.length - 1) return;
    setFiles(prev => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index + 1];
      updated[index + 1] = temp;
      return updated;
    });
  };

  // Remove a single file from the list
  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  // Clear all files
  const clearAll = () => {
    setFiles([]);
    setErrorMessage('');
    setSuccessMessage('');
  };

  // Execute PDF Merging and prompt save
  const handleMergeAndSave = async () => {
    if (files.length < 2) {
      setErrorMessage('Please add at least 2 PDF files to merge.');
      return;
    }

    setIsMerging(true);
    setErrorMessage('');
    setSuccessMessage('');
    setMergeStatus('Initializing PDF compilation...');

    try {
      // Step 1: Merging process
      setMergeStatus('Reading document buffers...');
      const sortedFiles = files.map(f => f.file);
      
      setMergeStatus('Stitching PDF structures together...');
      const mergedBytes = await mergePDFs(sortedFiles);

      setMergeStatus('Prompting target folder location...');

      // Step 2: Saving process via modern Save File Picker
      if (window.showSaveFilePicker) {
        const handle = await window.showSaveFilePicker({
          suggestedName: 'merged.pdf',
          types: [{
            description: 'PDF Document',
            accept: { 'application/pdf': ['.pdf'] }
          }]
        });

        setMergeStatus('Writing merged PDF to local storage...');
        const writable = await handle.createWritable();
        await writable.write(mergedBytes as any);
        await writable.close();
        
        setSuccessMessage('PDFs merged and saved successfully!');
      } else {
        // Fallback save using blob download in case API is not supported
        setMergeStatus('Compiling download payload...');
        const blob = new Blob([mergedBytes as any], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = 'merged.pdf';
        document.body.appendChild(a);
        a.click();
        
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        setSuccessMessage('PDFs merged successfully (saved to downloads folder).');
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        // User cancelled the save prompt
        setErrorMessage('Save action cancelled.');
      } else {
        console.error(err);
        setErrorMessage(err.message || 'An error occurred while merging your PDF files.');
      }
    } finally {
      setIsMerging(false);
      setMergeStatus('');
    }
  };

  // Trigger PWA desktop installation
  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to install prompt: ${outcome}`);
    setDeferredPrompt(null);
    setShowInstallBtn(false);
  };

  return (
    <>
      <header>
        <svg className="logo-icon" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="logo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#a855f7" />
              <stop offset="100%" stop-color="#6366f1" />
            </linearGradient>
          </defs>
          <rect x="150" y="120" width="220" height="280" rx="16" fill="url(#logo-grad)" />
          <rect x="110" y="100" width="220" height="280" rx="16" fill="#ffffff" opacity="0.25" transform="rotate(-6 220 240)" />
          <circle cx="260" cy="260" r="40" fill="#ffffff" />
          <path d="M 260 245 L 260 275 M 245 260 L 275 260" stroke="url(#logo-grad)" stroke-width="6" stroke-linecap="round" />
        </svg>
        <h1>PDF Synergy</h1>
        <p className="subtitle">Merge multiple PDF documents privately and offline</p>
      </header>

      <main>
        {/* Drag and Drop Zone */}
        <div 
          className={`dropzone ${isDragging ? 'active' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerFilePicker}
        >
          <svg className="dropzone-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <span className="dropzone-text">Drag & drop PDFs here or click to browse</span>
          <span className="dropzone-subtext">You can select multiple files from different directories</span>
          <input 
            type="file"
            ref={fileInputRef}
            className="file-input"
            multiple
            accept=".pdf"
            onChange={handleInputChange}
          />
        </div>

        {/* Error State */}
        {errorMessage && (
          <div style={{ color: 'var(--color-danger)', fontSize: '0.95rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
            ⚠️ {errorMessage}
          </div>
        )}

        {/* Success State */}
        {successMessage && (
          <div className="success-message">
            ✅ {successMessage}
          </div>
        )}

        {/* File Queue Section */}
        {files.length > 0 && (
          <div className="file-list-container">
            <div className="list-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>Documents for Merging</span>
                <span className="list-count">{files.length}</span>
              </div>
              <button className="clear-btn" onClick={clearAll}>
                <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Clear all
              </button>
            </div>

            <div className="file-list">
              {files.map((item, index) => (
                <div className="file-item" key={item.id}>
                  {/* PDF File Indicator Icon */}
                  <svg className="file-pdf-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  
                  {/* File Metadata details */}
                  <div className="file-details">
                    <div className="file-name" title={item.file.name}>{item.file.name}</div>
                    <div className="file-meta">
                      <span>{item.sizeStr}</span>
                      <span>•</span>
                      <span>
                        {item.pageCount > 0 ? `${item.pageCount} page${item.pageCount > 1 ? 's' : ''}` : 'Reading pages...'}
                      </span>
                    </div>
                  </div>

                  {/* Move & Delete controls */}
                  <div className="file-actions">
                    <button 
                      className="action-btn"
                      title="Move Up"
                      onClick={() => moveUp(index)}
                      disabled={index === 0}
                    >
                      ▲
                    </button>
                    <button 
                      className="action-btn"
                      title="Move Down"
                      onClick={() => moveDown(index)}
                      disabled={index === files.length - 1}
                    >
                      ▼
                    </button>
                    <button 
                      className="action-btn delete-btn"
                      title="Remove"
                      onClick={() => removeFile(item.id)}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Controls & Merge Trigger */}
        <div className="controls-container">
          <div className="action-row">
            <button 
              className="btn-primary"
              disabled={files.length < 2 || isMerging}
              onClick={handleMergeAndSave}
            >
              {isMerging ? (
                <>
                  <svg className="status-icon" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="30 30" fill="none" opacity="0.25" />
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="30 30" fill="none" />
                  </svg>
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                  </svg>
                  <span>Merge & Save PDFs</span>
                </>
              )}
            </button>
            {files.length > 0 && (
              <button 
                className="btn-secondary" 
                onClick={triggerFilePicker}
                disabled={isMerging}
              >
                Add More
              </button>
            )}
          </div>

          {/* Merge Progress indicators */}
          {isMerging && (
            <div>
              <div className="status-message">{mergeStatus}</div>
              <div className="progress-container">
                <div className="progress-bar loading"></div>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer>
        {showInstallBtn && (
          <div className="pwa-badge-container">
            <button className="btn-install" onClick={handleInstallClick}>
              <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Install to Desktop / Chromebook
            </button>
          </div>
        )}
        <div className="copyright">PDF Synergy • Purely Client-Side • Fully Secure</div>
      </footer>
    </>
  );
}
