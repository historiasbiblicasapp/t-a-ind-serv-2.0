import {
  WorkOrder,
  WorkOrderActivity,
  Equipment,
  MaintenancePlan,
  Part,
  InventoryMovement,
  Employee,
  Position,
  Supplier,
  User,
  SystemNotification,
  AuditLog,
  Company,
  OperationalUnit,
  Department,
  WorkArea
} from '../types';

import {
  INITIAL_COMPANIES,
  INITIAL_UNITS,
  INITIAL_DEPARTMENTS,
  INITIAL_AREAS,
  INITIAL_POSITIONS,
  INITIAL_EMPLOYEES,
  INITIAL_USERS,
  INITIAL_EQUIPMENT,
  INITIAL_PARTS,
  INITIAL_SUPPLIERS,
  INITIAL_PREVENTIVE_PLANS,
  INITIAL_WORK_ORDERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_AUDIT_LOGS
} from './initialData';
import { sortWorkOrdersByDateDesc } from './utils';

const STORAGE_KEY_PREFIX = 'tes_manutencao_';

function getStorageItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`Error loading ${key} from storage, using fallback:`, err);
    return fallback;
  }
}

export interface StorageSaveResult {
  success: boolean;
  sizeBytes: number;
  sizeFormatted: string;
  error?: string;
  timestamp: string;
}

function setStorageItem<T>(key: string, value: T): StorageSaveResult {
  try {
    const serialized = JSON.stringify(value);
    localStorage.setItem(STORAGE_KEY_PREFIX + key, serialized);
    const size = new Blob([serialized]).size;
    return {
      success: true,
      sizeBytes: size,
      sizeFormatted: `${(size / 1024).toFixed(1)} KB`,
      timestamp: new Date().toISOString()
    };
  } catch (err: any) {
    console.error(`Error saving ${key} to storage:`, err);
    return {
      success: false,
      sizeBytes: 0,
      sizeFormatted: '0 KB',
      error: err?.message || 'Erro ao gravar no localStorage (possível estouro de cota)',
      timestamp: new Date().toISOString()
    };
  }
}

export class AppStorage {
  static getDeletedInitialIds(kind: 'companies' | 'units'): string[] {
    return getStorageItem<string[]>(`deleted_${kind}_ids`, []);
  }

  static markInitialIdDeleted(kind: 'companies' | 'units', id: string): void {
    const current = this.getDeletedInitialIds(kind);
    if (!current.includes(id)) {
      setStorageItem(`deleted_${kind}_ids`, [...current, id]);
    }
  }

  static getCompanies(): Company[] {
    const list = getStorageItem<Company[]>('companies', INITIAL_COMPANIES);
    const deletedIds = this.getDeletedInitialIds('companies');
    let modified = false;
    const upgraded = list.map(c => {
      const init = INITIAL_COMPANIES.find(i => i.id === c.id || i.name === c.name);
      if (init && (!c.address || !c.type || !c.phone || !c.city || !c.state)) {
        modified = true;
        return {
          ...init,
          ...c,
          address: c.address || init.address,
          number: c.number || init.number,
          city: c.city || init.city,
          state: c.state || init.state,
          zipCode: c.zipCode || init.zipCode,
          phone: c.phone || init.phone,
          type: c.type || init.type,
          tradeName: c.tradeName || init.tradeName
        };
      }
      return c;
    });

    INITIAL_COMPANIES.forEach(initComp => {
      if (!deletedIds.includes(initComp.id) && !upgraded.some(c => c.id === initComp.id || c.name === initComp.name)) {
        upgraded.push(initComp);
        modified = true;
      }
    });

    if (modified) {
      setStorageItem('companies', upgraded);
    }
    return upgraded;
  }
  static setCompanies(data: Company[]): void {
    setStorageItem('companies', data);
  }

  static getUnits(): OperationalUnit[] {
    const list = getStorageItem<OperationalUnit[]>('units', INITIAL_UNITS);
    const deletedIds = this.getDeletedInitialIds('units');
    let modified = false;
    const upgraded = list.map(u => {
      const init = INITIAL_UNITS.find(i => i.id === u.id || i.name === u.name);
      if (init && (!u.address || !u.city || !u.state || !u.phone)) {
        modified = true;
        return {
          ...init,
          ...u,
          address: u.address || init.address,
          number: u.number || init.number,
          city: u.city || init.city,
          state: u.state || init.state,
          zipCode: u.zipCode || init.zipCode,
          phone: u.phone || init.phone,
          companyName: u.companyName || init.companyName
        };
      }
      return u;
    });

    INITIAL_UNITS.forEach(initUnit => {
      if (!deletedIds.includes(initUnit.id) && !upgraded.some(u => u.id === initUnit.id || u.name === initUnit.name)) {
        upgraded.push(initUnit);
        modified = true;
      }
    });

    if (modified) {
      setStorageItem('units', upgraded);
    }
    return upgraded;
  }
  static setUnits(data: OperationalUnit[]): void {
    setStorageItem('units', data);
  }

