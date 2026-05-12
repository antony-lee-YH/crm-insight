
import { ChatSession } from '../types';

// Type definition for streaming callbacks
interface StreamCallbacks {
  onDataChunk: (chunk: string) => void;
  onSuggestChunk: (chunk: string) => void;
  onMetadata: (metadata: { 
    session_title?: string, 
    dataframe?: any[], 
    img_path?: string, 
    hint?: string[], 
    guided_hint_question?: string,
    out_of_scope_reason?: string,
    chat_id?: number,
    is_chit_chat?: boolean,
    select_table?: string,
    keyword?: string,
    category?: string
  }) => void;
  onComplete: () => void;
  onError: (error: Error) => void;
}

export interface ChatHistoryTurn {
  chat_id: number;
  question: string;
  user_image: string; // URL
  data_results: string;
  ai_suggest: string;
  img_path: string; // URL
  dataframe: any[][];
  hint?: any; 
  guided_hint_question?: string; 
  out_of_scope_reason?: string; 
  hin?: { question: string };
  is_chit_chat?: boolean;
}


// Fetches the user's session history.
export async function getSessionHistory(adIdentify: string): Promise<ChatSession[]> {
  // const API_ENDPOINT = 'https://dev-aocc-crm-insight-demo.azurewebsites.net/v1/session_history';
  const API_ENDPOINT = 'https://aocc-crm-insight.azurewebsites.net/v1/session_history';  //部屬至Dev用這個
  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        ad_identify: adIdentify,
        action_type: "session_history"
      }),
      mode: 'cors',
    });
    if (!response.ok) {
        console.warn(`Failed to fetch session history (Status: ${response.status}). Defaulting to empty history.`);
        return [];
    }
    const data = await response.json();
    const { session_id, session_title } = data;
    
    if (!session_id || !session_title || session_id.length !== session_title.length) {
      console.warn("Inconsistent session history data received:", data);
      return [];
    }
    
    // Map API response to ChatSession[]
    return session_id.map((id: string, index: number) => ({
      id,
      title: session_title[index],
      messages: [],
      dataSource: '', // 預設為 Overall
      historyLoaded: false, // Mark as not loaded initially
      hasMoreHistory: true, // Assume there's history to load
      isHistoryLoading: false,
    }));
  } catch (error) {
    console.warn("Network error fetching session history. Defaulting to empty history.", error);
    return [];
  }
}

// Fetches a batch of chat history for a given session.
export async function getChatHistory(adIdentify: string, sessionId: string, chatId: number | null): Promise<ChatHistoryTurn[]> {
    // const API_ENDPOINT = 'https://dev-aocc-crm-insight-demo.azurewebsites.net/v1/chat_history';
    const API_ENDPOINT = 'https://aocc-crm-insight.azurewebsites.net/v1/chat_history'; //部屬至Dev用這個
    const requestBody: { ad_identify: string; session_id: string; chat_id?: number | null; action_type: string } = {
        ad_identify: adIdentify,
        session_id: sessionId,
        chat_id: chatId === undefined ? null : chatId,
        action_type: "chat_history"
    };

    try {
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody),
            mode: 'cors',
        });

        if (!response.ok) {
             console.warn(`Failed to fetch chat history (Status: ${response.status}). Returning empty history.`);
             return [];
        }
        const data = await response.json();
        return data.extract || [];
    } catch (error) {
        console.warn("Error in getChatHistory:", error);
        return [];
    }
}

// Deletes a specific session.
export async function deleteSession(adIdentify: string, sessionId: string): Promise<void> {
  // const API_ENDPOINT = 'https://dev-aocc-crm-insight-demo.azurewebsites.net/v1/delete_session';
  const API_ENDPOINT = 'https://aocc-crm-insight.azurewebsites.net/v1/delete_session'; //部屬至Dev用這個
  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ad_identify: adIdentify,
        session_id: sessionId,
        action_type: "delete_session"
      }),
      mode: 'cors',
    });

    if (!response.ok) {
      console.warn(`Failed to delete session on backend: ${response.statusText}`);
    }
  } catch (error) {
    console.error("Error in deleteSession:", error);
  }
}

// Renames a specific session title.
export async function renameSession(adIdentify: string, sessionId: string, newTitle: string): Promise<void> {
  // const API_ENDPOINT = 'https://dev-aocc-crm-insight-demo.azurewebsites.net/v1/rename_title';
  const API_ENDPOINT = 'https://aocc-crm-insight.azurewebsites.net/v1/rename_title'; //部屬至Dev用這個
  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ad_identify: adIdentify,
        session_id: sessionId,
        new_title: newTitle,
        action_type: "rename_title"
      }),
      mode: 'cors',
    });

    if (!response.ok) {
      console.warn(`Failed to rename session on backend: ${response.statusText}`);
    }
  } catch (error) {
    console.error("Error in renameSession:", error);
  }
}


