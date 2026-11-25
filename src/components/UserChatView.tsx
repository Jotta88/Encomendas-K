import React, { useState, useEffect, useRef } from "react";
import { Send, Check, CheckCheck, MessageCircle } from "lucide-react";
import { SupabaseService } from "../utils/supabase";
import { ChatMessage } from "../types";
import { playOrderChimeSound } from "../utils/soundAlert";

interface UserChatViewProps {
  userEmail: string;
  supabase: SupabaseService;
}

export default function UserChatView({ userEmail, supabase }: UserChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchMessages = async () => {
    const data = await supabase.getChatMessages(userEmail, "admin@karolicias.com.br");
    setMessages(prev => {
      if (JSON.stringify(prev) === JSON.stringify(data)) return prev;
      return data;
    });
    setLoading(false);
    
    // Mark as read what the admin sent & play chime
    const hasUnread = data.some(m => m.receiver_email === userEmail && !m.read);
    if (hasUnread) {
      playOrderChimeSound();
      await supabase.markMessagesAsRead("admin@karolicias.com.br", userEmail);
    }
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(() => {
      if (!document.hidden) fetchMessages();
    }, 5000);
    return () => clearInterval(interval);
  }, [userEmail]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const tempMsg: ChatMessage = {
      id: Date.now().toString(),
      sender_email: userEmail,
      receiver_email: "admin@karolicias.com.br",
      message: newMessage,
      read: false,
      created_at: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, tempMsg]);
    setNewMessage("");

    await supabase.sendMessage(userEmail, "admin@karolicias.com.br", tempMsg.message);
    fetchMessages();
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[600px] max-h-[70vh] bg-white rounded-3xl border border-pink-200 overflow-hidden shadow-3xs">
      <div className="bg-gradient-to-r from-pink-500 to-amber-500 p-4 text-white flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center shrink-0 relative">
            <MessageCircle className="w-5 h-5 text-white" />
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-pink-500 shadow-2xs" title="Cliente Conectado" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm">Atendimento Karolícias</h3>
            <p className="text-xs text-pink-100 opacity-90">Nossa equipe responde em breve.</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-white/20 backdrop-blur-xs px-2.5 py-1 rounded-full text-[10px] font-bold text-white border border-white/20">
          <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          <span>Cliente Logado</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#f8f7f4] relative">
        {messages.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center flex-col text-gray-400 p-6 text-center">
             <MessageCircle className="w-12 h-12 mb-3 opacity-20" />
             <p className="text-sm font-medium">Nenhuma mensagem ainda.</p>
             <p className="text-xs">Mande um "Olá!" para nossa equipe.</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.sender_email === userEmail;
            const msgKey = msg.id ? `msg_${msg.id}` : `msg_${msg.sender_email}_${msg.created_at || idx}_${idx}`;
            return (
              <div key={msgKey} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <div 
                  className={`max-w-[80%] px-4 py-2 rounded-2xl ${
                    isMe 
                      ? 'bg-pink-500 text-white rounded-tr-sm' 
                      : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm'
                  }`}
                >
                  <p className="text-sm break-words">{msg.message}</p>
                </div>
                <div className="flex items-center gap-1.5 mt-1 px-1 text-[10px] text-gray-400 font-medium">
                  {!msg.read && (
                    <span className="w-2 h-2 bg-red-500 rounded-full inline-block animate-pulse shrink-0" title="Mensagem não lida" />
                  )}
                  <span>{new Date(msg.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  {isMe && (
                    msg.read ? <CheckCheck className="w-3 h-3 text-blue-400" /> : <Check className="w-3 h-3 text-gray-400" />
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-pink-100 flex items-center gap-2 shrink-0">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Digite sua mensagem..."
          className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500 transition-colors"
        />
        <button
          type="submit"
          disabled={!newMessage.trim()}
          className="w-12 h-12 bg-pink-500 hover:bg-pink-600 disabled:bg-pink-200 disabled:cursor-not-allowed text-white rounded-xl flex items-center justify-center transition-colors shrink-0"
        >
          <Send className="w-5 h-5 ml-1" />
        </button>
      </form>
    </div>
  );
}
