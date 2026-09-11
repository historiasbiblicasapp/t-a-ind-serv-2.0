import React, { useState } from 'react';
import { useData } from '../../contexts/DataContext';
import { WorkOrderActivity } from '../../types';
import { formatDate } from '../../lib/utils';
import {
  History,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  Shield,
  HardDrive,
  Cloud,
  CloudOff,
  RefreshCw,
  Info,
  Trash2,
  ChevronRight,
  Database
} from 'lucide-react';

interface WorkOrderActivityLogProps {
  workOrderId?: string;
  orderNumber?: string;
}

export const WorkOrderActivityLog: React.FC<WorkOrderActivityLogProps> = ({
  workOrderId,
  orderNumber
}) => {
  const { workOrderActivities, testWorkOrderPersistence, clearWorkOrderActivities } = useData();
  const [testingPersistence, setTestingPersistence] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
    details: any;
  } | null>(null);

  // Filter activities for this work order (or all if none specified)
  const activities = React.useMemo(() => {
    if (!workOrderId) return workOrderActivities;
    return workOrderActivities.filter(a => a.workOrderId === workOrderId);
  }, [workOrderActivities, workOrderId]);

  const handleRunDiagnostic = async () => {
    setTestingPersistence(true);
    try {
      const res = await testWorkOrderPersistence(workOrderId);
      setTestResult(res);
    } catch (err: any) {
      setTestResult({
        success: false,
        message: `Falha ao executar teste: ${err?.message || 'Erro inesperado'}`,
        details: { error: String(err) }
      });
    } finally {
      setTestingPersistence(false);
    }
  };

  const getActionBadge = (action: WorkOrderActivity['action']) => {
    switch (action) {
      case 'CREATE':
        return {
          label: 'Criação da OS',
          color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
        };
      case 'STATUS_CHANGE':
        return {
          label: 'Mudança de Status',
          color: 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        };
      case 'LABOR_CHANGE':
        return {
          label: 'Mão de Obra',
          color: 'bg-sky-500/15 text-sky-400 border-sky-500/30'
        };
      case 'SCOPE_CHANGE':
        return {
          label: 'Escopo de Serviço',
          color: 'bg-purple-500/15 text-purple-400 border-purple-500/30'
        };
      case 'RESOURCES_CHANGE':
        return {
          label: 'Recursos / Ferramentas',
          color: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
        };
      case 'VALUES_CHANGE':
        return {
          label: 'Custos e Valores',
          color: 'bg-teal-500/15 text-teal-400 border-teal-500/30'
        };
      case 'EXECUTION_RECORD':
        return {
          label: 'Execução Técnica',
          color: 'bg-blue-500/15 text-blue-400 border-blue-500/30'
        };
      case 'DELETE':
        return {
          label: 'Exclusão',
          color: 'bg-rose-500/15 text-rose-400 border-rose-500/30'
        };
      default:
        return {
          label: 'Atualização',
          color: 'bg-slate-500/15 text-slate-300 border-slate-500/30'
        };
    }
  };

  const formatActivityTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');

      return `${day}/${month}/${year} às ${hours}:${minutes}:${seconds}`;
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Diagnostics Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-900/80 rounded-xl border border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-amber-400" />
            <h4 className="text-sm font-bold text-slate-100">
              Log de Atividades e Auditoria de Alterações
            </h4>
            {orderNumber && (
              <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                {orderNumber}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Registra quem fez alterações, a data/horário exata e o status da persistência no navegador e na nuvem.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            id="test-persistence-btn"
            onClick={handleRunDiagnostic}
            disabled={testingPersistence}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold transition-colors shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${testingPersistence ? 'animate-spin' : ''}`} />
            <span>{testingPersistence ? 'Testando...' : 'Diagnosticar Persistência'}</span>
          </button>

          {activities.length > 0 && (
            <button
              type="button"
              onClick={clearWorkOrderActivities}
              title="Limpar logs"
              className="p-1.5 bg-slate-800/60 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-800/50 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Persistence Diagnostic Result Panel */}
      {testResult && (
        <div
          className={`p-4 rounded-xl border text-xs space-y-2 transition-all ${
            testResult.success
              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {testResult.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1.5 flex-1">
              <div className="font-bold text-sm text-slate-100">
                {testResult.success ? 'Diagnóstico de Persistência: Saudável' : 'Alerta no Diagnóstico de Persistência'}
              </div>
              <p className="text-slate-300 leading-relaxed">{testResult.message}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800/60">
                <div className="bg-slate-900/70 p-2 rounded border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Navegador (LocalStorage)</span>
                  <span className="font-bold font-mono text-emerald-400">
                    {testResult.details.localStorageWorking ? 'OK / Ativo' : 'Com Falha'}
                  </span>
                </div>
                <div className="bg-slate-900/70 p-2 rounded border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Tamanho Ocupado</span>
                  <span className="font-bold font-mono text-slate-200">
                    {testResult.details.localStorageSize}
                  </span>
                </div>
                <div className="bg-slate-900/70 p-2 rounded border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Total OSs no Storage</span>
                  <span className="font-bold font-mono text-amber-400">
                    {testResult.details.totalOrdersStored} ordens
                  </span>
                </div>
                <div className="bg-slate-900/70 p-2 rounded border border-slate-800">
                  <span className="text-slate-400 text-[10px] block">Sincronização Cloud</span>
                  <span className="font-bold font-mono text-sky-400">
                    {testResult.details.supabaseConnected ? 'Conectado' : 'Modo Offline'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Activity Timeline List */}
      {activities.length === 0 ? (
        <div className="p-8 text-center bg-slate-900/40 rounded-xl border border-slate-800/80 space-y-2">
          <History className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-400">
            Nenhuma atividade registrada ainda nesta Ordem de Serviço
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Qualquer alteração em status, equipe, escopo, apontamentos ou valores gerará um registro imediato aqui com quem alterou e se foi salvo no navegador.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activities.map((act) => {
            const badge = getActionBadge(act.action);
            return (
              <div
                key={act.id}
                className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/90 hover:border-slate-700 transition-all space-y-3"
              >
                {/* Activity Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 pb-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${badge.color}`}>
                      {badge.label}
                    </span>
                    <span className="font-mono text-xs font-bold text-amber-400">
                      {act.orderNumber}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>{formatActivityTime(act.timestamp)}</span>
                  </div>
                </div>

                {/* User & Summary */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold text-[10px]">
                      {act.userName.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <span className="font-bold text-slate-200 block sm:inline mr-1">
                        {act.userName}
                      </span>
                      <span className="text-[11px] text-slate-400 bg-slate-800/60 px-1.5 py-0.5 rounded border border-slate-700">
                        {act.userRole}
                      </span>
                    </div>
                  </div>

                  {/* Persistence Badges */}
                  <div className="flex items-center gap-2 text-[11px]">
                    {act.persistence?.localStorage === 'success' ? (
                      <span
                        title={`Salvo com segurança no navegador (${act.persistence.localStorageSize || ''})`}
                        className="inline-flex items-center gap-1 text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20"
                      >
                        <HardDrive className="w-3 h-3" />
                        <span>Local: Salvo ({act.persistence.localStorageSize || 'OK'})</span>
                      </span>
                    ) : (
                      <span
                        title="Falha ao salvar no navegador"
                        className="inline-flex items-center gap-1 text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20"
                      >
                        <AlertCircle className="w-3 h-3" />
                        <span>Local: Falhou</span>
                      </span>
                    )}

                    {act.persistence?.supabase === 'synced' ? (
                      <span
                        title="Sincronizado com o Supabase na nuvem"
                        className="inline-flex items-center gap-1 text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20"
                      >
                        <Cloud className="w-3 h-3" />
                        <span>Nuvem: OK</span>
                      </span>
                    ) : (
                      <span
                        title="Salvo localmente (offline ou pendente na nuvem)"
                        className="inline-flex items-center gap-1 text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700"
                      >
                        <CloudOff className="w-3 h-3" />
                        <span>Nuvem: Offline</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Summary Text */}
                <div className="text-xs text-slate-300 font-medium bg-slate-950/50 p-2.5 rounded-lg border border-slate-800/80">
                  {act.summary}
                </div>

                {/* Granular Changes (Before / After) */}
                {act.changes && act.changes.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {act.changes.map((ch, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded bg-slate-900/90 border border-slate-800 text-[11px] space-y-1"
                      >
                        <span className="text-slate-400 font-semibold block">{ch.label}:</span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {ch.before !== undefined && (
                            <>
                              <span className="line-through text-slate-500 font-mono">{ch.before}</span>
                              <ChevronRight className="w-3 h-3 text-slate-600" />
                            </>
                          )}
                          <span className="font-bold text-amber-400 font-mono">{ch.after}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Error Details if any */}
                {act.persistence?.errorDetails && (
                  <div className="p-2 bg-rose-500/10 border border-rose-500/20 rounded text-[11px] text-rose-300">
                    Detalhe técnico: {act.persistence.errorDetails}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
