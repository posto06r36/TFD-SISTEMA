import React, { useState } from 'react';
import {
  Navigation,
  MapPin,
  Car,
  Wallet,
  Users,
  FileSpreadsheet,
  ChevronDown,
  RotateCcw,
  LogOut,
  ListChecks,
} from 'lucide-react';
import { UsuarioSistema } from '../types/mobife';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  activeUser: UsuarioSistema;
  onLogout: () => void;
  onResetData: () => void;
  activeRidesCount: number;
  sheetMeta: any;
  onOpenGoogleSheetsModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  activeUser,
  onLogout,
  onResetData,
  activeRidesCount,
  sheetMeta,
  onOpenGoogleSheetsModal,
}) => {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const isMaster = activeUser.perfil === 'Master';

  return (
    <>
      {/* Desktop & Mobile Top Bar (Clean 3-Zone Contract) */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setCurrentTab('solicitar')}
            className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center">
              <Navigation className="w-4 h-4 fill-slate-950" />
            </span>
            <span>MobiFé</span>
          </button>

          {/* Zone 2: Concise Navigation Links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <button
              onClick={() => setCurrentTab('solicitar')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentTab === 'solicitar'
                  ? 'border-amber-500 text-slate-950'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Solicitar
            </button>

            <button
              onClick={() => setCurrentTab('corridas')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                currentTab === 'corridas'
                  ? 'border-amber-500 text-slate-950'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              <span>Corridas</span>
              {activeRidesCount > 0 && (
                <span className="font-mono tabular-nums text-xs text-amber-700 font-bold">
                  ({activeRidesCount})
                </span>
              )}
            </button>

            <button
              onClick={() => setCurrentTab('frota')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentTab === 'frota'
                  ? 'border-amber-500 text-slate-950'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Motoristas
            </button>

            <button
              onClick={() => setCurrentTab('financeiro')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentTab === 'financeiro'
                  ? 'border-amber-500 text-slate-950'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Financeiro
            </button>

            {isMaster && (
              <button
                onClick={() => setCurrentTab('operadores')}
                className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentTab === 'operadores'
                    ? 'border-amber-500 text-slate-950'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                Operadores
              </button>
            )}
          </nav>

          {/* Zone 3: Google Planilhas & User Account */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={onOpenGoogleSheetsModal}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition whitespace-nowrap shrink-0 cursor-pointer ${
                sheetMeta
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
              }`}
              title="Gerenciar banco de dados no Google Planilhas"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {sheetMeta ? 'Planilha Conectada' : 'Google Planilhas'}
              </span>
            </button>

            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="min-h-[38px] flex items-center gap-2 px-2.5 py-1 rounded-xl border border-slate-200 hover:border-slate-300 bg-white text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="w-6 h-6 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center font-bold text-[11px]">
                  {activeUser.nome_completo.charAt(0)}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {activeUser.nome_completo.split(' ')[0]}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <div className="text-xs font-bold text-slate-900">
                      {activeUser.nome_completo}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {activeUser.perfil} · {activeUser.cargo}
                    </div>
                  </div>

                  <div className="py-1">
                    {isMaster && (
                      <button
                        onClick={() => {
                          setCurrentTab('operadores');
                          setUserMenuOpen(false);
                        }}
                        className="w-full px-4 py-2 text-left flex items-center gap-2 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold"
                      >
                        <Users className="w-4 h-4 text-slate-500" />
                        <span>Gerenciar Operadores</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        onResetData();
                        setUserMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left flex items-center gap-2 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 text-slate-400" />
                      <span>Restaurar Base Inicial</span>
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full px-4 py-2 text-left flex items-center gap-2 text-xs text-rose-600 hover:bg-rose-50 cursor-pointer font-bold"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (Thumb Zone Ergonomics <= 15% height) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 h-16 items-center">
        <button
          onClick={() => setCurrentTab('solicitar')}
          className={`flex flex-col items-center justify-center h-full text-[10px] font-semibold cursor-pointer ${
            currentTab === 'solicitar' ? 'text-slate-950 font-bold' : 'text-slate-500'
          }`}
        >
          <MapPin
            className={`w-5 h-5 ${
              currentTab === 'solicitar' ? 'text-amber-500' : 'text-slate-400'
            }`}
          />
          <span className="mt-0.5">Chamar</span>
        </button>

        <button
          onClick={() => setCurrentTab('corridas')}
          className={`flex flex-col items-center justify-center h-full text-[10px] font-semibold cursor-pointer ${
            currentTab === 'corridas' ? 'text-slate-950 font-bold' : 'text-slate-500'
          }`}
        >
          <ListChecks
            className={`w-5 h-5 ${
              currentTab === 'corridas' ? 'text-amber-500' : 'text-slate-400'
            }`}
          />
          <span className="mt-0.5">Corridas</span>
        </button>

        <button
          onClick={() => setCurrentTab('frota')}
          className={`flex flex-col items-center justify-center h-full text-[10px] font-semibold cursor-pointer ${
            currentTab === 'frota' ? 'text-slate-950 font-bold' : 'text-slate-500'
          }`}
        >
          <Car
            className={`w-5 h-5 ${
              currentTab === 'frota' ? 'text-amber-500' : 'text-slate-400'
            }`}
          />
          <span className="mt-0.5">Frota</span>
        </button>

        <button
          onClick={() => setCurrentTab('financeiro')}
          className={`flex flex-col items-center justify-center h-full text-[10px] font-semibold cursor-pointer ${
            currentTab === 'financeiro' ? 'text-slate-950 font-bold' : 'text-slate-500'
          }`}
        >
          <Wallet
            className={`w-5 h-5 ${
              currentTab === 'financeiro' ? 'text-amber-500' : 'text-slate-400'
            }`}
          />
          <span className="mt-0.5">Caixa</span>
        </button>

        {isMaster ? (
          <button
            onClick={() => setCurrentTab('operadores')}
            className={`flex flex-col items-center justify-center h-full text-[10px] font-semibold cursor-pointer ${
              currentTab === 'operadores' ? 'text-slate-950 font-bold' : 'text-slate-500'
            }`}
          >
            <Users
              className={`w-5 h-5 ${
                currentTab === 'operadores' ? 'text-amber-500' : 'text-slate-400'
              }`}
            />
            <span className="mt-0.5">Equipe</span>
          </button>
        ) : (
          <button
            onClick={onOpenGoogleSheetsModal}
            className="flex flex-col items-center justify-center h-full text-[10px] font-semibold text-slate-500 cursor-pointer"
          >
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            <span className="mt-0.5">Planilha</span>
          </button>
        )}
      </nav>
    </>
  );
};
