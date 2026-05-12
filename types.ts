
export enum MessageRole {
  USER = 'user',
  MODEL = 'model',
}

export interface FileAttachment {
  data: string; // base64 data URL
  mimeType: string;
  name: string;
}

export interface ApiResponseData {
  data_result: string;
  ai_suggest: string;
  img_path: string;
  dataframe: any[];
  hint: string[];
  guided_hint_question?: string; // New field for extract.hin.question
  out_of_scope_reason?: string;
  is_chit_chat?: boolean; // New field to identify non-data responses
  select_table?: string;
  keyword?: string;
  category?: string;
}

export interface ChatMessage {
  role: MessageRole;
  text: string;
  attachment?: FileAttachment;
  sources?: {
    title: string;
    uri: string;
  }[];
  apiResponse?: ApiResponseData;
  chatId?: number;
  feedback?: 'like' | 'dislike' | null;
  isTyping?: boolean;
  isIntro?: boolean; // New property to track intro simulation state
  chatId_orig?: number;
}

export interface Project {
  id: string;
  name: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  projectId?: string | null;
  dataSource?: string; // 新增：儲存每個對話獨立的資料來源
  // Properties for managing chat history loading
  historyLoaded?: boolean;
  oldestChatId?: number | null;
  hasMoreHistory?: boolean;
  isHistoryLoading?: boolean;
}
