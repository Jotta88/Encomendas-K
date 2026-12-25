import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Send,
  Check,
  CheckCheck,
  MessageCircle,
  User,
  ArrowLeft,
  Search,
  MessageSquarePlus,
  X,
  RefreshCw,
  Phone,
  Users
} from "lucide-react";
import { SupabaseService, isAdminTeamEmail, getUserProfileLookupKeys } from "../utils/supabase";
import { ChatMessage, OnlineUser } from "../types";
import { playOrderChimeSound } from "../utils/soundAlert";

interface AdminChatViewProps {
  supabase: SupabaseService;
  initialSelectedContact?: string | null;
  knownContacts?: any[];
  loggedUserEmail?: string | null;
  loggedUserName?: string | null;
  loggedUserAvatar?: string | null;
}

interface UnifiedChatContact {
  email: string;
  name: string;
  phone: string;
  unreadCount: number;
  lastMessageAt: string | null;
  lastMessageSender: string | null;
  lastMessageText: string;
  hasChatHistory: boolean;
  isOnline: boolean;
  secondsAgo?: number;
  isRegistered: boolean;
  isSyntheticOrderContact: boolean;
  avatar_url?: string;
}

const normalizeSearchText = (value: string): string =>
  (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const digitsOnly = (value: string): string => (value || "").replace(/\D/g, "");

const getWhatsAppUrl = (phone: string, clientName?: string): string | null => {
  const digits = digitsOnly(phone);
  if (digits.length < 8) return null;
  const normalized = digits.startsWith("55") && digits.length >= 12 ? digits : `55${digits}`;
  const greeting = clientName
    ? `Olá ${clientName}, aqui é da equipe Karolícias!`
    : "Olá, aqui é da equipe Karolícias!";
  return `https://wa.me/${normalized}?text=${encodeURIComponent(greeting)}`;
};

export default function AdminChatView({
  supabase,
  initialSelectedContact,
  knownContacts,
  loggedUserEmail,
  loggedUserName,
  loggedUserAvatar
}: AdminChatViewProps) {
  const currentManagerEmail = (loggedUserEmail || "admin@karolicias.com.br").trim().toLowerCase();
  const [contacts, setContacts] = useState<any[]>([]);
  const [directoryUsers, setDirectoryUsers] = useState<any[]>(knownContacts || []);
  const [avatarsByEmail, setAvatarsByEmail] = useState<Record<string, any>>({});
  const [loadingDirectory, setLoadingDirectory] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [onlineDetailed, setOnlineDetailed] = useState<OnlineUser[]>([]);
  const [selectedContact, setSelectedContact] = useState<string | null>(
    initialSelectedContact ? initialSelectedContact.trim().toLowerCase() : null
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "online" | "unread" | "contacts">("all");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const prevUnreadTotalRef = useRef<number>(-1);

  useEffect(() => {
    supabase.getUserAvatarsMap().then(map => {
      if (map) setAvatarsByEmail(map);
    }).catch(() => {});
  }, [supabase, loggedUserAvatar]);

  useEffect(() => {
    if (knownContacts && knownContacts.length > 0) {
      setDirectoryUsers(knownContacts);
    }
  }, [knownContacts]);

  const loadDirectoryUsers = async (forceFetch = false) => {
    if (!forceFetch && knownContacts && knownContacts.length > 0) return;
    setLoadingDirectory(true);
    try {
      const users = await supabase.getAppUsers();
      if (users && users.length > 0) {
        setDirectoryUsers(prev => {
          const map = new Map<string, any>();
          prev.forEach(u => {
            const k = String(u.email || u.nome || "").trim().toLowerCase();
            if (k) map.set(k, u);
          });
          users.forEach(u => {
            const k = String(u.email || u.nome || "").trim().toLowerCase();
            if (k) map.set(k, { ...map.get(k), ...u });
          });
          return Array.from(map.values());
        });
      }
    } catch (e) {
      console.error("Error loading contact directory:", e);
    } finally {
      setLoadingDirectory(false);
    }
  };

  useEffect(() => {
    loadDirectoryUsers(false);

    const handleProfileUpdated = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail?.email) return;
      const updatedEmail = String(detail.email).trim().toLowerCase();
      setDirectoryUsers(prev =>
        prev.map(u => {
          const uEmail = String(u.email || "").trim().toLowerCase();
          if (uEmail === updatedEmail) {
            return {
              ...u,
              ...(detail.nome ? { nome: detail.nome } : {}),
              ...(detail.telefone ? { telefone: detail.telefone } : {}),
              ...(detail.avatar_url !== undefined ? { avatar_url: detail.avatar_url } : {})
            };
          }
          return u;
        })
      );
      fetchContacts();
    };

    window.addEventListener("karolicias_profile_updated", handleProfileUpdated);
    return () => {
      window.removeEventListener("karolicias_profile_updated", handleProfileUpdated);
    };
  }, []);

  const fetchContacts = async (forceRefresh = false) => {
    try {
      const [data, detailedOnline] = await Promise.all([
        supabase.getContactsWithUnread(forceRefresh),
        supabase.getOnlineUsersDetailed(forceRefresh)
      ]);

      const currentUnreadTotal = data.reduce((acc: number, c: any) => acc + (c.unreadCount || 0), 0);
      if (currentUnreadTotal > prevUnreadTotalRef.current && prevUnreadTotalRef.current >= 0) {
        playOrderChimeSound();
      }
      prevUnreadTotalRef.current = currentUnreadTotal;

      setOnlineDetailed(detailedOnline);
      const onlineEmails = detailedOnline.map(u => u.email.trim().toLowerCase());
      setOnlineUsers(onlineEmails);

      setContacts(prev => {
        if (JSON.stringify(prev) === JSON.stringify(data)) return prev;
        return data;
      });
    } catch (e) {
      console.error("Error fetching contacts/online users:", e);
    } finally {
      setLoadingContacts(false);
    }
  };

  const fetchMessages = async (contactEmail: string) => {
    const cleanEmail = (contactEmail || "").trim().toLowerCase();
    if (!cleanEmail) return;
    const isTeammateThread = isAdminTeamEmail(cleanEmail);
    const data = await supabase.getChatMessages(
      isTeammateThread ? currentManagerEmail : "admin@karolicias.com.br",
      cleanEmail
    );
    setMessages(prev => {
      if (JSON.stringify(prev) === JSON.stringify(data)) return prev;
      return data;
    });
    setLoadingMessages(false);

    // Marcar como lido o que o contato enviou & tocar o som
    const hasUnread = data.some(m => {
      const s = (m.sender_email || "").trim().toLowerCase();
      const r = (m.receiver_email || "").trim().toLowerCase();
      if (m.read) return false;
      if (isTeammateThread) {
        return s !== currentManagerEmail && (r === currentManagerEmail || r === "admin@karolicias.com.br");
      }
      return s === cleanEmail && isAdminTeamEmail(r);
    });
    if (hasUnread) {
      playOrderChimeSound();
      await supabase.markMessagesAsRead(cleanEmail, isTeammateThread ? currentManagerEmail : "admin@karolicias.com.br");
      fetchContacts(true);
    }
  };

  useEffect(() => {
    if (initialSelectedContact) {
      const clean = initialSelectedContact.trim().toLowerCase();
      setSelectedContact(clean);
      setLoadingMessages(true);
      fetchMessages(clean);
    }
  }, [initialSelectedContact]);

  useEffect(() => {
    fetchContacts(false);

    const handleIncomingRealtime = () => {
      fetchContacts(true);
      if (selectedContact) {
        fetchMessages(selectedContact);
      }
    };

    window.addEventListener("karolicias_chat_message", handleIncomingRealtime);
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchContacts(false);
        if (selectedContact) {
          fetchMessages(selectedContact);
        }
      }
    }, 25000);

    return () => {
      window.removeEventListener("karolicias_chat_message", handleIncomingRealtime);
      clearInterval(interval);
    };
  }, [selectedContact]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSelectContact = (email: string) => {
    const clean = (email || "").trim().toLowerCase();
    if (!clean) return;
    setSelectedContact(clean);
    setSendError(null);
    setLoadingMessages(true);
    fetchMessages(clean);
  };

  const handleOpenNewChatSearch = () => {
    setFilterMode("contacts");
    setSelectedContact(null);
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = newMessage.trim();
    if (!text || !selectedContact) return;
    setSendError(null);

    const tempMsg: ChatMessage = {
      id: Date.now().toString(),
      sender_email: currentManagerEmail,
      receiver_email: selectedContact,
      message: text,
      read: false,
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, tempMsg]);
    setNewMessage("");

    const ok = await supabase.sendMessage(currentManagerEmail, selectedContact, text);
    if (!ok) {
      setSendError("Não foi possível enviar a mensagem. Verifique a conexão e tente novamente.");
      setMessages(prev => prev.filter(m => m.id !== tempMsg.id));
      setNewMessage(text);
      return;
    }
    await Promise.all([fetchMessages(selectedContact), fetchContacts()]);
  };

  // Diretório unificado: cadastros (app_users + pedidos/SAKS) + conversas + usuários online
  const { allDirectoryContacts, directoryMap } = useMemo(() => {
    const map = new Map<string, UnifiedChatContact>();

    const ensureEntry = (rawEmail: string): UnifiedChatContact | null => {
      const email = (rawEmail || "").trim().toLowerCase();
      if (!email || email === "admin@karolicias.com.br" || email === currentManagerEmail) return null;
      if (currentManagerEmail === "sofia@karolicias.com.br" && (email === "sofia.karolicias" || email === "sofia")) return null;
      if (!map.has(email)) {
        map.set(email, {
          email,
          name: "",
          phone: "",
          unreadCount: 0,
          lastMessageAt: null,
          lastMessageSender: null,
          lastMessageText: "",
          hasChatHistory: false,
          isOnline: false,
          isRegistered: false,
          isSyntheticOrderContact: false,
          avatar_url: ""
        });
      }
      return map.get(email)!;
    };

    // 1. Contatos conhecidos (app_users + pedidos/SAKS)
    directoryUsers.forEach(u => {
      const email = String(u.email || "").trim().toLowerCase();
      if (!email || email === "admin@karolicias.com.br") return;
      const entry = ensureEntry(email);
      if (!entry) return;

      const isSynthetic =
        String(u.id || "").startsWith("ord_") ||
        String(u.id || "").startsWith("sak_") ||
        email.endsWith("@cliente.com");

      const cleanName = String(u.nome || u.name || "").trim();
      const rawPhone = String(u.telefone || u.phone || "").trim();
      const cleanPhone = rawPhone && rawPhone !== "Não informado" ? rawPhone : "";

      if (cleanName && (!entry.name || entry.isSyntheticOrderContact)) {
        entry.name = cleanName;
      }
      if (cleanPhone && (!entry.phone || entry.isSyntheticOrderContact)) {
        entry.phone = cleanPhone;
      }
      if (u.avatar_url && (!entry.avatar_url || entry.isSyntheticOrderContact)) {
        entry.avatar_url = u.avatar_url;
      }
      if (!isSynthetic) {
        entry.isRegistered = true;
        entry.isSyntheticOrderContact = false;
      } else if (!entry.isRegistered) {
        entry.isSyntheticOrderContact = true;
      }
    });

    // 2. Histórico de conversas no chat
    contacts.forEach(c => {
      const entry = ensureEntry(c.email);
      if (!entry) return;
      entry.hasChatHistory = true;
      entry.unreadCount = c.unreadCount || 0;
      entry.lastMessageAt = c.lastMessageAt || null;
      entry.lastMessageSender = c.lastMessageSender || null;
      entry.lastMessageText = c.lastMessageText || "";
      if (c.name && !entry.name) entry.name = c.name;
      if (c.phone && !entry.phone) entry.phone = c.phone;
      if (c.avatar_url) entry.avatar_url = c.avatar_url;
    });

    // 3. Usuários online agora
    onlineDetailed.forEach(ou => {
      const entry = ensureEntry(ou.email);
      if (!entry) return;
      entry.isOnline = true;
      entry.secondsAgo = ou.secondsAgo;
      if (!entry.lastMessageAt) {
        entry.lastMessageAt = ou.lastActiveAt;
      }
      if (ou.name && !entry.name) entry.name = ou.name;
      if (ou.phone && !entry.phone) entry.phone = ou.phone;
      if (ou.avatar_url) entry.avatar_url = ou.avatar_url;
    });

    const list = Array.from(map.values());
    return { allDirectoryContacts: list, directoryMap: map };
  }, [directoryUsers, contacts, onlineDetailed]);

  const matchesSearch = (contact: UnifiedChatContact, rawQuery: string): boolean => {
    const qNorm = normalizeSearchText(rawQuery);
    if (!qNorm) return true;
    const qDigits = digitsOnly(rawQuery);

    const nameNorm = normalizeSearchText(contact.name);
    const emailNorm = normalizeSearchText(contact.email);
    const phoneNorm = normalizeSearchText(contact.phone);
    const phoneDigits = digitsOnly(contact.phone);

    if (nameNorm.includes(qNorm) || emailNorm.includes(qNorm) || phoneNorm.includes(qNorm)) {
      return true;
    }
    if (qDigits.length >= 3 && phoneDigits.includes(qDigits)) {
      return true;
    }
    return false;
  };

  // Conversas ativas (quem já trocou mensagem, está online agora, ou está selecionado)
  const conversationContacts = useMemo(() => {
    return allDirectoryContacts
      .filter(c => c.hasChatHistory || c.isOnline || c.email === selectedContact)
      .sort((a, b) => {
        if (a.unreadCount > 0 && b.unreadCount === 0) return -1;
        if (a.unreadCount === 0 && b.unreadCount > 0) return 1;
        if (a.isOnline && !b.isOnline) return -1;
        if (!a.isOnline && b.isOnline) return 1;
        const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        return bTime - aTime;
      });
  }, [allDirectoryContacts, selectedContact]);

  // Todos os contatos ordenados (cadastrados primeiro, depois alfabético)
  const sortedDirectoryContacts = useMemo(() => {
    return [...allDirectoryContacts].sort((a, b) => {
      if (a.isOnline && !b.isOnline) return -1;
      if (!a.isOnline && b.isOnline) return 1;
      if (a.isRegistered && !b.isRegistered) return -1;
      if (!a.isRegistered && b.isRegistered) return 1;
      const aLabel = (a.name || a.email).toLowerCase();
      const bLabel = (b.name || b.email).toLowerCase();
      return aLabel.localeCompare(bLabel);
    });
  }, [allDirectoryContacts]);

  const unreadContactsCount = useMemo(
    () => conversationContacts.filter(c => c.unreadCount > 0).length,
    [conversationContacts]
  );

  const hasSearchQuery = contactSearch.trim().length > 0;

  const filteredPrimaryList = useMemo(() => {
    if (filterMode === "contacts") {
      return sortedDirectoryContacts.filter(c => matchesSearch(c, contactSearch));
    }
    return conversationContacts.filter(c => {
      if (filterMode === "online" && !c.isOnline) return false;
      if (filterMode === "unread" && c.unreadCount <= 0) return false;
      return matchesSearch(c, contactSearch);
    });
  }, [filterMode, sortedDirectoryContacts, conversationContacts, contactSearch]);

  // Quando o usuário digita na busca estando na aba "Conversas", mostrar também contatos que ainda não têm conversa
  const matchingNewContactsForSearch = useMemo(() => {
    if (filterMode !== "all" || !hasSearchQuery) return [];
    const activeSet = new Set(filteredPrimaryList.map(c => c.email));
    return sortedDirectoryContacts.filter(
      c => !activeSet.has(c.email) && matchesSearch(c, contactSearch)
    );
  }, [filterMode, hasSearchQuery, filteredPrimaryList, sortedDirectoryContacts, contactSearch]);

  // Opção estilo Telegram para chamar exatamente o usuário/e-mail digitado caso não exista na lista
  const customDirectContactCandidate = useMemo(() => {
    const trimmed = contactSearch.trim().toLowerCase();
    if (trimmed.length < 3 || /\s/.test(trimmed)) return null;
    if (trimmed === "admin@karolicias.com.br") return null;
    if (directoryMap.has(trimmed)) return null;
    return trimmed;
  }, [contactSearch, directoryMap]);

  const selectedContactDetails = selectedContact ? directoryMap.get(selectedContact) || null : null;
  const selectedOnlineDetails = onlineDetailed.find(
    u => u.email.trim().toLowerCase() === selectedContact?.toLowerCase()
  );

  const renderContactRow = (contact: UnifiedChatContact, idx: number, badgeLabel?: string) => {
    const isOnline = contact.isOnline;
    const isWaiting = contact.unreadCount > 0 && !isAdminTeamEmail(contact.lastMessageSender);
    const hasUnread = contact.unreadCount > 0;
    const isSelected = selectedContact === contact.email;
    const contactKey = contact.email ? `contact_${contact.email}` : `contact_idx_${idx}`;

    return (
      <button
        key={contactKey}
        type="button"
        onClick={() => handleSelectContact(contact.email)}
        className={`w-full text-left p-3.5 transition-colors flex items-center justify-between cursor-pointer ${
          isSelected ? "bg-pink-50/80 border-l-4 border-pink-600" : "hover:bg-white/50"
        }`}
      >
        <div className="flex items-center gap-3 overflow-hidden min-w-0">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shrink-0 relative shadow-3xs border border-pink-100">
            <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
              {contact.avatar_url ? (
                <img
                  src={contact.avatar_url}
                  alt={contact.name || contact.email}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className={`w-5 h-5 ${isOnline ? "text-emerald-600" : contact.isRegistered ? "text-pink-500" : "text-gray-400"}`} />
              )}
            </div>
            {hasUnread && (
              <span
                className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-600 rounded-full border-2 border-white animate-pulse shadow-xs"
                title="Mensagem não lida"
              />
            )}
            {isOnline && (
              <span
                className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white animate-pulse shadow-xs"
                title="Online Agora"
              />
            )}
          </div>

          <div className="overflow-hidden min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-black text-gray-900 truncate">
                {contact.name || contact.email}
              </p>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-gray-500 truncate">
              {contact.name && <span className="truncate">{contact.email}</span>}
              {contact.phone && (
                <span className="text-[10px] text-gray-400 truncate">
                  {contact.name ? `• ${contact.phone}` : contact.phone}
                </span>
              )}
            </div>

            {contact.lastMessageText && (
              <p className="text-[11px] text-gray-600 truncate mt-0.5 font-medium">
                {isAdminTeamEmail(contact.lastMessageSender) && !isAdminTeamEmail(contact.email) ? "Equipe: " : contact.lastMessageSender === currentManagerEmail ? "Você: " : ""}
                {contact.lastMessageText}
              </p>
            )}

            <div className="flex items-center flex-wrap gap-1.5 mt-1">
              {isOnline ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-black text-emerald-800 bg-emerald-100 rounded-full border border-emerald-200">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                  {contact.secondsAgo !== undefined && contact.secondsAgo < 60
                    ? `Online agora (há ${contact.secondsAgo}s)`
                    : "Online agora"}
                </span>
              ) : contact.hasChatHistory ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-medium text-gray-400 bg-gray-100 rounded-full">
                  <span className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
                  Offline
                </span>
              ) : contact.isRegistered ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold text-pink-700 bg-pink-50 border border-pink-100 rounded-full">
                  Cadastrado • Iniciar chat
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded-full">
                  Via pedido • Chamar
                </span>
              )}

              {badgeLabel && (
                <span className="inline-block px-1.5 py-0.5 text-[9px] font-black text-indigo-700 bg-indigo-50 border border-indigo-100 rounded">
                  {badgeLabel}
                </span>
              )}

              {isOnline && !contact.hasChatHistory && (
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
  };

  return (
    <div className="bg-[#f0ece5]/90 backdrop-blur-md border border-white/50 rounded-3xl overflow-hidden shadow-3xs flex flex-col md:flex-row h-[720px] max-h-[85vh]">
      {/* Contacts Sidebar */}
      <div className={`w-full md:w-1/3 border-r border-white/40 flex flex-col ${selectedContact ? "hidden md:flex" : "flex"}`}>
        {/* Header com indicador de quem está online + Nova Conversa */}
        <div className="p-4 bg-white/60 border-b border-white/40 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-black text-gray-800 flex items-center gap-2 text-sm">
              <MessageCircle className="w-5 h-5 text-pink-600" />
              Atendimentos
            </h3>
            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-3xs">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <span>{onlineDetailed.length} Online</span>
              </div>
              <button
                type="button"
                onClick={handleOpenNewChatSearch}
                className="p-1.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl transition shadow-xs cursor-pointer"
                title="Nova conversa (buscar qualquer contato)"
              >
                <MessageSquarePlus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  loadDirectoryUsers(true);
                  fetchContacts();
                }}
                className="p-1.5 bg-white hover:bg-pink-50 text-gray-600 border border-pink-100 rounded-xl transition cursor-pointer"
                title="Atualizar contatos e mensagens"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingDirectory ? "animate-spin text-pink-600" : ""}`} />
              </button>
            </div>
          </div>

          {/* Busca rápida estilo WhatsApp/Telegram */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Buscar contato por nome, usuário ou telefone..."
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
              className="w-full bg-white/90 border border-pink-100 rounded-xl pl-9 pr-8 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-500/30 focus:border-pink-400"
            />
            {contactSearch && (
              <button
                type="button"
                onClick={() => setContactSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                title="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filtros de Lista */}
          <div className="grid grid-cols-4 gap-1 text-[10px] font-black">
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className={`py-1.5 px-1.5 rounded-lg transition text-center cursor-pointer truncate ${
                filterMode === "all" ? "bg-pink-600 text-white shadow-xs" : "bg-white/60 text-gray-600 hover:bg-white"
              }`}
            >
              Conversas ({conversationContacts.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("contacts")}
              className={`py-1.5 px-1.5 rounded-lg transition text-center flex items-center justify-center gap-1 cursor-pointer truncate ${
                filterMode === "contacts" ? "bg-indigo-600 text-white shadow-xs" : "bg-white/60 text-indigo-700 hover:bg-white"
              }`}
            >
              <Users className="w-3 h-3 shrink-0" />
              <span>Contatos ({allDirectoryContacts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("online")}
              className={`py-1.5 px-1.5 rounded-lg transition text-center flex items-center justify-center gap-1 cursor-pointer truncate ${
                filterMode === "online" ? "bg-emerald-600 text-white shadow-xs" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              }`}
            >
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shrink-0" />
              <span>Online ({onlineDetailed.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("unread")}
              className={`py-1.5 px-1.5 rounded-lg transition text-center cursor-pointer truncate ${
                filterMode === "unread" ? "bg-red-600 text-white shadow-xs" : "bg-white/60 text-gray-600 hover:bg-white"
              }`}
            >
              Não Lidos{unreadContactsCount > 0 ? ` (${unreadContactsCount})` : ""}
            </button>
          </div>
        </div>

        {/* Lista de Contatos */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/30">
          {loadingContacts && allDirectoryContacts.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-pink-500 mx-auto mb-2"></div>
              <p className="text-xs">Carregando contatos e atendimentos...</p>
            </div>
          ) : filteredPrimaryList.length === 0 && matchingNewContactsForSearch.length === 0 && !customDirectContactCandidate ? (
            <div className="p-6 text-center text-gray-500 space-y-2">
              <User className="w-8 h-8 mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-bold text-gray-700">
                {filterMode === "online"
                  ? "Nenhum cliente online no momento"
                  : filterMode === "unread"
                  ? "Nenhuma mensagem não lida"
                  : "Nenhum contato encontrado"}
              </p>
              <p className="text-xs text-gray-400">
                {filterMode === "online"
                  ? "Assim que um cliente abrir o app, ele aparecerá aqui com o ponto verde!"
                  : "Você pode buscar qualquer cliente na aba Contatos para iniciar uma conversa."}
              </p>
              {filterMode === "all" && !hasSearchQuery && (
                <button
                  type="button"
                  onClick={handleOpenNewChatSearch}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-pink-600 text-white text-xs font-black rounded-xl hover:bg-pink-700 transition cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Buscar Contato para Chamar</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {filteredPrimaryList.map((contact, idx) => renderContactRow(contact, idx))}

              {matchingNewContactsForSearch.length > 0 && (
                <>
                  <div className="px-3.5 py-2 bg-indigo-50/80 text-[10px] font-black uppercase tracking-wider text-indigo-800 flex items-center justify-between">
                    <span>Contatos (Iniciar nova conversa)</span>
                    <span>{matchingNewContactsForSearch.length}</span>
                  </div>
                  {matchingNewContactsForSearch.map((contact, idx) =>
                    renderContactRow(contact, idx + 10000)
                  )}
                </>
              )}

              {customDirectContactCandidate && (filterMode === "all" || filterMode === "contacts") && (
                <button
                  type="button"
                  onClick={() => handleSelectContact(customDirectContactCandidate)}
                  className="w-full text-left p-3.5 bg-pink-50/60 hover:bg-pink-100/70 transition-colors flex items-center gap-3 cursor-pointer"
                >
                  <div className="w-10 h-10 bg-pink-600 text-white rounded-full flex items-center justify-center shrink-0 shadow-xs">
                    <MessageSquarePlus className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-pink-900 truncate">
                      Chamar usuário &ldquo;{customDirectContactCandidate}&rdquo;
                    </p>
                    <p className="text-[11px] text-pink-700 truncate">
                      Abrir chat direto e enviar mensagem
                    </p>
                  </div>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={`flex-1 flex flex-col bg-[#fbfbf9]/80 ${!selectedContact ? "hidden md:flex" : "flex"}`}>
        {!selectedContact ? (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-6 text-center">
            <MessageCircle className="w-16 h-16 mb-4 opacity-20 text-pink-600" />
            <p className="text-lg font-black text-gray-700">Selecione um cliente para conversar</p>
            <p className="text-xs text-gray-500 mt-1 max-w-sm">
              Busque qualquer contato pelo nome, usuário ou telefone na barra lateral — mesmo que o cliente ainda não tenha enviado mensagem.
            </p>
            <button
              type="button"
              onClick={handleOpenNewChatSearch}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-black rounded-xl shadow-sm transition cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Buscar Contato e Enviar Mensagem</span>
            </button>
          </div>
        ) : (
          <>
            <div className="p-4 bg-white/90 border-b border-gray-100 flex items-center justify-between gap-3 shrink-0 shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedContact(null)}
                  className="md:hidden p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4 text-gray-600" />
                </button>
                <div className="w-11 h-11 bg-pink-100 rounded-full flex items-center justify-center shrink-0 relative">
                  <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                    {selectedContactDetails?.avatar_url || selectedOnlineDetails?.avatar_url ? (
                      <img
                        src={selectedContactDetails?.avatar_url || selectedOnlineDetails?.avatar_url}
                        alt={selectedContactDetails?.name || selectedContact}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-pink-600" />
                    )}
                  </div>
                  {onlineUsers.includes(selectedContact.toLowerCase()) && (
                    <span
                      className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white animate-pulse shadow-xs"
                      title="Cliente Online"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5 truncate">
                    {selectedContactDetails?.name || selectedOnlineDetails?.name || selectedContact}
                  </h3>
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-0.5 text-xs text-gray-500">
                    <span className="text-[11px] truncate">{selectedContact}</span>
                    {(() => {
                      const activePhone = selectedContactDetails?.phone || selectedOnlineDetails?.phone || "";
                      const activeName = selectedContactDetails?.name || selectedOnlineDetails?.name || "";
                      const whatsappUrl = activePhone ? getWhatsAppUrl(activePhone, activeName) : null;
                      if (!activePhone) return null;
                      return (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-gray-700 inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 text-gray-400" />
                            {activePhone}
                          </span>
                          {whatsappUrl && (
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Chamar ${activeName || activePhone} no WhatsApp`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white text-[10px] font-black shadow-2xs transition-colors"
                            >
                              <svg
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                className="w-3 h-3 shrink-0"
                                aria-hidden="true"
                              >
                                <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1.016-.328-1.734-.641-3.047-1.313-5.031-4.375-5.188-4.578-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375s.406 0 .578.016c.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.313 2.375 1.469.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.719.813 2.016.953.297.141.484.219.563.344.078.125.078.719-.172 1.422z" />
                              </svg>
                              <span>WhatsApp</span>
                            </a>
                          )}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </div>

              <div className="shrink-0">
                {onlineUsers.includes(selectedContact.toLowerCase()) ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-3xs">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                    Online Agora
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-gray-100 text-gray-500">
                    <span className="w-2 h-2 bg-gray-400 rounded-full" />
                    Offline
                  </span>
                )}
              </div>
            </div>

            {selectedContactDetails?.isSyntheticOrderContact && (
              <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-900 text-[11px] font-medium">
                Contato identificado via pedido (sem login confirmado no app). Caso o cliente tenha outra conta cadastrada, busque pelo nome de usuário dela na aba Contatos.
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-4 relative bg-[#f8f7f4]/60">
              {loadingMessages ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-gray-400 p-6 text-center">
                  <MessageCircle className="w-10 h-10 opacity-20 mb-2" />
                  <p className="text-xs font-bold text-gray-600">Nenhuma mensagem neste chat ainda.</p>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Envie a primeira mensagem abaixo para iniciar o atendimento com{" "}
                    <strong className="text-gray-600">
                      {selectedContactDetails?.name || selectedContact}
                    </strong>
                    .
                  </p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const msgSender = (msg.sender_email || "").trim().toLowerCase();
                  const msgReceiver = (msg.receiver_email || "").trim().toLowerCase();
                  const isTeammateThread = isAdminTeamEmail(selectedContact);
                  const isMe = isTeammateThread
                    ? msgSender === currentManagerEmail || (msgSender === "admin@karolicias.com.br" && msgReceiver === selectedContact)
                    : isAdminTeamEmail(msgSender);
                  const msgKey = msg.id ? `msg_${msg.id}` : `msg_${msg.sender_email}_${msg.created_at || idx}_${idx}`;
                  const clientAvatar = selectedContactDetails?.avatar_url || selectedOnlineDetails?.avatar_url;
                  const clientName = selectedContactDetails?.name || selectedOnlineDetails?.name || selectedContact;

                  let mySenderAvatar = loggedUserAvatar || "";
                  let mySenderName = loggedUserName || currentManagerEmail;
                  if (msgSender === currentManagerEmail || (loggedUserEmail && msgSender === loggedUserEmail.trim().toLowerCase())) {
                    if (loggedUserAvatar) mySenderAvatar = loggedUserAvatar;
                    if (loggedUserName) mySenderName = loggedUserName;
                  }
                  if (!mySenderAvatar) {
                    for (const k of getUserProfileLookupKeys(msgSender)) {
                      const av = avatarsByEmail[k] || directoryMap.get(k);
                      if (av?.avatar_url) {
                        mySenderAvatar = av.avatar_url;
                        if (av.nome || av.name) mySenderName = av.nome || av.name;
                        break;
                      }
                    }
                  }

                  return (
                    <div
                      key={msgKey}
                      className={`flex items-end gap-2.5 ${isMe ? "justify-end" : "justify-start"}`}
                    >
                      {/* Client avatar on left for incoming messages */}
                      {!isMe && (
                        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-white border border-pink-200 flex items-center justify-center shadow-2xs mb-4">
                          {clientAvatar ? (
                            <img src={clientAvatar} alt={clientName} className="w-full h-full object-cover rounded-full" />
                          ) : (
                            <User className="w-4 h-4 text-pink-600" />
                          )}
                        </div>
                      )}

                      {/* Message Bubble */}
                      <div className={`flex flex-col max-w-[80%] ${isMe ? "items-end" : "items-start"}`}>
                        {isMe && !isTeammateThread && msgSender !== "admin@karolicias.com.br" && (
                          <span className="text-[10px] font-bold text-gray-400 px-1 mb-0.5">
                            {mySenderName}
                          </span>
                        )}
                        <div
                          className={`px-4 py-2.5 rounded-2xl ${
                            isMe
                              ? "bg-pink-600 text-white rounded-tr-sm shadow-sm"
                              : "bg-white border border-gray-100 text-gray-800 rounded-tl-sm shadow-sm"
                          }`}
                        >
                          <p className="text-xs sm:text-sm break-words whitespace-pre-wrap font-medium">{msg.message}</p>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 px-1 text-[10px] text-gray-400 font-medium">
                          {!msg.read && (
                            <span
                              className="w-2 h-2 bg-red-500 rounded-full inline-block animate-pulse shrink-0"
                              title="Mensagem não lida"
                            />
                          )}
                          <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                          {isMe &&
                            (msg.read ? (
                              <CheckCheck className="w-3.5 h-3.5 text-blue-300" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-pink-200" />
                            ))}
                        </div>
                      </div>

                      {/* Manager avatar on right for sent messages */}
                      {isMe && (
                        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-pink-50 border border-pink-300 flex items-center justify-center shadow-2xs mb-4">
                          {mySenderAvatar ? (
                            <img
                              src={mySenderAvatar}
                              alt={mySenderName}
                              className="w-full h-full object-cover rounded-full"
                            />
                          ) : msgSender === "admin@karolicias.com.br" && !msgSender.includes("jeosadaque") ? (
                            <img
                              src="/assets/natal-theme/web/17-guirlanda.webp"
                              alt="Karolícias Admin"
                              className="w-full h-full object-contain p-0.5"
                            />
                          ) : (
                            <User className="w-4 h-4 text-pink-600" />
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

            <form onSubmit={handleSendMessage} className="p-3 bg-white/90 border-t border-gray-100 flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={`Enviar mensagem para ${selectedContactDetails?.name || selectedContact}...`}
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
