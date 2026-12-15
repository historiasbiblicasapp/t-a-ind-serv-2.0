import React, { useState } from 'react';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { WorkOrder, WorkOrderStatus, WorkOrderType, WorkOrderPriority } from '../types';
import { DataTable, Column } from '../components/common/DataTable';
import { StatusBadge, PriorityBadge, TypeBadge } from '../components/common/Badge';
import { formatCurrency, formatDate, sortWorkOrdersByDateDesc } from '../lib/utils';
import { exportWorkOrdersToCSV, exportWorkOrdersToExcel, printWorkOrdersList } from '../lib/exportUtils';
import { Modal } from '../components/common/Modal';
import { WorkOrderActivityLog } from '../components/workOrders/WorkOrderActivityLog';
import {
  PlusCircle,
  Download,
  FileSpreadsheet,
  Printer,
  SlidersHorizontal,
  ClipboardList,
  Calendar,
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  History,
  RefreshCw,
  CheckCircle2,
  X
} from 'lucide-react';

interface WorkOrdersViewProps {
  onOpenNewOS?: () => void;
  onOpenNewWorkOrder?: () => void;
  onSelectWorkOrder?: (order: WorkOrder) => void;
  onEditWorkOrder?: (order: WorkOrder) => void;
}

export const WorkOrdersView: React.FC<WorkOrdersViewProps> = ({
  onOpenNewOS,
  onOpenNewWorkOrder,
  onSelectWorkOrder,
  onEditWorkOrder,
}) => {
  const handleOpenNew = onOpenNewWorkOrder || onOpenNewOS || (() => {});
  const { workOrders, workOrderActivities, syncCloudWorkOrders } = useData();
  const { can } = useAuth();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [isActivityLogOpen, setIsActivityLogOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{ success: boolean; message: string } | null>(null);

  const handleTriggerSync = async () => {
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await syncCloudWorkOrders();
      if (res.success) {
        if (res.failedPushCount && res.failedPushCount > 0) {
          setSyncFeedback({
            success: false,
            message: `Recebidas ${res.pulledCount} ordens da nuvem (${res.cloudCount ?? 0} no Supabase), porém ${res.failedPushCount} ordem(ns) local(is) falharam ao enviar: ${res.pushError || 'verifique o script SQL de correção em Configurações'}.`
          });
        } else {
          setSyncFeedback({
            success: true,
            message: res.pulledCount > 0
              ? `Sincronização concluída! ${res.pulledCount} ordem(ns) baixada(s) da nuvem (${res.cloudCount ?? res.totalOrders} no Supabase). Total de ${res.totalOrders} ordens ativas.`
              : `Sincronização concluída! ${res.cloudCount ?? 0} ordem(ns) verificada(s) no Supabase e ${res.pushedCount} enviada(s). Todas as ${res.totalOrders} ordens estão atualizadas.`
          });
        }
      } else {
        setSyncFeedback({
          success: false,
          message: res.error || 'Não foi possível sincronizar com o Supabase.'
        });
      }
    } catch (e: any) {
      setSyncFeedback({
        success: false,
        message: e.message || 'Erro durante a sincronização.'
      });
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncFeedback(null), 9000);
    }
  };

  // Filter list and sort by date (newest first by default)
  const filteredOrders = React.useMemo(() => {
    const list = workOrders.filter((wo) => {
      if (statusFilter !== 'ALL' && wo.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && wo.type !== typeFilter) return false;
      if (priorityFilter !== 'ALL' && wo.priority !== priorityFilter) return false;
      return true;
    });
    const sorted = sortWorkOrdersByDateDesc(list);
    return sortOrder === 'newest' ? sorted : [...sorted].reverse();
  }, [workOrders, statusFilter, typeFilter, priorityFilter, sortOrder]);

  const columns: Column<WorkOrder>[] = [
    {
      header: 'Número OS',
      accessor: (wo) => (
        <span className="font-mono font-bold text-amber-400">{wo.orderNumber}</span>
      ),
      className: 'w-28',
    },
    {
      header: 'Data OS',
      accessor: (wo) => (
        <div>
          <span className="text-slate-200 font-mono text-xs block font-semibold">
            {formatDate(wo.date)}
          </span>
          <span className="text-[10px] text-amber-400 font-mono">
            {wo.time || '08:00'}
          </span>
        </div>
      ),
      className: 'w-24',
    },
    {
      header: 'Equipamento',
      accessor: (wo) => (
        <div>
          <span className="font-mono font-bold text-slate-200 text-xs">{wo.equipmentCode}</span>
          <span className="text-slate-400 block text-xs truncate max-w-xs">{wo.equipmentName}</span>
        </div>
      ),
    },
    {
      header: 'Tipo',
      accessor: (wo) => <TypeBadge type={wo.type} size="sm" />,
      className: 'w-24 text-center',
      align: 'center',
    },
    {
      header: 'Prioridade',
      accessor: (wo) => <PriorityBadge priority={wo.priority} size="sm" />,
      className: 'w-24 text-center',
      align: 'center',
    },
    {
      header: 'Status',
      accessor: (wo) => <StatusBadge status={wo.status} size="sm" />,
      className: 'w-32',
    },
    {
      header: 'Responsável',
      accessor: (wo) => (
        <span className="text-slate-300 font-medium text-xs truncate block max-w-[140px]">
          {wo.responsibleName || 'Não atribuído'}
        </span>
      ),
    },
    {
      header: 'Prazo Limite',
      accessor: (wo) => (
        <span className="text-slate-300 font-mono text-xs">
          {formatDate(wo.deadlineDate)}
        </span>
      ),
      className: 'w-28',
    },
    {
      header: 'Custo Total',
      accessor: (wo) => (
        <span className="font-mono font-bold text-emerald-400 text-xs">
          {formatCurrency(wo.values?.totalCost)}
        </span>
      ),
      className: 'w-28 text-right',
      align: 'right',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-amber-400" />
            Ordens de Serviço Industriais
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Total de {workOrders.length} ordens registradas no sistema
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Export Actions */}
          <button
            onClick={() => exportWorkOrdersToCSV(filteredOrders)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors"
            title="Exportar CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>

          <button
            onClick={() => exportWorkOrdersToExcel(filteredOrders)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors"
            title="Exportar Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Excel</span>
          </button>

          <button
            onClick={() => printWorkOrdersList(filteredOrders)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors"
            title="Imprimir Tabela"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir</span>
          </button>

          {/* Activity Log Button */}
          <button
            id="open-work-order-activities-btn"
            onClick={() => setIsActivityLogOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors"
            title="Ver histórico de atividades e logs de alterações de todas as ordens"
          >
            <History className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Log de Atividades</span>
            {workOrderActivities.length > 0 && (
              <span className="px-1.5 py-0.2 bg-amber-500/20 text-amber-400 text-[10px] font-mono rounded-full font-bold border border-amber-500/30">
                {workOrderActivities.length}
              </span>
            )}
          </button>

          {/* Sync Cloud Work Orders Button */}
          <button
            id="sync-cloud-work-orders-btn"
            onClick={handleTriggerSync}
            disabled={isSyncing}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-amber-500/40 rounded-lg transition-colors disabled:opacity-50"
            title="Sincronizar Ordens de Serviço com o Supabase (puxar ordens do computador e enviar ordens locais)"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar Nuvem'}</span>
          </button>

          {can('criar') && (
            <button
              id="work-orders-new-btn"
              onClick={handleOpenNew}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-all shadow-md shadow-amber-500/20 active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nova OS</span>
            </button>
          )}
        </div>
      </div>

      {/* Sync Feedback Notification */}
      {syncFeedback && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between transition-all duration-300 ${
            syncFeedback.success
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {syncFeedback.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            )}
            <span className="font-medium">{syncFeedback.message}</span>
          </div>
          <button
            onClick={() => setSyncFeedback(null)}
            className="p-1 text-slate-400 hover:text-slate-200"
            title="Fechar"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Status Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
        {[
          { id: 'ALL', label: 'Todas as OS', count: workOrders.length },
          { id: 'Aberta', label: 'Abertas', count: workOrders.filter(w => w.status === 'Aberta').length },
          { id: 'Em execução', label: 'Em Execução', count: workOrders.filter(w => w.status === 'Em execução').length },
          { id: 'Planejada', label: 'Planejadas', count: workOrders.filter(w => w.status === 'Planejada').length },
          { id: 'Concluída', label: 'Concluídas', count: workOrders.filter(w => w.status === 'Concluída').length },
          { id: 'Cancelada', label: 'Canceladas', count: workOrders.filter(w => w.status === 'Cancelada').length },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap transition-colors flex items-center gap-2 ${
              statusFilter === tab.id
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <span>{tab.label}</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
              statusFilter === tab.id ? 'bg-slate-950 text-amber-400 font-bold' : 'bg-slate-800 text-slate-400'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Main DataTable */}
      <DataTable
        data={filteredOrders}
        columns={columns}
        keyExtractor={(wo) => wo.id}
        searchPlaceholder="Pesquisar por nº OS, equipamento, solicitante ou descrição..."
        searchFilter={(wo, q) =>
          wo.orderNumber.toLowerCase().includes(q) ||
          wo.equipmentCode.toLowerCase().includes(q) ||
          wo.equipmentName.toLowerCase().includes(q) ||
          wo.description.toLowerCase().includes(q) ||
          wo.requesterName.toLowerCase().includes(q) ||
          (wo.responsibleName && wo.responsibleName.toLowerCase().includes(q))
        }
        filterComponent={
          <div className="flex items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="text-xs bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-slate-300 focus:outline-none focus:border-amber-500"
            >
              <option value="ALL">Todos os Tipos</option>
              <option value="Corretiva">Corretiva</option>
              <option value="Preventiva">Preventiva</option>
              <option value="Preditiva">Preditiva</option>
              <option value="Inspeção">Inspeção</option>
              <option value="Melhoria">Melhoria</option>
              <option value="Emergencial">Emergencial</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="text-xs bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-slate-300 focus:outline-none focus:border-amber-500"
            >
              <option value="ALL">Todas Prioridades</option>
              <option value="Baixa">Baixa</option>
              <option value="Normal">Normal</option>
              <option value="Alta">Alta</option>
              <option value="Crítica">Crítica</option>
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="text-xs bg-slate-950 border border-amber-500/40 rounded-lg px-2.5 py-2 text-amber-400 font-semibold focus:outline-none focus:border-amber-400 cursor-pointer"
              title="Ordenação por data"
            >
              <option value="newest">Mais recentes em cima</option>
              <option value="oldest">Mais antigas em cima</option>
            </select>
          </div>
        }
        onRowClick={(wo) => onSelectWorkOrder(wo)}
        pageSize={12}
      />

      {/* Global Work Orders Activity Log Modal */}
      {isActivityLogOpen && (
        <Modal
          isOpen={isActivityLogOpen}
          onClose={() => setIsActivityLogOpen(false)}
          title="Histórico de Atividades e Logs de Alterações das OS"
          maxWidth="3xl"
          icon={<History className="w-5 h-5 text-amber-400" />}
        >
          <WorkOrderActivityLog />
        </Modal>
      )}
    </div>
  );
};
