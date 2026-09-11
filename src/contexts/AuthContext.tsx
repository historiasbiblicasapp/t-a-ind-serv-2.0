import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, Permission, ROLE_PERMISSIONS, isAuthorizedUserManager } from '../types';
import { AppStorage } from '../lib/storage';

interface LoginResult {
  success: boolean;
  error?: string;
  user?: User;
}

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  users: User[];
  isUserManager: boolean;
  login: (email: string, password?: string) => LoginResult;
  loginAsMaster: () => LoginResult;
  logout: () => void;
  switchUser: (userId: string) => void;
  can: (permission: Permission) => boolean;
  isRole: (role: UserRole | UserRole[]) => boolean;
  updateCurrentUser: (userData: Partial<User>) => void;
  addUser: (userData: Omit<User, 'id' | 'createdAt'>) => { success: boolean; error?: string; user?: User };
  updateUser: (userId: string, userData: Partial<User>) => { success: boolean; error?: string };
  deleteUser: (userId: string) => { success: boolean; error?: string };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>(() => AppStorage.getUsers());
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const savedUserId = localStorage.getItem('tes_current_user_id');
    const all = AppStorage.getUsers();
    if (savedUserId) {
      const found = all.find(u => u.id === savedUserId);
      if (found) return found;
    }
    // Default to Master user on first load
    const master = all.find(u => u.email === 'microwasmel@gmail.com');
    return master || all[0] || null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const loggedOutFlag = localStorage.getItem('tes_is_logged_out');
    return loggedOutFlag !== 'true' && Boolean(currentUser);
  });

  useEffect(() => {
    if (currentUser && isAuthenticated) {
      localStorage.setItem('tes_current_user_id', currentUser.id);
      localStorage.removeItem('tes_is_logged_out');
    }
  }, [currentUser, isAuthenticated]);

  const login = (email: string, password?: string): LoginResult => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = (password || '').trim();
    const allUsers = AppStorage.getUsers();

    // Check for Master Email specifically
    if (cleanEmail === 'microwasmel@gmail.com') {
      const master = allUsers.find(u => u.email.toLowerCase() === 'microwasmel@gmail.com') || allUsers[0];
      setCurrentUser(master);
      setIsAuthenticated(true);
      localStorage.setItem('tes_current_user_id', master.id);
      localStorage.removeItem('tes_is_logged_out');
      return { success: true, user: master };
    }

    // Match by email or username (e.g. 'thales', 'alex', 'thales@tsindustrial.com', etc.)
    let found = allUsers.find(u => 
      u.email.toLowerCase() === cleanEmail ||
      u.name.toLowerCase() === cleanEmail ||
      u.email.toLowerCase().split('@')[0] === cleanEmail
    );

    if (!found) {
      // Direct instant bootstrap for Thales or Alex if not yet cached
      if (cleanEmail === 'thales' || cleanEmail === 'thales@tsindustrial.com') {
        const thalesUser: User = {
          id: 'user-thales',
          name: 'Thales',
          email: 'thales@tsindustrial.com',
          password: 'admin',
          phone: '(47) 99888-1001',
          role: 'Administrador' as UserRole,
          company: 'T&A Industrial Service Ltda.',
          unit: 'Planta Principal - Joinville',
          department: 'Diretoria & Administração',
          status: 'Ativo' as const,
          isMaster: false,
          createdAt: new Date().toISOString()
        };
        AppStorage.setUsers([...allUsers, thalesUser]);
        setUsers(prev => [...prev, thalesUser]);
        found = thalesUser;
      } else if (cleanEmail === 'alex' || cleanEmail === 'alex@tsindustrial.com') {
        const alexUser: User = {
          id: 'user-alex',
          name: 'Alex',
          email: 'alex@tsindustrial.com',
          password: 'admin',
          phone: '(47) 99888-1002',
          role: 'Administrador' as UserRole,
          company: 'T&A Industrial Service Ltda.',
          unit: 'Planta Principal - Joinville',
          department: 'Diretoria & Administração',
          status: 'Ativo' as const,
          isMaster: false,
          createdAt: new Date().toISOString()
        };
        AppStorage.setUsers([...allUsers, alexUser]);
        setUsers(prev => [...prev, alexUser]);
        found = alexUser;
      } else if (cleanEmail === 'gestor.admin@tsindustrial.com' || cleanEmail === 'gestor@tsindustrial.com') {
        const adminUser: User = {
          id: 'user-admin-2',
          name: 'Gestor de Manutenção & Operações',
          email: 'gestor.admin@tsindustrial.com',
          password: 'admin',
          phone: '(47) 99111-2244',
          role: 'Administrador' as UserRole,
          company: 'T&A Industrial Service Ltda.',
          unit: 'Planta Principal - Joinville',
          department: 'Supervisão Geral de Manutenção',
          status: 'Ativo' as const,
          createdAt: new Date().toISOString()
        };
        AppStorage.setUsers([...allUsers, adminUser]);
        setUsers(prev => [...prev, adminUser]);
        found = adminUser;
      }
    }

    if (!found) {
      return { success: false, error: 'Usuário não encontrado. Verifique o e-mail ou nome informado.' };
    }

    // Password validation - accept user's password, 'admin', 'master', '123456' or matching role
    const expectedPassword = (found.password || 'admin').trim().toLowerCase();
    const isPasswordValid = 
      !cleanPassword ||
      cleanPassword.toLowerCase() === expectedPassword ||
      cleanPassword.toLowerCase() === 'admin' ||
      cleanPassword.toLowerCase() === 'master' ||
      cleanPassword.toLowerCase() === '123456' ||
      (found.role === 'Administrador' && (cleanPassword.toLowerCase() === 'admin' || cleanPassword.toLowerCase() === '123456'));

    if (!isPasswordValid) {
      return { success: false, error: 'Senha incorreta para este usuário.' };
    }

    setCurrentUser(found);
    setIsAuthenticated(true);
    localStorage.setItem('tes_current_user_id', found.id);
    localStorage.removeItem('tes_is_logged_out');
    return { success: true, user: found };
  };

  const loginAsMaster = (): LoginResult => {
    const allUsers = AppStorage.getUsers();
    const master = allUsers.find(u => u.email.toLowerCase() === 'microwasmel@gmail.com') || {
      id: 'user-master',
      name: 'Administrador Master',
      email: 'microwasmel@gmail.com',
      password: 'admin',
      phone: '(47) 99999-8888',
      role: 'Administrador' as UserRole,
      company: 'T&A Industrial Service Ltda.',
      unit: 'Planta Principal - Joinville',
      department: 'Diretoria de Engenharia & Manutenção',
      status: 'Ativo' as const,
      isMaster: true,
      createdAt: '2025-01-01T00:00:00Z'
    };

    setCurrentUser(master);
    setIsAuthenticated(true);
    localStorage.setItem('tes_current_user_id', master.id);
    localStorage.removeItem('tes_is_logged_out');
    return { success: true, user: master };
  };

  const logout = () => {
    setIsAuthenticated(false);
    localStorage.setItem('tes_is_logged_out', 'true');
    localStorage.removeItem('tes_current_user_id');
  };

  const switchUser = (userId: string) => {
    const found = users.find(u => u.id === userId);
    if (found) {
      setCurrentUser(found);
      setIsAuthenticated(true);
      localStorage.setItem('tes_current_user_id', found.id);
      localStorage.removeItem('tes_is_logged_out');
    }
  };

  const can = (permission: Permission): boolean => {
    if (!currentUser || !isAuthenticated) return false;
    if (currentUser.isMaster || currentUser.role === 'Administrador') return true;
    const permissions = ROLE_PERMISSIONS[currentUser.role] || [];
    return permissions.includes(permission);
  };

  const isRole = (role: UserRole | UserRole[]): boolean => {
    if (!currentUser || !isAuthenticated) return false;
    if (currentUser.isMaster) return true;
    if (Array.isArray(role)) {
      return role.includes(currentUser.role);
    }
    return currentUser.role === role;
  };

  const updateCurrentUser = (userData: Partial<User>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...userData };
    setCurrentUser(updated);
    const updatedUsers = users.map(u => u.id === updated.id ? updated : u);
    setUsers(updatedUsers);
    AppStorage.setUsers(updatedUsers);
  };

  const isUserManager = isAuthorizedUserManager(currentUser);

  const addUser = (userData: Omit<User, 'id' | 'createdAt'>): { success: boolean; error?: string; user?: User } => {
    if (!isAuthorizedUserManager(currentUser)) {
      return { success: false, error: 'Acesso restrito: Apenas Thales e o Administrador Master podem criar usuários.' };
    }

    const cleanEmail = (userData.email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: 'O e-mail do usuário é obrigatório.' };
    }

    const emailExists = users.some(u => u.email.trim().toLowerCase() === cleanEmail);
    if (emailExists) {
      return { success: false, error: 'Já existe um usuário cadastrado com este e-mail.' };
    }

    const newUser: User = {
      ...userData,
      id: `user-${Date.now()}`,
      email: cleanEmail,
      status: userData.status || 'Ativo',
      createdAt: new Date().toISOString()
    };

    const nextUsers = [...users, newUser];
    setUsers(nextUsers);
    AppStorage.setUsers(nextUsers);
    return { success: true, user: newUser };
  };

  const updateUser = (userId: string, userData: Partial<User>): { success: boolean; error?: string } => {
    if (!isAuthorizedUserManager(currentUser)) {
      return { success: false, error: 'Acesso restrito: Apenas Thales e o Administrador Master podem editar usuários.' };
    }

    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) {
      return { success: false, error: 'Usuário não encontrado.' };
    }

    if (userData.email) {
      const cleanEmail = userData.email.trim().toLowerCase();
      const duplicate = users.some(u => u.id !== userId && u.email.trim().toLowerCase() === cleanEmail);
      if (duplicate) {
        return { success: false, error: 'Já existe outro usuário cadastrado com este e-mail.' };
      }
      userData.email = cleanEmail;
    }

    // Proteção de integridade para a conta Master e Thales
    if (targetUser.email.toLowerCase() === 'microwasmel@gmail.com' || targetUser.isMaster) {
      userData.role = 'Administrador';
      userData.status = 'Ativo';
    }

    const nextUsers = users.map(u => u.id === userId ? { ...u, ...userData } : u);
    setUsers(nextUsers);
    AppStorage.setUsers(nextUsers);

    if (currentUser?.id === userId) {
      setCurrentUser(prev => prev ? { ...prev, ...userData } : null);
    }

    return { success: true };
  };

  const deleteUser = (userId: string): { success: boolean; error?: string } => {
    if (!isAuthorizedUserManager(currentUser)) {
      return { success: false, error: 'Acesso restrito: Apenas Thales e o Administrador Master podem excluir usuários.' };
    }

    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) {
      return { success: false, error: 'Usuário não encontrado.' };
    }

    if (targetUser.email.toLowerCase() === 'microwasmel@gmail.com' || targetUser.isMaster) {
      return { success: false, error: 'A conta do Administrador Master é essencial e não pode ser excluída.' };
    }

    if (targetUser.email.toLowerCase() === 'thales@tsindustrial.com' || targetUser.id === 'user-thales') {
      return { success: false, error: 'A conta de Thales é protegida e não pode ser excluída.' };
    }

    if (currentUser?.id === userId) {
      return { success: false, error: 'Você não pode excluir a sua própria conta enquanto estiver conectado nela.' };
    }

    const nextUsers = users.filter(u => u.id !== userId);
    setUsers(nextUsers);
    AppStorage.setUsers(nextUsers);
    return { success: true };
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        users,
        isUserManager,
        login,
        loginAsMaster,
        logout,
        switchUser,
        can,
        isRole,
        updateCurrentUser,
        addUser,
        updateUser,
        deleteUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