  static getDepartments(): Department[] {
    return getStorageItem('departments', INITIAL_DEPARTMENTS);
  }
  static setDepartments(data: Department[]): void {
    setStorageItem('departments', data);
  }

  static getAreas(): WorkArea[] {
    return getStorageItem('areas', INITIAL_AREAS);
  }
  static setAreas(data: WorkArea[]): void {
    setStorageItem('areas', data);
  }

  static getPositions(): Position[] {
    const list = getStorageItem<Position[]>('positions', INITIAL_POSITIONS);
    let updated = [...list];
    INITIAL_POSITIONS.forEach(initPos => {
      if (!updated.some(p => p.id === initPos.id)) {
        updated.push(initPos);
      }
    });
    if (updated.length !== list.length) {
      setStorageItem('positions', updated);
    }
    return updated;
  }
  static setPositions(data: Position[]): void {
    setStorageItem('positions', data);
  }

  static getEmployees(): Employee[] {
    const list = getStorageItem<Employee[]>('employees', INITIAL_EMPLOYEES);
    let updated = [...list];
    INITIAL_EMPLOYEES.forEach(initEmp => {
      if (!updated.some(e => e.id === initEmp.id)) {
        updated.push(initEmp);
      }
    });
    if (updated.length !== list.length) {
      setStorageItem('employees', updated);
    }
    return updated;
  }
  static setEmployees(data: Employee[]): void {
    setStorageItem('employees', data);
  }

  static getUsers(): User[] {
    const users = getStorageItem<User[]>('users', INITIAL_USERS);
    // Ensure master account, Thales, Alex and default admin accounts exist
    let updated = [...users];
    INITIAL_USERS.forEach(initUser => {
      const exists = updated.some(u => 
        u.id === initUser.id || 
        u.email.toLowerCase() === initUser.email.toLowerCase() ||
        u.name.toLowerCase() === initUser.name.toLowerCase()
      );
      if (!exists) {
        updated.push(initUser);
      }
    });

    if (updated.length !== users.length) {
      setStorageItem('users', updated);
      return updated;
    }
    return users;
  }
  static setUsers(data: User[]): void {
    setStorageItem('users', data);
  }

  static getEquipment(): Equipment[] {
    return getStorageItem('equipment', INITIAL_EQUIPMENT);
  }
  static setEquipment(data: Equipment[]): void {
    setStorageItem('equipment', data);
  }

  static getParts(): Part[] {
    return getStorageItem('parts', INITIAL_PARTS);
  }
  static setParts(data: Part[]): void {
    setStorageItem('parts', data);
  }

  static getMovements(): InventoryMovement[] {
    return getStorageItem('movements', []);
  }
  static setMovements(data: InventoryMovement[]): void {
    setStorageItem('movements', data);
  }

  static getSuppliers(): Supplier[] {
    return getStorageItem('suppliers', INITIAL_SUPPLIERS);
  }
  static setSuppliers(data: Supplier[]): void {
    setStorageItem('suppliers', data);
  }

  static getPreventivePlans(): MaintenancePlan[] {
    return getStorageItem('preventive_plans', INITIAL_PREVENTIVE_PLANS);
  }
  static setPreventivePlans(data: MaintenancePlan[]): void {
    setStorageItem('preventive_plans', data);
  }

  static getWorkOrders(): WorkOrder[] {
    const raw = localStorage.getItem(STORAGE_KEY_PREFIX + 'work_orders');
    if (!raw) {
      // First boot: initialize with backup
      const sorted = sortWorkOrdersByDateDesc(INITIAL_WORK_ORDERS);
      setStorageItem('work_orders', sorted);
      return sorted;
    }
    try {
      const list = JSON.parse(raw) as WorkOrder[];
      let updated = [...list];
      let hasMissing = false;
      // Only append missing initial items if their ID is not in the list at all.
      // NEVER override properties of an existing work order that the user might have edited!
      INITIAL_WORK_ORDERS.forEach(initWo => {
        const exists = updated.some(w => w.id === initWo.id);
        if (!exists) {
          updated.push(initWo);
          hasMissing = true;
        }
      });
      const sorted = sortWorkOrdersByDateDesc(updated);
      if (hasMissing) {
        setStorageItem('work_orders', sorted);
      }
      return sorted;
    } catch (err) {
      console.error('Erro ao ler ordens de serviço do localStorage:', err);
      return sortWorkOrdersByDateDesc(INITIAL_WORK_ORDERS);
    }
  }

  static setWorkOrders(data: WorkOrder[]): StorageSaveResult {
    const sorted = sortWorkOrdersByDateDesc(data);
    return setStorageItem('work_orders', sorted);
  }

