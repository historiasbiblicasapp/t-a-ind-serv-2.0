import React, { useState, useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { supabaseFullDDL, SUPABASE_FIX_CONSTRAINTS_SQL } from '../lib/databaseSchema';
import { AppStorage } from '../lib/storage';
import { DataTable, Column } from '../components/common/DataTable';
import { AuditLog } from '../types';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection,
  sendTelemetryErrorToSupabase,
  syncAllEntitiesToSupabase,
  collectAndUploadBrowserData
} from '../lib/supabase';
import {
  Settings,
  Database,
  Shield,
  Copy,
  Check,
  RefreshCw,
  Clock,
  Terminal,
  FileCode2,
  Lock,
  Layers,
  Link,
  CheckCircle2,
  AlertCircle,
  Bug,
  Send,
  Cloud,
  CloudOff,
  UploadCloud,
  HardDrive,
  Download,
  Laptop,
  Radio,
  FileJson
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const {
    auditLogs,
    reloadAllData,
    workOrders,
    equipment,
    employees,
    parts,
    preventivePlans,
    suppliers,
    syncCloudWorkOrders
  } = useData();
  const { currentUser, users, switchUser } = useAuth();

  const [activeTab, setActiveTab] = useState<'database' | 'connection' | 'audit' | 'system'>('connection');
  const [copied, setCopied] = useState(false);
  const [copiedFix, setCopiedFix] = useState(false);
  const [ddlTab, setDdlTab] = useState<'full' | 'fix'>('full');
  const [resetSuccess, setResetSuccess] = useState(false);

  // Supabase credentials state
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseKey, setSupabaseKey] = useState('');
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Full sync state
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncAllResult, setSyncAllResult] = useState<{ success: boolean; count: number; error?: string } | null>(null);

  // Cloud sync state (bidirectional orders sync)
  const [syncingCloudOrders, setSyncingCloudOrders] = useState(false);
  const [syncCloudResult, setSyncCloudResult] = useState<{ success: boolean; message: string } | null>(null);

  // Error simulation for customer complaints
  const [reportTitle, setReportTitle] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportSending, setReportSending] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  // Client Data Harvester state
  const [harvesting, setHarvesting] = useState(false);
  const [harvestResult, setHarvestResult] = useState<{ success: boolean; message: string; details?: any } | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleCollectBrowserData = async () => {
    setHarvesting(true);
    setHarvestResult(null);
    try {
      const res = await collectAndUploadBrowserData(currentUser);
      setHarvestResult(res);
    } catch (e: any) {
      setHarvestResult({ success: false, message: e.message || 'Erro ao coletar dados do navegador' });
    } finally {
      setHarvesting(false);
    }
  };

  const handleDownloadClientBackupJSON = () => {
    const jsonStr = AppStorage.exportFullBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_cliente_navegador_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const success = AppStorage.importBackupJSON(content);
        if (success) {
          reloadAllData();
          setImportStatus('Backup importado com sucesso! Os dados foram carregados.');
          setTimeout(() => setImportStatus(null), 4000);
        } else {
          setImportStatus('Formato de backup inválido.');
        }
      } catch (err) {
        setImportStatus('Erro ao ler arquivo de backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  useEffect(() => {
    const config = getSupabaseConfig();
    setSupabaseUrl(config.url);
    setSupabaseKey(config.anonKey);
  }, []);

  const isConfigured = Boolean(supabaseUrl.trim() && supabaseKey.trim());

  const handleSaveConnection = async () => {
    saveSupabaseConfig(supabaseUrl, supabaseKey);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
    if (supabaseUrl.trim() && supabaseKey.trim()) {
      await handleSyncCloudOrders();
    }
  };

  const handleTestConnection = async () => {
    setTestingConnection(true);
    setTestResult(null);
    const result = await testSupabaseConnection(supabaseUrl, supabaseKey);
    setTestResult(result);
    setTestingConnection(false);
  };

  const handleSyncAllToSupabase = async () => {
    setSyncingAll(true);
    setSyncAllResult(null);
    const res = await syncAllEntitiesToSupabase({
      workOrders,
      equipment,
      employees,
      parts,
      preventivePlans,
      suppliers
    });
    setSyncAllResult(res);
    setSyncingAll(false);
  };

  const handleSyncCloudOrders = async () => {
    setSyncingCloudOrders(true);
    setSyncCloudResult(null);
    try {
      const res = await syncCloudWorkOrders();
      if (res.success) {
        if (res.failedPushCount && res.failedPushCount > 0) {
          setSyncCloudResult({
            success: false,
            message: `${res.pulledCount} ordem(ns) obtida(s) da nuvem (${res.cloudCount ?? 0} no Supabase), mas ${res.failedPushCount} ordem(ns) local(is) falharam ao enviar: ${res.pushError || 'execute o Script de Correção na aba Esquema SQL DDL'}.`
          });
        } else {
          setSyncCloudResult({
            success: true,
            message: `Sincronização concluída! ${res.cloudCount ?? 0} ordem(ns) encontrada(s) no Supabase, ${res.pulledCount} baixada(s) e ${res.pushedCount} enviada(s). Total de ${res.totalOrders} ordens ativas neste dispositivo.`
          });
        }
      } else {
        setSyncCloudResult({
          success: false,
          message: res.error || 'Erro ao sincronizar com o Supabase.'
        });
      }
    } catch (e: any) {
      setSyncCloudResult({
        success: false,
        message: e.message || 'Falha ao sincronizar com o Supabase.'
      });
    } finally {
      setSyncingCloudOrders(false);
    }
  };

  const handleSendClientReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTitle.trim() || !reportDescription.trim()) return;

    setReportSending(true);
    await sendTelemetryErrorToSupabase({
      errorType: 'CLIENT_REPORT',
      title: reportTitle.trim(),
      message: reportDescription.trim(),
      contextData: {
        timestamp: new Date().toISOString(),
        activeUser: currentUser
      },
      userEmail: currentUser?.email,
      userName: currentUser?.name,
      userRole: currentUser?.role
    });

    setReportSending(false);
    setReportSent(true);
    setReportTitle('');
    setReportDescription('');
    setTimeout(() => setReportSent(false), 4000);
  };

  const handleCopyDDL = () => {
    navigator.clipboard.writeText(supabaseFullDDL);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleCopyFixDDL = () => {
    navigator.clipboard.writeText(SUPABASE_FIX_CONSTRAINTS_SQL);
    setCopiedFix(true);
    setTimeout(() => setCopiedFix(false), 3000);
  };

  const handleResetData = () => {
    if (window.confirm('Deseja restaurar os dados de demonstração originais do sistema?')) {
      AppStorage.resetToDefault();
      reloadAllData();
      setResetSuccess(true);
      setTimeout(() => setResetSuccess(false), 4000);
    }
  };

  const auditColumns: Column<AuditLog>[] = [
    {
      header: 'Timestamp',
      accessor: (l) => <span className="font-mono text-xs text-slate-300">{l.timestamp}</span>,
      className: 'w-36',
    },
    {
      header: 'Usuário',
      accessor: (l) => (
        <div>
          <span className="font-bold text-slate-100 block text-xs">{l.userName}</span>
          <span className="text-[10px] text-amber-400 font-medium">{l.userRole}</span>
        </div>
      ),
      className: 'w-36',
    },
    {
      header: 'Ação',
      accessor: (l) => (
        <span
          className={`px-2 py-0.5 rounded text-[11px] font-bold font-mono ${
            l.action === 'CREATE'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : l.action === 'UPDATE'
              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
              : l.action === 'FINALIZE'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
          }`}
        >
          {l.action}
        </span>
      ),
      className: 'w-24 text-center',
      align: 'center',
    },
    {
      header: 'Tabela / Entidade',
      accessor: (l) => <span className="font-mono text-xs text-slate-400">{l.table}</span>,
      className: 'w-32',
    },
    {
      header: 'Registro Alvo',
      accessor: (l) => (
        <div>
          <span className="font-mono font-bold text-amber-400 text-xs">{l.recordIdentifier}</span>
          {l.newValue && <span className="text-[10px] text-slate-400 block truncate max-w-xs">{l.newValue}</span>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-400" />
            Configurações & Banco de Dados Supabase
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Conexão com Supabase, sincronização em nuvem, relatório de falhas do cliente e DDL
          </p>
        </div>

        <button
          onClick={handleResetData}
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors"
          title="Restaurar dados de teste"
        >
          <RefreshCw className="w-4 h-4 text-amber-400" />
          <span>Restaurar Base Inicial</span>
        </button>
      </div>

      {resetSuccess && (
        <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs font-semibold">
          Dados originais restaurados com sucesso!
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('connection')}
          className={`px-4 py-2 text-xs font-bold rounded-lg border transition-colors flex items-center gap-2 ${
            activeTab === 'connection'
              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Link className="w-4 h-4" />
          <span>Conexão Supabase & Logs de Erros</span>
        </button>

        <button
          onClick={() => setActiveTab('database')}
          className={`px-4 py-2 text-xs font-bold rounded-lg border transition-colors flex items-center gap-2 ${
            activeTab === 'database'
              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Esquema SQL DDL</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2 text-xs font-bold rounded-lg border transition-colors flex items-center gap-2 ${
            activeTab === 'audit'
              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Trilha de Auditoria ({auditLogs.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('system')}
          className={`px-4 py-2 text-xs font-bold rounded-lg border transition-colors flex items-center gap-2 ${
            activeTab === 'system'
              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
              : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Terminal className="w-4 h-4" />
          <span>Informações do Sistema</span>
        </button>
      </div>

      {/* Connection Tab */}
      {activeTab === 'connection' && (
        <div className="space-y-6">
          {/* Storage & Cloud Status Banner */}
          <div className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isConfigured
              ? 'bg-emerald-950/20 border-emerald-500/30'
              : 'bg-amber-950/20 border-amber-500/30'
          }`}>
            <div className="flex items-start gap-3">
              <div className={`p-2.5 rounded-lg shrink-0 ${
                isConfigured ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              }`}>
                {isConfigured ? <Cloud className="w-5 h-5" /> : <HardDrive className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-100">
                    {isConfigured ? 'Modo Nuvem Supabase Ativo & Habilitado' : 'Modo Armazenamento Local no Dispositivo (Offline-First)'}
                  </h3>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                    isConfigured
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}>
                    {isConfigured ? 'Conectado à Nuvem' : 'Local no Dispositivo'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-3xl">
                  {isConfigured
                    ? 'As credenciais do Supabase estão configuradas. Todas as novas Ordens de Serviço, equipamentos, preventivas, peças e logs de auditoria são sincronizados diretamente na nuvem em tempo real e mantidos em cache local para funcionamento offline.'
                    : 'Atualmente o sistema está salvando 100% dos dados no armazenamento seguro do seu navegador/dispositivo (LocalStorage). Para enviar tudo automaticamente para o PostgreSQL em nuvem, basta inserir a URL e a Anon Key do Supabase abaixo.'}
                </p>
              </div>
            </div>

            {isConfigured && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <button
                  type="button"
                  id="settings-sync-cloud-orders-btn"
                  onClick={handleSyncCloudOrders}
                  disabled={syncingCloudOrders}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-colors shadow-md disabled:opacity-50"
                  title="Puxar ordens criadas em outros dispositivos (como computador) e atualizar dados na nuvem"
                >
                  <RefreshCw className={`w-4 h-4 ${syncingCloudOrders ? 'animate-spin' : ''}`} />
                  <span>{syncingCloudOrders ? 'Sincronizando...' : 'Sincronizar Nuvem ⇄ Dispositivo'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSyncAllToSupabase}
                  disabled={syncingAll}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-lg transition-colors shadow-md disabled:opacity-50"
                >
                  <UploadCloud className="w-4 h-4 text-emerald-400" />
                  <span>{syncingAll ? 'Enviando...' : 'Enviar Todos os Dados para o Supabase'}</span>
                </button>
              </div>
            )}
          </div>

          {syncCloudResult && (
            <div className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
              syncCloudResult.success
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
            }`}>
              <div className="flex items-center gap-2">
                {syncCloudResult.success ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{syncCloudResult.message}</span>
              </div>
              <button
                onClick={() => setSyncCloudResult(null)}
                className="text-slate-400 hover:text-slate-200"
              >
                ×
              </button>
            </div>
          )}

          {syncAllResult && (
            <div className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
              syncAllResult.success
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
            }`}>
              <div className="flex items-center gap-2">
                {syncAllResult.success ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>
                  {syncAllResult.success
                    ? `Sincronização concluída com sucesso! ${syncAllResult.count} registros enviados para as tabelas do Supabase.`
                    : `Erro na sincronização: ${syncAllResult.error}`}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Supabase Config Form */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Database className="w-4 h-4 text-amber-400" />
                  Credenciais do Projeto Supabase
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Insira as credenciais do seu projeto Supabase para que todas as Ordens de Serviço, cadastros e erros reportados pelos clientes sejam enviados diretamente para o banco de dados em tempo real.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Project URL (Ex: https://xxxx.supabase.co)
                  </label>
                  <input
                    type="text"
                    value={supabaseUrl}
                    onChange={(e) => setSupabaseUrl(e.target.value)}
                    placeholder="https://seu-projeto.supabase.co"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Anon / Public API Key (JWT)
                  </label>
                  <textarea
                    rows={3}
                    value={supabaseKey}
                    onChange={(e) => setSupabaseKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveConnection}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-sm"
                  >
                    Salvar Credenciais
                  </button>

                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testingConnection || !supabaseUrl || !supabaseKey}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                  >
                    {testingConnection ? 'Testando Conexão...' : 'Testar Conexão'}
                  </button>
                </div>

                {saveSuccess && (
                  <div className="p-2.5 bg-emerald-950/40 border border-emerald-500/40 rounded-lg text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Configurações do Supabase salvas com sucesso!</span>
                  </div>
                )}

                {testResult && (
                  <div
                    className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                      testResult.success
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                        : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    {testResult.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-bold block">
                        {testResult.success ? 'Conexão Estabelecida!' : 'Falha na Conexão'}
                      </span>
                      <span className="text-[11px] leading-relaxed">{testResult.message}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Customer Error & Feedback Transmitter */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Bug className="w-4 h-4 text-rose-400" />
                  Canal Direto de Reclamação / Registro de Erro do Cliente
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Toda reclamação ou erro informado pelo cliente vai imediatamente para a tabela <code className="text-amber-400 font-mono">client_error_logs</code> do seu Supabase com informações do dispositivo, usuário e diagnóstico técnico.
                </p>
              </div>

              <form onSubmit={handleSendClientReport} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Título da Reclamação ou Erro
                  </label>
                  <input
                    type="text"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    placeholder="Ex: Erro ao imprimir OS em duas páginas"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Descrição detalhada informada pelo cliente
                  </label>
                  <textarea
                    rows={4}
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    placeholder="Descreva exatamente o que ocorreu, os passos executados ou a mensagem de erro que apareceu..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={reportSending || !reportTitle || !reportDescription}
                  className="flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50 shadow-md"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{reportSending ? 'Enviando ao Supabase...' : 'Registrar no Banco de Dados Supabase'}</span>
                </button>

                {reportSent && (
                  <div className="p-2.5 bg-emerald-950/40 border border-emerald-500/40 rounded-lg text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Erro registrado com sucesso na tabela de telemetria!</span>
                  </div>
                )}
              </form>
            </div>
          </div>

          {/* Browser Data Harvester & Snapshot Recovery Panel */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/30 border border-amber-500/30 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/40 shrink-0">
                  <Radio className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                    <span>Coletor Automático de Dados do Navegador do Cliente</span>
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Realtime Telemetry &amp; Snapshot
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Extrai instantaneamente todas as Ordens de Serviço, equipamentos e dados digitados na sessão do navegador do cliente e envia um pacote completo de snapshot para o Supabase ou exporta o arquivo JSON bruto para recuperação imediata.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCollectBrowserData}
                  disabled={harvesting}
                  className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-all shadow-md shadow-amber-500/20 active:scale-95 disabled:opacity-50"
                >
                  <Laptop className="w-4 h-4" />
                  <span>{harvesting ? 'Coletando...' : 'Coletar e Transmitir Dados do Cliente'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadClientBackupJSON}
                  className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4 text-amber-400" />
                  <span>Baixar JSON</span>
                </button>

                <label className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs rounded-lg transition-colors cursor-pointer">
                  <UploadCloud className="w-4 h-4 text-emerald-400" />
                  <span>Importar Arquivo Backup</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {importStatus && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-lg text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{importStatus}</span>
              </div>
            )}

            {harvestResult && (
              <div className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                harvestResult.success
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
              }`}>
                {harvestResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <span className="font-bold block">{harvestResult.message}</span>
                  {harvestResult.details && (
                    <span className="text-[11px] text-slate-400 block mt-1">
                      Chaves capturadas: {Object.keys(harvestResult.details.storage_keys || {}).join(', ')} | Dispositivo: {harvestResult.details.client_info?.userAgent?.substring(0, 70)}...
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Database Schema DDL Tab */}
      {activeTab === 'database' && (
        <div className="space-y-4">
          {/* Sub-tabs */}
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
            <button
              onClick={() => setDdlTab('full')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                ddlTab === 'full'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              1. Script Completo de Instalação (DDL)
            </button>
            <button
              onClick={() => setDdlTab('fix')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                ddlTab === 'fix'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>2. Script de Correção &amp; Compatibilidade</span>
              <span className="px-1.5 py-0.2 bg-amber-400/20 text-amber-300 text-[10px] rounded font-mono">Recomendado</span>
            </button>
          </div>

          {ddlTab === 'full' ? (
            <>
              <div className="flex items-center justify-between bg-slate-900/80 p-4 rounded-xl border border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">
                    Script SQL Completo para o Supabase (PostgreSQL)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Contém todas as tabelas (incluindo <span className="text-amber-400 font-mono">client_error_logs</span>), foreign keys, índices, políticas RLS e triggers de auditoria.
                  </p>
                </div>

                <button
                  onClick={handleCopyDDL}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors shadow-md shrink-0 ml-4"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copiado para o Clipboard!' : 'Copiar Script SQL'}</span>
                </button>
              </div>

              <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-4 overflow-hidden shadow-2xl">
                <pre className="font-mono text-xs text-emerald-400 overflow-x-auto max-h-[500px] custom-scrollbar leading-relaxed">
                  {supabaseFullDDL}
                </pre>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between bg-slate-900/80 p-4 rounded-xl border border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Script de Correção e Compatibilidade (Executar no Supabase)
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    Execute no SQL Editor do Supabase se você já possuía o banco criado antes. Ele remove restrições rígidas de chave estrangeira que bloqueavam o salvamento de ordens entre computador e celular.
                  </p>
                </div>

                <button
                  onClick={handleCopyFixDDL}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors shadow-md shrink-0 ml-4"
                >
                  {copiedFix ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedFix ? 'Copiado para o Clipboard!' : 'Copiar Script de Correção'}</span>
                </button>
              </div>

              <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-4 overflow-hidden shadow-2xl">
                <pre className="font-mono text-xs text-amber-300 overflow-x-auto max-h-[400px] custom-scrollbar leading-relaxed">
                  {SUPABASE_FIX_CONSTRAINTS_SQL}
                </pre>
              </div>
            </>
          )}
        </div>
      )}

      {/* Audit Log Tab */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <DataTable
            data={auditLogs}
            columns={auditColumns}
            keyExtractor={(l) => l.id}
            searchPlaceholder="Pesquisar log por usuário, ação ou registro..."
            searchFilter={(l, q) =>
              l.userName.toLowerCase().includes(q) ||
              l.action.toLowerCase().includes(q) ||
              l.recordIdentifier.toLowerCase().includes(q) ||
              l.table.toLowerCase().includes(q)
            }
            pageSize={15}
          />
        </div>
      )}

      {/* System Info Tab */}
      {activeTab === 'system' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              Arquitetura & Especificações
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Sistema:</span>
                <span className="font-bold text-slate-200">T&amp;A Industrial Service</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Versão:</span>
                <span className="font-mono font-bold text-amber-400">v2.5.0 - Production</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Framework Front-end:</span>
                <span className="font-bold text-slate-200">React 18 + Vite + TypeScript</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Design System:</span>
                <span className="font-bold text-slate-200">Tailwind CSS (Industrial Theme)</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Banco de Dados:</span>
                <span className="font-bold text-slate-200">Supabase (PostgreSQL 15+)</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Segurança:</span>
                <span className="font-bold text-emerald-400">Row Level Security (RLS) + RBAC</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400" />
              Perfil do Usuário Autenticado
            </h3>

            <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-3">
              <div>
                <span className="text-xs text-slate-400 block font-medium">Nome Completo</span>
                <span className="text-sm font-bold text-slate-100">{currentUser?.name}</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block font-medium">Nível de Permissão (Role)</span>
                <span className="inline-block mt-0.5 px-2.5 py-1 text-xs font-bold rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  {currentUser?.role}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block font-medium">Email</span>
                <span className="text-xs font-mono text-slate-300">{currentUser?.email}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
