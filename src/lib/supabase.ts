import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseClient: SupabaseClient | null = null;

function normalizeSupabaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export function getSupabaseConfig(): { url: string; anonKey: string; isConfigured: boolean } {
  const env = (import.meta as any).env || {};
  const rawUrl = env.VITE_SUPABASE_URL || localStorage.getItem('tes_supabase_url') || '';
  const url = normalizeSupabaseUrl(rawUrl);
  const anonKey = (env.VITE_SUPABASE_ANON_KEY || localStorage.getItem('tes_supabase_key') || '').trim();
  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey)
  };
}

export function saveSupabaseConfig(url: string, anonKey: string): void {
  localStorage.setItem('tes_supabase_url', normalizeSupabaseUrl(url));
  localStorage.setItem('tes_supabase_key', anonKey.trim());
  supabaseClient = null; // reset client to re-initialize
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('tes-supabase-config-updated'));
  }
}

export function getSupabase(): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return null;
  }
  if (!supabaseClient) {
    try {
      supabaseClient = createClient(url, anonKey);
    } catch (e) {
      console.warn('Failed to initialize Supabase client:', e);
      return null;
    }
  }
  return supabaseClient;
}

export async function testSupabaseConnection(url: string, key: string): Promise<{ success: boolean; message: string; count?: number }> {
  try {
    const cleanUrl = normalizeSupabaseUrl(url);
    const cleanKey = key.trim();
    if (!cleanUrl || !cleanKey) {
      return { success: false, message: 'Informe a URL e a Anon Key do projeto Supabase.' };
    }
    const testClient = createClient(cleanUrl, cleanKey);
    const { count, error } = await testClient.from('work_orders').select('id', { count: 'exact', head: true });
    if (error) {
      if (error.message?.includes('relation') || error.message?.includes('does not exist') || error.code === '42P01') {
        return {
          success: false,
          message: 'Conectou ao projeto, mas a tabela "work_orders" não existe no Supabase. Execute o Script SQL (aba Esquema SQL DDL) no SQL Editor do Supabase.'
        };
      }
      if (error.message?.includes('Failed to fetch') || error.message?.includes('Rede indisponível')) {
        return {
          success: false,
          message: 'Não foi possível alcançar o servidor Supabase. Verifique se a Project URL está correta e se o projeto não está pausado (Paused) no painel do Supabase.'
        };
      }
      return { success: false, message: `Erro ao consultar work_orders: ${error.message}` };
    }
    return {
      success: true,
      count: count ?? 0,
      message: `Conexão com o Supabase estabelecida! Tabela work_orders acessível (${count ?? 0} ordem(ns) na nuvem).`
    };
  } catch (err: any) {
    return { success: false, message: err.message || 'Erro ao conectar com Supabase' };
  }
}

export interface ClientErrorPayload {
  errorType: 'CLIENT_REPORT' | 'RUNTIME_EXCEPTION' | 'FORM_VALIDATION' | 'NETWORK_SYNC' | 'USER_ACTION';
  title: string;
  message: string;
  contextData?: any;
  userEmail?: string;
  userName?: string;
  userRole?: string;
  urlPath?: string;
}

/**
 * Envia automaticamente qualquer erro, reclamação de cliente ou digitação para a tabela client_error_logs no Supabase
 */
