import React, { useState } from 'react';
import { X, UserPlus, CheckCircle, AlertCircle } from 'lucide-react';
import { Passageiro, MobiFeDatabase } from '../types/mobife';
import { maskPhone, maskCPF } from '../utils/masks';

interface CadastroPassageiroModalProps {
  isOpen: boolean;
  onClose: () => void;
  db: MobiFeDatabase;
  onSavePassageiro: (passageiro: Passageiro, chamarCorridaAgora?: boolean) => void;
}

export const CadastroPassageiroModal: React.FC<CadastroPassageiroModalProps> = ({
  isOpen,
  onClose,
  db,
  onSavePassageiro,
}) => {
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [cpf, setCpf] = useState('');
  const [bairro, setBairro] = useState(db.pontos_svf[0]?.bairro || 'Centro');
  const [endereco, setEndereco] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [chamarAgora, setChamarAgora] = useState(true);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || nome.trim().split(' ').length < 2) {
      setError('Informe nome e sobrenome do passageiro.');
      return;
    }
    if (telefone.replace(/\D/g, '').length < 10) {
      setError('Informe um telefone/WhatsApp válido com DDD.');
      return;
    }

    const novoPassageiro: Passageiro = {
      id: `pas-${Date.now().toString(36)}`,
      nome_completo: nome.trim(),
      telefone_whatsapp: maskPhone(telefone),
      cpf: cpf.trim() ? maskCPF(cpf) : undefined,
      bairro_padrao: bairro.trim() || 'Centro',
      endereco_padrao: endereco.trim() || `${bairro.trim()} - SVF`,
      observacoes: observacoes.trim() || undefined,
      total_corridas: 0,
      criado_em: new Date().toISOString(),
    };

    onSavePassageiro(novoPassageiro, chamarAgora);
    setNome('');
    setTelefone('');
    setCpf('');
    setEndereco('');
    setObservacoes('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm">Cadastrar Passageiro em SVF</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 text-rose-700 rounded-xl border border-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Nome Completo *
            </label>
            <input
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Ana Paula Costa"
              className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                WhatsApp / Celular *
              </label>
              <input
                type="text"
                required
                value={telefone}
                onChange={(e) => setTelefone(maskPhone(e.target.value))}
                placeholder="(98) 98800-0000"
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                CPF (Opcional)
              </label>
              <input
                type="text"
                value={cpf}
                onChange={(e) => setCpf(maskCPF(e.target.value))}
                placeholder="000.000.000-00"
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Bairro em SVF
              </label>
              <select
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
              >
                {Array.from(new Set(db.pontos_svf.map((p) => p.bairro))).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Endereço / Referência
              </label>
              <input
                type="text"
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                placeholder="Rua / Casa / Ponto de referência"
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Observações
            </label>
            <input
              type="text"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Preferência de pagamento ou referência rápida"
              className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
            />
          </div>

          <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={chamarAgora}
              onChange={(e) => setChamarAgora(e.target.checked)}
              className="w-4 h-4 accent-amber-500"
            />
            <span className="font-semibold text-slate-700">
              Selecionar automaticamente este passageiro para chamar corrida agora
            </span>
          </label>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 border border-slate-300 rounded-xl font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle className="w-4 h-4 text-amber-400" />
              <span>Salvar Passageiro</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
