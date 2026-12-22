import React, { useState, useEffect, useRef } from "react";
import { Send, Check, CheckCheck, MessageCircle, User, ArrowLeft, Search, Wifi } from "lucide-react";
import { SupabaseService } from "../utils/supabase";
import { ChatMessage, OnlineUser } from "../types";
import { playOrderChimeSound } from "../utils/soundAlert";

interface AdminChatViewProps {
  supabase: SupabaseService;
  initialSelectedContact?: string | null;
}

export default function AdminChatView({ supabase, initialSelectedContact }: AdminChatViewProps) {
  const [contacts, setContacts] = useState<any[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [onlineDetailed, setOnlineDetailed] = useState<OnlineUser[]>([]);
  const [selectedContact, setSelectedContact] = useState<string | null>(initialSelectedContact || null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "online" | "unread">("all");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevUnreadTotalRef = useRef<number>(-1);

  const fetchContacts = async () => {
    try {
      const [data, detailedOnline] = await Promise.all([
        supabase.getContactsWithUnread(),
        supabase.getOnlineUsersDetailed()
      ]);

      const currentUnreadTotal = data.reduce((acc: number, c: any) => acc + (c.unreadCount || 0), 0);
      if (currentUnreadTotal > prevUnreadTotalRef.current && prevUnreadTotalRef.current >= 0) {
        playOrderChimeSound();
      }
      prevUnreadTotalRef.current = currentUnreadTotal;

      setOnlineDetailed(detailedOnline);
      const onlineEmails = detailedOnline.map(u => u.email.toLowerCase());
      setOnlineUsers(onlineEmails);

      // Vincular usuários online que ainda não têm mensagens no histórico
      const existingEmails = new Set(data.map((c: any) => c.email.toLowerCase()));
      const mergedContacts = [...data];

      detailedOnline.forEach(onlineUser => {
        const emailLow = onlineUser.email.toLowerCase();
        if (!existingEmails.has(emailLow) && emailLow !== 'admin@karolicias.com.br') {
          mergedContacts.unshift({
            email: onlineUser.email,
            name: onlineUser.name,
            phone: onlineUser.phone,
            unreadCount: 0,
            lastMessageAt: onlineUser.lastActiveAt,
            lastMessageSender: null,
            isOnlineOnly: true
          });
          existingEmails.add(emailLow);
        }
      });

      // Ordenar: primeiro quem tem mensagens não lidas ou está online agora
      mergedContacts.sort((a, b) => {
        const aOnline = onlineEmails.includes(a.email.toLowerCase());
        const bOnline = onlineEmails.includes(b.email.toLowerCase());
        if (a.unreadCount > 0 && b.unreadCount === 0) return -1;
        if (a.unreadCount === 0 && b.unreadCount > 0) return 1;
        if (aOnline && !bOnline) return -1;
        if (!aOnline && bOnline) return 1;
        return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
      });

      setContacts(prev => {
        if (JSON.stringify(prev) === JSON.stringify(mergedContacts)) return prev;
        return mergedContacts;
      });
    } catch (e) {
      console.error("Error fetching contacts/online users:", e);
    } finally {
      setLoadingContacts(false);
    }
  };

  const fetchMessages = async (contactEmail: string) => {
    const data = await supabase.getChatMessages("admin@karolicias.com.br", contactEmail);
    setMessages(prev => {
      if (JSON.stringify(prev) === JSON.stringify(data)) return prev;
      return data;
    });
    setLoadingMessages(false);
    
    // Marcar como lido o que o cliente enviou & tocar o som idêntico ao de nova encomenda
    const hasUnread = data.some(m => m.receiver_email === "admin@karolicias.com.br" && !m.read);
    if (hasUnread) {
      playOrderChimeSound();
      await supabase.markMessagesAsRead(contactEmail, "admin@karolicias.com.br");
      fetchContacts();
    }
  };

  useEffect(() => {
    if (initialSelectedContact) {
      setSelectedContact(initialSelectedContact);
      fetchMessages(initialSelectedContact);
    }
  }, [initialSelectedContact]);

  useEffect(() => {
    fetchContacts();
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchContacts();
        if (selectedContact) {
          fetchMessages(selectedContact);
        }
      }
    }, 12000);
    return () => clearInterval(interval);
  }, [selectedContact]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSelectContact = (email: string) => {
    setSelectedContact(email);
    setLoadingMessages(true);
    fetchMessages(email);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedContact) return;

    const tempMsg: ChatMessage = {
      id: Date.now().toString(),
      sender_email: "admin@karolicias.com.br",
      receiver_email: selectedContact,
      message: newMessage,
      read: false,
      created_at: new Date().toISOString()
    };
    
    setMessages(prev => [...prev, tempMsg]);
    setNewMessage("");

    await supabase.sendMessage("admin@karolicias.com.br", selectedContact, tempMsg.message);
    fetchMessages(selectedContact);
  };

  // Filtragem dos contatos
  const filteredContacts = contacts.filter(contact => {
    const isOnline = onlineUsers.includes(contact.email.toLowerCase());
    const hasUnread = contact.unreadCount > 0;

    if (filterMode === "online" && !isOnline) return false;
    if (filterMode === "unread" && !hasUnread) return false;

    if (contactSearch.trim()) {
      const q = contactSearch.toLowerCase();
      const matchEmail = contact.email.toLowerCase().includes(q);
      const matchName = contact.name && contact.name.toLowerCase().includes(q);
      return matchEmail || matchName;
    }
    return true;
  });

  const selectedOnlineDetails = onlineDetailed.find(u => u.email.toLowerCase() === selectedContact?.toLowerCase());

  return (
    <div className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 rounded-3xl overflow-hidden shadow-3xs flex flex-col md:flex-row h-[720px] max-h-[85vh]">
      {/* Contacts Sidebar */}
      <div className={`w-full md:w-1/3 border-r border-white/40 flex flex-col ${selectedContact ? 'hidden md:flex' : 'flex'}`}>
        
        {/* Header com indicador de quem está online */}
        <div className="p-4 bg-white/60 border-b border-white/40 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-gray-800 flex items-center gap-2 text-sm">
              <MessageCircle className="w-5 h-5 text-pink-600" />
              Atendimentos
            </h3>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-3xs">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span>{onlineDetailed.length} Online Agora</span>
            </div>
          </div>

          {/* Busca rápida */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome ou e-mail..."
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
              className="w-full bg-white/80 border border-pink-100 rounded-xl pl-9 pr-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-pink-500"
            />
          </div>

          {/* Filtros de Lista */}
          <div className="flex items-center gap-1.5 text-[10px] font-black">
            <button
              onClick={() => setFilterMode("all")}
              className={`flex-1 py-1 px-2 rounded-lg transition text-center cursor-pointer ${
                filterMode === "all" ? "bg-pink-600 text-white shadow-xs" : "bg-white/60 text-gray-600 hover:bg-white"
              }`}
            >
              Todos ({contacts.length})
            </button>
            <button
              onClick={() => setFilterMode("online")}
              className={`flex-1 py-1 px-2 rounded-lg transition text-center flex items-center justify-center gap-1 cursor-pointer ${
                filterMode === "online" ? "bg-emerald-600 text-white shadow-xs" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              }`}
            >
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              Online ({onlineDetailed.length})
            </button>
            <button
              onClick={() => setFilterMode("unread")}
              className={`flex-1 py-1 px-2 rounded-lg transition text-center cursor-pointer ${
                filterMode === "unread" ? "bg-red-600 text-white shadow-xs" : "bg-white/60 text-gray-600 hover:bg-white"
              }`}
            >
              Não Lidos
            </button>
          </div>
        </div>

        {/* Lista de Contatos */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/30">
          {loadingContacts ? (
            <div className="p-6 text-center text-gray-500">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-pink-500 mx-auto mb-2"></div>
              <p className="text-xs">Identificando clientes online...</p>
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="p-6 text-center text-gray-500 space-y-1">
              <User className="w-8 h-8 mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-bold text-gray-700">
                {filterMode === "online" ? "Nenhum cliente online no momento" : "Nenhum contato encontrado"}
              </p>
              <p className="text-xs text-gray-400">
                {filterMode === "online" ? "Assim que um cliente abrir o app, ele aparecerá aqui com o ponto verde!" : ""}
              </p>
            </div>
          ) : (
            filteredContacts.map((contact, idx) => {
              const isOnline = onlineUsers.includes(contact.email.toLowerCase());
              const onlineInfo = onlineDetailed.find(u => u.email.toLowerCase() === contact.email.toLowerCase());
              const isWaiting = contact.unreadCount > 0 && contact.lastMessageSender !== 'admin@karolicias.com.br';
              const hasUnread = contact.unreadCount > 0;
              const contactKey = contact.email ? `contact_${contact.email}` : `contact_idx_${idx}`;

              return (
                <button
                  key={contactKey}
                  onClick={() => handleSelectContact(contact.email)}
                  className={`w-full text-left p-3.5 transition-colors flex items-center justify-between cursor-pointer ${
                    selectedContact === contact.email ? 'bg-pink-50/70 border-l-4 border-pink-600' : 'hover:bg-white/40'
                  }`}
                >
                  <div className="flex items-center gap-3 overflow-hidden min-w-0">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shrink-0 relative shadow-3xs border border-pink-100">
                      <User className={`w-5 h-5 ${isOnline ? 'text-emerald-600' : 'text-gray-400'}`} />
                      {hasUnread && (
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-600 rounded-full border-2 border-white animate-pulse shadow-xs" title="Mensagem não lida" />
                      )}
                      {isOnline && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white animate-pulse shadow-xs" title="Online Agora" />
                      )}
                    </div>
                    
                    <div className="overflow-hidden min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-black text-gray-900 truncate">
                          {contact.name || contact.email}
                        </p>
                      </div>
                      
                      {contact.name && (
                        <p className="text-[11px] text-gray-500 truncate">{contact.email}</p>
                      )}

                      <div className="flex items-center gap-1.5 mt-1">
                        {isOnline ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-black text-emerald-800 bg-emerald-100 rounded-full border border-emerald-200">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                            {onlineInfo?.secondsAgo !== undefined && onlineInfo.secondsAgo < 60
                              ? `Online agora (há ${onlineInfo.secondsAgo}s)`
                              : "Online agora"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-medium text-gray-400 bg-gray-100 rounded-full">
                            <span className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
                            Offline
                          </span>
                        )}

                        {contact.isOnlineOnly && (
                          <span className="inline-block px-1.5 py-0.5 text-[9px] font-black text-indigo-700 bg-indigo-50 border border-indigo-100 rounded">
                            Navegando no App
                          </span>
                        )}

                        {isWaiting && (
                          <span className="inline-block px-1.5 py-0.5 text-[9px] font-bold text-amber-800 bg-amber-100 rounded">
                            Aguardando resposta
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0 ml-2">
                    {hasUnread && (
                      <span className="bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                        {contact.unreadCount}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={`flex-1 flex flex-col bg-[#fbfbf9]/80 ${!selectedContact ? 'hidden md:flex' : 'flex'}`}>
        {!selectedContact ? (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-6 text-center">
            <MessageCircle className="w-16 h-16 mb-4 opacity-20 text-pink-600" />
            <p className="text-lg font-black text-gray-700">Selecione um cliente para conversar</p>
            <p className="text-xs text-gray-500 mt-1 max-w-sm">
              Você pode clicar em qualquer cliente que esteja <strong className="text-emerald-700">🟢 Online Agora</strong> na lista ao lado para iniciar um atendimento em tempo real.
            </p>
          </div>
        ) : (
          <>
            <div className="p-4 bg-white/90 border-b border-gray-100 flex items-center justify-between gap-3 shrink-0 shadow-xs">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setSelectedContact(null)}
                  className="md:hidden p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 text-gray-600" />
                </button>
                <div className="w-11 h-11 bg-pink-100 rounded-full flex items-center justify-center shrink-0 relative">
                  <User className="w-5 h-5 text-pink-600" />
                  {onlineUsers.includes(selectedContact.toLowerCase()) && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white animate-pulse shadow-xs" title="Cliente Online" />
                  )}
                </div>
                <div>
                  <h3 className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5">
                    {selectedOnlineDetails?.name || selectedContact}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
                    <span className="text-[11px]">{selectedContact}</span>
                    {selectedOnlineDetails?.phone && (
                      <span className="text-[11px] font-bold text-gray-700">• {selectedOnlineDetails.phone}</span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                {onlineUsers.includes(selectedContact.toLowerCase()) ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-3xs">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                    🟢 Online Agora
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-gray-100 text-gray-500">
                    <span className="w-2 h-2 bg-gray-400 rounded-full" />
                    Offline
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 relative bg-[#f8f7f4]/60">
              {loadingMessages ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-gray-400 p-6 text-center">
                  <MessageCircle className="w-10 h-10 opacity-20 mb-2" />
                  <p className="text-xs font-bold text-gray-600">Nenhuma mensagem neste chat ainda.</p>
                  <p className="text-[11px] text-gray-400">Envie a primeira mensagem abaixo para falar com este cliente.</p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isMe = msg.sender_email === "admin@karolicias.com.br";
                  const msgKey = msg.id ? `msg_${msg.id}` : `msg_${msg.sender_email}_${msg.created_at || idx}_${idx}`;
                  return (
                    <div key={msgKey} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <div 
                        className={`max-w-[80%] px-4 py-2.5 rounded-2xl ${
                          isMe 
                            ? 'bg-pink-600 text-white rounded-tr-sm shadow-sm' 
                            : 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm shadow-sm'
                        }`}
                      >
                        <p className="text-xs sm:text-sm break-words whitespace-pre-wrap font-medium">{msg.message}</p>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 px-1 text-[10px] text-gray-400 font-medium">
                        {!msg.read && (
                          <span className="w-2 h-2 bg-red-500 rounded-full inline-block animate-pulse shrink-0" title="Mensagem não lida" />
                        )}
                        <span>{new Date(msg.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        {isMe && (
                          msg.read ? <CheckCheck className="w-3.5 h-3.5 text-blue-500" /> : <Check className="w-3.5 h-3.5 text-gray-400" />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-3 bg-white/90 border-t border-gray-100 flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Digite sua resposta para o cliente..."
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500 transition-colors"
              />
              <button
                type="submit"
                disabled={!newMessage.trim()}
                className="w-12 h-12 bg-pink-600 hover:bg-pink-700 disabled:bg-pink-300 disabled:cursor-not-allowed text-white rounded-xl flex items-center justify-center transition-colors shrink-0 shadow-sm cursor-pointer"
              >
                <Send className="w-4 h-4 ml-0.5" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