// New function to upload an image file and get a public URL.
export async function uploadImage(file: File, adIdentify: string, sessionId: string, chatId: number): Promise<{ public_url: string }> {
  // const API_ENDPOINT = 'https://dev-aocc-crm-insight-demo.azurewebsites.net/v1/upload_img';
  const API_ENDPOINT = 'https://aocc-crm-insight.azurewebsites.net/v1/upload_img'; //部屬至Dev用這個
  const formData = new FormData();
  formData.append('file', file);
  formData.append('ad_identify', adIdentify);
  formData.append('session_id', sessionId);
  formData.append('chat_id', String(chatId));
  formData.append('action_type', 'upload_img');

  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      body: formData,
      mode: 'cors',
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Image upload failed with status: ${response.status}. ${errorText || 'No additional error message.'}`);
    }

    const data = await response.json();
    if (data && data.public_url) {
      return data;
    } else {
      throw new Error(`API did not return the expected public_url.`);
    }

  } catch (error) {
    console.error("An error occurred during image upload:", error);
    throw error;
  }
}

// Fix: Implement transformDataframe to convert API matrix data to an array of objects
export function transformDataframe(df: any[][]): any[] {
  if (!df || !Array.isArray(df) || df.length < 2) return [];
  const headers = df[0];
  return df.slice(1).map(row => {
    const obj: any = {};
    headers.forEach((header: string, i: number) => {
      obj[header] = row[i];
    });
    return obj;
  });
}

/**
 * Enhanced transformHint to support both string arrays and object structures.
 */
export function transformHint(hints: any): string[] {
  if (Array.isArray(hints)) {
    return hints.map(h => {
      if (typeof h === 'string') return h;
      if (h && typeof h.question === 'string') return h.question;
      return null;
    }).filter((h): h is string => h !== null);
  } else if (hints && typeof hints === 'object' && typeof hints.question === 'string') {
     return [hints.question];
  }
  return [];
}

async function processStream(response: Response, callbacks: StreamCallbacks) {
    if (!response.body) {
        callbacks.onError(new Error("Response body is null"));
        return;
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accessMessageSent = false;

    const handleData = (data: any) => {
      // Check for access required flag
      const isAccessRequired = data.log?.is_access_required === true;
      if (isAccessRequired && !accessMessageSent) {
        callbacks.onDataChunk(`
          <div class="w-full border-b border-slate-100 pb-4 mb-4 animate-in fade-in slide-in-from-top-1 duration-300">
            <p class="text-[11px] font-bold text-amber-600 tracking-wider flex items-center gap-1.5 mb-2.5 opacity-80">
              <span class="text-sm">🔑</span> Access Required
            </p>
            <div class="text-slate-700 text-[0.9rem] leading-relaxed">
              Hi, it looks like you don’t have access to the selected table or agent yet.<br>
              Please check the <strong>User Guide</strong> in the bottom-left corner and contact <strong>Administrator (AOCC GTM)</strong> to apply for access.
            </div>
          </div>
        `);
        accessMessageSent = true;
      }

      const extract = data.extract;
      
      // CRITICAL: Look for chat_id in multiple possible locations
      const serverChatId = data.chat_id || extract?.chat_id || data.log?.chat_id;

      if (!extract && !serverChatId) return;

      // FIX: Removed .trim() to ensure raw spaces are preserved in the stream
      if (!isAccessRequired && extract?.data_results !== undefined && extract?.data_results !== null) {
        callbacks.onDataChunk(extract.data_results);
      }
      
      if (extract?.ai_suggest) callbacks.onSuggestChunk(extract.ai_suggest);
      
      const transformedHints = transformHint(extract?.hint);
      const guided = (typeof extract?.hint === 'object' && !Array.isArray(extract.hint) ? extract.hint.question : null) ||
                    extract?.hin?.question || 
                    extract?.hint_question ||
                    (Array.isArray(extract?.hint) && extract.hint[0]?.question && typeof extract.hint[0].question === 'string' ? extract.hint[0].question : undefined);

      if (guided && !transformedHints.includes(guided)) {
          transformedHints.unshift(guided);
      }

      const dataframe = extract?.dataframe && Array.isArray(extract.dataframe) && extract.dataframe.length >= 2 
        ? transformDataframe(extract.dataframe) 
        : undefined;

      callbacks.onMetadata({
          session_title: extract?.ai_session_title,
          dataframe: dataframe,
          img_path: extract?.img_path,
          hint: transformedHints,
          guided_hint_question: guided,
          out_of_scope_reason: extract?.out_of_scope_reason,
          chat_id: serverChatId,
          is_chit_chat: extract?.is_chit_chat, // Propagate is_chit_chat from API
          select_table: data.log?.select_table || extract?.select_table,
          keyword: data.log?.keyword || extract?.keyword,
          category: data.log?.category || extract?.category
      });
    };

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) {
                if (buffer.trim()) {
                    try {
                        const data = JSON.parse(buffer);
                        handleData(data);
                    } catch(e) {}
                }
                callbacks.onComplete();
                break;
            }
            buffer += decoder.decode(value, { stream: true });
            
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                // Keep meaningful lines, but don't trim internal spaces
                if (!line) continue;
                try {
                    const data = JSON.parse(line);
                    handleData(data);
                } catch (e) {
                    continue; 
                }
            }
        }
    } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
            console.debug('Stream reader aborted');
        } else {
            console.error("An error occurred during stream processing:", error);
            callbacks.onError(error as Error);
        }
    }
}


// Calls the external CRM API for image-based queries with streaming.
export async function streamCRMDataWithImage(
  question: string, imageUrl: string, sessionId: string, sessionTitle: string, 
  chatId: number | null | undefined, adIdentify: string, callbacks: StreamCallbacks,
  actionType?: string,
  signal?: AbortSignal,
  sourceType?: string
): Promise<void> {
  // const API_ENDPOINT = 'https://dev-aocc-crm-insight-demo.azurewebsites.net/v1/img_flow_streaming';
  const API_ENDPOINT = 'https://aocc-crm-insight.azurewebsites.net/v1/img_flow_streaming'; //部屬至Dev用這個
  const requestBody: any = {
    ad_identify: adIdentify,
    question: question,
    user_table: "",
    user_image: imageUrl,
    session_id: sessionId,
    session_title: sessionTitle,
    chat_id: (chatId === null || chatId === undefined) ? null : chatId,
    action_type: actionType || "img_flow",
    source_type: sourceType || ""
  };

  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Accept': '*/*', 
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      mode: 'cors',
      signal
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API request failed with status: ${response.status}. ${errorText || 'No additional error message.'}`);
    }
    
    await processStream(response, callbacks);
    
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
        console.debug('Request stopped by user');
    } else {
        console.error("An error occurred while calling the Image Flow API:", error);
        callbacks.onError(error as Error);
    }
  }
}

