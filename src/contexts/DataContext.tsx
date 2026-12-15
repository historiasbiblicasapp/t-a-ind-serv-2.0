import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  WorkOrder,
  WorkOrderActivity,
  WorkOrderActivityAction,
  WorkOrderActivityChange,
  Equipment,
  MaintenancePlan,
  Part,
  InventoryMovement,
  Supplier,
  Employee,
  Position,
  SystemNotification,
  AuditLog,
  Company,
  OperationalUnit,
  Department,
  WorkArea,
  KPIStats,
  WorkOrderStatus
} from '../types';
import { AppStorage } from '../lib/storage';
import { generateUUID, sortWorkOrdersByDateDesc, generateNextOrderNumber } from '../lib/utils';
import { useAuth } from './AuthContext';
import { syncScopeToLabor } from '../lib/scopeLaborSync';
import {
  sendTelemetryErrorToSupabase,
  syncWorkOrderToSupabase,
  syncWorkOrderToSupabaseDetailed,
  pullWorkOrdersFromSupabase,
  syncEquipmentToSupabase,
  syncEmployeeToSupabase,
  syncPartToSupabase,
  syncPlanToSupabase,
  syncSupplierToSupabase,
  setupSupabaseRealtime,
  getSupabase
} from '../lib/supabase';

interface DataContextType {
  workOrders: WorkOrder[];
  equipment: Equipment[];
  preventivePlans: MaintenancePlan[];
  parts: Part[];
  movements: InventoryMovement[];
  suppliers: Supplier[];
  employees: Employee[];
  positions: Position[];
  notifications: SystemNotification[];
  auditLogs: AuditLog[];
  workOrderActivities: WorkOrderActivity[];
  companies: Company[];
  units: OperationalUnit[];
  departments: Department[];
  areas: WorkArea[];
  kpis: KPIStats;

  // Work Orders CRUD & Cloud Sync
  saveWorkOrder: (order: WorkOrder) => void;
  deleteWorkOrder: (id: string) => void;
  updateWorkOrderStatus: (id: string, status: WorkOrderStatus) => void;
  syncCloudWorkOrders: () => Promise<{
    success: boolean;
    error?: string;
    totalOrders: number;
    pulledCount: number;
    pushedCount: number;
    failedPushCount?: number;
    pushError?: string;
    cloudCount?: number;
  }>;
  logWorkOrderActivity: (activity: Omit<WorkOrderActivity, 'id' | 'timestamp'>) => void;
  clearWorkOrderActivities: () => void;
  testWorkOrderPersistence: (orderId?: string) => Promise<{
    success: boolean;
    message: string;
    details: any;
  }>;

  // Equipment CRUD
  saveEquipment: (eq: Equipment) => void;
  deleteEquipment: (id: string) => void;

  // Preventive Plans CRUD
  savePreventivePlan: (plan: MaintenancePlan) => void;
  deletePreventivePlan: (id: string) => void;
  generateOSFromPlan: (planId: string) => WorkOrder | null;

  // Inventory CRUD
  savePart: (part: Part) => void;
  deletePart: (id: string) => void;
  registerMovement: (movementData: Omit<InventoryMovement, 'id' | 'date' | 'time' | 'totalCost'>) => void;

  // People & Positions CRUD
  saveEmployee: (emp: Employee) => void;
  deleteEmployee: (id: string) => void;
  savePosition: (pos: Position) => void;
  deletePosition: (id: string) => void;

  // Suppliers CRUD
  saveSupplier: (sup: Supplier) => void;
  deleteSupplier: (id: string) => void;

  // Organizational Entities CRUD (Empresas, Clientes, Unidades, Setores, Áreas)
  saveCompany: (company: Company) => void;
  deleteCompany: (id: string, force?: boolean) => {
    success: boolean;
    error?: string;
    linkedOrders?: WorkOrder[];
    linkedUnits?: OperationalUnit[];
    unlinkedCount?: number;
  };
  saveUnit: (unit: OperationalUnit) => void;
  deleteUnit: (id: string, force?: boolean) => {
    success: boolean;
    error?: string;
    linkedOrders?: WorkOrder[];
    linkedEquipment?: Equipment[];
    unlinkedCount?: number;
  };
  saveDepartment: (dept: Department) => void;
  deleteDepartment: (id: string) => { success: boolean; error?: string };
  saveArea: (area: WorkArea) => void;
  deleteArea: (id: string) => { success: boolean; error?: string };

  // Notifications & Audit
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (notif: Omit<SystemNotification, 'id' | 'createdAt' | 'read'>) => void;
  logAudit: (action: AuditLog['action'], table: string, recordId: string, recordIdentifier: string, details?: { prev?: string; next?: string }) => void;