export async function sendTelemetryErrorToSupabase(payload: ClientErrorPayload): Promise<boolean> {
  const client = getSupabase();
  const logData = {
    user_name: payload.userName || 'Usuário Desconhecido',
    user_email: payload.userEmail || 'não informado',
    user_role: payload.userRole || 'Usuário',
    error_type: payload.errorType,
    title: payload.title,
    message: payload.message,
    context_data: payload.contextData || {},
    url_path: payload.urlPath || window.location.pathname,
    device_info: `${navigator.userAgent} | Tela: ${window.innerWidth}x${window.innerHeight}`,
    app_version: 'v2.5.0'
  };

  // 1. Sempre registra no log local / console para depuração
  console.info('[SUPABASE TELEMETRY LOG]', logData);

  // 2. Se o Supabase estiver configurado, envia diretamente para o banco
  if (client) {
    try {
      const { error } = await client.from('client_error_logs').insert([logData]);
      if (error) {
        console.warn('Não foi possível persistir no Supabase (verifique se a tabela client_error_logs foi criada):', error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.warn('Erro ao enviar log para o Supabase:', err);
      return false;
    }
  }
  return false;
}

export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function isValidUUID(str: any): boolean {
  if (!str || typeof str !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str.trim());
}

export function toValidUUIDOrNull(val: any): string | null {
  if (!val || typeof val !== 'string') return null;
  const trimmed = val.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(trimmed) ? trimmed : null;
}

/**
 * Gera um UUID determinístico a partir de um ID legado (ex: 'wo-1')
 * para que a mesma OS local sempre corresponda ao mesmo registro no Supabase.
 */
function deterministicUUIDFromLegacyId(legacyId: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < legacyId.length; i++) {
    const ch = legacyId.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  const tail = Array.from(legacyId)
    .map(c => c.charCodeAt(0).toString(16).padStart(2, '0'))
    .join('')
    .padEnd(16, '0')
    .slice(0, 16);
  return `${hex1}-${hex2.slice(0, 4)}-4${hex2.slice(5, 8)}-8${tail.slice(0, 3)}-${tail.slice(3, 15)}`;
}

export function ensureUUID(id?: string): string {
  if (id && isValidUUID(id)) return id.trim();
  if (id && id.trim().length > 0) return deterministicUUIDFromLegacyId(id.trim());
  return generateUUID();
}

function normalizeDate(d?: string): string {
  if (!d) return new Date().toISOString().split('T')[0];
  if (d.includes('/')) {
    const parts = d.split('/');
    if (parts.length === 3 && parts[2].length === 4) {
      return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  }
  return d.split('T')[0];
}

export interface SyncWorkOrderResult {
  success: boolean;
  error?: string;
  syncedId?: string;
}

/**
 * Sincroniza uma Ordem de Serviço diretamente no Supabase com tolerância a FKs, conflitos de order_number e colunas ausentes
 */
export async function syncWorkOrderToSupabaseDetailed(order: any): Promise<SyncWorkOrderResult> {
  const client = getSupabase();
  if (!client) return { success: false, error: 'Supabase não configurado.' };

  try {
    const safeId = ensureUUID(order.id);
    const validPriorities = ['Baixa', 'Normal', 'Alta', 'Crítica'];
    const validTypes = ['Corretiva', 'Preventiva', 'Preditiva', 'Inspeção', 'Melhoria', 'Emergencial'];
    const validStatuses = ['Aberta', 'Aguardando', 'Planejada', 'Em execução', 'Pausada', 'Concluída', 'Cancelada'];

    let safePriority = order.priority;
    if (!validPriorities.includes(safePriority)) {
      safePriority = safePriority === 'Média' ? 'Normal' : 'Normal';
    }

    let safeType = order.type;
    if (!validTypes.includes(safeType)) safeType = 'Corretiva';

    let safeStatus = order.status;
    if (!validStatuses.includes(safeStatus)) safeStatus = 'Aberta';

    const jsonValues = {
      ...(typeof order.values === 'object' && order.values ? order.values : {}),
      scope: Array.isArray(order.scope) ? order.scope : [],
      labor: Array.isArray(order.labor) ? order.labor : [],
      resources: Array.isArray(order.resources) ? order.resources : [],
      executions: Array.isArray(order.executions) ? order.executions : [],
      milestones: Array.isArray(order.milestones) ? order.milestones : []
    };

    const payload: any = {
      id: safeId,
      order_number: order.orderNumber,
      requester_name: order.requesterName || order.responsibleName || 'Usuário',
      requester_id: toValidUUIDOrNull(order.requesterId),
      date: normalizeDate(order.date),
      time: order.time || '08:00',
      company: order.company || '',
      unit: order.unit || '',
      department: order.department || '',
      area: order.area || '',
      equipment_id: toValidUUIDOrNull(order.equipmentId),
      equipment_code: order.equipmentCode || '',
      equipment_name: order.equipmentName || '',
      type: safeType,
      priority: safePriority,
      description: order.description || '',
      responsible_id: toValidUUIDOrNull(order.responsibleId),
      responsible_name: order.responsibleName || '',
      status: safeStatus,
      deadline_date: normalizeDate(order.deadlineDate || order.date),
      deadline_time: order.deadlineTime || '18:00',
      observations: order.observations || '',
      scope: Array.isArray(order.scope) ? order.scope : [],
      labor: Array.isArray(order.labor) ? order.labor : [],
      resources: Array.isArray(order.resources) ? order.resources : [],
      executions: Array.isArray(order.executions) ? order.executions : [],
      milestones: Array.isArray(order.milestones) ? order.milestones : [],
      values: jsonValues,
      completed_at: order.completedAt || null,
      updated_at: order.updatedAt || new Date().toISOString()
    };

    const tryUpsert = async (dataToSend: any) => {
      return await client.from('work_orders').upsert(dataToSend, { onConflict: 'id' });
    };

    let { error } = await tryUpsert(payload);

    // Fallback 1: Colunas inexistentes em schemas antigos (PGRST204)
    let columnRetries = 0;
    while (error && (error.code === 'PGRST204' || error.message?.includes('Could not find the')) && columnRetries < 8) {
      const match = error.message.match(/Could not find the '([^']+)' column/);
      if (match && match[1] && match[1] in payload) {
        console.warn(`[Supabase] Coluna "${match[1]}" não existe no banco remoto. Reenviando sem ela.`);
        delete payload[match[1]];
        const retry = await tryUpsert(payload);
        error = retry.error;
        columnRetries++;
      } else {
        break;
      }
    }

    // Fallback 2: Erro de Chave Estrangeira (23503) ou UUID inválido (22P02)
    if (error && (error.code === '23503' || error.code === '22P02' || error.message?.toLowerCase().includes('foreign key') || error.message?.toLowerCase().includes('violates foreign key'))) {
      console.warn('[Supabase] Restrição de chave estrangeira detectada. Reenviando com referências de UUID desvinculadas:', error.message);
      payload.equipment_id = null;
      payload.responsible_id = null;
      payload.requester_id = null;
      const retry = await tryUpsert(payload);
      error = retry.error;
    }

    // Fallback 3: Conflito de order_number único (23505) entre dispositivos diferentes
    if (error && (error.code === '23505' || error.message?.includes('order_number') || error.message?.includes('duplicate key'))) {
      console.warn('[Supabase] Conflito de order_number detectado para', order.orderNumber, '- atualizando pelo registro existente ou gerando sufixo.');
      const { data: existingRow } = await client
        .from('work_orders')
        .select('id, updated_at')
        .eq('order_number', order.orderNumber)
        .maybeSingle();

      if (existingRow?.id) {
        const localTime = new Date(order.updatedAt || order.createdAt || 0).getTime();
        const remoteTime = new Date(existingRow.updated_at || 0).getTime();
        if (localTime >= remoteTime) {
          const updatePayload = { ...payload };
          delete updatePayload.id;
          const retryUpdate = await client
            .from('work_orders')
            .update(updatePayload)
            .eq('id', existingRow.id);
          error = retryUpdate.error;
        } else {
          // A nuvem já tem uma versão mais recente para esse número; não sobrescrever
          return { success: true, syncedId: existingRow.id };
        }
      }
    }

    if (error) {
      console.warn('Erro ao sincronizar WorkOrder no Supabase:', error.message);
      sendTelemetryErrorToSupabase({
        errorType: 'NETWORK_SYNC',
        title: `Falha ao sincronizar OS ${order.orderNumber}`,
        message: error.message,
        contextData: { orderId: safeId, orderNumber: order.orderNumber, error }
      }).catch(() => {});
      return { success: false, error: error.message };
    }

    console.info(`[Supabase] OS ${order.orderNumber} sincronizada com sucesso no banco de dados!`);
    return { success: true, syncedId: payload.id };
  } catch (err: any) {
    console.warn('Falha na sincronização com Supabase:', err);
    return { success: false, error: err?.message || 'Erro desconhecido ao sincronizar OS' };
  }
}

export async function syncWorkOrderToSupabase(order: any): Promise<boolean> {
  const res = await syncWorkOrderToSupabaseDetailed(order);
  return res.success;
}

/**
 * Puxa todas as Ordens de Serviço do Supabase com decodificação segura de dados aninhados
 */
export async function pullWorkOrdersFromSupabase(): Promise<{ success: boolean; orders: any[]; count: number; error?: string }> {
  const client = getSupabase();
  if (!client) return { success: false, orders: [], count: 0, error: 'Supabase não configurado.' };

  try {
    const { data, error } = await client.from('work_orders').select('*').order('date', { ascending: false });
    if (error) {
      const msg = error.message || '';
      if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('Rede indisponível')) {
        return {
          success: false,
          orders: [],
          count: 0,
          error: 'Não foi possível conectar ao servidor Supabase. Verifique se a Project URL está correta, se há internet e se o projeto não está pausado (Paused) no painel do Supabase.'
        };
      }
      return { success: false, orders: [], count: 0, error: msg };
    }

    if (!data || data.length === 0) {
      return { success: true, orders: [], count: 0 };
    }

    const mapped = data.map((row: any) => {
      const rawValues = row.values || {};
      return {
        id: row.id,
        orderNumber: row.order_number || row.orderNumber || 'OS-REMOTE',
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
        priority: row.priority || 'Normal',
        description: row.description || '',
        responsibleId: row.responsible_id || row.responsibleId || '1',
        responsibleName: row.responsible_name || row.responsibleName || 'Técnico',
        status: row.status || 'Aberta',
        deadlineDate: row.deadline_date || row.deadlineDate || new Date().toISOString().split('T')[0],
        deadlineTime: row.deadline_time || row.deadlineTime || '18:00',
        scope: Array.isArray(row.scope) && row.scope.length > 0 ? row.scope : (rawValues.scope || []),
        labor: Array.isArray(row.labor) && row.labor.length > 0 ? row.labor : (rawValues.labor || []),
        resources: Array.isArray(row.resources) && row.resources.length > 0 ? row.resources : (rawValues.resources || []),
        milestones: Array.isArray(row.milestones) && row.milestones.length > 0 ? row.milestones : (rawValues.milestones || []),
        executions: Array.isArray(row.executions) && row.executions.length > 0 ? row.executions : (rawValues.executions || []),
        observations: row.observations || '',
        values: rawValues,
        completedAt: row.completed_at || row.completedAt || undefined,
        createdAt: row.created_at || row.createdAt || new Date().toISOString(),
        updatedAt: row.updated_at || row.updatedAt || new Date().toISOString()
      };
    });

    return { success: true, orders: mapped, count: mapped.length };
  } catch (err: any) {
    return { success: false, orders: [], count: 0, error: err.message };
  }
}

/**
 * Sincroniza Equipamentos no Supabase
 */
export async function syncEquipmentToSupabase(eq: any): Promise<boolean> {
  const client = getSupabase();
  if (!client) return false;
  try {
    const { error } = await client.from('equipment').upsert({
      id: eq.id,
      code: eq.code,
      name: eq.name,
      model: eq.model,
      serial_number: eq.serialNumber,
      manufacturer: eq.manufacturer,
      status: eq.status,
      criticality: eq.criticality,
      company: eq.company,
      unit: eq.unit,
      department: eq.department,
      area: eq.area,
      location: eq.location,
      hourly_cost: eq.hourlyCost,
      updated_at: new Date().toISOString()
    });
    if (error) console.warn('Erro ao sincronizar Equipamento:', error.message);
    return !error;
  } catch (err) {
    console.warn('Erro ao conectar Supabase para Equipamento:', err);
    return false;
  }
}

/**
 * Sincroniza Funcionários no Supabase
 */
export async function syncEmployeeToSupabase(emp: any): Promise<boolean> {
  const client = getSupabase();
  if (!client) return false;
  try {
    const { error } = await client.from('employees').upsert({
      id: emp.id,
      name: emp.name,
      registration_number: emp.registrationNumber,
      email: emp.email,
      phone: emp.phone,
      position: emp.position,
      department: emp.department,
      hourly_rate: emp.hourlyRate,
      active: emp.active,
      updated_at: new Date().toISOString()
    });
    if (error) console.warn('Erro ao sincronizar Funcionário:', error.message);
    return !error;
  } catch (err) {
    console.warn('Erro ao conectar Supabase para Funcionário:', err);
    return false;
  }
}

/**
 * Sincroniza Peças/Estoque no Supabase
 */
export async function syncPartToSupabase(part: any): Promise<boolean> {
  const client = getSupabase();
  if (!client) return false;
  try {
    const { error } = await client.from('parts').upsert({
      id: part.id,
      code: part.code,
      name: part.name,
      description: part.description,
      current_quantity: part.currentQuantity,
      minimum_quantity: part.minimumQuantity,
      unit_cost: part.unitCost,
      unit_of_measure: part.unitOfMeasure,
      category: part.category,
      location: part.location,
      updated_at: new Date().toISOString()
    });
    if (error) console.warn('Erro ao sincronizar Peça:', error.message);
    return !error;
  } catch (err) {
    console.warn('Erro ao conectar Supabase para Peça:', err);
    return false;
  }
}

/**
 * Sincroniza Plano Preventivo no Supabase
 */
export async function syncPlanToSupabase(plan: any): Promise<boolean> {
  const client = getSupabase();
  if (!client) return false;
  try {
    const { error } = await client.from('preventive_plans').upsert({
      id: plan.id,
      code: plan.code,
      title: plan.title,
      description: plan.description,
      equipment_id: plan.equipmentId,
      equipment_code: plan.equipmentCode,
      equipment_name: plan.equipmentName,
      frequency_type: plan.frequencyType,
      frequency_value: plan.frequencyValue,
      status: plan.status,
      tasks: plan.tasks,
      updated_at: new Date().toISOString()
    });
    if (error) console.warn('Erro ao sincronizar Plano Preventivo:', error.message);
    return !error;
  } catch (err) {
    console.warn('Erro ao conectar Supabase para Plano:', err);
    return false;
  }
}

/**
 * Sincroniza Fornecedor no Supabase
 */
export async function syncSupplierToSupabase(sup: any): Promise<boolean> {
  const client = getSupabase();
  if (!client) return false;
  try {
    const { error } = await client.from('suppliers').upsert({
      id: sup.id,
      code: sup.code,
      name: sup.name,
      cnpj: sup.cnpj,
      contact_person: sup.contactPerson,
      email: sup.email,
      phone: sup.phone,
      active: sup.active,
      updated_at: new Date().toISOString()
    });
    if (error) console.warn('Erro ao sincronizar Fornecedor:', error.message);
    return !error;
  } catch (err) {
    console.warn('Erro ao conectar Supabase para Fornecedor:', err);
    return false;
  }
}

/**
 * Executa uma sincronização completa de todos os dados locais para o Supabase
 */
export async function syncAllEntitiesToSupabase(allData: {
  workOrders: any[];
  equipment: any[];
  employees: any[];
  parts: any[];
  preventivePlans: any[];
  suppliers: any[];
}): Promise<{ success: boolean; count: number; error?: string }> {
  const client = getSupabase();
  if (!client) {
    return { success: false, count: 0, error: 'Supabase não está configurado. Insira a URL e a Anon Key.' };
  }

  try {
    let synced = 0;
    for (const wo of allData.workOrders) {
      if (await syncWorkOrderToSupabase(wo)) synced++;
    }
    for (const eq of allData.equipment) {
      if (await syncEquipmentToSupabase(eq)) synced++;
    }
    for (const emp of allData.employees) {
      if (await syncEmployeeToSupabase(emp)) synced++;
    }
    for (const p of allData.parts) {
      if (await syncPartToSupabase(p)) synced++;
    }
    for (const plan of allData.preventivePlans) {
      if (await syncPlanToSupabase(plan)) synced++;
    }
    for (const sup of allData.suppliers) {
      if (await syncSupplierToSupabase(sup)) synced++;
    }

    return { success: true, count: synced };
  } catch (err: any) {
    return { success: false, count: 0, error: err.message };
  }
}

/**
 * Coletor Direto de Backup Completo do Navegador do Cliente
 * Transmite todo o snapshot de dados e estado do navegador para a tabela de logs e backups remotos
 */
export async function collectAndUploadBrowserData(currentUser?: any): Promise<{ success: boolean; message: string; details?: any }> {
  const client = getSupabase();
  const rawStorageBackup = {
    captured_at: new Date().toISOString(),
    client_info: {
      userAgent: navigator.userAgent,
      screen: `${window.innerWidth}x${window.innerHeight}`,
      language: navigator.language,
      url: window.location.href
    },
    user: currentUser || { name: 'Desconhecido', email: 'não informado' },
    storage_keys: {} as Record<string, any>
  };

  // Coleta todas as chaves do LocalStorage do navegador do cliente
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const val = localStorage.getItem(key);
        try {
          rawStorageBackup.storage_keys[key] = JSON.parse(val || '');
        } catch {
          rawStorageBackup.storage_keys[key] = val;
        }
      }
    }
  } catch (e) {
    console.warn('Erro ao ler localStorage do cliente:', e);
  }

  // Se o Supabase estiver conectado, envia para a telemetria com prioridade máxima
  if (client) {
    try {
      const { error } = await client.from('client_error_logs').insert([{
        user_name: currentUser?.name || 'Coletor Remoto',
        user_email: currentUser?.email || 'telemetria@tsindustrial.com',
        user_role: currentUser?.role || 'Sistema',
        error_type: 'USER_ACTION',
        title: `SNAPSHOT COMPLETO COLETADO DO NAVEGADOR DO CLIENTE [${new Date().toLocaleDateString('pt-BR')}]`,
        message: `Coleta remota de emergência realizada com sucesso. Total de chaves: ${Object.keys(rawStorageBackup.storage_keys).length}`,
        context_data: rawStorageBackup,
        url_path: window.location.pathname,
        device_info: navigator.userAgent,
        app_version: 'v2.5.0'
      }]);

      if (!error) {
        return {
          success: true,
          message: 'Snapshot de todos os dados do navegador coletado e enviado com sucesso ao Supabase!',
          details: rawStorageBackup
        };
      }
    } catch (err: any) {
      console.warn('Erro ao salvar snapshot no Supabase:', err);
    }
  }

  return {
    success: true,
    message: 'Dados locais coletados com sucesso e salvos no pacote de emergência!',
    details: rawStorageBackup
  };
}

/**
 * Configura Ouvinte em Tempo Real (Realtime Subscription) do Supabase
 */
export function setupSupabaseRealtime(onWorkOrderChange: (payload: any) => void) {
  const client = getSupabase();
  if (!client) return null;

  try {
    const channel = client
      .channel('public:work_orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'work_orders' },
        (payload) => {
          console.info('[SUPABASE REALTIME EVENT]', payload);
          onWorkOrderChange(payload);
        }
      )
      .subscribe((status) => {
        console.info('[SUPABASE REALTIME STATUS]', status);
      });

    return channel;
  } catch (e) {
    console.warn('Não foi possível ativar realtime do Supabase:', e);
    return null;
  }
}

