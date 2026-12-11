import React, { useState, useEffect } from 'react';
import {
  getMobiDatabase,
  saveMobiDatabase,
  resetMobiDatabase,
  getActiveUser,
  setActiveUser,
} from './services/storage';
import {
  MobiFeDatabase,
  UsuarioSistema,
  Corrida,
  Passageiro,
  RepasseFinanceiro,
} from './types/mobife';

import { LoginScreen } from './components/LoginScreen';
import { Navbar } from './components/Navbar';
import { SolicitarCorridaModulo } from './components/SolicitarCorridaModulo';
import { CorridasModulo } from './components/CorridasModulo';
import { FrotaMotoristasModulo } from './components/FrotaMotoristasModulo';
import { FinanceiroModulo } from './components/FinanceiroModulo';
import { OperadoresModulo } from './components/OperadoresModulo';
import { CadastroPassageiroModal } from './components/CadastroPassageiroModal';
import { ThermalVoucherModal } from './components/ThermalVoucherModal';
import { OrdemCorridaModal } from './components/OrdemCorridaModal';
import { ReceiptModal } from './components/ReceiptModal';
import { GoogleSheetsManagerModal } from './components/GoogleSheetsManagerModal';
import { PixPaymentModal } from './components/PixPaymentModal';

import { initAuth, subscribeAuth } from './services/googleAuth';
import {
  GoogleSheetMeta,
  findMobiSpreadsheet,
  pushDatabaseToSheets,
  getStoredSpreadsheetId,
} from './services/googleSheetsService';

