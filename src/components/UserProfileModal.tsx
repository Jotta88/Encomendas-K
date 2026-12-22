import React, { useState, useEffect } from "react";
import { X, User, Camera, Save, Loader2, Check } from "lucide-react";
import { SupabaseService } from "../utils/supabase";

interface UserProfileModalProps {
  userEmail: string;
  supabase: SupabaseService;
  onClose: () => void;
  onProfileUpdated: (newName: string, newAvatarUrl?: string) => void;
}

export default function UserProfileModal({
  userEmail,
  supabase,
  onClose,
  onProfileUpdated
}: UserProfileModalProps) {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const users = await supabase.getAppUsers();
        const cleanEmail = userEmail.trim().toLowerCase();
        const localPart = cleanEmail.split("@")[0];
        const found =
          users.find(u => String(u.email || "").trim().toLowerCase() === cleanEmail) ||
          users.find(u => String(u.email || "").trim().toLowerCase() === localPart);
        if (found) {
          setNome(found.nome || found.name || "");
          setTelefone(found.telefone || found.phone || "");
          setDataNascimento(found.data_nascimento || found.birthDate || "");
          setAvatarUrl(found.avatar_url || "");
        }
      } catch (e) {
        console.error("Error loading user profile:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [userEmail, supabase]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024 * 10) {
      setErrorMsg("A imagem é muito grande. Escolha uma imagem de até 10MB.");
      return;
    }
    setErrorMsg("");

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (!dataUrl) return;

      const img = new Image();
      img.onload = () => {
        try {
          const MAX_SIZE = 256;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_SIZE) {
              height = Math.round((height * MAX_SIZE) / width);
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width = Math.round((width * MAX_SIZE) / height);
              height = MAX_SIZE;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL("image/jpeg", 0.82);
            setAvatarUrl(compressed);
          } else {
            setAvatarUrl(dataUrl);
          }
        } catch {
          setAvatarUrl(dataUrl);
        }
      };
      img.onerror = () => {
        setAvatarUrl(dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const ok = await supabase.updateAppUserProfile(userEmail, {
        nome: nome.trim(),
        telefone: telefone.trim(),
        data_nascimento: dataNascimento,
        avatar_url: avatarUrl
      });

      if (ok) {
        setSuccessMsg("Perfil atualizado com sucesso na nuvem!");
        onProfileUpdated(nome.trim(), avatarUrl);
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setErrorMsg("Não foi possível salvar as alterações no banco de dados.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao salvar perfil.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl border-2 bg-white border-[#c8993a]/50 animate-in zoom-in-95 duration-200">
        <div className="h-2 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
        
        <div className="p-6 border-b border-[#c8993a]/20 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-[#1a3d28] text-lg">Meu Perfil Karolícias</h3>
            <p className="text-xs text-gray-500 truncate max-w-[260px]">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1a3d28] mx-auto mb-2" />
            <p className="text-xs text-gray-500">Carregando seus dados...</p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="p-6 space-y-4">
            {/* Avatar Picker */}
            <div className="flex flex-col items-center justify-center space-y-2">
              <div className="relative w-24 h-24 rounded-full border-4 border-[#c8993a]/50 bg-pink-50 overflow-hidden shadow-md flex items-center justify-center group">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-12 h-12 text-[#1a3d28]/60" />
                )}
                <label className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-bold cursor-pointer">
                  <Camera className="w-5 h-5 mb-0.5" />
                  <span>Alterar</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
              <p className="text-[11px] text-gray-500 font-medium">Toque na foto para enviar nova imagem</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Nome Completo</label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome"
                className="w-full px-4 py-2.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 text-gray-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Telefone / WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(00) 00000-0000"
                  className="w-full px-4 py-2.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 text-gray-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Data de Nascimento</label>
                <input
                  type="date"
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 text-gray-900"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-xs transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-3 bg-[#1a3d28] hover:bg-[#122b1c] text-[#e5c678] border border-[#c8993a]/60 rounded-xl font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{saving ? "Salvando..." : "Salvar Perfil"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
