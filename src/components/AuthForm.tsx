import React, { useState } from "react";
import { Mail, Lock, LogIn, UserPlus, Eye, EyeOff, Loader2, KeyRound, User, Phone, Calendar } from "lucide-react";

  interface AuthFormProps {
  onAuthSubmit: (email: string, password: string, isRegistering: boolean, name?: string, phone?: string, birthDate?: string) => Promise<{ success: boolean; message: string }>;
  isSupabaseConfigured: boolean;
  onOpenConfig: () => void;
  onSuccess?: () => void;
  }

export default function AuthForm({ onAuthSubmit, isSupabaseConfigured, onOpenConfig, onSuccess }: AuthFormProps) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | "info" | null; message: string }>({
    type: null,
    message: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback({ type: null, message: "" });

    if (!isSupabaseConfigured) {
      setFeedback({
        type: "error",
        message: "Por favor, configure a conexão do Supabase para realizar autenticação baseada em nuvem."
      });
      onOpenConfig();
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setFeedback({ type: "error", message: "Usuário e senha são obrigatórios." });
      return;
    }

    if (isRegistering && trimmedEmail.includes("@")) {
      setFeedback({ type: "error", message: "Use apenas seu nome.sobrenome, não utilize formato de e-mail com @" });
      return;
    }

    setLoading(true);
    try {
      const result = await onAuthSubmit(trimmedEmail, password, isRegistering, isRegistering ? nome : undefined, isRegistering ? telefone : undefined, isRegistering ? dataNascimento : undefined);
      if (result.success) {
        setFeedback({
          type: "success",
          message: result.message
        });
        if (isRegistering) {
          // Success code
          setTimeout(() => {
            setIsRegistering(false);
            setPassword("");
            setNome("");
            setTelefone("");
            setDataNascimento("");
            setFeedback({ type: "info", message: "Cadastro efetuado! Digite sua senha nova para entrar." });
          }, 1800);
        } else {
          // Keep successful status
          setEmail("");
          setPassword("");
          if (onSuccess) {
            setTimeout(() => {
              onSuccess();
            }, 500);
          }
        }
      } else {
        setFeedback({
          type: "error",
          message: result.message
        });
      }
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err.message || "Ocorreu um erro inesperado."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-md border border-[#c8993a]/40 relative overflow-hidden" id="login-section">
      <div className="h-1 w-full natal-stripes-bar absolute top-0 left-0 right-0" />
      <div className="border-b border-[#c8993a]/25 pb-4 mb-6 pt-1 flex justify-between items-center">
        <div>
          <h3 className="font-extrabold text-[#1a3d28] text-lg tracking-tight">
            {isRegistering ? "Criar Nova Conta" : "Acesse sua Conta"}
          </h3>
          <p className="text-xs text-gray-600 mt-0.5">
            {isRegistering 
              ? "Cadastre-se no Karolícias" 
              : "Faça login para salvar seus pedidos preferidos"
            }
          </p>
        </div>
        <img src="/assets/natal-theme/web/14-enfeite-k.webp" alt="Karolícias" referrerPolicy="no-referrer" className="w-10 h-10 object-contain shrink-0" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {isRegistering && (
          <>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-gray-500" />
                <span>Nome Completo</span>
              </label>
              <input 
                type="text" 
                required 
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome" 
                className="block w-full px-4 py-2.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 focus:border-[#1a3d28] transition-colors text-gray-900"
                disabled={loading}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-gray-500" />
                  <span>Telefone</span>
                </label>
                <input 
                  type="tel" 
                  required 
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(00) 00000-0000" 
                  className="block w-full px-4 py-2.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 focus:border-[#1a3d28] transition-colors text-gray-900"
                  disabled={loading}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-gray-500" />
                  <span>Nascimento</span>
                </label>
                <input 
                  type="date" 
                  required 
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="block w-full px-4 py-2.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 focus:border-[#1a3d28] transition-colors text-gray-900"
                  disabled={loading}
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-gray-500" />
            <span>Nome de Usuário {isRegistering ? "(apenas nome.sobrenome)" : "(nome.sobrenome ou gestor)"}</span>
          </label>
          <input 
            type="text" 
            required 
            value={email}
            onChange={(e) => setEmail(e.target.value.toLowerCase())}
            placeholder={isRegistering ? "joao.silva" : "joao.silva"} 
            className="block w-full px-4 py-2.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 focus:border-[#1a3d28] transition-colors text-gray-900"
            disabled={loading}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-gray-500" />
              <span>Sua Senha</span>
            </span>
            <button 
              type="button" 
              onClick={() => setShowPassword(!showPassword)}
              className="text-[11px] font-semibold text-[#1a3d28] hover:underline"
              disabled={loading}
            >
              {showPassword ? "Esconder" : "Visualizar"}
            </button>
          </label>
          <div className="relative">
            <input 
              type={showPassword ? "text" : "password"} 
              required 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••" 
              className="block w-full px-4 py-2.5 bg-[#fcf7f5] border border-[#c8993a]/40 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1a3d28]/15 focus:border-[#1a3d28] transition-colors text-gray-900"
              disabled={loading}
            />
          </div>
        </div>

        {feedback.message && (
          <div 
            className={`p-3.5 rounded-xl text-xs font-semibold border ${
              feedback.type === "success" 
                ? "bg-emerald-50 text-emerald-800 border-emerald-100" 
                : feedback.type === "error"
                ? "bg-rose-50 text-rose-800 border-rose-100"
                : "bg-blue-50 text-blue-800 border-blue-100"
            }`}
            id="auth-feedback-banner"
          >
            {feedback.message}
          </div>
        )}

        <button 
          type="submit" 
          disabled={loading}
          className="w-full py-3 bg-[#1a3d28] text-white border border-[#c8993a]/60 rounded-xl font-bold text-sm hover:bg-[#122b1c] active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer shadow-sm hover:shadow"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#e5c678]" />
          ) : isRegistering ? (
            <UserPlus className="w-4 h-4 text-[#e5c678]" />
          ) : (
            <LogIn className="w-4 h-4 text-[#e5c678]" />
          )}
          <span>{loading ? "Processando..." : isRegistering ? "Criar Conta" : "Entrar"}</span>
        </button>
      </form>

      <div className="mt-5 text-center">
        <button 
          type="button"
          onClick={() => {
            setIsRegistering(!isRegistering);
            setFeedback({ type: null, message: "" });
          }}
          className="text-xs font-bold text-[#1a3d28] hover:text-[#e84878] hover:underline transition-colors cursor-pointer"
          disabled={loading}
          id="toggle-auth-btn"
        >
          {isRegistering 
            ? "Já tem uma conta? Faça login aqui" 
            : "Não tem uma conta? Cadastre-se agora"
          }
        </button>
      </div>

      {!isSupabaseConfigured && (
        <div className="mt-4 pt-3.5 border-t border-[#c8993a]/25 text-center">
          <p className="text-[10px] text-amber-600 font-bold flex items-center justify-center gap-1">
            <KeyRound className="w-3.5 h-3.5" />
            Sincronização de usuários indisponível em modo offline/simulação.
          </p>
        </div>
      )}
    </div>
  );
}