export default function App() {
  const [db, setDb] = useState<MobiFeDatabase>(() => getMobiDatabase());
  const [activeUser, setActiveUserState] = useState<UsuarioSistema | null>(() =>
    getActiveUser()
  );
  const [currentTab, setCurrentTab] = useState<string>('solicitar');

  // Google Sheets state
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [sheetMeta, setSheetMeta] = useState<GoogleSheetMeta | null>(null);
  const [showGoogleSheetsModal, setShowGoogleSheetsModal] = useState<boolean>(false);

  // Modals state
  const [showCadastroPassageiroModal, setShowCadastroPassageiroModal] =
    useState<boolean>(false);
  const [preSelectedPassageiroId, setPreSelectedPassageiroId] = useState<string | null>(
    null
  );

  const [thermalCorrida, setThermalCorrida] = useState<Corrida | null>(null);
  const [ordemCorrida, setOrdemCorrida] = useState<Corrida | null>(null);
  const [receiptRepasse, setReceiptRepasse] = useState<RepasseFinanceiro | null>(null);
  const [pixCorrida, setPixCorrida] = useState<Corrida | null>(null);

  // Initialize Google Auth & Sheets connection
  useEffect(() => {
    initAuth();
    const unsubscribe = subscribeAuth(async (user, token) => {
      setGoogleUser(user);
      setGoogleToken(token);
      if (token) {
        const found = await findMobiSpreadsheet(token);
        if (found) {
          setSheetMeta(found);
        } else {
          const storedId = getStoredSpreadsheetId();
          if (storedId) {
            setSheetMeta({
              id: storedId,
              name: 'MobiFé SVF - Banco de Dados',
              webViewLink: `https://docs.google.com/spreadsheets/d/${storedId}/edit`,
            });
          }
        }
      } else {
        setSheetMeta(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Persist DB locally and sync in background to Google Sheets
  const handleUpdateDb = (updater: (prev: MobiFeDatabase) => MobiFeDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      saveMobiDatabase(next);

      if (googleToken && sheetMeta) {
        pushDatabaseToSheets(googleToken, sheetMeta.id, next).catch((err) => {
          console.warn('Background sync to Google Sheets failed:', err);
        });
      }

      return next;
    });
  };

  const handleLoginSuccess = (user: UsuarioSistema) => {
    setActiveUserState(user);
    setActiveUser(user);
  };

  const handleLogout = () => {
    setActiveUserState(null);
    setActiveUser(null);
    setCurrentTab('solicitar');
  };

  const handleResetData = () => {
    const fresh = resetMobiDatabase();
    setDb(fresh);
    if (googleToken && sheetMeta) {
      pushDatabaseToSheets(googleToken, sheetMeta.id, fresh).catch(() => {});
    }
  };

  const handleCreateCorrida = (novaCorrida: Corrida, novoRepasse: RepasseFinanceiro) => {
    handleUpdateDb((prev) => ({
      ...prev,
      corridas: [novaCorrida, ...prev.corridas],
      repasses_financeiros: [novoRepasse, ...prev.repasses_financeiros],
      passageiros: prev.passageiros.map((p) =>
        p.id === novaCorrida.passageiro_id
          ? { ...p, total_corridas: (p.total_corridas || 0) + 1 }
          : p
      ),
      motoristas: novaCorrida.motorista_id
        ? prev.motoristas.map((m) =>
            m.id === novaCorrida.motorista_id ? { ...m, status: 'Em Corrida' } : m
          )
        : prev.motoristas,
    }));

    setCurrentTab('corridas');
    if (novaCorrida.forma_pagamento === 'PIX') {
      setPixCorrida(novaCorrida);
    } else {
      setOrdemCorrida(novaCorrida);
    }
  };

  const handlePixPaymentConfirmed = (corridaId: string, txid: string) => {
    handleUpdateDb((prev) => ({
      ...prev,
      corridas: prev.corridas.map((c) =>
        c.id === corridaId
          ? {
              ...c,
              forma_pagamento: 'PIX',
              status_pagamento: 'Pago',
              pix_txid: txid,
            }
          : c
      ),
      repasses_financeiros: prev.repasses_financeiros.map((r) =>
        r.corrida_id === corridaId
          ? {
              ...r,
              forma_pagamento: 'PIX',
              observacoes: r.observacoes?.includes('PIX Confirmado')
                ? r.observacoes
                : `${r.observacoes ? `${r.observacoes} · ` : ''}[PIX Confirmado: ${txid}]`,
            }
          : r
      ),
    }));

    setPixCorrida((curr) =>
      curr && curr.id === corridaId
        ? { ...curr, forma_pagamento: 'PIX', status_pagamento: 'Pago', pix_txid: txid }
        : curr
    );
  };

  const handleSavePassageiro = (
    novoPassageiro: Passageiro,
    chamarCorridaAgora?: boolean
  ) => {
    handleUpdateDb((prev) => ({
      ...prev,
      passageiros: [
        novoPassageiro,
        ...prev.passageiros.filter((p) => p.id !== novoPassageiro.id),
      ],
    }));

    if (chamarCorridaAgora) {
      setPreSelectedPassageiroId(novoPassageiro.id);
      setCurrentTab('solicitar');
    }
  };

  const handleChamarParaPassageiro = (passageiroId: string) => {
    setPreSelectedPassageiroId(passageiroId);
    setCurrentTab('solicitar');
  };

  if (!activeUser) {
    return <LoginScreen db={db} onLoginSuccess={handleLoginSuccess} />;
  }

  const activeRidesCount = db.corridas.filter(
    (c) =>
      c.status === 'Solicitada' ||
      c.status === 'Motorista a Caminho' ||
      c.status === 'Em Viagem'
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-20 lg:pb-0">
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        activeUser={activeUser}
        onLogout={handleLogout}
        onResetData={handleResetData}
        activeRidesCount={activeRidesCount}
        sheetMeta={sheetMeta}
        onOpenGoogleSheetsModal={() => setShowGoogleSheetsModal(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentTab === 'solicitar' && (
          <SolicitarCorridaModulo
            db={db}
            activeUser={activeUser}
            onCreateCorrida={handleCreateCorrida}
            onOpenCadastroPassageiro={() => setShowCadastroPassageiroModal(true)}
            preSelectedPassageiroId={preSelectedPassageiroId}
          />
        )}

        {currentTab === 'corridas' && (
          <CorridasModulo
            db={db}
            onUpdateDb={handleUpdateDb}
            onOpenThermalVoucher={(c) => setThermalCorrida(c)}
            onOpenOrdemCorrida={(c) => setOrdemCorrida(c)}
            onOpenPixModal={(c) => setPixCorrida(c)}
            onNovaCorrida={() => setCurrentTab('solicitar')}
          />
        )}

        {currentTab === 'frota' && (
          <FrotaMotoristasModulo
            db={db}
            onUpdateDb={handleUpdateDb}
            onOpenCadastroPassageiro={() => setShowCadastroPassageiroModal(true)}
            onChamarParaPassageiro={handleChamarParaPassageiro}
          />
        )}

        {currentTab === 'financeiro' && (
          <FinanceiroModulo
            db={db}
            onUpdateDb={handleUpdateDb}
            onOpenReceiptModal={(rep) => setReceiptRepasse(rep)}
          />
        )}

        {currentTab === 'operadores' && (
          <OperadoresModulo
            db={db}
            activeUser={activeUser}
            onUpdateDb={handleUpdateDb}
          />
        )}
      </main>

      <footer className="hidden lg:block bg-white border-t border-slate-200 mt-auto py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between text-xs text-slate-500">
          <span>MobiFé SVF · Mobilidade Urbana</span>
          <span>Operação em SVF · Sincronização via Google Planilhas</span>
        </div>
      </footer>

      <CadastroPassageiroModal
        isOpen={showCadastroPassageiroModal}
        onClose={() => setShowCadastroPassageiroModal(false)}
        db={db}
        onSavePassageiro={handleSavePassageiro}
      />

      <ThermalVoucherModal
        isOpen={Boolean(thermalCorrida)}
        onClose={() => setThermalCorrida(null)}
        corrida={thermalCorrida}
      />

      <OrdemCorridaModal
        isOpen={Boolean(ordemCorrida)}
        onClose={() => setOrdemCorrida(null)}
        corrida={ordemCorrida}
      />

      <ReceiptModal
        isOpen={Boolean(receiptRepasse)}
        onClose={() => setReceiptRepasse(null)}
        repasse={receiptRepasse}
      />

      <GoogleSheetsManagerModal
        isOpen={showGoogleSheetsModal}
        onClose={() => setShowGoogleSheetsModal(false)}
        database={db}
        onDatabaseUpdate={(newDb) => handleUpdateDb(() => newDb)}
        googleUser={googleUser}
        accessToken={googleToken}
        sheetMeta={sheetMeta}
        onSheetMetaChange={(meta) => setSheetMeta(meta)}
      />

      <PixPaymentModal
        isOpen={Boolean(pixCorrida)}
        onClose={() => setPixCorrida(null)}
        corrida={pixCorrida}
        onPaymentConfirmed={handlePixPaymentConfirmed}
        onOpenThermalVoucher={(c) => setThermalCorrida(c)}
      />
    </div>
  );
}
