import React, { useState, useRef, useEffect } from "react";
import { useQuery, useAction, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

const SESSION_ID = "chat-" + Math.random().toString(36).slice(2, 10);

interface Message {
  role: "user" | "assistant";
  content: string;
  _id?: string;
}

const QUICK_PROMPTS = [
  "What's the status of my complaints?",
  "How do I report a pothole?",
  "How long does resolution take?",
  "What categories can I report?",
];

const ADMIN_QUICK_PROMPTS = [
  "Summarize the urgent queue.",
  "How many pending tickets?",
  "Show me overdue escalations."
];

export function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const history = useQuery(api.chatbot.getChatHistory, { sessionId: SESSION_ID }) ?? [];
  const sendMessage = useAction(api.chatbot.sendChatMessage);
  const clearHistory = useMutation(api.chatbot.clearChatHistory);
  const userProfile = useQuery(api.auth.getUserProfile);
  const isAdmin = userProfile?.role === "admin";

  // Sync server history to local
  useEffect(() => {
    if (history.length > 0) {
      setLocalMessages(history.map(m => ({ role: m.role, content: m.content, _id: m._id })));
    }
  }, [history.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, isOpen, isExpanded]);

  useEffect(() => {
    if (isOpen && !isListening) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, isListening]);

  const handleSend = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || isSending) return;

    setInput("");
    setLocalMessages(prev => [...prev, { role: "user", content: msg }]);
    setIsSending(true);

    try {
      const reply = await sendMessage({ message: msg, sessionId: SESSION_ID });
      setLocalMessages(prev => [...prev, { role: "assistant", content: reply ?? "Sorry, I couldn't respond." }]);
    } catch {
      toast.error("Failed to send message.");
      setLocalMessages(prev => prev.slice(0, -1));
    } finally {
      setIsSending(false);
    }
  };

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error('Voice input is not supported in this browser.');
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(prev => prev + (prev ? ' ' : '') + transcript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    
    recognition.start();
  };

  const handleClear = async () => {
    await clearHistory({ sessionId: SESSION_ID });
    setLocalMessages([]);
  };

  const displayMessages = localMessages.length > 0 ? localMessages : history.map(m => ({ role: m.role, content: m.content }));

  return (
    <>
      {/* Floating Button */}
      {!isExpanded && (
        <button
          onClick={() => setIsOpen(o => !o)}
          className={`fixed bottom-6 right-6 z-[60] w-14 h-14 bg-surface border border-borderDark hover:bg-white/10 shadow-[0_0_20px_rgba(0,0,0,0.5)] text-white rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 ${isOpen ? 'rotate-90 bg-black text-gray-400' : ''}`}
          title={isAdmin ? "Dispatch AI Hub" : "CivicBot Hub"}
        >
          {isOpen ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
             <span className="text-2xl leading-none">💬</span>
          )}
        </button>
      )}

      {/* Chat Window / Fullscreen Modal */}
      {isOpen && (
        <>
          {/* Backdrop for expanded mode */}
          {isExpanded && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 animate-fade-in" onClick={() => setIsExpanded(false)}></div>
          )}
          
          <div 
            className={`fixed z-50 flex flex-col overflow-hidden transition-all duration-300 transform origin-bottom-right glass-panel border border-borderDark shadow-glass rounded-2xl ${
              isExpanded 
                ? "inset-4 sm:inset-10 md:inset-20 lg:mx-auto lg:max-w-4xl max-h-none h-auto z-[60] translate-y-0 scale-100 opacity-100" 
                : "bottom-24 right-6 w-[340px] sm:w-[400px] h-[550px] max-h-[75vh] translate-y-0 scale-100 opacity-100"
            }`}
          >
            {/* Header */}
            <div className="bg-black/40 border-b border-borderDark px-4 py-3 flex items-center justify-between flex-shrink-0 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-surface border border-borderDark flex items-center justify-center text-sm shadow-[0_0_15px_rgba(0,0,0,0.8)]">🤖</div>
                <div>
                  <h3 className="text-white font-bold text-sm tracking-wide">{isAdmin ? "Dispatch AI" : "CivicBot"}</h3>
                  <p className="text-primary text-[10px] uppercase tracking-widest flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span> ONLINE
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {displayMessages.length > 0 && (
                  <button onClick={handleClear} className="text-gray-400 hover:text-red-400 text-sm transition-colors" title="Clear chat">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                )}
                <button onClick={() => setIsExpanded(!isExpanded)} className="text-gray-400 hover:text-white transition-colors" title={isExpanded ? "Minimize" : "Expand"}>
                  {isExpanded ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 11l3-3m0 0l3 3m-3-3v8m0-13a9 9 0 110 18 9 9 0 010-18z" /></svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                  )}
                </button>
                <button onClick={() => { setIsOpen(false); setIsExpanded(false); }} className="text-gray-400 hover:text-white transition-colors ml-1">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Messages Body */}
            <div className={`flex-1 overflow-y-auto p-4 space-y-4 ${isExpanded ? 'min-h-[300px]' : 'min-h-0'}`}>
              {displayMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center animate-fade-in">
                  <div className="w-16 h-16 rounded-2xl bg-surface border border-borderDark flex items-center justify-center text-3xl mb-4 shadow-glass">👋</div>
                  <h4 className="text-white font-bold text-lg">{isAdmin ? "System Online, Admin." : "Hello, Citizen!"}</h4>
                  <p className="text-secondary text-sm mt-2 max-w-[250px] mb-6">{isAdmin ? "Ask me to summarize active ticket queues, flag urgent dispatch needs, or check overdue SLAs." : "Ask me anything about reporting issues, tracking resolutions, or general platform help."}</p>
                  
                  <div className="grid grid-cols-1 gap-2 w-full max-w-sm px-4">
                    {(isAdmin ? ADMIN_QUICK_PROMPTS : QUICK_PROMPTS).map((p, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(p)}
                        className="text-xs text-left text-gray-300 bg-surface border border-borderDark hover:border-primary/50 hover:text-white px-4 py-2.5 rounded-xl transition-all hover:bg-white/5"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 pb-2">
                  {displayMessages.map((msg, i) => (
                    <div key={i} className={`flex w-full ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      {msg.role === "assistant" && (
                        <div className="w-6 h-6 rounded-full bg-surface border border-borderDark flex items-center justify-center text-[10px] mr-2 flex-shrink-0 mt-1">🤖</div>
                      )}
                      <div
                        className={`max-w-[85%] px-4 py-2.5 text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "bg-primary text-black font-medium rounded-2xl rounded-tr-sm shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                            : "bg-surface border border-borderDark text-gray-200 rounded-2xl rounded-tl-sm"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {isSending && (
                    <div className="flex justify-start">
                      <div className="w-6 h-6 rounded-full bg-surface border border-borderDark flex items-center justify-center text-xs mr-2 flex-shrink-0 mt-1">🤖</div>
                      <div className="bg-surface border border-borderDark px-4 py-3 rounded-2xl rounded-tl-sm flex gap-1.5 items-center h-[42px]">
                        <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                        <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                        <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Contextual Prompts */}
            {displayMessages.length > 0 && !isSending && (
              <div className="px-4 pb-3 flex gap-2 flex-wrap flex-shrink-0">
                {(isAdmin ? ADMIN_QUICK_PROMPTS : QUICK_PROMPTS).slice(0, 2).map((p, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(p)}
                    className="text-[11px] font-medium bg-black/40 border border-borderDark hover:bg-white/10 text-secondary hover:text-white px-3 py-1.5 rounded-full transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}

            {/* Input Bar */}
            <div className="bg-black/60 border-t border-borderDark p-3 flex gap-2 items-center flex-shrink-0 backdrop-blur-md">
              <button 
                onClick={startListening} 
                disabled={isSending || isListening}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all flex-shrink-0 border ${
                  isListening 
                    ? "bg-red-500/20 text-red-400 border-red-500/50 animate-pulse" 
                    : "bg-surface border-borderDark text-gray-400 hover:text-white hover:bg-white/10"
                }`}
                title="Voice Input"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
              </button>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()}
                placeholder={isListening ? "Listening..." : (isAdmin ? "Message Dispatch AI..." : "Message CivicBot...")}
                disabled={isSending || isListening}
                className="flex-1 text-sm bg-surface/50 border border-borderDark text-white placeholder-gray-500 rounded-xl px-4 py-2.5 focus:outline-none focus:border-primary/50 focus:bg-surface disabled:opacity-50 transition-colors"
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || isSending}
                className="w-10 h-10 bg-primary text-black rounded-xl flex items-center justify-center hover:bg-primary-hover disabled:opacity-30 transition-all shadow-[0_0_10px_rgba(59,130,246,0.2)] disabled:shadow-none flex-shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