  static getWorkOrderActivities(): WorkOrderActivity[] {
    return getStorageItem<WorkOrderActivity[]>('work_order_activities', []);
  }

  static setWorkOrderActivities(data: WorkOrderActivity[]): StorageSaveResult {
    // Keep the most recent 500 work order activities
    return setStorageItem('work_order_activities', data.slice(0, 500));
  }

  static getStorageDiagnostics(): {
    isAvailable: boolean;
    totalKeys: number;
    usedBytes: number;
    usedKb: string;
    workOrdersCount: number;
    activitiesCount: number;
    lastSavedTimestamp: string;
  } {
    try {
      let totalBytes = 0;
      let countKeys = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_KEY_PREFIX)) {
          countKeys++;
          const val = localStorage.getItem(key) || '';
          totalBytes += key.length + val.length;
        }
      }
      const orders = this.getWorkOrders();
      const acts = this.getWorkOrderActivities();
      return {
        isAvailable: true,
        totalKeys: countKeys,
        usedBytes: totalBytes,
        usedKb: `${(totalBytes / 1024).toFixed(1)} KB`,
        workOrdersCount: orders.length,
        activitiesCount: acts.length,
        lastSavedTimestamp: new Date().toISOString()
      };
    } catch (e) {
      return {
        isAvailable: false,
        totalKeys: 0,
        usedBytes: 0,
        usedKb: '0 KB',
        workOrdersCount: 0,
        activitiesCount: 0,
        lastSavedTimestamp: new Date().toISOString()
      };
    }
  }

  static testLocalStoragePersistence(): { success: boolean; message: string; writtenBytes?: number } {
    try {
      const testKey = STORAGE_KEY_PREFIX + '__persistence_probe__';
      const testData = JSON.stringify({ probe: 'ok', timestamp: Date.now() });
      localStorage.setItem(testKey, testData);
      const readBack = localStorage.getItem(testKey);
      localStorage.removeItem(testKey);
      if (readBack === testData) {
        return { success: true, message: 'LocalStorage está 100% funcional e gravando alterações sem restrições.', writtenBytes: testData.length };
      }
      return { success: false, message: 'Falha na validação de integridade do LocalStorage (leitura divergente).' };
    } catch (err: any) {
      return { success: false, message: `Falha ao gravar no LocalStorage: ${err?.message || 'Estouro de cota ou bloqueio de cookies/storage'}` };
    }
  }

  static getNotifications(): SystemNotification[] {
    return getStorageItem('notifications', INITIAL_NOTIFICATIONS);
  }
  static setNotifications(data: SystemNotification[]): void {
    setStorageItem('notifications', data);
  }

  static getAuditLogs(): AuditLog[] {
    return getStorageItem('audit_logs', INITIAL_AUDIT_LOGS);
  }
  static setAuditLogs(data: AuditLog[]): void {
    setStorageItem('audit_logs', data);
  }

  static resetToDefault(): void {
    Object.keys(localStorage).forEach(k => {
      if (k.startsWith(STORAGE_KEY_PREFIX)) {
        localStorage.removeItem(k);
      }
    });
  }

  static exportFullBackupJSON(): string {
    const backup = {
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      companies: this.getCompanies(),
      units: this.getUnits(),
      departments: this.getDepartments(),
      areas: this.getAreas(),
      positions: this.getPositions(),
      employees: this.getEmployees(),
      users: this.getUsers(),
      equipment: this.getEquipment(),
      parts: this.getParts(),
      movements: this.getMovements(),
      suppliers: this.getSuppliers(),
      preventivePlans: this.getPreventivePlans(),
      workOrders: this.getWorkOrders(),
      notifications: this.getNotifications(),
      auditLogs: this.getAuditLogs()
    };
    return JSON.stringify(backup, null, 2);
  }

  static importBackupJSON(jsonString: string): boolean {
    try {
      const data = JSON.parse(jsonString);
      if (data.companies) this.setCompanies(data.companies);
      if (data.units) this.setUnits(data.units);
      if (data.departments) this.setDepartments(data.departments);
      if (data.areas) this.setAreas(data.areas);
      if (data.positions) this.setPositions(data.positions);
      if (data.employees) this.setEmployees(data.employees);
      if (data.users) this.setUsers(data.users);
      if (data.equipment) this.setEquipment(data.equipment);
      if (data.parts) this.setParts(data.parts);
      if (data.movements) this.setMovements(data.movements);
      if (data.suppliers) this.setSuppliers(data.suppliers);
      if (data.preventivePlans) this.setPreventivePlans(data.preventivePlans);
      if (data.workOrders) this.setWorkOrders(data.workOrders);
      if (data.notifications) this.setNotifications(data.notifications);
      if (data.auditLogs) this.setAuditLogs(data.auditLogs);
      return true;
    } catch (e) {
      console.error('Failed to import backup:', e);
      return false;
    }
  }
}
