export type UserRole = 
  | 'Administrador'
  | 'Gerente'
  | 'Supervisor'
  | 'Planejamento'
  | 'Manutenção'
  | 'Almoxarifado'
  | 'Técnico'
  | 'Operador'
  | 'Solicitante';

export type Permission = 
  | 'visualizar'
  | 'criar'
  | 'editar'
  | 'excluir'
  | 'aprovar'
  | 'finalizar'
  | 'cancelar'
  | 'exportar'
  | 'administrar';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  phone: string;
  photoUrl?: string;
  role: UserRole;
  company: string;
  unit: string;
  department: string;
  status: 'Ativo' | 'Inativo';
  isMaster?: boolean;
  createdAt: string;
}

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  Administrador: ['visualizar', 'criar', 'editar', 'excluir', 'aprovar', 'finalizar', 'cancelar', 'exportar', 'administrar'],
  Gerente: ['visualizar', 'criar', 'editar', 'excluir', 'aprovar', 'finalizar', 'cancelar', 'exportar'],
  Supervisor: ['visualizar', 'criar', 'editar', 'aprovar', 'finalizar', 'cancelar', 'exportar'],
  Planejamento: ['visualizar', 'criar', 'editar', 'aprovar', 'exportar'],
  Manutenção: ['visualizar', 'criar', 'editar', 'finalizar', 'exportar'],
  Almoxarifado: ['visualizar', 'criar', 'editar', 'exportar'],
  Técnico: ['visualizar', 'criar', 'editar', 'finalizar'],
  Operador: ['visualizar', 'criar'],
  Solicitante: ['visualizar', 'criar'],
};

/**
 * Verifica se o usuário atual é Thales ou o Administrador Master (microwasmel@gmail.com),
 * que são os únicos com permissão de acessar a tela de gestão, criação e edição de usuários.
 */
export const isAuthorizedUserManager = (user: User | null | undefined): boolean => {
  if (!user) return false;
  const email = (user.email || '').trim().toLowerCase();
  const name = (user.name || '').trim().toLowerCase();
  const id = (user.id || '').toLowerCase();

  if (user.isMaster) return true;
  if (email === 'microwasmel@gmail.com') return true;
  if (email === 'thales@tsindustrial.com' || email.startsWith('thales@') || email === 'thales') return true;
  if (name === 'thales' || name.startsWith('thales ') || name.includes('thales')) return true;
  if (id === 'user-thales' || id.includes('thales')) return true;

  return false;
};
