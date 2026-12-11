import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Edit3,
  Trash2,
  MapPin,
} from 'lucide-react';
import { UsuarioSistema, PerfilUsuario, MobiFeDatabase } from '../types/mobife';
import { maskCPF, isValidCPF } from '../utils/masks';

interface OperadoresModuloProps {
  db: MobiFeDatabase;
  activeUser: UsuarioSistema;
  onUpdateDb: (updater: (prev: MobiFeDatabase) => MobiFeDatabase) => void;
}

export const OperadoresModulo: React.FC<OperadoresModuloProps> = ({
  db,
  activeUser,
  onUpdateDb,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const [nomeCompleto, setNomeCompleto] = useState('');
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');
  const [perfil, setPerfil] = useState<PerfilUsuario>('Despachante');
  const [cargo, setCargo] = useState('Operador de Despacho MobiFé');
  const [baseOperacao, setBaseOperacao] = useState(
    db.bases_operacao[0]?.nome || 'Central MobiFé SVF - Sede'
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const resetForm = () => {
    setEditingUserId(null);
    setNomeCompleto('');
    setCpf('');
    setSenha('');
    setPerfil('Despachante');
    setCargo('Operador de Despacho MobiFé');
    setBaseOperacao(db.bases_operacao[0]?.nome || 'Central MobiFé SVF - Sede');
    setErrors({});
  };

  const handleOpenNew = () => {
    resetForm();
    setShowModal(true);
  };

  const handleOpenEdit = (user: UsuarioSistema) => {
    setEditingUserId(user.id);
    setNomeCompleto(user.nome_completo);
    setCpf(user.cpf);
    setSenha(user.senha || user.senha_hash || '');
    setPerfil(user.perfil);
    setCargo(user.cargo);
    setBaseOperacao(user.base_operacao || 'Central MobiFé SVF - Sede');
    setErrors({});
    setShowModal(true);
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!nomeCompleto.trim() || nomeCompleto.trim().split(' ').length < 2) {
      errs.nomeCompleto = 'Informe nome e sobrenome do operador.';
    }
    if (cpf && !isValidCPF(cpf)) {
      errs.cpf = 'CPF inválido. Verifique os dígitos.';
    } else if (cpf) {
      const clean = cpf.replace(/\D/g, '');
      const duplicate = db.usuarios_sistema.find(
        (u) => u.cpf.replace(/\D/g, '') === clean && u.id !== editingUserId
      );
      if (duplicate) {
        errs.cpf = `CPF já cadastrado para ${duplicate.nome_completo}.`;
      }
    }
    if (!senha.trim() || senha.trim().length < 3) {
      errs.senha = 'A senha deve ter pelo menos 3 caracteres.';
    }
    if (!cargo.trim()) {
      errs.cargo = 'Informe o cargo ou função.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const finalCpf = cpf.trim()
      ? maskCPF(cpf)
      : `000.000.000-${String(db.usuarios_sistema.length + 10).slice(0, 2)}`;

    if (editingUserId) {
      onUpdateDb((prev) => ({
        ...prev,
        usuarios_sistema: prev.usuarios_sistema.map((u) => {
          if (u.id === editingUserId) {
            return {
              ...u,
              nome_completo: nomeCompleto.trim(),
              cpf: finalCpf,
              senha: senha.trim(),
              senha_hash: senha.trim(),
              perfil,
              cargo: cargo.trim(),
              base_operacao: baseOperacao.trim(),
            };
          }
          return u;
        }),
      }));
      setFeedbackMsg({
        type: 'success',
        text: `Operador "${nomeCompleto}" atualizado com sucesso.`,
      });
    } else {
      const novoOperador: UsuarioSistema = {
        id: `usr-${Date.now().toString(36)}`,
        nome_completo: nomeCompleto.trim(),
        cpf: finalCpf,
        senha: senha.trim(),
        senha_hash: senha.trim(),
        perfil,
        cargo: cargo.trim(),
        base_operacao: baseOperacao.trim(),
        ativo: true,
      };

      onUpdateDb((prev) => ({
        ...prev,
        usuarios_sistema: [...prev.usuarios_sistema, novoOperador],
      }));
      setFeedbackMsg({
        type: 'success',
        text: `Operador "${novoOperador.nome_completo}" cadastrado com nível ${novoOperador.perfil}.`,
      });
    }

    setShowModal(false);
    resetForm();
    setTimeout(() => setFeedbackMsg(null), 5000);
  };

  const handleToggleAtivo = (user: UsuarioSistema) => {
    if (user.cpf.replace(/\D/g, '') === '13012994483') {
      return;
    }
    onUpdateDb((prev) => ({
      ...prev,
      usuarios_sistema: prev.usuarios_sistema.map((u) =>
        u.id === user.id ? { ...u, ativo: !u.ativo } : u
      ),
    }));
  };

  const handleDelete = (user: UsuarioSistema) => {
    if (user.cpf.replace(/\D/g, '') === '13012994483') {
      return;
    }
    onUpdateDb((prev) => ({
      ...prev,
      usuarios_sistema: prev.usuarios_sistema.filter((u) => u.id !== user.id),
    }));
    setFeedbackMsg({
      type: 'success',
      text: `Operador ${user.nome_completo} removido.`,
    });
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const getProfileDescription = (p: PerfilUsuario) => {
    switch (p) {
      case 'Master':
        return 'Controle total: operadores, tarifas, corridas, motoristas, financeiro e Google Planilhas.';
      case 'Despachante':
        return 'Central de despacho: acompanha o mapa de SVF, atribui motoristas e gerencia corridas.';
      case 'Atendente':
        return 'Atendimento ao passageiro: cadastra clientes, solicita corridas e imprime comprovantes.';
      case 'Motorista':
        return 'Parceiro em rota: visualiza corridas atribuídas e realiza embarque via código PIN.';
    }
  };

  const isMaster = activeUser.perfil === 'Master';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <Users className="w-5 h-5 text-amber-600" />
            <span>Operadores e Níveis de Acesso</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Cadastre novos operadores da central MobiFé SVF, defina senhas e atribua níveis de permissão.
          </p>
        </div>

        {isMaster && (
          <button
            onClick={handleOpenNew}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4 text-amber-400" />
            <span>Novo Operador</span>
          </button>
        )}
      </div>

      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-2.5 text-xs font-medium ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Role Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(['Master', 'Despachante', 'Atendente', 'Motorista'] as PerfilUsuario[]).map((p) => (
          <div key={p} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-bold text-slate-900">{p}</span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {db.usuarios_sistema.filter((u) => u.perfil === p).length} ativo(s)
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {getProfileDescription(p)}
            </p>
          </div>
        ))}
      </div>

      {/* Operators Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-slate-900">
              Operadores Registrados ({db.usuarios_sistema.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Master principal protegido
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Operador</th>
                <th className="py-3 px-4">Nível</th>
                <th className="py-3 px-4">Cargo</th>
                <th className="py-3 px-4">Base SVF</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {db.usuarios_sistema.map((user) => {
                const isCurrentMaster = user.cpf.replace(/\D/g, '') === '13012994483';
                return (
                  <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      <div>{user.nome_completo}</div>
                      {isCurrentMaster && (
                        <div className="text-[11px] text-amber-700 font-medium mt-0.5">
                          Master Principal · Senha padrão 1234
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {user.perfil}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{user.cargo}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {user.base_operacao || 'Central SVF'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleToggleAtivo(user)}
                        disabled={isCurrentMaster || !isMaster}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                          user.ativo
                            ? 'text-emerald-700 hover:bg-emerald-50'
                            : 'text-rose-700 hover:bg-rose-50'
                        } ${isCurrentMaster ? 'cursor-default opacity-80' : 'cursor-pointer'}`}
                      >
                        {user.ativo ? (
                          <>
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Ativo</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Inativo</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isMaster && (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEdit(user)}
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                            title="Editar Operador"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {!isCurrentMaster && (
                            <button
                              onClick={() => handleDelete(user)}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Remover Operador"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Cadastro / Edição */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm">
                  {editingUserId ? 'Editar Operador MobiFé' : 'Cadastrar Novo Operador'}
                </h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: João Pedro Ferreira"
                  value={nomeCompleto}
                  onChange={(e) => setNomeCompleto(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                {errors.nomeCompleto && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.nomeCompleto}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    CPF (Opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={14}
                    placeholder="000.000.000-00"
                    value={cpf}
                    onChange={(e) => setCpf(maskCPF(e.target.value))}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.cpf && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.cpf}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Senha de Acesso *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 1234"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.senha && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.senha}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nível de Acesso *
                  </label>
                  <select
                    value={perfil}
                    onChange={(e) => setPerfil(e.target.value as PerfilUsuario)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                  >
                    <option value="Despachante">Despachante (Central & Rotas)</option>
                    <option value="Atendente">Atendente (Passageiros & Chamados)</option>
                    <option value="Motorista">Motorista (Parceiro SVF)</option>
                    <option value="Master">Master (Administrador Total)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cargo / Função *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Despachante Turno Manhã"
                    value={cargo}
                    onChange={(e) => setCargo(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.cargo && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.cargo}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Base de Operação em SVF
                </label>
                <input
                  type="text"
                  placeholder="Ex: Central MobiFé SVF - Sede"
                  value={baseOperacao}
                  onChange={(e) => setBaseOperacao(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-[42px] px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>{editingUserId ? 'Salvar Alterações' : 'Confirmar Cadastro'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