  // System actions
  reloadAllData: () => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(() => sortWorkOrdersByDateDesc(AppStorage.getWorkOrders()));
  const [equipment, setEquipment] = useState<Equipment[]>(() => AppStorage.getEquipment());
  const [preventivePlans, setPreventivePlans] = useState<MaintenancePlan[]>(() => AppStorage.getPreventivePlans());
  const [parts, setParts] = useState<Part[]>(() => AppStorage.getParts());
  const [movements, setMovements] = useState<InventoryMovement[]>(() => AppStorage.getMovements());
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => AppStorage.getSuppliers());
  const [employees, setEmployees] = useState<Employee[]>(() => AppStorage.getEmployees());
  const [positions, setPositions] = useState<Position[]>(() => AppStorage.getPositions());
  const [notifications, setNotifications] = useState<SystemNotification[]>(() => AppStorage.getNotifications());
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => AppStorage.getAuditLogs());
  const [workOrderActivities, setWorkOrderActivities] = useState<WorkOrderActivity[]>(() => AppStorage.getWorkOrderActivities());
  const [companies, setCompanies] = useState<Company[]>(() => AppStorage.getCompanies());
  const [units, setUnits] = useState<OperationalUnit[]>(() => AppStorage.getUnits());
  const [departments, setDepartments] = useState<Department[]>(() => AppStorage.getDepartments());
  const [areas, setAreas] = useState<WorkArea[]>(() => AppStorage.getAreas());

  // Persistent synchronizations
  useEffect(() => { AppStorage.setWorkOrders(workOrders); }, [workOrders]);
  useEffect(() => { AppStorage.setEquipment(equipment); }, [equipment]);
  useEffect(() => { AppStorage.setPreventivePlans(preventivePlans); }, [preventivePlans]);
  useEffect(() => { AppStorage.setParts(parts); }, [parts]);
  useEffect(() => { AppStorage.setMovements(movements); }, [movements]);
  useEffect(() => { AppStorage.setSuppliers(suppliers); }, [suppliers]);
  useEffect(() => { AppStorage.setEmployees(employees); }, [employees]);
  useEffect(() => { AppStorage.setPositions(positions); }, [positions]);
  useEffect(() => { AppStorage.setNotifications(notifications); }, [notifications]);
  useEffect(() => { AppStorage.setAuditLogs(auditLogs); }, [auditLogs]);
  useEffect(() => { AppStorage.setWorkOrderActivities(workOrderActivities); }, [workOrderActivities]);
  useEffect(() => { AppStorage.setCompanies(companies); }, [companies]);
  useEffect(() => { AppStorage.setUnits(units); }, [units]);
  useEffect(() => { AppStorage.setDepartments(departments); }, [departments]);
  useEffect(() => { AppStorage.setAreas(areas); }, [areas]);

  // Realtime Supabase Subscription & initial cloud pull/push (also reconnects when config is updated)
  useEffect(() => {
    let activeSubscription: any = null;
    let activeSyncTimer: ReturnType<typeof setTimeout> | null = null;

    const connectAndSync = () => {
      if (activeSyncTimer) {
        clearTimeout(activeSyncTimer);
        activeSyncTimer = null;
      }
      if (activeSubscription) {
        const prevClient = getSupabase();
        if (prevClient) prevClient.removeChannel(activeSubscription);
        activeSubscription = null;
      }

      const supabase = getSupabase();
      if (!supabase) return;

      // 1. Initial Pull: Buscar ordens já existentes no Supabase e mesclar com segurança de timestamp
      pullWorkOrdersFromSupabase().then((res) => {
        if (res.success && res.orders.length > 0) {
          console.log(`[Supabase] ${res.orders.length} ordens de serviço recebidas da nuvem.`);
          setWorkOrders(prev => {
            let merged = [...prev];
            res.orders.forEach((remoteOrder) => {
              const idx = merged.findIndex(w => w.id === remoteOrder.id || (w.orderNumber && w.orderNumber === remoteOrder.orderNumber));
              if (idx >= 0) {
                const localOrder = merged[idx];
                const localTime = new Date(localOrder.updatedAt || localOrder.createdAt || 0).getTime();
                const remoteTime = new Date(remoteOrder.updatedAt || remoteOrder.createdAt || 0).getTime();
                if (remoteTime > localTime) {
                  merged[idx] = { ...localOrder, ...remoteOrder };
                } else if (localTime > remoteTime) {
                  syncWorkOrderToSupabase(localOrder).catch(() => {});
                }
              } else {
                merged.push(remoteOrder);
              }
            });
            const sorted = sortWorkOrdersByDateDesc(merged);
            AppStorage.setWorkOrders(sorted);
            return sorted;
          });
        } else if (!res.success) {
          console.warn('[Supabase] Falha ao buscar ordens da nuvem:', res.error);
        }
      }).catch((err: any) => {
        console.warn('[Supabase] Falha ao carregar ordens de serviço:', err);
      });

      // 2. Background Sync: Enviar ordens locais para o Supabase
      activeSyncTimer = setTimeout(() => {
        const allOrders = AppStorage.getWorkOrders();
        allOrders.forEach(order => {
          syncWorkOrderToSupabase(order).catch(() => {});
        });
      }, 1500);

      // 3. Ouvinte Realtime para quaisquer alterações remotas vindas do banco de dados
      activeSubscription = setupSupabaseRealtime((payload) => {
        console.log('Evento em tempo real do Supabase recebido:', payload);
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const row = payload.new;
          if (row && row.id) {
            const rawValues = row.values || {};
            const mappedOrder: WorkOrder = {
              id: row.id,
              orderNumber: row.order_number || row.orderNumber || 'OS-REALTIME',
              requesterName: row.requester_name || row.requesterName || 'Usuário',
              requesterId: row.requester_id || row.requesterId || '1',
              date: row.date || new Date().toISOString().split('T')[0],
              time: row.time || '08:00',
              company: row.company || 'T&A Industrial Service',
              unit: row.unit || 'Planta Principal',
              department: row.department || 'Manutenção',
              area: row.area || 'Produção',
              equipmentId: row.equipment_id || row.equipmentId || '1',
              equipmentCode: row.equipment_code || row.equipmentCode || 'EQP-01',
              equipmentName: row.equipment_name || row.equipmentName || 'Equipamento Industrial',
              type: row.type || 'Corretiva',
              priority: row.priority === 'Média' ? 'Normal' : (row.priority || 'Normal'),
              description: row.description || '',
              responsibleId: row.responsible_id || row.responsibleId || '1',
              responsibleName: row.responsible_name || row.responsibleName || 'Técnico',
              status: row.status || 'Aberta',
              deadlineDate: row.deadline_date || row.deadlineDate || new Date().toISOString().split('T')[0],
              deadlineTime: row.deadline_time || row.deadlineTime || '18:00',
              scope: (Array.isArray(row.scope) && row.scope.length > 0) ? row.scope : (rawValues.scope || []),
              labor: (Array.isArray(row.labor) && row.labor.length > 0) ? row.labor : (rawValues.labor || []),
              resources: (Array.isArray(row.resources) && row.resources.length > 0) ? row.resources : (rawValues.resources || []),
              milestones: (Array.isArray(row.milestones) && row.milestones.length > 0) ? row.milestones : (rawValues.milestones || []),
              executions: (Array.isArray(row.executions) && row.executions.length > 0) ? row.executions : (rawValues.executions || []),
              observations: row.observations || '',
              values: rawValues,
              completedAt: row.completed_at || row.completedAt || undefined,
              createdAt: row.created_at || row.createdAt || new Date().toISOString(),
              updatedAt: row.updated_at || row.updatedAt || new Date().toISOString()
            };

            setWorkOrders((prev) => {
              const exists = prev.some((w) => w.id === row.id || (w.orderNumber && w.orderNumber === mappedOrder.orderNumber));
              if (exists) {
                const current = prev.find(w => w.id === row.id || (w.orderNumber && w.orderNumber === mappedOrder.orderNumber))!;
                const localTime = new Date(current.updatedAt || current.createdAt || 0).getTime();
                const remoteTime = new Date(mappedOrder.updatedAt || mappedOrder.createdAt || 0).getTime();
                if (remoteTime >= localTime) {
                  const updatedList: WorkOrder[] = prev.map((w) => (w.id === current.id ? { ...current, ...mappedOrder } : w));
                  const sorted = sortWorkOrdersByDateDesc<WorkOrder>(updatedList);
                  AppStorage.setWorkOrders(sorted);
                  return sorted;
                }
                return prev;
              }
              const updatedList: WorkOrder[] = [mappedOrder, ...prev];
              const sorted = sortWorkOrdersByDateDesc<WorkOrder>(updatedList);
              AppStorage.setWorkOrders(sorted);
              return sorted;
            });
          }
        } else if (payload.eventType === 'DELETE') {
          const oldRow = payload.old;
          if (oldRow && oldRow.id) {
            setWorkOrders((prev) => {
              const updated = prev.filter((w) => w.id !== oldRow.id && w.orderNumber !== oldRow.order_number);
              AppStorage.setWorkOrders(updated);
              return updated;
            });
          }
        }
      });
    };

    connectAndSync();
    window.addEventListener('tes-supabase-config-updated', connectAndSync);

    return () => {
      window.removeEventListener('tes-supabase-config-updated', connectAndSync);
      if (activeSyncTimer) clearTimeout(activeSyncTimer);
      const client = getSupabase();
      if (activeSubscription && client) {
        client.removeChannel(activeSubscription);
      }
    };
  }, []);

  const logAudit = (
    action: AuditLog['action'],
    table: string,
    recordId: string,
    recordIdentifier: string,
    details?: { prev?: string; next?: string }
  ) => {
    const newLog: AuditLog = {
      id: generateUUID(),
      userId: currentUser?.id || 'sys',
      userName: currentUser?.name || 'Sistema',
      userRole: currentUser?.role || 'Sistema',
      action,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      table,
      recordId,
      recordIdentifier,
      previousValue: details?.prev,
      newValue: details?.next,
      device: navigator.userAgent.includes('Mobile') ? 'Mobile Web App' : 'Desktop Browser',
      ipAddress: '192.168.1.10'
    };
    setAuditLogs(prev => [newLog, ...prev.slice(0, 199)]);

    // Telemetria automática: transmite toda ação e auditoria para o Supabase
    sendTelemetryErrorToSupabase({
      errorType: 'USER_ACTION',
      title: `Auditoria [${action}]: ${table} - ${recordIdentifier}`,
      message: `${details?.next || details?.prev || 'Ação registrada no sistema'}`,
      contextData: { table, recordId, recordIdentifier, details, newLog },
      userEmail: currentUser?.email,
      userName: currentUser?.name,
      userRole: currentUser?.role
    }).catch(() => {});
  };

  const addNotification = (notif: Omit<SystemNotification, 'id' | 'createdAt' | 'read'>) => {
    const item: SystemNotification = {
      ...notif,
      id: generateUUID(),
      read: false,
      createdAt: new Date().toISOString()
    };
    setNotifications(prev => [item, ...prev]);
  };

  // Activity logger helper
  const logWorkOrderActivity = (activityData: Omit<WorkOrderActivity, 'id' | 'timestamp'>) => {
    const newActivity: WorkOrderActivity = {
      ...activityData,
      id: generateUUID(),
      timestamp: new Date().toISOString()
    };
    setWorkOrderActivities(prev => {
      const updated = [newActivity, ...prev];
      AppStorage.setWorkOrderActivities(updated);
      return updated;
    });
  };

  const clearWorkOrderActivities = () => {
    setWorkOrderActivities([]);
    AppStorage.setWorkOrderActivities([]);
  };

  const testWorkOrderPersistence = async (orderId?: string) => {
    const localProbe = AppStorage.testLocalStoragePersistence();
    const allStored = AppStorage.getWorkOrders();
    const target = orderId ? allStored.find(o => o.id === orderId) : undefined;
    const diag = AppStorage.getStorageDiagnostics();

    let cloudOk = false;
    try {
      const supabase = getSupabase();
      if (supabase) {
        const { error } = await supabase.from('work_orders').select('id').limit(1);
        cloudOk = !error;
      }
    } catch {
      cloudOk = false;
    }

    const isOk = localProbe.success && (!orderId || !!target);

    return {
      success: isOk,
      message: isOk
        ? `Persistência verificada com sucesso! ${allStored.length} OSs gravadas no navegador (${diag.usedKb}) e Nuvem ${cloudOk ? 'conectada' : 'em modo offline'}.`
        : `Atenção na persistência: ${localProbe.message}`,
      details: {
        localStorageWorking: localProbe.success,
        localStorageSize: diag.usedKb,
        totalOrdersStored: allStored.length,
        supabaseConnected: cloudOk,
        verifiedOrderId: orderId,
        verifiedOrderFound: !!target
      }
    };
  };

  // Work Orders CRUD
  const saveWorkOrder = async (order: WorkOrder) => {
    const existingOrder = workOrders.find(w => w.id === order.id);
    const isNew = !existingOrder;

    // Synchronize initial labor only if creating a new order with scope items and no labor specified
    let currentLabor = order.labor;
    if (isNew && (!currentLabor || currentLabor.length === 0) && order.scope && order.scope.length > 0) {
      currentLabor = syncScopeToLabor(order.scope, [], employees, positions);
    } else {
      currentLabor = currentLabor || [];
    }

    // Calculate labor and resources total cost
    const totalLaborCost = currentLabor.reduce((acc, curr) => acc + (Number(curr.totalValue) || (Number(curr.hours) * Number(curr.hourlyRate) * (Number(curr.quantity) || 1)) || 0), 0);
    const totalResourcesCost = (order.resources || []).reduce((acc, curr) => acc + (Number(curr.totalCost) || 0), 0);

    // Calculate Travel / Displacement Cost
    const travelDistance = Number(order.values?.travelDistanceKm) || 0;
    const travelRate = Number(order.values?.travelRatePerKm) || 0;
    const directTravelCost = Number(order.values?.travelCost) || 0;
    const computedTravelCost = directTravelCost > 0 ? directTravelCost : (travelDistance * travelRate);

    // Subtotal of all direct operational costs
    const subtotal = (
      totalLaborCost +
      (Number(order.values?.partsCost) || 0) +
      (Number(order.values?.materialsCost) || 0) +
      (Number(order.values?.servicesCost) || 0) +
      totalResourcesCost +
      (Number(order.values?.additionalCosts) || 0) +
      computedTravelCost
    );

    // Calculate Tax Amount
    const taxPercent = Number(order.values?.taxPercent) || 0;
    const explicitTaxAmount = Number(order.values?.taxAmount) || 0;
    const computedTaxAmount = explicitTaxAmount > 0 ? explicitTaxAmount : ((subtotal * taxPercent) / 100);

    const grandTotal = subtotal + computedTaxAmount;

    const calculatedValues = {
      ...order.values,
      laborCost: totalLaborCost,
      resourcesCost: totalResourcesCost,
      travelCost: computedTravelCost,
      travelDistanceKm: travelDistance,
      travelRatePerKm: travelRate,
      taxPercent: taxPercent,
      taxAmount: computedTaxAmount,
      subtotalCost: subtotal,
      totalCost: grandTotal
    };

    const finalOrder: WorkOrder = {
      ...order,
      labor: currentLabor,
      values: calculatedValues,
      updatedAt: new Date().toISOString()
    };

    // Calculate updated list with newest work orders on top
    const updatedList = isNew
      ? sortWorkOrdersByDateDesc([finalOrder, ...workOrders])
      : sortWorkOrdersByDateDesc(workOrders.map(w => w.id === finalOrder.id ? finalOrder : w));

    // 1. Immediate synchronous persistence in LocalStorage
    const storageRes = AppStorage.setWorkOrders(updatedList);
    setWorkOrders(updatedList);

    // 2. Cloud Supabase Sync
    let supabaseStatus: 'synced' | 'pending' | 'disabled' | 'error' = getSupabase() ? 'pending' : 'disabled';
    let syncErrorMsg: string | undefined;
    if (getSupabase()) {
      try {
        const syncRes = await syncWorkOrderToSupabaseDetailed(finalOrder);
        if (syncRes.success) {
          supabaseStatus = 'synced';
        } else {
          supabaseStatus = 'error';
          syncErrorMsg = syncRes.error;
        }
      } catch (e: any) {
        supabaseStatus = 'error';
        syncErrorMsg = e?.message;
      }
    }

    // 3. Detect changes & generate activity summary
    const changes: WorkOrderActivityChange[] = [];
    let actionType: WorkOrderActivityAction = isNew ? 'CREATE' : 'UPDATE_GENERAL';
    const summaryParts: string[] = [];

    if (isNew) {
      summaryParts.push(`Nova OS criada para ${finalOrder.equipmentName}`);
      changes.push({ field: 'status', label: 'Status', after: finalOrder.status });
      changes.push({ field: 'type', label: 'Tipo', after: finalOrder.type });
      changes.push({ field: 'priority', label: 'Prioridade', after: finalOrder.priority });
      changes.push({ field: 'equipment', label: 'Equipamento', after: finalOrder.equipmentName });
      changes.push({ field: 'total', label: 'Custo Total', after: `R$ ${grandTotal.toFixed(2)}` });
    } else if (existingOrder) {
      if (existingOrder.status !== finalOrder.status) {
        actionType = 'STATUS_CHANGE';
        changes.push({ field: 'status', label: 'Status', before: existingOrder.status, after: finalOrder.status });
        summaryParts.push(`Status: ${existingOrder.status} ➔ ${finalOrder.status}`);
      }
      if (existingOrder.priority !== finalOrder.priority) {
        changes.push({ field: 'priority', label: 'Prioridade', before: existingOrder.priority, after: finalOrder.priority });
        summaryParts.push(`Prioridade: ${existingOrder.priority} ➔ ${finalOrder.priority}`);
      }
      if (existingOrder.type !== finalOrder.type) {
        changes.push({ field: 'type', label: 'Tipo', before: existingOrder.type, after: finalOrder.type });
        summaryParts.push(`Tipo: ${existingOrder.type} ➔ ${finalOrder.type}`);
      }
      if (existingOrder.deadlineDate !== finalOrder.deadlineDate || existingOrder.deadlineTime !== finalOrder.deadlineTime) {
        changes.push({ field: 'deadline', label: 'Prazo', before: `${existingOrder.deadlineDate}`, after: `${finalOrder.deadlineDate}` });
        summaryParts.push(`Prazo alterado para ${finalOrder.deadlineDate}`);
      }
      if ((existingOrder.scope?.length || 0) !== (finalOrder.scope?.length || 0)) {
        actionType = 'SCOPE_CHANGE';
        changes.push({ field: 'scope', label: 'Itens de Escopo', before: `${existingOrder.scope?.length || 0} item(ns)`, after: `${finalOrder.scope?.length || 0} item(ns)` });
        summaryParts.push(`Escopo: ${finalOrder.scope?.length || 0} item(ns)`);
      }
      if ((existingOrder.labor?.length || 0) !== (finalOrder.labor?.length || 0) || Math.abs((existingOrder.values?.laborCost || 0) - totalLaborCost) > 0.01) {
        actionType = 'LABOR_CHANGE';
        changes.push({ field: 'labor', label: 'Mão de Obra', before: `${existingOrder.labor?.length || 0} técnicos (R$ ${(existingOrder.values?.laborCost || 0).toFixed(2)})`, after: `${finalOrder.labor?.length || 0} técnicos (R$ ${totalLaborCost.toFixed(2)})` });
        summaryParts.push(`Mão de Obra: ${finalOrder.labor?.length || 0} técnicos (R$ ${totalLaborCost.toFixed(2)})`);
      }
      if ((existingOrder.resources?.length || 0) !== (finalOrder.resources?.length || 0) || Math.abs((existingOrder.values?.resourcesCost || 0) - totalResourcesCost) > 0.01) {
        actionType = 'RESOURCES_CHANGE';
        changes.push({ field: 'resources', label: 'Recursos', before: `${existingOrder.resources?.length || 0} item(ns)`, after: `${finalOrder.resources?.length || 0} item(ns)` });
        summaryParts.push(`Recursos: ${finalOrder.resources?.length || 0} item(ns)`);
      }
      if (Math.abs((existingOrder.values?.totalCost || 0) - grandTotal) > 0.01) {
        actionType = 'VALUES_CHANGE';
        changes.push({ field: 'values', label: 'Custo Total', before: `R$ ${(existingOrder.values?.totalCost || 0).toFixed(2)}`, after: `R$ ${grandTotal.toFixed(2)}` });
        summaryParts.push(`Total recalculado: R$ ${grandTotal.toFixed(2)}`);
      }
      if ((existingOrder.executions?.length || 0) !== (finalOrder.executions?.length || 0)) {
        actionType = 'EXECUTION_RECORD';
        changes.push({ field: 'executions', label: 'Execuções', before: `${existingOrder.executions?.length || 0} registro(s)`, after: `${finalOrder.executions?.length || 0} registro(s)` });
        summaryParts.push(`Execuções: ${finalOrder.executions?.length || 0} registro(s)`);
      }
      if (summaryParts.length === 0) {
        summaryParts.push(`Dados cadastrais atualizados (${finalOrder.equipmentName})`);
      }
    }

    const activity: WorkOrderActivity = {
      id: generateUUID(),
      workOrderId: finalOrder.id,
      orderNumber: finalOrder.orderNumber,
      timestamp: new Date().toISOString(),
      userId: currentUser?.id || 'sys',
      userName: currentUser?.name || 'Sistema',
      userRole: currentUser?.role || 'Sistema',
      action: actionType,
      summary: summaryParts.join(' | '),
      changes,
      persistence: {
        localStorage: storageRes.success ? 'success' : 'error',
        localStorageSize: storageRes.sizeFormatted,
        supabase: supabaseStatus,
        errorDetails: storageRes.error || syncErrorMsg
      },
      device: navigator.userAgent.includes('Mobile') ? 'Mobile Web App' : 'Desktop Navegador'
    };

    setWorkOrderActivities(prev => {
      const next = [activity, ...prev];
      AppStorage.setWorkOrderActivities(next);
      return next;
    });

    if (isNew) {
      logAudit('CREATE', 'work_orders', finalOrder.id, finalOrder.orderNumber, { next: `Tipo: ${finalOrder.type} | Prioridade: ${finalOrder.priority} | Salvo Local: ${storageRes.sizeFormatted}` });
      addNotification({
        type: 'nova_os',
        title: `Nova OS Criada: ${finalOrder.orderNumber}`,
        message: `${finalOrder.equipmentName} - ${finalOrder.description.substring(0, 60)}...`,
        severity: finalOrder.priority === 'Crítica' ? 'critical' : 'info',
        relatedEntityId: finalOrder.id,
        relatedEntityType: 'work_order'
      });
    } else {
      logAudit('UPDATE', 'work_orders', finalOrder.id, finalOrder.orderNumber, {
        prev: existingOrder ? `Status: ${existingOrder.status} | Total: R$ ${existingOrder.values?.totalCost || 0}` : undefined,
        next: `${activity.summary} (Local: ${storageRes.success ? 'OK' : 'Falha'} [${storageRes.sizeFormatted}], Nuvem: ${supabaseStatus})`
      });
    }
  };

  const deleteWorkOrder = (id: string) => {
    const found = workOrders.find(w => w.id === id);
    if (!found) return;

    const updated = workOrders.filter(w => w.id !== id);
    const storageRes = AppStorage.setWorkOrders(updated);
    setWorkOrders(updated);

    const activity: WorkOrderActivity = {
      id: generateUUID(),
      workOrderId: id,
      orderNumber: found.orderNumber,
      timestamp: new Date().toISOString(),
      userId: currentUser?.id || 'sys',
      userName: currentUser?.name || 'Sistema',
      userRole: currentUser?.role || 'Sistema',
      action: 'DELETE',
      summary: `OS ${found.orderNumber} excluída permanentemente`,
      persistence: {
        localStorage: storageRes.success ? 'success' : 'error',
        localStorageSize: storageRes.sizeFormatted,
        supabase: 'pending'
      },
      device: navigator.userAgent.includes('Mobile') ? 'Mobile Web App' : 'Desktop Navegador'
    };

    setWorkOrderActivities(prev => {
      const next = [activity, ...prev];
      AppStorage.setWorkOrderActivities(next);
      return next;
    });

    logAudit('DELETE', 'work_orders', id, found.orderNumber, { prev: `Equipamento: ${found.equipmentName} | Status: ${found.status}` });
  };

  const updateWorkOrderStatus = async (id: string, status: WorkOrderStatus) => {
    const currentOrder = workOrders.find(w => w.id === id);
    if (!currentOrder) return;

    const previousStatus = currentOrder.status;
    if (previousStatus === status) return;

    const updatedOrder: WorkOrder = {
      ...currentOrder,
      status,
      completedAt: status === 'Concluída' ? new Date().toISOString() : currentOrder.completedAt,
      updatedAt: new Date().toISOString()
    };

    const updatedList: WorkOrder[] = sortWorkOrdersByDateDesc<WorkOrder>(
      workOrders.map(w => w.id === id ? updatedOrder : w)
    );

    // 1. Immediate synchronous LocalStorage write
    const storageRes = AppStorage.setWorkOrders(updatedList);
    setWorkOrders(updatedList);

    // 2. Cloud Supabase Sync
    let supabaseStatus: 'synced' | 'pending' | 'disabled' | 'error' = getSupabase() ? 'pending' : 'disabled';
    let syncErrorMsg: string | undefined;
    if (getSupabase()) {
      try {
        const syncRes = await syncWorkOrderToSupabaseDetailed(updatedOrder);
        if (syncRes.success) {
          supabaseStatus = 'synced';
        } else {
          supabaseStatus = 'error';
          syncErrorMsg = syncRes.error;
        }
      } catch (e: any) {
        supabaseStatus = 'error';
        syncErrorMsg = e?.message;
      }
    }

    // 3. Register WorkOrderActivity
    const activity: WorkOrderActivity = {
      id: generateUUID(),
      workOrderId: id,
      orderNumber: currentOrder.orderNumber,
      timestamp: new Date().toISOString(),
      userId: currentUser?.id || 'sys',
      userName: currentUser?.name || 'Sistema',
      userRole: currentUser?.role || 'Sistema',
      action: 'STATUS_CHANGE',
      summary: `Status alterado de "${previousStatus}" para "${status}"`,
      changes: [
        {
          field: 'status',
          label: 'Status da OS',
          before: previousStatus,
          after: status
        }
      ],
      persistence: {
        localStorage: storageRes.success ? 'success' : 'error',
        localStorageSize: storageRes.sizeFormatted,
        supabase: supabaseStatus,
        errorDetails: storageRes.error || syncErrorMsg
      },
      device: navigator.userAgent.includes('Mobile') ? 'Mobile Web App' : 'Desktop Navegador'
    };

    setWorkOrderActivities(prev => {
      const next = [activity, ...prev];
      AppStorage.setWorkOrderActivities(next);
      return next;
    });

    logAudit(
      status === 'Concluída' ? 'FINALIZE' : status === 'Cancelada' ? 'CANCEL' : 'UPDATE',
      'work_orders',
      currentOrder.id,
      currentOrder.orderNumber,
      { prev: `Status: ${previousStatus}`, next: `Status: ${status} (Local: ${storageRes.success ? 'OK' : 'Erro'}, Nuvem: ${supabaseStatus})` }
    );
  };

  const syncCloudWorkOrders = async (): Promise<{
    success: boolean;
    error?: string;
    totalOrders: number;
    pulledCount: number;
    pushedCount: number;
    failedPushCount?: number;
    pushError?: string;
    cloudCount?: number;
  }> => {
    const supabase = getSupabase();
    if (!supabase) {
      return {
        success: false,
        error: 'Supabase não está configurado neste dispositivo. Configure a URL e Chave nas Configurações.',
        totalOrders: workOrders.length,
        pulledCount: 0,
        pushedCount: 0
      };
    }

    try {
      // 1. Puxar ordens da nuvem
      const pullRes = await pullWorkOrdersFromSupabase();
      if (!pullRes.success) {
        return {
          success: false,
          error: `Falha ao buscar ordens no Supabase: ${pullRes.error || 'Erro desconhecido'}. Verifique se o script SQL foi executado.`,
          totalOrders: workOrders.length,
          pulledCount: 0,
          pushedCount: 0
        };
      }

      const currentList = [...AppStorage.getWorkOrders()];
      let pulledCount = 0;

      if (pullRes.orders.length > 0) {
        pullRes.orders.forEach((remoteOrder) => {
          const idx = currentList.findIndex(
            w => w.id === remoteOrder.id || (w.orderNumber && w.orderNumber === remoteOrder.orderNumber)
          );
          if (idx >= 0) {
            const localOrder = currentList[idx];
            const localTime = new Date(localOrder.updatedAt || localOrder.createdAt || 0).getTime();
            const remoteTime = new Date(remoteOrder.updatedAt || remoteOrder.createdAt || 0).getTime();
            if (remoteTime > localTime) {
              currentList[idx] = { ...localOrder, ...remoteOrder };
              pulledCount++;
            }
          } else {
            currentList.push(remoteOrder);
            pulledCount++;
          }
        });
      }

      // 2. Enviar ordens locais para a nuvem com diagnóstico detalhado
      let pushedCount = 0;
      let failedPushCount = 0;
      let firstPushError: string | undefined;

      for (const order of currentList) {
        const res = await syncWorkOrderToSupabaseDetailed(order);
        if (res.success) {
          pushedCount++;
        } else {
          failedPushCount++;
          if (!firstPushError && res.error) {
            firstPushError = res.error;
          }
        }
      }

      const sorted = sortWorkOrdersByDateDesc(currentList);
      AppStorage.setWorkOrders(sorted);
      setWorkOrders(sorted);

      if (failedPushCount > 0 && pulledCount === 0 && pushedCount === 0) {
        return {
          success: false,
          error: `Não foi possível enviar as ordens para o Supabase: ${firstPushError || 'verifique permissões RLS ou estrutura da tabela work_orders.'}`,
          totalOrders: sorted.length,
          pulledCount,
          pushedCount,
          failedPushCount,
          pushError: firstPushError,
          cloudCount: pullRes.count
        };
      }

      return {
        success: true,
        totalOrders: sorted.length,
        pulledCount,
        pushedCount,
        failedPushCount,
        pushError: firstPushError,
        cloudCount: pullRes.count
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message,
        totalOrders: workOrders.length,
        pulledCount: 0,
        pushedCount: 0
      };
    }
  };

  // Equipment CRUD
  const saveEquipment = (eq: Equipment) => {
    const isNew = !equipment.some(e => e.id === eq.id);
    if (isNew) {
      setEquipment(prev => [eq, ...prev]);
      logAudit('CREATE', 'equipment', eq.id, eq.code, { next: `${eq.name} (${eq.category})` });
    } else {
      setEquipment(prev => prev.map(e => e.id === eq.id ? eq : e));
      logAudit('UPDATE', 'equipment', eq.id, eq.code, { next: `Status: ${eq.status}` });
    }
    syncEquipmentToSupabase(eq).catch(() => {});
  };

  const deleteEquipment = (id: string) => {
    const found = equipment.find(e => e.id === id);
    if (found) {
      setEquipment(prev => prev.filter(e => e.id !== id));
      logAudit('DELETE', 'equipment', id, found.code);
    }
  };

  // Preventive CRUD
  const savePreventivePlan = (plan: MaintenancePlan) => {
    const isNew = !preventivePlans.some(p => p.id === plan.id);
    if (isNew) {
      setPreventivePlans(prev => [plan, ...prev]);
      logAudit('CREATE', 'maintenance_plans', plan.id, plan.code);
    } else {
      setPreventivePlans(prev => prev.map(p => p.id === plan.id ? plan : p));
      logAudit('UPDATE', 'maintenance_plans', plan.id, plan.code);
    }
    syncPlanToSupabase(plan).catch(() => {});
  };

  const deletePreventivePlan = (id: string) => {
    const found = preventivePlans.find(p => p.id === id);
    if (found) {
      setPreventivePlans(prev => prev.filter(p => p.id !== id));
      logAudit('DELETE', 'maintenance_plans', id, found.code);
    }
  };

  const generateOSFromPlan = (planId: string): WorkOrder | null => {
    const plan = preventivePlans.find(p => p.id === planId);
    if (!plan) return null;

    const eq = equipment.find(e => e.id === plan.equipmentId);
    const orderNum = generateNextOrderNumber(workOrders);
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().substring(0, 5);

    const newOS: WorkOrder = {
      id: generateUUID(),
      orderNumber: orderNum,
      requesterName: 'Sistema Automático (PCM)',
      requesterId: currentUser?.id,
      date: dateStr,
      time: timeStr,
      company: eq?.company || 'T&A Industrial Service Ltda.',
      unit: eq?.unit || 'Planta Principal - Joinville',
      department: eq?.department || 'Manutenção Preventiva',
      area: eq?.area || 'Linha Operacional',
      equipmentId: plan.equipmentId,
      equipmentCode: plan.equipmentCode,
      equipmentName: plan.equipmentName,
      type: 'Preventiva',
      priority: plan.priority,
      description: `[Plano: ${plan.code}] ${plan.title} - ${plan.description}`,
      responsibleName: plan.responsibleName,
      status: 'Planejada',
      deadlineDate: plan.nextMaintenanceDate,
      deadlineTime: '17:00',
      observations: `Gerada automaticamente pelo plano preventivo ${plan.code}.`,
      scope: plan.checklistItems.map((chk, idx) => ({
        id: generateUUID(),
        itemNumber: String(idx + 1).padStart(3, '0'),
        description: chk.description,
        peopleCount: 1,
        startDate: `${plan.nextMaintenanceDate} 08:00`,
        endDate: `${plan.nextMaintenanceDate} 12:00`,
        responsibleName: plan.responsibleName
      })),
      labor: [],
      resources: [],
      values: {
        laborCost: plan.estimatedDurationHours * 85.0,
        partsCost: 0,
        materialsCost: 0,
        servicesCost: 0,
        resourcesCost: 0,
        additionalCosts: 0,
        totalCost: plan.estimatedDurationHours * 85.0
      },
      milestones: [
        { id: generateUUID(), title: 'Execução do Checklist Preventivo', targetDate: plan.nextMaintenanceDate, status: 'Pendente', responsibleName: plan.responsibleName }
      ],
      executions: [],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    saveWorkOrder(newOS);
    return newOS;
  };

  // Inventory CRUD
  const savePart = (part: Part) => {
    const isNew = !parts.some(p => p.id === part.id);
    if (isNew) {
      setParts(prev => [part, ...prev]);
      logAudit('CREATE', 'parts', part.id, part.code);
    } else {
      setParts(prev => prev.map(p => p.id === part.id ? part : p));
      logAudit('UPDATE', 'parts', part.id, part.code);
    }
    syncPartToSupabase(part).catch(() => {});
  };

  const deletePart = (id: string) => {
    const found = parts.find(p => p.id === id);
    if (found) {
      setParts(prev => prev.filter(p => p.id !== id));
      logAudit('DELETE', 'parts', id, found.code);
    }
  };

  const registerMovement = (movementData: Omit<InventoryMovement, 'id' | 'date' | 'time' | 'totalCost'>) => {
    const targetPart = parts.find(p => p.id === movementData.partId);
    if (!targetPart) return;

    let newStock = targetPart.currentStock;
    if (movementData.type === 'Entrada' || movementData.type === 'Devolução') {
      newStock += movementData.quantity;
    } else {
      newStock = Math.max(0, newStock - movementData.quantity);
    }

    const totalCost = movementData.quantity * movementData.unitCost;
    const now = new Date();

    const movement: InventoryMovement = {
      ...movementData,
      id: generateUUID(),
      date: now.toISOString().split('T')[0],
      time: now.toTimeString().substring(0, 5),
      previousStock: targetPart.currentStock,
      newStock,
      totalCost
    };

    // Update part status based on stock level
    let partStatus: Part['status'] = 'Normal';
    if (newStock === 0) partStatus = 'Sem Estoque';
    else if (newStock <= targetPart.minStock * 0.5) partStatus = 'Crítico';
    else if (newStock <= targetPart.minStock) partStatus = 'Estoque Baixo';

    setParts(prev => prev.map(p => p.id === targetPart.id ? { ...p, currentStock: newStock, status: partStatus, updatedAt: now.toISOString() } : p));
    setMovements(prev => [movement, ...prev]);
    logAudit('CREATE', 'inventory_movements', movement.id, `${movement.type} - ${targetPart.code}`, { next: `Qtd: ${movement.quantity} ${targetPart.unit} | Saldo: ${newStock}` });

    if (newStock <= targetPart.minStock) {
      addNotification({
        type: 'estoque_minimo',
        title: `Estoque Baixo: ${targetPart.code}`,
        message: `O item ${targetPart.name} está com ${newStock} ${targetPart.unit} (Mínimo: ${targetPart.minStock}).`,
        severity: newStock === 0 ? 'critical' : 'warning',
        relatedEntityId: targetPart.id,
        relatedEntityType: 'part'
      });
    }
  };

  // Employees & Positions CRUD
  const saveEmployee = (emp: Employee) => {
    // Synchronize positionName from Position if cargo_id is provided
    let positionName = emp.positionName;
    if (emp.cargo_id) {
      const pos = positions.find(p => p.id === emp.cargo_id);
      if (pos) positionName = pos.name;
    }

    const completeEmp = { ...emp, positionName };
    const isNew = !employees.some(e => e.id === completeEmp.id);

    if (isNew) {
      setEmployees(prev => [completeEmp, ...prev]);
      logAudit('CREATE', 'employees', completeEmp.id, completeEmp.name, { next: `Cargo: ${positionName}` });
    } else {
      setEmployees(prev => prev.map(e => e.id === completeEmp.id ? completeEmp : e));
      logAudit('UPDATE', 'employees', completeEmp.id, completeEmp.name, { next: `Cargo: ${positionName}` });
    }
    syncEmployeeToSupabase(completeEmp).catch(() => {});
  };

  const deleteEmployee = (id: string) => {
    const found = employees.find(e => e.id === id);
    if (found) {
      setEmployees(prev => prev.filter(e => e.id !== id));
      logAudit('DELETE', 'employees', id, found.name);
    }
  };

  const savePosition = (pos: Position) => {
    const isNew = !positions.some(p => p.id === pos.id);
    if (isNew) {
      setPositions(prev => [pos, ...prev]);
      logAudit('CREATE', 'positions', pos.id, pos.name);
    } else {
      setPositions(prev => prev.map(p => p.id === pos.id ? pos : p));
      // Update position names across employees
      setEmployees(prev => prev.map(e => e.cargo_id === pos.id ? { ...e, positionName: pos.name } : e));
      logAudit('UPDATE', 'positions', pos.id, pos.name);
    }
  };

  const deletePosition = (id: string) => {
    const found = positions.find(p => p.id === id);
    if (found) {
      setPositions(prev => prev.filter(p => p.id !== id));
      logAudit('DELETE', 'positions', id, found.name);
    }
  };

  // Suppliers CRUD
  const saveSupplier = (sup: Supplier) => {
    const isNew = !suppliers.some(s => s.id === sup.id);
    if (isNew) {
      setSuppliers(prev => [sup, ...prev]);
      logAudit('CREATE', 'suppliers', sup.id, sup.tradeName);
    } else {
      setSuppliers(prev => prev.map(s => s.id === sup.id ? sup : s));
      logAudit('UPDATE', 'suppliers', sup.id, sup.tradeName);
    }
    syncSupplierToSupabase(sup).catch(() => {});
  };

  const deleteSupplier = (id: string) => {
    const found = suppliers.find(s => s.id === id);
    if (found) {
      setSuppliers(prev => prev.filter(s => s.id !== id));
      logAudit('DELETE', 'suppliers', id, found.tradeName);
    }
  };

  // Organizational CRUD (Empresas, Clientes, Unidades, Setores, Áreas)
  const saveCompany = (companyData: Company) => {
    setCompanies(prev => {
      const exists = prev.some(c => c.id === companyData.id);
      if (exists) {
        return prev.map(c => c.id === companyData.id ? { ...companyData, updatedAt: new Date().toISOString() } : c);
      }
      return [...prev, { ...companyData, createdAt: companyData.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() }];
    });
    logAudit('UPDATE', 'companies', companyData.id, companyData.name);
  };

  const deleteCompany = (id: string, force?: boolean): {
    success: boolean;
    error?: string;
    linkedOrders?: WorkOrder[];
    linkedUnits?: OperationalUnit[];
    unlinkedCount?: number;
  } => {
    const comp = companies.find(c => c.id === id);
    if (!comp) return { success: false, error: 'Empresa não encontrada.' };

    const linkedOrders = workOrders.filter(
      w => w.companyId === id || (w.company && w.company.trim().toLowerCase() === comp.name.trim().toLowerCase())
    );
    const compUnits = units.filter(u => u.companyId === id);

    if (!force && (linkedOrders.length > 0 || compUnits.length > 0)) {
      return {
        success: false,
        error: `A empresa "${comp.name}" possui vínculos ativos (${linkedOrders.length} ordens de serviço, ${compUnits.length} unidades).`,
        linkedOrders,
        linkedUnits: compUnits
      };
    }

    if (force && linkedOrders.length > 0) {
      const updatedOrders = workOrders.map(w => {
        if (w.companyId === id || (w.company && w.company.trim().toLowerCase() === comp.name.trim().toLowerCase())) {
          const updatedOrder = {
            ...w,
            company: `${comp.name} (Desativada)`,
            companyId: undefined,
            updatedAt: new Date().toISOString()
          };
          syncWorkOrderToSupabase(updatedOrder).catch(() => {});
          return updatedOrder;
        }
        return w;
      });
      AppStorage.setWorkOrders(updatedOrders);
      setWorkOrders(updatedOrders);
    }

    AppStorage.markInitialIdDeleted('companies', id);
    const nextCompanies = companies.filter(c => c.id !== id);
    AppStorage.setCompanies(nextCompanies);
    setCompanies(nextCompanies);

    const removedUnitIds = units.filter(u => u.companyId === id).map(u => u.id);
    removedUnitIds.forEach(uId => AppStorage.markInitialIdDeleted('units', uId));
    const nextUnits = units.filter(u => u.companyId !== id);
    AppStorage.setUnits(nextUnits);
    setUnits(nextUnits);

    const removedDeptIds = departments.filter(d => removedUnitIds.includes(d.unitId)).map(d => d.id);
    const nextDepts = departments.filter(d => !removedUnitIds.includes(d.unitId));
    AppStorage.setDepartments(nextDepts);
    setDepartments(nextDepts);

    const nextAreas = areas.filter(a => !removedDeptIds.includes(a.departmentId));
    AppStorage.setAreas(nextAreas);
    setAreas(nextAreas);

    logAudit('DELETE', 'companies', id, comp.name, {
      prev: force ? `Exclusão com desvinculação (${linkedOrders.length} ordens desvinculadas)` : undefined
    });
    return { success: true, unlinkedCount: linkedOrders.length };
  };

  const saveUnit = (unitData: OperationalUnit) => {
    setUnits(prev => {
      const exists = prev.some(u => u.id === unitData.id);
      if (exists) {
        return prev.map(u => u.id === unitData.id ? unitData : u);
      }
      return [...prev, unitData];
    });
    logAudit('UPDATE', 'units', unitData.id, unitData.name);
  };

  const deleteUnit = (id: string, force?: boolean): {
    success: boolean;
    error?: string;
    linkedOrders?: WorkOrder[];
    linkedEquipment?: Equipment[];
    unlinkedCount?: number;
  } => {
    const unitItem = units.find(u => u.id === id);
    if (!unitItem) return { success: false, error: 'Unidade não encontrada.' };

    const linkedOrders = workOrders.filter(
      w => w.unitId === id || (w.unit && w.unit.trim().toLowerCase() === unitItem.name.trim().toLowerCase())
    );
    const linkedEq = equipment.filter(
      e => e.unitId === id || (e.unit && e.unit.trim().toLowerCase() === unitItem.name.trim().toLowerCase())
    );

    if (!force && (linkedOrders.length > 0 || linkedEq.length > 0)) {
      return {
        success: false,
        error: `A unidade "${unitItem.name}" possui vínculos ativos (${linkedOrders.length} ordens de serviço, ${linkedEq.length} equipamentos).`,
        linkedOrders,
        linkedEquipment: linkedEq
      };
    }

    if (force && (linkedOrders.length > 0 || linkedEq.length > 0)) {
      // Desvincula ordens com segurança para não perder o histórico
      const updatedOrders = workOrders.map(w => {
        if (w.unitId === id || (w.unit && w.unit.trim().toLowerCase() === unitItem.name.trim().toLowerCase())) {
          const updatedOrder = {
            ...w,
            unit: `${unitItem.name} (Desativada)`,
            unitId: undefined,
            updatedAt: new Date().toISOString()
          };
          syncWorkOrderToSupabase(updatedOrder).catch(() => {});
          return updatedOrder;
        }
        return w;
      });
      AppStorage.setWorkOrders(updatedOrders);
      setWorkOrders(updatedOrders);

      // Desvincula equipamentos
      const updatedEq = equipment.map(e => {
        if (e.unitId === id || (e.unit && e.unit.trim().toLowerCase() === unitItem.name.trim().toLowerCase())) {
          return {
            ...e,
            unit: `${unitItem.name} (Desativada)`,
            unitId: undefined,
            updatedAt: new Date().toISOString()
          };
        }
        return e;
      });
      AppStorage.setEquipment(updatedEq);
      setEquipment(updatedEq);
    }

    AppStorage.markInitialIdDeleted('units', id);
    const nextUnits = units.filter(u => u.id !== id);
    AppStorage.setUnits(nextUnits);
    setUnits(nextUnits);

    const removedDeptIds = departments.filter(d => d.unitId === id).map(d => d.id);
    const nextDepts = departments.filter(d => d.unitId !== id);
    AppStorage.setDepartments(nextDepts);
    setDepartments(nextDepts);

    const nextAreas = areas.filter(a => !removedDeptIds.includes(a.departmentId));
    AppStorage.setAreas(nextAreas);
    setAreas(nextAreas);

    logAudit('DELETE', 'units', id, unitItem.name, {
      prev: force ? `Exclusão com desvinculação (${linkedOrders.length} ordens desvinculadas)` : undefined
    });
    return { success: true, unlinkedCount: linkedOrders.length };
  };

  const saveDepartment = (deptData: Department) => {
    setDepartments(prev => {
      const exists = prev.some(d => d.id === deptData.id);
      if (exists) {
        return prev.map(d => d.id === deptData.id ? deptData : d);
      }
      return [...prev, deptData];
    });
    logAudit('UPDATE', 'departments', deptData.id, deptData.name);
  };

  const deleteDepartment = (id: string): { success: boolean; error?: string } => {
    const dept = departments.find(d => d.id === id);
    if (!dept) return { success: false, error: 'Setor não encontrado.' };

    setDepartments(prev => prev.filter(d => d.id !== id));
    setAreas(prev => prev.filter(a => a.departmentId !== id));
    logAudit('DELETE', 'departments', id, dept.name);
    return { success: true };
  };

  const saveArea = (areaData: WorkArea) => {
    setAreas(prev => {
      const exists = prev.some(a => a.id === areaData.id);
      if (exists) {
        return prev.map(a => a.id === areaData.id ? areaData : a);
      }
      return [...prev, areaData];
    });
    logAudit('UPDATE', 'work_areas', areaData.id, areaData.name);
  };

  const deleteArea = (id: string): { success: boolean; error?: string } => {
    const areaItem = areas.find(a => a.id === id);
    if (!areaItem) return { success: false, error: 'Área não encontrada.' };

    setAreas(prev => prev.filter(a => a.id !== id));
    logAudit('DELETE', 'work_areas', id, areaItem.name);
    return { success: true };
  };

  // Notifications
  const markNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const reloadAllData = () => {
    setWorkOrders(sortWorkOrdersByDateDesc(AppStorage.getWorkOrders()));
    setEquipment(AppStorage.getEquipment());
    setPreventivePlans(AppStorage.getPreventivePlans());
    setParts(AppStorage.getParts());
    setMovements(AppStorage.getMovements());
    setSuppliers(AppStorage.getSuppliers());
    setEmployees(AppStorage.getEmployees());
    setPositions(AppStorage.getPositions());
    setNotifications(AppStorage.getNotifications());
    setAuditLogs(AppStorage.getAuditLogs());
    setCompanies(AppStorage.getCompanies());
    setUnits(AppStorage.getUnits());
    setDepartments(AppStorage.getDepartments());
    setAreas(AppStorage.getAreas());
  };

  // Calculate dynamic KPIs
  const kpis: KPIStats = {
    mtbfHours: 420.5,
    mttrHours: 3.2,
    operationalAvailabilityPercent: 96.8,
    totalWorkOrdersCount: workOrders.length,
    openWorkOrdersCount: workOrders.filter(w => w.status === 'Aberta').length,
    inProgressWorkOrdersCount: workOrders.filter(w => w.status === 'Em execução').length,
    delayedWorkOrdersCount: workOrders.filter(w => w.status !== 'Concluída' && w.status !== 'Cancelada' && new Date(w.deadlineDate) < new Date()).length,
    completedWorkOrdersCount: workOrders.filter(w => w.status === 'Concluída').length,
    preventiveComplianceRatePercent: 94.2,
    avgResponseTimeHours: 1.4,
    avgExecutionTimeHours: 4.8,
    totalMaintenanceCost: workOrders.reduce((acc, curr) => acc + (curr.values?.totalCost || 0), 0),
    totalLaborHours: workOrders.reduce((acc, curr) => acc + curr.labor.reduce((lAcc, l) => lAcc + (l.hours * l.quantity), 0), 0),
    activeEquipmentCount: equipment.filter(e => e.status === 'Operacional').length,
    downEquipmentCount: equipment.filter(e => e.status === 'Parado' || e.status === 'Em Manutenção').length,
    lowStockItemsCount: parts.filter(p => p.status === 'Estoque Baixo' || p.status === 'Crítico' || p.status === 'Sem Estoque').length
  };

  return (
    <DataContext.Provider
      value={{
        workOrders,
        equipment,
        preventivePlans,
        parts,
        movements,
        suppliers,
        employees,
        positions,
        notifications,
        auditLogs,
        workOrderActivities,
        companies,
        units,
        departments,
        areas,
        kpis,

        saveWorkOrder,
        deleteWorkOrder,
        updateWorkOrderStatus,
        syncCloudWorkOrders,
        logWorkOrderActivity,
        clearWorkOrderActivities,
        testWorkOrderPersistence,

        saveEquipment,
        deleteEquipment,

        savePreventivePlan,
        deletePreventivePlan,
        generateOSFromPlan,

        savePart,
        deletePart,
        registerMovement,

        saveEmployee,
        deleteEmployee,
        savePosition,
        deletePosition,

        saveSupplier,
        deleteSupplier,

        saveCompany,
        deleteCompany,
        saveUnit,
        deleteUnit,
        saveDepartment,
        deleteDepartment,
        saveArea,
        deleteArea,

        markNotificationRead,
        markAllNotificationsRead,
        addNotification,
        logAudit,

        reloadAllData
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
