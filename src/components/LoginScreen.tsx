import React, { useState } from 'react';
import {
  Navigation,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  KeyRound,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { UsuarioSistema, MobiFeDatabase } from '../types/mobife';

interface LoginScreenProps {
  db: MobiFeDatabase;
  onLoginSuccess: (user: UsuarioSistema) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ db, onLoginSuccess }) => {
  const defaultUser =
    db.usuarios_sistema.find((u) => u.perfil === 'Master') || db.usuarios_sistema[0];
  const [selectedUserId, setSelectedUserId] = useState<string>(defaultUser?.id || '');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSenhaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSenha(e.target.value);
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg('');

    const targetUser = db.usuarios_sistema.find((u) => u.id === selectedUserId);
    if (!targetUser) {
      setErrorMsg('Operador não encontrado. Selecione um usuário cadastrado.');
      setIsSubmitting(false);
      return;
    }

    if (!targetUser.ativo) {
      setErrorMsg('Este operador está desativado. Contate o Gestor Master.');
      setIsSubmitting(false);
      return;
    }

    const expectedPass = targetUser.senha || targetUser.senha_hash || '1234';
    if (expectedPass !== senha.trim()) {
      setErrorMsg('Senha incorreta. Tente novamente.');
      setIsSubmitting(false);
      return;
    }

    onLoginSuccess(targetUser);
  };

  const handleQuickMasterLogin = () => {
    const master =
      db.usuarios_sistema.find((u) => u.perfil === 'Master') || db.usuarios_sistema[0];
    if (master) {
      setSelectedUserId(master.id);
      setSenha(master.senha || '1234');
      onLoginSuccess(master);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 shadow-lg mb-2">
            <Navigation className="w-7 h-7 fill-slate-950" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            MobiFé
          </h1>
          <p className="text-sm text-slate-400 flex items-center justify-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span>Mobilidade Urbana · Operação SVF</span>
          </p>
        </div>

        {/* Login Card (NO CPF FIELD) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xl">
          <div className="pb-5 mb-5 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">Acesso Operacional</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Selecione seu usuário e informe a senha de acesso
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Falha no acesso:</span> {errorMsg}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Operador / Usuário
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
                >
                  {db.usuarios_sistema.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nome_completo} ({u.perfil})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Senha de Acesso
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={senha}
                  onChange={handleSenhaChange}
                  placeholder="Digite sua senha"
                  className="w-full min-h-[44px] pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
                  autoComplete="current-password"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Mostrar ou ocultar senha"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[48px] py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4 text-amber-400" />
              <span>Entrar no MobiFé</span>
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={handleQuickMasterLogin}
              className="w-full min-h-[44px] py-2.5 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Entrar com 1 Clique como Master</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-center text-slate-500 text-xs">
          MobiFé Mobilidade Urbana · Central de Despacho e Corridas em SVF
        </p>
      </div>
    </div>
  );
};
