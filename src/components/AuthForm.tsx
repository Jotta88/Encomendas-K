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
    <div className="bg-white rounded-3xl p-6 shadow-md border border-pink-100/40" id="login-section">
      <div className="border-b border-pink-100 pb-4 mb-6 flex justify-between items-center">
        <div>
          <h3 className="font-extrabold text-gray-900 text-lg tracking-tight">
            {isRegistering ? "Criar Nova Conta" : "Acesse sua Conta"}
          </h3>
          <p className="text-xs text-gray-600 mt-0.5">
            {isRegistering 
              ? "Cadastre-se no Karolícias" 
              : "Faça login para salvar seus pedidos preferidos"
            }
          </p>
        </div>
        <span className="text-2xl select-none" role="img" aria-label="cookie">🍪</span>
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
                className="block w-full px-4 py-2.5 bg-pink-50 border border-pink-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-pink-500/15 focus:border-pink-500 transition-colors text-gray-900"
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
                  className="block w-full px-4 py-2.5 bg-pink-50 border border-pink-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-pink-500/15 focus:border-pink-500 transition-colors text-gray-900"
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
                  className="block w-full px-4 py-2.5 bg-pink-50 border border-pink-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-pink-500/15 focus:border-pink-500 transition-colors text-gray-900"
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
            className="block w-full px-4 py-2.5 bg-pink-50 border border-pink-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-pink-500/15 focus:border-pink-500 transition-colors text-gray-900"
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
              className="text-[11px] font-semibold text-pink-600 hover:underline"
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
              className="block w-full px-4 py-2.5 bg-pink-50 border border-pink-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-pink-500/15 focus:border-pink-500 transition-colors text-gray-900"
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
          className="w-full py-3 bg-pink-600 text-white rounded-xl font-bold text-sm hover:bg-pink-700 active:scale-98 transition flex items-center justify-center space-x-2 cursor-pointer shadow-sm hover:shadow"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
          ) : isRegistering ? (
            <UserPlus className="w-4 h-4 text-amber-400" />
          ) : (
            <LogIn className="w-4 h-4 text-amber-400" />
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
          className="text-xs font-bold text-pink-600 hover hover:underline transition-colors cursor-pointer"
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
        <div className="mt-4 pt-3.5 border-t border-pink-100 text-center">
          <p className="text-[10px] text-amber-600 font-bold flex items-center justify-center gap-1">
            <KeyRound className="w-3.5 h-3.5" />
            Sincronização de usuários indisponível em modo offline/simulação.
          </p>
        </div>
      )}
    </div>
  );
}
