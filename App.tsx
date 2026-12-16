
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChatMessage, MessageRole, ChatSession, Project, FileAttachment, ApiResponseData } from './types';
import { getSessionHistory, getChatHistory, streamCRMData, streamCRMDataWithImage, uploadImage, sendFeedback, deleteSession, renameSession, transformDataframe, transformHint } from './services/geminiService';
import MessageList from './components/MessageList';
import ChatInput from './components/ChatInput';
import { EditIcon, TrashIcon, FileTextIcon, FeedbackIcon } from './components/Icons';
import Sidebar from './components/Sidebar';
import Modal from './components/Modal';
import ContextMenu from './components/ContextMenu';
import PresetQuestions from './components/PresetQuestions';
import FeedbackModal from './components/FeedbackModal';
import AppFeedbackModal from './components/AppFeedbackModal';

const dataSources = [
  { ui_text: 'Overall', value: '', description: 'AI determines the data source' },
  { ui_text: 'Member attributes', value: 'genai-service.us_crm_insight.CRMinsight_member_product_profile', description: 'ASUS member data (attributes, NPS)' },
  { ui_text: 'Product registration', value: 'genai-service.us_crm_insight.CRMinsight_product_registration', description: 'ASUS product data (OP, SYS product registration)' },
  { ui_text: 'EDM', value: 'genai-service.us_crm_insight.CRMinsight_edm_conversion', description: 'ASUS EDM-related data' },
  { ui_text: "Voice Genio", value: 'genai-service.us_crm_insight.CRMinsight_voice_genio_log', description: 'Voice Genio-related data' }
];

const INTRO_LINE_SETS = [
  [
    "Got it!",
    "Let me check the data for you.",
    "Preparing your request.",
    "Collecting data records.",
    "Looking for patterns and insights.",
    "Wrapping up analysis.",
    "..."
  ],
  [
    "Got it!",
    "Checking the details.",
    "Gathering your information.",
    "Scanning through the records.",
    "Searching for trends and insights.",
    "Finalizing the report.",
    "..."
  ],
  [
    "Got it!",
    "Reviewing your request.",
    "Fetching the data.",
    "Analyzing the numbers.",
    "Finding connections and patterns.",
    "Completing the analysis.",
    "..."
  ]
];

