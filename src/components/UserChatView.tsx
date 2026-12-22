import React, { useState, useEffect, useRef } from "react";
import { Send, Check, CheckCheck, MessageCircle, User } from "lucide-react";
import { SupabaseService } from "../utils/supabase";
import { ChatMessage } from "../types";
import { playOrderChimeSound } from "../utils/soundAlert";

interface UserChatViewProps {
  userEmail: string;
  supabase: SupabaseService;
  userName?: string | null;
  userAvatarUrl?: string | null;
}

export default function UserChatView({
  userEmail,
  supabase,
  userName,
  userAvatarUrl
}: UserChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sendError, setSendError] = useState<string | null>(null);
  const [currentAvatar, setCurrentAvatar] = useState<string | null>(userAvatarUrl || null);
  const [currentName, setCurrentName] = useState<string | null>(userName || null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const normalizedUserEmail = (userEmail || "").trim().toLowerCase();

  useEffect(() => {
    if (userAvatarUrl !== undefined) setCurrentAvatar(userAvatarUrl || null);
  }, [userAvatarUrl]);

  useEffect(() => {
    if (userName !== undefined) setCurrentName(userName || null);
  }, [userName]);

  useEffect(() => {
    const cleanEmail = normalizedUserEmail;
    const localPart = cleanEmail.split("@")[0];
    supabase.getAppUsers().then(users => {
      const found =
        users.find(u => String(u.email || "").trim().toLowerCase() === cleanEmail) ||
        users.find(u => String(u.email || "").trim().toLowerCase() === localPart);
      if (found) {
        if (found.avatar_url) setCurrentAvatar(found.avatar_url);
        if (found.nome || found.name) setCurrentName(found.nome || found.name);
      }
    }).catch(() => {});

    const handleProfileUpdated = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail) return;
      const updatedEmail = String(detail.email || "").trim().toLowerCase();
      if (updatedEmail === cleanEmail || updatedEmail === localPart) {
        if (detail.avatar_url !== undefined) setCurrentAvatar(detail.avatar_url || null);
        if (detail.nome !== undefined) setCurrentName(detail.nome || null);
      }
    };

    window.addEventListener("karolicias_profile_updated", handleProfileUpdated);
    return () => {
      window.removeEventListener("karolicias_profile_updated", handleProfileUpdated);
    };
  }, [normalizedUserEmail, supabase]);

  const fetchMessages = async () => {
    const data = await supabase.getChatMessages(normalizedUserEmail, "admin@karolicias.com.br");
    setMessages(prev => {
      if (JSON.stringify(prev) === JSON.stringify(data)) return prev;
      return data;
    });
    setLoading(false);
    
    // Mark as read what the admin sent & play chime
    const hasUnread = data.some(
      m => (m.receiver_email || "").trim().toLowerCase() === normalizedUserEmail && !m.read
    );
    if (hasUnread) {
      playOrderChimeSound();
      await supabase.markMessagesAsRead("admin@karolicias.com.br", normalizedUserEmail);
    }
  };

  useEffect(() => {
    fetchMessages();

    const handleIncomingRealtime = () => {
      fetchMessages();
    };

    window.addEventListener("karolicias_chat_message", handleIncomingRealtime);
    const interval = setInterval(() => {
      if (!document.hidden) fetchMessages();
    }, 25000);

    return () => {
      window.removeEventListener("karolicias_chat_message", handleIncomingRealtime);
      clearInterval(interval);
    };
  }, [normalizedUserEmail]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = newMessage.trim();
    if (!text) return;
    setSendError(null);

    const tempMsg: ChatMessage = {
      id: Date.now().toString(),
      sender_email: normalizedUserEmail,
      receiver_email: "admin@karolicias.com.br",
      message: text,
      read: false,
      created_at: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, tempMsg]);
    setNewMessage("");

    const ok = await supabase.sendMessage(normalizedUserEmail, "admin@karolicias.com.br", text);
    if (!ok) {
      setSendError("Não foi possível enviar sua mensagem agora. Verifique sua conexão e tente novamente.");
      setMessages(prev => prev.filter(m => m.id !== tempMsg.id));
      setNewMessage(text);
      return;
    }
    fetchMessages();
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1a3d28]"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[600px] max-h-[70vh] bg-white rounded-3xl border border-[#c8993a]/40 overflow-hidden shadow-3xs relative">
      <div className="h-1 w-full natal-stripes-bar shrink-0" />
      
      {/* Header */}
      <div className="natal-pine-bg p-4 text-white flex items-center justify-between gap-3 shrink-0 relative">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/15 border border-[#c8993a]/50 rounded-full flex items-center justify-center shrink-0 relative overflow-hidden p-0.5">
            <img 
              src="/assets/natal-theme/web/17-guirlanda.webp" 
              alt="Karolícias" 
              className="w-full h-full object-contain" 
            />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-white">Atendimento Karolícias</h3>
            <p className="text-xs text-[#fde2ea] opacity-90">Nossa equipe responde em breve.</p>
          </div>
        </div>

        {/* User Badge with Avatar */}
        <div className="flex items-center gap-2 bg-white/15 backdrop-blur-xs pl-1.5 pr-3 py-1 rounded-full text-[11px] font-bold text-[#e5c678] border border-[#c8993a]/40">
          <div className="w-6 h-6 rounded-full bg-[#1a3d28] border border-[#c8993a] overflow-hidden flex items-center justify-center shrink-0 shadow-2xs">
            {currentAvatar ? (
              <img src={currentAvatar} alt="Você" className="w-full h-full object-cover rounded-full" />
            ) : (
              <User className="w-3.5 h-3.5 text-[#e5c678]" />
            )}
          </div>
          <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shrink-0" />
          <span className="max-w-[130px] truncate text-white font-black">{currentName || normalizedUserEmail}</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#fcf7f5] relative">
        {messages.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center flex-col text-gray-400 p-6 text-center">
             <MessageCircle className="w-12 h-12 mb-3 opacity-20" />
             <p className="text-sm font-medium">Nenhuma mensagem ainda.</p>
             <p className="text-xs">Mande um "Olá!" para nossa equipe.</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = (msg.sender_email || "").trim().toLowerCase() === normalizedUserEmail;
            const msgKey = msg.id ? `msg_${msg.id}` : `msg_${msg.sender_email}_${msg.created_at || idx}_${idx}`;
            
            return (
              <div 
                key={msgKey} 
                className={`flex items-end gap-2.5 ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                {/* Admin avatar on the left */}
                {!isMe && (
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-white border border-[#c8993a]/50 flex items-center justify-center p-0.5 shadow-2xs mb-4">
                    <img src="/assets/natal-theme/web/17-guirlanda.webp" alt="Karolícias" className="w-full h-full object-contain" />
                  </div>
                )}

                {/* Message Bubble */}
                <div className={`flex flex-col max-w-[80%] ${isMe ? 'items-end' : 'items-start'}`}>
                  <div 
                    className={`px-4 py-2 rounded-2xl ${
                      isMe 
                        ? 'bg-[#1a3d28] text-white border border-[#c8993a]/40 rounded-tr-sm shadow-sm' 
                        : 'bg-white border border-[#c8993a]/30 text-gray-800 rounded-tl-sm shadow-sm'
                    }`}
                  >
                    <p className="text-sm break-words whitespace-pre-wrap">{msg.message}</p>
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

                {/* User avatar on the right */}
                {isMe && (
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-[#1a3d28] border border-[#c8993a] flex items-center justify-center shadow-2xs mb-4">
                    {currentAvatar ? (
                      <img src={currentAvatar} alt="Você" className="w-full h-full object-cover rounded-full" />
                    ) : (
                      <User className="w-4 h-4 text-[#e5c678]" />
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {sendError && (
        <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-rose-700 text-xs font-bold">
          {sendError}
        </div>
      )}

      {/* Message Input Form */}
      <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-[#c8993a]/25 flex items-center gap-2 shrink-0">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Digite sua mensagem..."
          className="flex-1 bg-[#fcf7f5] border border-[#c8993a]/35 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 focus:border-[#1a3d28] transition-colors"
        />
        <button
          type="submit"
          disabled={!newMessage.trim()}
          className="w-12 h-12 bg-[#1a3d28] hover:bg-[#122b1c] disabled:bg-gray-200 disabled:cursor-not-allowed text-[#e5c678] border border-[#c8993a]/50 rounded-xl flex items-center justify-center transition-colors shrink-0 cursor-pointer shadow-xs"
        >
          <Send className="w-5 h-5 ml-1" />
        </button>
      </form>
    </div>
  );
}
