
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { PaperPlaneIcon, PaperclipIcon, XIcon, DatabaseIcon, ChevronDownIcon, StopIcon, InfoIcon } from './Icons';

interface DataSource {
  ui_text: string;
  value: string;
  description: string;
}

interface ChatInputProps {
  onSendMessage: (message: string, attachment: File | null) => void;
  onStop?: () => void;
  isLoading: boolean;
  dataSources: DataSource[];
  dataSource: string;
  onDataSourceChange: (value: string) => void;
}

const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  onStop,
  isLoading,
  dataSources,
  dataSource,
  onDataSourceChange,
}) => {
  const [inputValue, setInputValue] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFilePreview, setSelectedFilePreview] = useState<{ name: string; data: string } | null>(null);
  const [isSourceMenuOpen, setIsSourceMenuOpen] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sourceMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sourceMenuRef.current && !sourceMenuRef.current.contains(event.target as Node)) {
        setIsSourceMenuOpen(false);
      }
    };
    if (isSourceMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSourceMenuOpen]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [inputValue]);

  const selectedSourceText = useMemo(() => {
    const found = dataSources.find(ds => ds.value === dataSource);
    return found ? found.ui_text : dataSources[0].ui_text;
  }, [dataSource, dataSources]);

  const lastUpdateText = useMemo(() => {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const taiwanTime = new Date(utc + (3600000 * 8)); 
    
    let year = taiwanTime.getUTCFullYear();
    let month = taiwanTime.getUTCMonth();
    let date = taiwanTime.getUTCDate();
    const hour = taiwanTime.getUTCHours();
    
    if (hour < 2) {
        const prevDate = new Date(Date.UTC(year, month, date - 1));
        year = prevDate.getUTCFullYear();
        month = prevDate.getUTCMonth();
        date = prevDate.getUTCDate();
    }
    
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `Last Update: ${year}/${pad(month + 1)}/${pad(date)} AM 02:00 (UTC+8)`;
  }, []);

  const processFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        setSelectedFilePreview({
          name: file.name,
          data: loadEvent.target?.result as string,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            processFile(file);
          }
        }
      }
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const removeFile = () => {
    setSelectedFile(null);
    setSelectedFilePreview(null);
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((inputValue.trim() || selectedFile) && !isLoading) {
      onSendMessage(inputValue, selectedFile);
      setInputValue('');
      removeFile();
    }
  };

  return (
    <div className="px-4 pt-1 pb-4 pr-24 relative z-10">
      <div className="w-full max-w-6xl mx-auto">
        <form 
          onSubmit={handleSubmit} 
          className="flex flex-col w-full bg-white border border-slate-200 rounded-3xl p-1.5 shadow-lg focus-within:ring-2 focus-within:ring-teal-500/40 transition-all"
        >
            {selectedFilePreview && (
              <div className="bg-teal-50 p-2 m-1.5 rounded-2xl flex items-center justify-between text-base border border-teal-200 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center gap-3 truncate">
                    <img src={selectedFilePreview.data} alt="Preview" className="w-10 h-10 rounded-xl object-cover shadow-sm" />
                    <span className="text-teal-900 font-medium truncate text-sm">{selectedFilePreview.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={removeFile}
                    className="p-1.5 text-teal-600 hover:text-teal-800 hover:bg-teal-100 rounded-full transition-colors"
                    aria-label="Remove file"
                  >
                    <XIcon />
                  </button>
              </div>
            )}
            <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (!isLoading) {
                        handleSubmit(e);
                    }
                  }
                }}
                placeholder="Enter your question..."
                className="w-full bg-transparent text-slate-800 placeholder-slate-400 py-2.5 px-4 resize-none border-none focus:outline-none focus:ring-0 text-[0.95rem] leading-relaxed min-h-[46px] max-h-64 overflow-y-auto"
                autoComplete="off"
                rows={1}
            />
            <div className="flex items-center justify-between px-3 pb-0.5 pt-0 flex-wrap gap-y-1.5">
                <div className="flex items-center gap-2">
                    <div className="relative" ref={sourceMenuRef}>
                      <button
                        type="button"
                        onClick={() => !isLoading && setIsSourceMenuOpen(!isSourceMenuOpen)}
                        disabled={isLoading}
                        className="flex items-center gap-1.5 py-1.5 px-3 bg-white rounded-full border border-slate-200 hover:border-teal-300 hover:bg-slate-50 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/50 disabled:opacity-50 shadow-sm"
                      >
                        <DatabaseIcon />
                        <span className="text-slate-500 text-[10px] font-semibold tracking-wider">Source:</span>
                        <span className="text-slate-800 font-bold text-[10px]">{selectedSourceText}</span>
                        <div className={`transition-transform duration-200 ${isSourceMenuOpen ? 'rotate-180' : ''}`}>
                          <ChevronDownIcon isOpen={false} />
                        </div>
                      </button>

                      {isSourceMenuOpen && (
                        <div className="absolute bottom-full left-0 mb-3 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-1 animate-in fade-in slide-in-from-bottom-2 z-50 overflow-hidden">
                          <div className="p-2.5 border-b border-slate-100 mb-1">
                            <span className="text-[10px] tracking-wider text-slate-500 font-bold select-none capitalize">Select Data Source</span>
                          </div>
                          
                          {/* New optimized Tip section at the top of the menu - Teal Theme */}
                          <div className="mt-1 mb-2 mx-1.5 p-3 bg-teal-50/70 border border-teal-100/80 rounded-xl shadow-inner">
                            <div className="flex gap-2.5">
                              <div className="shrink-0 text-teal-600 mt-0.5">
                                <InfoIcon />
                              </div>
                              <p className="text-[10px] text-teal-900 font-medium leading-normal">
                                <strong>Guidance:</strong> Selecting <strong>'Overall'</strong> is recommended when you're unsure which source to pick. It allows the AI to scan all datasets for the best answer.
                              </p>
                            </div>
                          </div>

                          <ul className="space-y-0.5 px-1 pb-1">
                            {dataSources.map((ds) => (
                              <li key={ds.value}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDataSourceChange(ds.value);
                                    setIsSourceMenuOpen(false);
                                  }}
                                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                                    dataSource === ds.value 
                                      ? 'bg-teal-600 text-white shadow-md' 
                                      : 'hover:bg-teal-50 text-slate-700 hover:text-teal-700'
                                  }`}
                                >
                                  {ds.ui_text}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                    
                    <span className="text-[9px] text-slate-400 hidden sm:inline-block leading-tight font-medium opacity-80">
                        {lastUpdateText}
                    </span>
                </div>
                <div className="flex items-center space-x-2">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="image/jpeg, image/png"
                    />
                     <button
                        type="button"
                        onClick={triggerFileSelect}
                        disabled={isLoading}
                        className="p-2 text-slate-500 hover:text-teal-600 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-all"
                        aria-label="Attach file"
                    >
                        <PaperclipIcon />
                    </button>
                    {isLoading ? (
                        <button
                            type="button"
                            onClick={onStop}
                            className="p-2 rounded-full bg-slate-200 text-black shadow-sm transition-all hover:bg-slate-300 active:scale-90 flex items-center justify-center"
                            aria-label="Stop generating"
                        >
                            <StopIcon />
                        </button>
                    ) : (
                        <button
                            type="submit"
                            disabled={!inputValue.trim() && !selectedFile}
                            className={`p-2 rounded-full transition-all flex items-center justify-center ${
                              (inputValue.trim() || selectedFile)
                                ? 'bg-teal-600 text-white hover:bg-teal-700 shadow-md hover:scale-105 active:scale-95'
                                : 'text-slate-400 bg-slate-100'
                            }`}
                            aria-label="Send message"
                        >
                            <div className="transform translate-x-[-1px] translate-y-[0.5px]">
                              <PaperPlaneIcon />
                            </div>
                        </button>
                    )}
                </div>
            </div>
        </form>
      </div>
    </div>
  );
};

export default ChatInput;