declare global {
  interface AIStudio {
    getAuthenticatedUser?: () => Promise<{ name: string; [key: string]: any }>;
  }
  interface Window {
    authenticatedUserName?: string;
    aistudio?: AIStudio;
  }
}

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSessionHistoryLoading, setIsSessionHistoryLoading] = useState(true);
  const [userName, setUserName] = useState<string | null>(null);
  const [adAccount, setAdAccount] = useState<string | null>(null);
  const [selectedDataSource, setSelectedDataSource] = useState<string>(dataSources[0].value);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAppFeedbackModalOpen, setIsAppFeedbackModalOpen] = useState(false);
  const [isJumpedFromUrl, setIsJumpedFromUrl] = useState(false); // Flag to control scroll top
  const [hasProcessedQuery, setHasProcessedQuery] = useState(false);
  const [sourceType, setSourceType] = useState<string>('');
  
  const sessionsRef = useRef<ChatSession[]>([]);
  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);

  const abortControllerRef = useRef<AbortController | null>(null);
  const isRenamingRef = useRef(false);
  const introAnimationRef = useRef<number | null>(null);

  const [contextMenu, setContextMenu] = useState<{
    show: boolean;
    x: number;
    y: number;
    type: 'session' | null;
    itemId: string | null;
  }>({ show: false, x: 0, y: 0, type: null, itemId: null });
  
  const [feedbackModalState, setFeedbackModalState] = useState<{
    isOpen: boolean;
    sessionId?: string;
    chatId?: number;
    messageIndex?: number;
  }>({ isOpen: false });

  const [renameModal, setRenameModal] = useState<{
    isOpen: boolean;
    sessionId: string | null;
    tempTitle: string;
  }>({ isOpen: false, sessionId: null, tempTitle: '' });

  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    sessionId: string | null;
    sessionTitle: string;
  }>({ isOpen: false, sessionId: null, sessionTitle: '' });

  useEffect(() => {
    const handleGlobalClick = () => {
      if (contextMenu.show) {
        setContextMenu(prev => ({ ...prev, show: false }));
      }
    };
    
    if (contextMenu.show) {
      window.addEventListener('click', handleGlobalClick);
      window.addEventListener('contextmenu', handleGlobalClick);
      window.addEventListener('scroll', handleGlobalClick, true);
    }
    
    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('contextmenu', handleGlobalClick);
      window.removeEventListener('scroll', handleGlobalClick, true);
    };
  }, [contextMenu.show]);

  useEffect(() => {
    const fetchUser = async () => {
      // let rawAccount = 'ABCDE\\B12345'; //OA 帳號改這裡，Default 是 ABCDE\\B12345，改成下面這樣。
      let rawAccount = 'ASUS Antony Lee';
      if (window.authenticatedUserName && window.authenticatedUserName.trim() !== '') {
        rawAccount = window.authenticatedUserName.trim();
      } else if (window.aistudio && typeof window.aistudio.getAuthenticatedUser === 'function') {
        try {
          const user = await window.aistudio.getAuthenticatedUser();
          if (user.name) rawAccount = user.name;
        } catch (error) {
          console.error("Failed to fetch authenticated user from AI Studio:", error);
        }
      }
      const processedName = rawAccount
        .replace(/^(ASUS|ACI|ACG1|ABCDE)/i, '')
        .replace(/_/g, ' ')
        .trim();
      setAdAccount(processedName);
      setUserName(processedName);
    };
    fetchUser();
  }, []);

  const generateUniqueId = () => {
    const timestamp = Date.now().toString();
    const randomSuffix = Math.floor(Math.random() * 65536).toString(16).padStart(4, '0');
    return `${timestamp}${randomSuffix}`;
  };

  const createNewSession = useCallback((options?: Partial<ChatSession>) => {
    const newSession: ChatSession = {
      id: generateUniqueId(),
      title: "",
      messages: [],
      projectId: null,
      dataSource: '', 
      historyLoaded: true,
      hasMoreHistory: false,
      isHistoryLoading: false,
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setSelectedDataSource(''); 
    setIsJumpedFromUrl(false); // Reset jump flag
    return newSession.id;
  }, []);

  const loadChatHistory = useCallback(async (sessionId: string, chatId: number | null = null) => {
    if (!adAccount) return;
    setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, isHistoryLoading: true } : s));
    try {
      const historyExtract = await getChatHistory(adAccount, sessionId, chatId);
      const newMessages: ChatMessage[] = [];
      const reversedExtract = [...historyExtract].reverse();
      for (const turn of reversedExtract) {
        const historyHints = transformHint(turn.hint);
        const guided = turn.guided_hint_question || turn.hin?.question || (turn.hint && !Array.isArray(turn.hint) && turn.hint.question ? turn.hint.question : undefined);
        if (guided && !historyHints.includes(guided)) {
          historyHints.unshift(guided);
        }
        newMessages.push({ role: MessageRole.USER, text: turn.question, attachment: turn.user_image ? { name: 'history_img', data: turn.user_image, mimeType: 'image/jpeg' } : undefined });
        newMessages.push({
          role: MessageRole.MODEL,
          text: turn.data_results,
          chatId: turn.chat_id,
          feedback: null,
          isTyping: false,
          apiResponse: {
            data_result: turn.data_results,
            ai_suggest: turn.ai_suggest,
            img_path: turn.img_path,
            dataframe: transformDataframe(turn.dataframe || []),
            hint: historyHints, 
            guided_hint_question: guided, 
            out_of_scope_reason: turn.out_of_scope_reason,
            is_chit_chat: turn.is_chit_chat
          },
        });
      }
      setSessions(prev => prev.map(s => {
        if (s.id === sessionId) {
          return {
            ...s,
            messages: [...newMessages, ...s.messages],
            historyLoaded: true,
            isHistoryLoading: false,
            hasMoreHistory: historyExtract.length === 3,
            oldestChatId: historyExtract.length > 0 ? Math.min(...historyExtract.map(h => h.chat_id)) : s.oldestChatId,
          };
        }
        return s;
      }));
    } catch (error) {
      console.error(`Failed to load chat history:`, error);
      setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, isHistoryLoading: false } : s));
    }
  }, [adAccount]);

  useEffect(() => {
    const initApp = async () => {
      if (!adAccount) return;
      setIsSessionHistoryLoading(true);
      try {
        const history = await getSessionHistory(adAccount);
        
        const urlParams = new URLSearchParams(window.location.search);
        const targetSessionId = urlParams.get('session_id');

        setSessions(prev => {
            const existingIds = new Set(prev.map(s => s.id));
            const uniqueHistory = history.filter(h => !existingIds.has(h.id));
            const combined = [...prev, ...uniqueHistory];
            return combined.sort((a, b) => b.id.localeCompare(a.id));
        });

        if (targetSessionId && history.some(s => s.id === targetSessionId)) {
          // Clean URL - Remove the jump parameters from address bar
          window.history.replaceState({}, document.title, window.location.pathname);
          
          setIsJumpedFromUrl(true); // Mark as jumped to trigger top-scroll logic
          setActiveSessionId(targetSessionId);
          const targetSession = history.find(s => s.id === targetSessionId);
          if (targetSession) {
            setSelectedDataSource(targetSession.dataSource || '');
            loadChatHistory(targetSessionId, null);
          }
        } else {
          setIsJumpedFromUrl(false);
          createNewSession();
        }
      } catch (error) {
        console.error("Failed to initialize app history:", error);
        setIsJumpedFromUrl(false);
        createNewSession();
      } finally {
        setIsSessionHistoryLoading(false);
      }
    };
    initApp();
  }, [adAccount, createNewSession, loadChatHistory]);

  const handleSelectSession = useCallback((sessionId: string) => {
    setActiveSessionId(sessionId);
    setIsJumpedFromUrl(false); // Manually selecting a session should reset jump flag (default to bottom)
    setSessions(prev => {
        const session = prev.find(s => s.id === sessionId);
        if (session) {
            setSelectedDataSource(session.dataSource || ''); 
            if (!session.historyLoaded && session.title !== "") {
                loadChatHistory(sessionId, null);
            }
        }
        return prev;
    });
  }, [loadChatHistory]);
  
  const handleLoadMoreMessages = useCallback(() => {
    if (!activeSessionId) return;
    const session = sessions.find(s => s.id === activeSessionId);
    if (session && session.hasMoreHistory && !session.isHistoryLoading) {
      const nextChatIdToFetch = session.oldestChatId ? session.oldestChatId - 1 : null;
      loadChatHistory(activeSessionId, nextChatIdToFetch);
    }
  }, [activeSessionId, sessions, loadChatHistory]);

  const handleDataSourceChange = useCallback((value: string) => {
    setSelectedDataSource(value);
    setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, dataSource: value } : s));
  }, [activeSessionId]);

  const handleSendMessage = useCallback(async (message: string, attachment: File | null, actionParam?: string, sourceTypeParam?: string) => {
    if (!activeSessionId || !adAccount) return;
    const currentSession = sessionsRef.current.find(s => s.id === activeSessionId);
    if (!currentSession) return;

    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
    }
    if (introAnimationRef.current) {
        window.clearTimeout(introAnimationRef.current);
    }
    
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    const modelMessages = currentSession.messages.filter(m => m.role === MessageRole.MODEL);
    const lastChatId = modelMessages.length > 0 
      ? Math.max(...modelMessages.map(m => m.chatId || 0)) 
      : 0;
    const nextChatId = lastChatId + 1;

    let attachmentForUi: FileAttachment | null = null;
    if (attachment) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(attachment);
      });
      attachmentForUi = { name: attachment.name, data: dataUrl, mimeType: attachment.type };
    }

    const userMessage: ChatMessage = { role: MessageRole.USER, text: message, attachment: attachmentForUi ?? undefined };
    
    const placeholderMessage: ChatMessage = { 
        role: MessageRole.MODEL, 
        text: '', 
        isTyping: false, 
        isIntro: true, // Mark as intro state initially
        chatId: nextChatId, 
        feedback: null, 
        apiResponse: { data_result: '', ai_suggest: '', img_path: '', dataframe: [], hint: [] } 
    };

    setIsLoading(true);
    let isFirstDataChunk = true;
    
    setSessions(prev => {
        const targetSession = prev.find(s => s.id === activeSessionId);
        if (!targetSession) return prev;
        const updatedSession = { ...targetSession, messages: [...targetSession.messages, userMessage, placeholderMessage] };
        return [updatedSession, ...prev.filter(s => s.id !== activeSessionId)];
    });

    const simulateIntro = async () => {
        const selectedSet = INTRO_LINE_SETS[Math.floor(Math.random() * INTRO_LINE_SETS.length)];
        
        for (let i = 0; i < selectedSet.length; i++) {
            if (!isFirstDataChunk) break; 
            
            const line = selectedSet[i];
            const words = line.split(' ');
            let currentSentenceText = '';
            
            for (let j = 0; j < words.length; j++) {
                if (!isFirstDataChunk) break;
                currentSentenceText += words[j] + ' ';
                
                setSessions(prev => prev.map(s => {
                    if (s.id === activeSessionId && isFirstDataChunk) {
                        const messages = [...s.messages];
                        const displayHtml = `<div class="opacity-40 transition-opacity duration-300 py-1 font-medium text-[0.95rem]">${currentSentenceText}</div>`;
                        messages[messages.length - 1] = { ...messages[messages.length - 1], text: displayHtml };
                        return { ...s, messages };
                    }
                    return s;
                }));
                await new Promise(r => { introAnimationRef.current = window.setTimeout(r, 400); });
            }
            
            if (i < selectedSet.length - 1 && isFirstDataChunk) {
                await new Promise(r => { introAnimationRef.current = window.setTimeout(r, 3000); });
            }
        }
    };

    simulateIntro();

    const callbacks = {
      onDataChunk: (chunk: string) => {
        if (chunk === undefined || chunk === null) return;
        
        setSessions(prev => prev.map(s => {
          if (s.id === activeSessionId) {
            const lastMsg = s.messages[s.messages.length - 1];
            
            if (isFirstDataChunk) {
                isFirstDataChunk = false;
                if (introAnimationRef.current) window.clearTimeout(introAnimationRef.current);
                return { 
                  ...s, 
                  messages: [
                    ...s.messages.slice(0, -1), 
                    { 
                      ...lastMsg, 
                      text: chunk, 
                      isTyping: true, 
                      isIntro: false,
                      apiResponse: lastMsg.apiResponse ? { ...lastMsg.apiResponse, data_result: chunk } : lastMsg.apiResponse
                    }
                  ] 
                };
            }
            
            const updatedText = lastMsg.text + chunk;
            return { 
              ...s, 
              messages: [
                ...s.messages.slice(0, -1), 
                { 
                  ...lastMsg, 
                  text: updatedText, 
                  isTyping: true, 
                  isIntro: false,
                  apiResponse: lastMsg.apiResponse ? { ...lastMsg.apiResponse, data_result: updatedText } : lastMsg.apiResponse
                }
              ] 
            };
          }
          return s;
        }));
      },
      onSuggestChunk: (chunk: string) => {
        setSessions(prev => prev.map(s => {
          if (s.id === activeSessionId) {
            const lastMsg = s.messages[s.messages.length - 1];
            
            let updatedMessages = s.messages;
            if (isFirstDataChunk) {
                isFirstDataChunk = false;
                if (introAnimationRef.current) window.clearTimeout(introAnimationRef.current);
                const clearedMsg = { ...lastMsg, text: '', isTyping: true, isIntro: false };
                updatedMessages = [...s.messages.slice(0, -1), clearedMsg];
            }
 
            const currentLastMsg = updatedMessages[updatedMessages.length - 1];
            const updatedApiResponse = { ...currentLastMsg.apiResponse!, ai_suggest: (currentLastMsg.apiResponse?.ai_suggest || '') + chunk };
            
            return { ...s, messages: [...updatedMessages.slice(0, -1), { ...currentLastMsg, apiResponse: updatedApiResponse, isIntro: false }] };
          }
          return s;
        }));
      },
      onMetadata: (metadata: any) => {
        setSessions(prev => prev.map(s => {
          if (s.id === activeSessionId) {
            const lastMsg = s.messages[s.messages.length - 1];
            const updatedApiResponse = {
              ...lastMsg.apiResponse!,
              dataframe: metadata.dataframe || lastMsg.apiResponse?.dataframe,
              img_path: metadata.img_path || lastMsg.apiResponse?.img_path,
              hint: metadata.hint || lastMsg.apiResponse?.hint,
              guided_hint_question: metadata.guided_hint_question || lastMsg.apiResponse?.guided_hint_question, 
              out_of_scope_reason: metadata.out_of_scope_reason || lastMsg.apiResponse?.out_of_scope_reason,
              is_chit_chat: metadata.is_chit_chat !== undefined ? metadata.is_chit_chat : lastMsg.apiResponse?.is_chit_chat,
              select_table: metadata.select_table || lastMsg.apiResponse?.select_table,
              keyword: metadata.keyword || lastMsg.apiResponse?.keyword,
              category: metadata.category || lastMsg.apiResponse?.category,
            };
            return { 
                ...s, 
                title: metadata.session_title || s.title, 
                messages: [...s.messages.slice(0, -1), { 
                    ...lastMsg, 
                    apiResponse: updatedApiResponse,
                    chatId: metadata.chat_id !== undefined ? metadata.chat_id : lastMsg.chatId
                }] 
            };
          }
          return s;
        }));
      },
      onComplete: () => {
        setSessions(prev => prev.map(s => {
          if (s.id === activeSessionId) {
            const lastMsg = s.messages[s.messages.length - 1];
            const finalText = isFirstDataChunk ? '' : lastMsg.text;
            return { 
              ...s, 
              messages: [
                ...s.messages.slice(0, -1), 
                { 
                  ...lastMsg, 
                  text: finalText, 
                  isTyping: false, 
                  isIntro: false,
                  apiResponse: lastMsg.apiResponse ? { ...lastMsg.apiResponse, data_result: finalText } : lastMsg.apiResponse
                }
              ] 
            };
          }
          return s;
        }));
        setIsLoading(false);
        abortControllerRef.current = null;
      },
      onError: (error: Error) => {
        console.error(error);
        setIsLoading(false);
        abortControllerRef.current = null;
        setSessions(prev => prev.map(s => {
          if (s.id === activeSessionId) {
            const lastMsg = s.messages[s.messages.length - 1];
            if (lastMsg) {
              const errorContent = isFirstDataChunk ? 'Error: Failed to fetch response.' : (lastMsg.text || 'Error: Failed to fetch response.');
              return { ...s, messages: [...s.messages.slice(0, -1), { ...lastMsg, isTyping: false, isIntro: false, text: errorContent }] };
            }
          }
          return s;
        }));
      }
    };

    let finalActionType = actionParam || "chat_flow";
    if (attachment) finalActionType = "img_flow";

    const finalSourceType = sourceTypeParam || sourceType;

    try {
      if (attachment) {
        const uploadRes = await uploadImage(attachment, adAccount, activeSessionId, 0); 
        await streamCRMDataWithImage(message, uploadRes.public_url, activeSessionId, currentSession.title, nextChatId, adAccount, callbacks, finalActionType, signal, finalSourceType);
      } else {
        await streamCRMData(message, selectedDataSource, activeSessionId, currentSession.title, nextChatId, adAccount, callbacks, finalActionType, signal, finalSourceType);
      }
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [activeSessionId, adAccount, selectedDataSource, createNewSession, sourceType]);

  useEffect(() => {
    if (!adAccount || isSessionHistoryLoading || hasProcessedQuery) return;

    const urlParams = new URLSearchParams(window.location.search);
    const q = urlParams.get('q');
    const s = urlParams.get('source');

    let shouldUpdateUrl = false;
    const newUrl = new URL(window.location.href);

    if (s) {
      setSourceType(s);
      newUrl.searchParams.delete('source');
      shouldUpdateUrl = true;
    }

    if (q && activeSessionId) {
      const session = sessions.find(s => s.id === activeSessionId);
      if (session && session.messages.length === 0) {
        handleSendMessage(q, null, 'chat_flow', s || undefined);
        setHasProcessedQuery(true);
        
        newUrl.searchParams.delete('q');
        shouldUpdateUrl = true;
      }
    }

    if (shouldUpdateUrl) {
      window.history.replaceState({}, document.title, newUrl.pathname + newUrl.search);
    }
  }, [adAccount, isSessionHistoryLoading, activeSessionId, sessions, handleSendMessage, hasProcessedQuery]);

  const handleStopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        if (introAnimationRef.current) window.clearTimeout(introAnimationRef.current);
        setIsLoading(false);
        setSessions(prev => prev.map(s => {
            if (s.id === activeSessionId) {
                const lastMsg = s.messages[s.messages.length - 1];
                if (lastMsg && lastMsg.role === MessageRole.MODEL) {
                    return { ...s, messages: [...s.messages.slice(0, -1), { ...lastMsg, text: '', isTyping: false, isIntro: false }] };
                }
            }
            return s;
        }));
    }
  }, [activeSessionId]);

  const handleToggleSidebar = useCallback(() => setIsSidebarOpen(prev => !prev), []);

  const handleFeedback = useCallback((messageIndex: number, feedbackType: 'like' | 'dislike') => {
    if (!activeSessionId || !adAccount) return;
    const session = sessions.find(s => s.id === activeSessionId);
    if (!session) return;
    const message = session.messages[messageIndex];
    if (message.role !== MessageRole.MODEL || typeof message.chatId === 'undefined') return;

    if (feedbackType === 'like') {
      sendFeedback(activeSessionId, message.chatId, 1, [], '', adAccount);
      setSessions(prev => prev.map(s => s.id === activeSessionId ? {
        ...s,
        messages: s.messages.map((m, idx) => idx === messageIndex ? { ...m, feedback: 'like' as const } : m)
      } : s));
    } else {
      setFeedbackModalState({ isOpen: true, sessionId: activeSessionId, chatId: message.chatId, messageIndex });
    }
  }, [activeSessionId, adAccount, sessions]);

  const handleFeedbackSubmit = useCallback((categories: string[], feedback: string) => {
    if (!feedbackModalState.sessionId || typeof feedbackModalState.chatId === 'undefined' || !adAccount) return;
    sendFeedback(feedbackModalState.sessionId, feedbackModalState.chatId, 0, categories, feedback, adAccount);
    setSessions(prev => prev.map(s => s.id === feedbackModalState.sessionId ? {
      ...s,
      messages: s.messages.map((m, idx) => idx === feedbackModalState.messageIndex ? { ...m, feedback: 'dislike' as const } : m)
    } : s));
    setFeedbackModalState({ isOpen: false });
  }, [feedbackModalState, adAccount]);

  const handleSessionContextMenu = ( Leeds: React.MouseEvent, sessionId: string) => {
    Leeds.preventDefault();
    Leeds.stopPropagation();
    setContextMenu({ show: true, x: Leeds.clientX, y: Leeds.clientY, type: 'session', itemId: sessionId });
  };

  const handleOpenDeleteModal = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      setDeleteModal({ isOpen: true, sessionId, sessionTitle: session.title || "New Chat" });
    }
  };

  const handleConfirmDelete = async () => {
    const { sessionId } = deleteModal;
    if (!sessionId) return;
    const remainingSessions = sessions.filter(s => s.id !== sessionId);
    setSessions(remainingSessions);
    if (activeSessionId === sessionId) {
      if (remainingSessions.length > 0) setActiveSessionId(remainingSessions[0].id);
      else createNewSession();
    }
    setDeleteModal({ isOpen: false, sessionId: null, sessionTitle: '' });
    if (adAccount) {
      try { await deleteSession(adAccount, sessionId); } catch (error) { console.error(error); }
    }
  };

  const handleOpenRenameModal = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      setRenameModal({ isOpen: true, sessionId, tempTitle: session.title || 'New Chat' });
    }
  };

  const handleConfirmRename = async () => {
    if (isRenamingRef.current) return;
    const { sessionId, tempTitle } = renameModal;
    if (!sessionId || !adAccount) {
      setRenameModal(prev => ({ ...prev, isOpen: false }));
      return;
    }
    isRenamingRef.current = true;
    setRenameModal(prev => ({ ...prev, isOpen: false }));
    try {
      setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, title: tempTitle } : s));
      await renameSession(adAccount, sessionId, tempTitle);
    } catch (e) {
      console.error(e);
    } finally {
      isRenamingRef.current = false;
    }
  };

  const activeSession = sessions.find(s => s.id === activeSessionId);

  return (
    <div className="flex h-full w-full bg-white overflow-hidden">
      <Sidebar
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={handleToggleSidebar}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onNewChat={() => createNewSession()}
        onSelectSession={handleSelectSession}
        onSessionContextMenu={handleSessionContextMenu}
        isLoading={isSessionHistoryLoading}
        onOpenFeedback={() => setIsAppFeedbackModalOpen(true)}
      />
      <main className="flex-1 flex flex-col min-w-0 bg-white relative overflow-hidden">
        {activeSession && activeSession.messages.length > 0 ? (
          <MessageList
            key={activeSessionId}
            messages={activeSession.messages}
            userName={userName}
            onHintClick={(q) => handleSendMessage(q, null, 'hint_click')}
            onFeedback={handleFeedback}
            onLoadMore={handleLoadMoreMessages}
            isHistoryLoading={activeSession.isHistoryLoading}
            isJumpedFromUrl={isJumpedFromUrl} // Pass flag to MessageList
          />
        ) : (
          <PresetQuestions 
            userName={userName || 'User'} 
            onQuestionClick={(q) => handleSendMessage(q, null, 'question_click')} 
          />
        )}
        <ChatInput
          onSendMessage={(msg, file) => handleSendMessage(msg, file, 'chat_flow')}
          onStop={handleStopStreaming}
          isLoading={isLoading}
          dataSources={dataSources}
          dataSource={selectedDataSource}
          onDataSourceChange={handleDataSourceChange}
        />
      </main>

      <AppFeedbackModal 
        isOpen={isAppFeedbackModalOpen} 
        onClose={() => setIsAppFeedbackModalOpen(false)} 
        adIdentify={adAccount || 'Guest'} 
      />

      <FeedbackModal isOpen={feedbackModalState.isOpen} onClose={() => setFeedbackModalState({ isOpen: false })} onSubmit={handleFeedbackSubmit} />
      <Modal isOpen={renameModal.isOpen} onClose={() => setRenameModal({ ...renameModal, isOpen: false })} title="Rename Chat">
        <div className="space-y-4">
          <input type="text" value={renameModal.tempTitle} onChange={(e) => setRenameModal({ ...renameModal, tempTitle: e.target.value })} className="w-full px-4 py-2.5 bg-[#E9E9EB] border-none rounded-xl focus:ring-2 focus:ring-[#34C759] text-[#1C1C1E]" placeholder="Enter chat title" autoFocus onKeyDown={(e) => e.key === 'Enter' && handleConfirmRename()} />
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setRenameModal({ ...renameModal, isOpen: false })} className="px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
            <button onClick={handleConfirmRename} className="px-4 py-2 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-all active:scale-95">Save</button>
          </div>
        </div>
      </Modal>
      <Modal isOpen={deleteModal.isOpen} onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })} title="Delete Chat">
        <div className="space-y-4">
          <p className="text-[#3A3A3C] text-sm leading-relaxed">Are you sure you want to delete <span className="font-bold text-black">"{deleteModal.sessionTitle}"</span>? This action cannot be undone.</p>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })} className="px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
            <button onClick={(e) => { e.preventDefault(); handleConfirmDelete(); }} className="px-4 py-2 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg transition-all active:scale-95">Delete</button>
          </div>
        </div>
      </Modal>
      <ContextMenu {...contextMenu} onClose={() => setContextMenu(prev => ({ ...prev, show: false }))} items={contextMenu.type === 'session' ? [{ label: 'Rename', onClick: () => contextMenu.itemId && handleOpenRenameModal(contextMenu.itemId), icon: <EditIcon /> }, { label: 'Delete', onClick: () => contextMenu.itemId && handleOpenDeleteModal(contextMenu.itemId), icon: <TrashIcon /> }] : []} />
    </div>
  );
};

export default App;