// Calls the external CRM API for text-only queries with streaming.
export async function streamCRMData(
  question: string, dataSource: string, sessionId: string, sessionTitle: string, 
  chatId: number | null | undefined, adIdentify: string, callbacks: StreamCallbacks,
  actionType?: string,
  signal?: AbortSignal,
  sourceType?: string
): Promise<void> {
  // const API_ENDPOINT = 'https://dev-aocc-crm-insight-demo.azurewebsites.net/v1/chat_flow_streaming';
  const API_ENDPOINT = 'https://aocc-crm-insight.azurewebsites.net/v1/chat_flow_streaming';  //部屬至Dev用這個
  const requestBody: any = {
    ad_identify: adIdentify,
    question: question,
    user_table: dataSource,
    session_id: sessionId,
    session_title: sessionTitle,
    chat_id: (chatId === null || chatId === undefined) ? null : chatId,
    action_type: actionType || "chat_flow",
    source_type: sourceType || ""
  };

  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Accept': '*/*', 
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      mode: 'cors',
      signal
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API request failed with status: ${response.status}. ${errorText || 'No additional error message.'}`);
    }
    
    await processStream(response, callbacks);
    
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
        console.debug('Request stopped by user');
    } else {
        console.error("An error occurred while calling the Chat Flow API:", error);
        callbacks.onError(error as Error);
    }
  }
}

// Sends user feedback to the API.
export async function sendFeedback(
  sessionId: string,
  chatId: number,
  likeFlag: 1 | 0 | null,
  category: string[],
  feedback: string,
  adIdentify: string,
): Promise<void> {
  // const API_ENDPOINT = 'https://dev-aocc-crm-insight-demo.azurewebsites.net/v1/feedback';
  const API_ENDPOINT = 'https://aocc-crm-insight.azurewebsites.net/v1/feedback'; //部屬至Dev用這個
  
  const requestBody = {
    session_id: sessionId,
    chat_id: chatId, 
    like_flag: likeFlag,
    category: category,
    feedback: feedback,
    ad_identify: adIdentify,
    action_type: "feedback"
  };

  console.log('Sending feedback to API:', requestBody);

  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      mode: 'cors',
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Feedback API failed (Status: ${response.status}):`, errorText);
    } else {
      console.log('Feedback sent successfully.');
    }

  } catch (error) {
    console.error('Network error while sending feedback:', error);
  }
}

/**
 * Sends web application experience feedback.
 */
export async function sendWebFeedback(
  adIdentify: string,
  star: number,
  category: string[],
  feedback: string
): Promise<void> {
  // const API_ENDPOINT = 'https://dev-aocc-crm-insight-demo.azurewebsites.net/v1/web_feedback';
  const API_ENDPOINT = 'https://aocc-crm-insight.azurewebsites.net/v1/web_feedback'; //部屬至Dev用這個
  
  const requestBody = {
    ad_identify: adIdentify,
    star: star,
    category: category,
    feedback: feedback
  };

  try {
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      mode: 'cors',
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Web Feedback API failed (Status: ${response.status}):`, errorText);
      throw new Error('Feedback submission failed');
    }
  } catch (error) {
    console.error('Error sending web feedback:', error);
    throw error;
  }
}
