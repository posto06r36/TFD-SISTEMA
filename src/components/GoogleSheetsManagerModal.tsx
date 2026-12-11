import React, { useState } from 'react';
import {
  FileSpreadsheet,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  LogOut,
  Database,
  ShieldCheck,
  Download,
  Info,
} from 'lucide-react';
import { googleSignIn, googleSignOut } from '../services/googleAuth';
import {
  GoogleSheetMeta,
  createMobiSpreadsheet,
  pushDatabaseToSheets,
  pullDatabaseFromSheets,
  setStoredSpreadsheetId,
} from '../services/googleSheetsService';
import { MobiFeDatabase } from '../types/mobife';

interface GoogleSheetsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  database: MobiFeDatabase;
  onDatabaseUpdate: (newDb: MobiFeDatabase) => void;
  googleUser: any;
  accessToken: string | null;
  sheetMeta: GoogleSheetMeta | null;
  onSheetMetaChange: (meta: GoogleSheetMeta | null) => void;
}

export const GoogleSheetsManagerModal: React.FC<GoogleSheetsManagerModalProps> = ({
  isOpen,
  onClose,
  database,
  onDatabaseUpdate,
  googleUser,
  accessToken,
  sheetMeta,
  onSheetMetaChange,
}) => {
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const [confirmOverwriteModal, setConfirmOverwriteModal] = useState<null | 'push' | 'pull'>(
    null
  );

  if (!isOpen) return null;

  const handleSignIn = async () => {
    try {
      setLoading(true);
      setFeedback(null);
      const res = await googleSignIn();
      if (res) {
        setFeedback({
          type: 'success',
          message: `Conectado com sucesso como ${res.user.email}!`,
        });
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Falha ao conectar com o Google.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await googleSignOut();
      onSheetMetaChange(null);
      setStoredSpreadsheetId(null);
      setFeedback({
        type: 'info',
        message: 'Desconectado da conta Google.',
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'Erro ao desconectar.',
      });
    }
  };

  const handleCreateSheet = async () => {
    if (!accessToken) {
      setFeedback({ type: 'error', message: 'Conecte sua conta Google primeiro.' });
      return;
    }
    try {
      setLoading(true);
      setFeedback({
        type: 'info',
        message: 'Criando planilha MobiFé SVF e estruturando abas no Google Drive...',
      });
      const meta = await createMobiSpreadsheet(accessToken, database);
      onSheetMetaChange(meta);
      setFeedback({
        type: 'success',
        message:
          'Planilha "MobiFé SVF - Banco de Dados" criada e sincronizada no seu Google Drive!',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Erro ao criar planilha no Google Sheets.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExecutePush = async () => {
    if (!accessToken || !sheetMeta) return;
    try {
      setLoading(true);
      setFeedback({ type: 'info', message: 'Enviando dados para a planilha Google...' });
      await pushDatabaseToSheets(accessToken, sheetMeta.id, database);
      setFeedback({
        type: 'success',
        message: 'Dados enviados com sucesso para o Google Planilhas!',
      });
      setConfirmOverwriteModal(null);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Erro ao salvar no Google Planilhas.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExecutePull = async () => {
    if (!accessToken || !sheetMeta) return;
    try {
      setLoading(true);
      setFeedback({ type: 'info', message: 'Carregando dados do Google Planilhas...' });
      const updatedDb = await pullDatabaseFromSheets(accessToken, sheetMeta.id, database);
      onDatabaseUpdate(updatedDb);
      setFeedback({
        type: 'success',
        message: 'Dados do Google Planilhas importados para o MobiFé!',
      });
      setConfirmOverwriteModal(null);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Erro ao ler dados do Google Planilhas.',
      });
    } finally {
      setLoading(false);
    }
  };

  const exportAsCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'CORRIDAS MOBIFE SVF\n' +
      'Codigo,Passageiro,Telefone,Categoria,Origem,Destino,Km,Valor,Pagamento,Status,Motorista,Data,Hora\n' +
      database.corridas
        .map(
          (c) =>
            `"${c.codigo_corrida}","${c.passageiro_nome}","${c.passageiro_telefone}","${c.categoria}","${c.origem_nome}","${c.destino_nome}","${c.distancia_km}","${c.valor_total}","${c.forma_pagamento}","${c.status}","${c.motorista_nome || ''}","${c.data_corrida}","${c.hora_corrida}"`
        )
        .join('\n') +
      '\n\nPASSAGEIROS MOBIFE SVF\n' +
      'ID,Nome,WhatsApp,Bairro,Endereco,Corridas\n' +
      database.passageiros
        .map(
          (p) =>
            `"${p.id}","${p.nome_completo}","${p.telefone_whatsapp}","${p.bairro_padrao}","${p.endereco_padrao}","${p.total_corridas}"`
        )
        .join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `MobiFe_SVF_Backup_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 my-8">
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Banco de Dados · Google Planilhas
              </h2>
              <p className="text-xs text-slate-500">
                Todas as corridas, passageiros, motoristas e repasses salvos no seu Google Drive
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer"
          >
            ✕
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs flex items-start gap-2.5 border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : feedback.type === 'error'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-blue-50 text-blue-800 border-blue-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
            ) : feedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 shrink-0 text-blue-600 mt-0.5" />
            )}
            <div className="flex-1 leading-relaxed">{feedback.message}</div>
          </div>
        )}

        <div className="mt-5 space-y-4">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-500">
                Conta Google Conectada
              </div>
              {googleUser ? (
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {googleUser.displayName || 'Conta Google'} ·{' '}
                  <span className="font-normal text-slate-600">{googleUser.email}</span>
                </div>
              ) : (
                <div className="text-xs text-slate-600 mt-0.5">
                  Conecte sua conta Google para salvar as corridas do MobiFé direto na planilha.
                </div>
              )}
            </div>

            {googleUser ? (
              <button
                onClick={handleSignOut}
                className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 px-3.5 py-2 rounded-xl border border-rose-200 transition cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Desconectar</span>
              </button>
            ) : (
              <button
                onClick={handleSignIn}
                disabled={loading}
                className="min-h-[42px] inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs px-4 py-2 rounded-xl border border-slate-300 shadow-xs transition cursor-pointer shrink-0"
              >
                <span>Conectar Conta Google</span>
              </button>
            )}
          </div>

          {googleUser && (
            <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-200">
              <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                <Database className="w-4 h-4" />
                <span>Planilha MobiFé SVF no Google Drive</span>
              </div>

              {sheetMeta ? (
                <div className="mt-2 space-y-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {sheetMeta.name} · Ativa
                    </div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">
                      ID: {sheetMeta.id}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={sheetMeta.webViewLink}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[38px] inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs px-3.5 py-2 rounded-lg transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir no Google Sheets</span>
                    </a>

                    <button
                      onClick={() => setConfirmOverwriteModal('push')}
                      disabled={loading}
                      className="min-h-[38px] inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs px-3 py-2 rounded-lg border border-slate-300 transition cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                      <span>Enviar para Planilha</span>
                    </button>

                    <button
                      onClick={() => setConfirmOverwriteModal('pull')}
                      disabled={loading}
                      className="min-h-[38px] inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs px-3 py-2 rounded-lg border border-slate-300 transition cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                      <span>Baixar da Planilha</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 space-y-3">
                  <p className="text-xs text-slate-600">
                    Clique abaixo para criar automaticamente a planilha oficial do MobiFé SVF com 9 abas organizadas no seu Google Drive.
                  </p>
                  <button
                    onClick={handleCreateSheet}
                    disabled={loading}
                    className="min-h-[42px] inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-4 py-2 rounded-xl transition cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Criar Planilha MobiFé no Drive</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Abas sincronizadas */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
            <div className="text-xs font-bold text-slate-800 mb-2">
              Abas Sincronizadas na Planilha (9 tabelas)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono tabular-nums text-slate-700">
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                1. Corridas ({database.corridas.length})
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                2. Passageiros ({database.passageiros.length})
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                3. Motoristas ({database.motoristas.length})
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                4. Veículos ({database.veiculos.length})
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                5. Repasses ({database.repasses_financeiros.length})
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                6. Pontos SVF ({database.pontos_svf.length})
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                7. Tarifas ({database.categorias_tarifas.length})
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                8. Bases ({database.bases_operacao.length})
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200">
                9. Operadores ({database.usuarios_sistema.length})
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-100">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Sincronização automática em tempo real a cada corrida</span>
            </div>
            <button
              onClick={exportAsCSV}
              className="text-xs font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Backup CSV</span>
            </button>
          </div>
        </div>

        {confirmOverwriteModal && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/70">
            <div className="bg-white rounded-xl max-w-md w-full p-5 border border-slate-200 shadow-2xl">
              <div className="flex items-center gap-3 text-amber-600 mb-3">
                <AlertTriangle className="w-6 h-6 shrink-0" />
                <h3 className="text-base font-bold text-slate-900">
                  {confirmOverwriteModal === 'push'
                    ? 'Enviar dados para o Google Planilhas?'
                    : 'Carregar dados do Google Planilhas?'}
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {confirmOverwriteModal === 'push'
                  ? 'Esta ação atualizará todas as abas da sua planilha Google com os registros atuais do MobiFé SVF.'
                  : 'Esta ação substituirá os dados locais pelos registros salvos atualmente na sua planilha Google.'}
              </p>
              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  onClick={() => setConfirmOverwriteModal(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={
                    confirmOverwriteModal === 'push' ? handleExecutePush : handleExecutePull
                  }
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white cursor-pointer"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
