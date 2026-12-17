
import React from 'react';
import { ChatMessage as ChatMessageType, MessageRole } from '../types';
import { BotIcon, LinkIcon, ThumbsUpIcon, ThumbsDownIcon } from './Icons';

interface ChatMessageProps {
  message: ChatMessageType;
  messageIndex: number;
  userName: string | null;
  onHintClick: (question: string) => void;
  onFeedback: (messageIndex: number, feedbackType: 'like' | 'dislike') => void;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, messageIndex, userName, onHintClick, onFeedback }) => {
  const isUser = message.role === MessageRole.USER;
  const { apiResponse } = message;

  // Function to calculate initials from the provided userName (ad_identify formatted)
  const getInitials = (name: string | null) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/).filter(p => p.length > 0);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].substring(0, 1).toUpperCase();
    // Return first letters of the first and last parts
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // Only show the AI suggestion box if the suggestion text is different from the main message text.
  const showAiSuggest = apiResponse && apiResponse.ai_suggest && apiResponse.ai_suggest !== message.text;

  const TypingIndicator = () => (
    <div className="flex items-center space-x-1 mt-2">
      <div className="w-2 h-2 bg-teal-400 rounded-full animate-pulse [animation-delay:-0.3s]"></div>
      <div className="w-2 h-2 bg-teal-400 rounded-full animate-pulse [animation-delay:-0.15s]"></div>
      <div className="w-2 h-2 bg-teal-400 rounded-full animate-pulse"></div>
    </div>
  );
  
  const handleDownload = (data: any[], fileName: string) => {
    if (!data || data.length === 0) return;
    
    // --- 原本的 CSV 組裝（已停用）---
    // const replacer = (key: any, value: any) => value === null ? '' : value;
    // const header = Object.keys(data[0]);
    // const csv = [
    //   header.join(','),
    //   ...data.map(row => header.map(fieldName => JSON.stringify(row[fieldName], replacer)).join(','))
    // ].join('\r\n');

    // --- 新版：BigQuery 風格巢狀展開 ---
    // 物件 -> dot-path 欄位；物件陣列 -> 多列（同一筆內的各陣列依 index 並排對齊）；
    // 父層純量只出現在該筆的第一列；第一欄「資料列」為每筆的序號。
    type Flat = { keys: string[]; rows: Record<string, any>[] };

    const expand = (obj: any, prefix: string): Flat => {
      const keys: string[] = [];
      const parts: Record<string, any>[][] = [];
      const addKey = (k: string) => { if (!keys.includes(k)) keys.push(k); };

      for (const [k, v] of Object.entries(obj ?? {})) {
        const key = prefix ? `${prefix}.${k}` : k;
        if (Array.isArray(v)) {
          const rows: Record<string, any>[] = [];
          for (const item of v) {
            if (item !== null && typeof item === 'object') {
              const sub = expand(item, key);
              sub.keys.forEach(addKey);
              rows.push(...sub.rows);
            } else {
              addKey(key);
              rows.push({ [key]: item === null ? 'null' : item });
            }
          }
          parts.push(rows);
        } else if (v !== null && typeof v === 'object') {
          const sub = expand(v, key);
          sub.keys.forEach(addKey);
          parts.push(sub.rows);
        } else {
          addKey(key);
          // 巢狀欄位（有 prefix）的 null 輸出成字面 null；最上層的 null 維持空白
          parts.push([{ [key]: v === null && prefix ? 'null' : v }]);
        }
      }

      const n = Math.max(1, ...parts.map(p => p.length));
      const rows = Array.from({ length: n }, (_, i) =>
        Object.assign({}, ...parts.map(p => p[i] ?? {}))
      );
      return { keys, rows };
    };

    const cell = (v: any): string => {
      if (v === null || v === undefined) return '';
      if (typeof v === 'object') return JSON.stringify(v); // 理論上不會走到，保底
      return String(v);
    };

    const esc = (v: any) => {
      const s = cell(v);
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const ROW_NO = '資料列';
    const header: string[] = [];
    const outRows: Record<string, any>[] = [];
    data.forEach((rec, idx) => {
      const { keys, rows } = expand(rec, '');
      keys.forEach(k => { if (!header.includes(k)) header.push(k); });
      rows.forEach((r, i) => outRows.push(i === 0 ? { [ROW_NO]: idx + 1, ...r } : r));
    });

    const csv = [
      [ROW_NO, ...header].map(esc).join(','),
      ...outRows.map(r => [ROW_NO, ...header].map(h => esc(r[h])).join(','))
    ].join('\r\n');

    // Add UTF-8 BOM to fix Chinese character encoding issues in Excel
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', fileName);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  // Condition to show download button: 
  // 1. Dataframe exists and has items
  // 2. data_result is not null or empty
  // 3. is_chit_chat is not true
  const showDownloadButton = apiResponse && 
    apiResponse.dataframe && 
    apiResponse.dataframe.length > 0 && 
    apiResponse.is_chit_chat !== true;

  // mapping 表: select_table -> Dashboard Category
  const tableToParams : Record<string, { category?: string, keyword?: string }> = {
    member_product_profile:     { category: 'CRM'},
    product_registration_rate:  { category: 'CRM'},
    product_registration_num:   { category: 'CRM'},
    edm_conversion: { keyword: 'OCM'},
    edm_filter:     { keyword: 'OCM'},
    edm_url_clicks: { keyword: 'OCM'},
    // 未來新增的對應關係，填在此處。
  };

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'justify-end' : ''} w-full min-w-0`}>
      {!isUser && (
        <div className="flex-shrink-0 w-10 h-10 bg-white rounded-full flex items-center justify-center text-slate-800 border border-slate-200 shadow-sm overflow-visible">
          <BotIcon isAnimating={message.isIntro} />
        </div>
      )}
      <div className={`flex flex-col min-w-0 ${isUser ? 'max-w-[85%] items-end' : 'flex-1 max-w-[90%] items-start'}`}>
        <div
          className={`w-fit max-w-full transition-all duration-200 ${
            isUser
              ? 'bg-slate-100 text-slate-900 rounded-2xl rounded-br-none border border-slate-200 px-4 py-2.5 shadow-sm'
              : 'text-slate-800 py-1'
          }`}
        >
          {isUser && message.attachment && (
            <div className="mb-2.5 relative inline-block">
              <img 
                src={message.attachment.data} 
                alt="Uploaded content" 
                className="rounded-xl max-w-xs max-h-64 object-cover border border-slate-200 shadow-sm" 
              />
            </div>
          )}
          
          <div className="w-full overflow-x-auto min-w-0">
              <div
              className={`prose prose-sm max-w-none break-words min-w-0 w-full [&_*]:min-w-0 text-[0.95rem] ${isUser ? 'text-slate-900' : 'text-slate-800 font-normal leading-relaxed'}`}
              dangerouslySetInnerHTML={{ __html: message.text || '' }}
              />
              {message.isTyping && <TypingIndicator />}
          </div>
          
          {apiResponse && (
            <div className={`${(message.text || message.isTyping) ? 'mt-4 pt-4 border-t border-slate-200' : ''} space-y-5 w-full`}>
              
              {apiResponse.img_path && (
                <div className="w-full overflow-x-auto my-3">
                    <img 
                    src={apiResponse.img_path} 
                    alt="Data visualization" 
                    className="rounded-xl max-full shadow-md border border-slate-200" 
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                </div>
              )}

              {showAiSuggest && (
                <div className="w-full bg-teal-50 border border-teal-100 rounded-2xl p-4 shadow-sm animate-in fade-in slide-in-from-top-1 duration-300">
                  <p className="text-[11px] font-bold text-teal-800 tracking-wider flex items-center gap-1.5 mb-2.5 opacity-80">
                    <span className="text-sm">💡</span> AI Suggestion
                  </p>
                  <div className="w-full overflow-x-auto">
                    <div
                        className="prose prose-sm max-w-none text-slate-700 break-words min-w-0 [&_*]:min-w-0 text-[0.9rem] leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: apiResponse.ai_suggest }}
                    />
                  </div>
                </div>
              )}

              {/* Info bar for Out of Scope Reason or EDM Dashboard Link */}
              {(apiResponse.out_of_scope_reason || 
                (apiResponse.select_table && (() => {
                  const tableStr = String(apiResponse.select_table || '').toLowerCase();
                  return Object.keys(tableToParams).some(key => tableStr.includes(key));
                })())) && (
                <div className="w-full flex gap-3 items-start py-3 border-l-4 border-teal-500 bg-slate-50 rounded-r-2xl px-4 animate-in fade-in slide-in-from-left-2 duration-300">
                  <div className="text-teal-600 flex-shrink-0 mt-0.5">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-bold text-slate-500 tracking-wider uppercase opacity-70">Note</p>
                    {apiResponse.out_of_scope_reason && (
                      <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">{apiResponse.out_of_scope_reason}</p>
                    )}
                    {apiResponse.select_table && (() => {
                      const tableStr = String(apiResponse.select_table || '').toLowerCase();

                      const matchedKey = Object.keys(tableToParams).find(key => tableStr.includes(key));
                      if (!matchedKey) return null;

                      const matched = tableToParams[matchedKey];
                      const params = new URLSearchParams();
                      if (matched.category) params.set('cbCategory', matched.category);
                      if (matched.keyword) params.set('tbkeyword', matched.keyword);
                      const href = `https://dv.asus.com/Dashboard.aspx?${params.toString()}`;

                    return (
                      <div className="mt-1 text-sm text-slate-600">
                        For more information, visit:{" "}
                        <a 
                          href={href} //用上面組好的 href
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-teal-600 hover:text-teal-700 font-semibold underline inline-flex items-center gap-1"
                        >
                          https://dv.asus.com/Dashboard.aspx
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      </div>
                    );
                    })()}
                  </div>
                </div>
                )
              }

              {showDownloadButton && (
                <div className="pt-1">
                  <button
                    onClick={() => handleDownload(apiResponse.dataframe, 'data.csv')}
                    className="flex items-center gap-2 px-4 py-2 text-[12px] font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:text-teal-700 hover:bg-teal-50 hover:border-teal-200 transition-all group shadow-sm active:scale-95"
                  >
                    <div className="shrink-0 text-slate-500 group-hover:text-teal-600 transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </div>
                    <span>Download Dataset (.csv)</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        
        {!isUser && apiResponse && apiResponse.hint && apiResponse.hint.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 justify-start animate-in fade-in slide-in-from-bottom-2 duration-300">
            {apiResponse.hint.map((hint, index) => (
              <button
                key={index}
                onClick={() => onHintClick(hint)}
                className="px-4 py-2 text-[13px] text-slate-600 bg-white border border-slate-200 rounded-full hover:text-teal-700 hover:border-teal-500/50 hover:bg-slate-50 transition-all focus:outline-none shadow-sm font-medium"
              >
                {hint}
              </button>
            ))}
          </div>
        )}

        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="mt-5 py-3 border-t border-slate-200 text-[13px] text-slate-500 self-start w-full">
            <h3 className="font-bold mb-2 flex items-center opacity-60 uppercase tracking-widest text-[10px]"><LinkIcon /> Sources:</h3>
            <ul className="space-y-1.5 list-inside">
              {message.sources.map((source, index) => (
                <li key={index} className="truncate">
                  <a
                    href={source.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-teal-600 hover:underline transition-colors opacity-90"
                    title={source.title}
                  >
                    {index + 1}. {source.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!isUser && message.chatId !== undefined && !message.isTyping && (
          <div className="flex items-center gap-3 text-slate-400 mt-4 mb-2">
            <button
              onClick={() => onFeedback(messageIndex, 'like')}
              className={`p-2 rounded-full hover:bg-slate-100 transition-all active:scale-90 ${message.feedback === 'like' ? 'text-teal-500 bg-teal-50' : ''}`}
              aria-label="Like this response"
            >
              <ThumbsUpIcon filled={message.feedback === 'like'} />
            </button>
            <button
              onClick={() => onFeedback(messageIndex, 'dislike')}
              className={`p-2 rounded-full hover:bg-slate-100 transition-all active:scale-90 ${message.feedback === 'dislike' ? 'text-teal-500 bg-teal-50' : ''}`}
              aria-label="Dislike this response"
            >
              <ThumbsDownIcon filled={message.feedback === 'dislike'} />
            </button>
          </div>
        )}
      </div>
      {isUser && (
        <div className="flex-shrink-0 w-10 h-10 bg-teal-600 shadow-md rounded-full flex items-center justify-center text-white font-bold text-sm leading-none select-none tracking-tight">
          {getInitials(userName)}
        </div>
      )}
    </div>
  );
};

export default ChatMessage;
