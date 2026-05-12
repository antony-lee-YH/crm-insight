
import React from 'react';
import { ChatSession } from '../types';
import { BotIcon, MenuIcon, FileTextIcon, ComposeIcon, FeedbackIcon } from './Icons';
import ChatItem from './ChatItem';

interface SidebarProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  sessions: ChatSession[];
  activeSessionId: string | null;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onSessionContextMenu: (e: React.MouseEvent, sessionId: string) => void;
  isLoading?: boolean;
  onOpenFeedback: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isSidebarOpen,
  onToggleSidebar,
  sessions,
  activeSessionId,
  onNewChat,
  onSelectSession,
  onSessionContextMenu,
  isLoading,
  onOpenFeedback
}) => {
  return (
    <aside className={`bg-white flex flex-col h-full transition-all duration-300 ${isSidebarOpen ? 'w-72' : 'w-20'} border-r border-slate-200 shadow-sm relative z-20`}>
      <div className={`flex items-center p-4 mb-2 ${isSidebarOpen ? 'justify-between' : 'justify-center'}`}>
        {isSidebarOpen && (
          <div className="flex items-center gap-2 min-w-0">
            <BotIcon />
            <span className="text-lg font-medium text-slate-900 whitespace-nowrap tracking-tight">CRM Insight</span>
          </div>
        )}
        <button 
          onClick={onToggleSidebar} 
          className="p-2 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus:outline-none transition-colors shrink-0"
          aria-label={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
        >
          <MenuIcon />
        </button>
      </div>

      <div className="px-2 mb-4">
        <button
          onClick={onNewChat}
          className={`flex items-center w-full px-3 py-1 text-sm rounded-xl transition-all focus:outline-none text-white bg-teal-600 hover:bg-teal-700 active:scale-95 shadow-md ${isSidebarOpen ? 'justify-between gap-2 h-[34px]' : 'justify-center h-[34px]'}`}
          aria-label="Start a new chat"
        >
          {isSidebarOpen ? (
            <>
              <span className="truncate font-medium">New Chat</span>
              <div className="shrink-0 flex items-center">
                <ComposeIcon />
              </div>
            </>
          ) : (
            <div className="shrink-0 flex items-center justify-center">
              <ComposeIcon />
            </div>
          )}
        </button>
      </div>

      <div className="px-4 mb-1">
        {isSidebarOpen && (
          <h3 className="px-1 mb-1 text-[12px] font-bold text-slate-800 tracking-tight">
            Chats
          </h3>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-hide hover:scrollbar-default" aria-label="Chat history">
        {isLoading && (
            <div className="flex justify-center p-4">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-teal-500"></div>
            </div>
        )}
        
        <div className="flex flex-col">
          {sessions.map((session) => (
            <ChatItem
              key={session.id}
              session={session}
              isActive={session.id === activeSessionId}
              isSidebarOpen={isSidebarOpen}
              onClick={() => onSelectSession(session.id)}
              onContextMenu={(Leeds) => onSessionContextMenu(Leeds, session.id)}
            />
          ))}
        </div>
      </nav>

      {/* Footer Area - Help Section */}
      <div className="p-4 border-t border-slate-100 bg-white">
        {isSidebarOpen ? (
          <div className="space-y-1">
            <h3 className="px-1 text-[10px] font-bold text-slate-400 tracking-widest select-none">Help</h3>
            <div className="h-px bg-slate-100 w-full my-1.5" />
            <div className="flex flex-col gap-1 px-1">
              {/* User Guide link */}
              <a
                href="public/CRM_Insight_Agent_SOP.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-[11px] font-medium text-slate-500 hover:text-teal-600 transition-colors py-1 group"
                title="User Guide (SOP)"
              >
                <div className="shrink-0 opacity-60 group-hover:opacity-100 transition-opacity">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                </div>
                <span className="truncate tracking-tight">User Guide (SOP)</span>
              </a>

              {/* Experience Feedback button */}
              <button
                onClick={onOpenFeedback}
                className="flex items-center gap-2.5 text-[11px] font-medium text-slate-500 hover:text-teal-600 transition-colors py-1 group text-left w-full"
                title="Share your experience"
              >
                <div className="shrink-0 opacity-60 group-hover:opacity-100 transition-opacity">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
                <span className="truncate tracking-tight">Give Feedback</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-1">
            <a
              href="public/CRM_Insight_Agent_SOP.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-teal-600 transition-colors"
              title="User Guide (SOP)"
            >
              <FileTextIcon />
            </a>
            <button
              onClick={onOpenFeedback}
              className="text-slate-400 hover:text-teal-600 transition-colors"
              title="Give Feedback"
            >
              <FeedbackIcon />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
