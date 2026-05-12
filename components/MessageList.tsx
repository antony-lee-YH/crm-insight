
import React, { useRef, useEffect, useMemo } from 'react';
import { ChatMessage as ChatMessageType, MessageRole } from '../types';
import ChatMessage from './ChatMessage';

interface MessageListProps {
  messages: ChatMessageType[];
  userName: string | null;
  onHintClick: (question: string) => void;
  onFeedback: (messageIndex: number, feedbackType: 'like' | 'dislike') => void;
  onLoadMore: () => void;
  isHistoryLoading?: boolean;
  isJumpedFromUrl?: boolean; // New prop to determine scroll strategy
}

const MessageList: React.FC<MessageListProps> = ({ 
  messages, 
  userName, 
  onHintClick, 
  onFeedback, 
  onLoadMore, 
  isHistoryLoading,
  isJumpedFromUrl = false 
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastUserMsgRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);
  
  // Track user message counts to trigger auto-focus ONLY on new turns
  const prevUserMessageCount = useRef(0);
  const currentUserMessageCount = useMemo(() => 
    messages.filter(m => m.role === MessageRole.USER).length, 
  [messages]);

  // Track history loading
  const isPrepending = useRef(false);
  const prevScrollHeight = useRef(0);

  // Identify the last user message for focusing
  const lastUserMsgIndex = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i].role === MessageRole.USER) return i;
    }
    return -1;
  }, [messages]);

  useEffect(() => {
    if (!scrollRef.current) return;

    const { scrollHeight } = scrollRef.current;
    const isNewUserMessage = currentUserMessageCount > prevUserMessageCount.current;

    if (isFirstRender.current && messages.length > 0) {
      if (isJumpedFromUrl) {
        // If jumped from URL, keep at top (default behavior when scrollHeight changes and no jump-to-bottom)
        scrollRef.current.scrollTop = 0;
      } else {
        // Normal chat load or switch, jump to bottom immediately
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
      isFirstRender.current = false;
    } else if (isPrepending.current) {
      // Maintain position when loading history
      const heightDiff = scrollHeight - prevScrollHeight.current;
      if (heightDiff > 0) {
        scrollRef.current.scrollTop = heightDiff;
      }
      isPrepending.current = false;
    } else if (isNewUserMessage) {
      // SCROLL TO TOP OF SENT MESSAGE (置頂)
      setTimeout(() => {
        if (lastUserMsgRef.current) {
          lastUserMsgRef.current.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start' 
          });
        }
      }, 300);
    } else {
      // Auto-scroll to bottom for new model messages (unless typing indicator is disabled)
      const threshold = 150;
      const distanceToBottom = scrollRef.current.scrollHeight - scrollRef.current.scrollTop - scrollRef.current.clientHeight;
      if (distanceToBottom < threshold) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }

    prevUserMessageCount.current = currentUserMessageCount;
  }, [messages, currentUserMessageCount, isJumpedFromUrl]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight } = e.currentTarget;
    if (scrollTop <= 10 && !isHistoryLoading && messages.length > 0 && !isPrepending.current) {
      isPrepending.current = true;
      prevScrollHeight.current = scrollHeight;
      onLoadMore();
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 relative">
      <div 
        ref={scrollRef} 
        onScroll={handleScroll} 
        className="flex-1 min-h-0 overflow-y-auto pr-4 md:pr-24 [scrollbar-gutter:stable] overscroll-contain"
      >
        {isHistoryLoading && (
          <div className="flex justify-center items-center p-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#34C759]"></div>
          </div>
        )}
        <div className="w-full max-w-5xl mx-auto px-4 pt-4 space-y-6 min-w-0 pb-10">
          {messages.map((msg, index) => (
            <div 
              key={`${index}-${msg.chatId || 'msg'}`}
              ref={index === lastUserMsgIndex ? lastUserMsgRef : null}
              className="w-full scroll-mt-4" 
            >
              <ChatMessage
                message={msg}
                messageIndex={index}
                userName={userName}
                onHintClick={onHintClick}
                onFeedback={onFeedback}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MessageList;
