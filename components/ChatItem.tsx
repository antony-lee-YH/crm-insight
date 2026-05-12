
import React from 'react';
import { ChatSession } from '../types';
import { MoreVerticalIcon } from './Icons';

interface ChatItemProps {
  session: ChatSession;
  isActive: boolean;
  isSidebarOpen: boolean;
  onClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

const ChatItem: React.FC<ChatItemProps> = ({ session, isActive, isSidebarOpen, onClick, onContextMenu }) => {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('sessionId', session.id);
  };
  
  return (
    <div className="px-2 py-0">
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          onClick();
        }}
        onContextMenu={onContextMenu}
        draggable="true"
        onDragStart={handleDragStart}
        title={session.title || "New Chat"}
        className={`group flex items-center justify-between px-3 py-1 text-sm h-[34px] transition-all duration-150 rounded-xl relative ${
          isActive
            ? 'text-slate-900 font-medium bg-slate-200/60 shadow-sm'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        }`}
        aria-current={isActive ? 'page' : undefined}
      >
        {isSidebarOpen && (
          <span className="truncate flex-1 z-10 pr-2">
            {session.title || "New Chat"}
          </span>
        )}
        
        {isSidebarOpen && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onContextMenu(e);
            }}
            className="p-1 rounded-md transition-opacity duration-150 text-slate-500 hover:bg-slate-300/40 opacity-0 group-hover:opacity-100 flex items-center justify-center"
            aria-label="Chat menu"
          >
            <MoreVerticalIcon />
          </button>
        )}
      </a>
    </div>
  );
};

export default ChatItem;
