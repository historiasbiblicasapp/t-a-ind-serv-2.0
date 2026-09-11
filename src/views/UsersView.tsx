import React, { useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { User, UserRole } from '../types';
import { isAuthorizedUserManager } from '../types/auth';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import {
  UserCog,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Crown,
  KeyRound,
  Eye,
  EyeOff,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Building2,
  MapPin,
  Briefcase,
  Phone,
  Mail,
  AlertTriangle,
  Lock,
  RotateCcw,
  Sparkles,
  Users
} from 'lucide-react';

const ROLE_COLORS: Record<UserRole, { bg: string; text: string; border: string }> = {
  Administrador: { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30' },
  Gerente: { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/30' },
  Supervisor: { bg: 'bg-indigo-500/15', text: 'text-indigo-400', border: 'border-indigo-500/30' },
  Planejamento: { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/30' },
  Manutenção: { bg: 'bg-cyan-500/15', text: 'text-cyan-400', border: 'border-cyan-500/30' },
  Almoxarifado: { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  Técnico: { bg: 'bg-teal-500/15', text: 'text-teal-400', border: 'border-teal-500/30' },
  Operador: { bg: 'bg-slate-500/15', text: 'text-slate-300', border: 'border-slate-500/30' },
  Solicitante: { bg: 'bg-orange-500/15', text: 'text-orange-400', border: 'border-orange-500/30' }
};

export const UsersView: React.FC = () => {
  const { currentUser, users, addUser, updateUser, deleteUser, isUserManager } = useAuth();
  const { companies, units, departments } = useData();

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modal states
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordTargetUser, setPasswordTargetUser] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('Técnico');
  const [formCompany, setFormCompany] = useState('');
  const [formUnit, setFormUnit] = useState('');
  const [formDepartment, setFormDepartment] = useState('');
  const [formStatus, setFormStatus] = useState<'Ativo' | 'Inativo'>('Ativo');

  // Quick Password Form
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Feedback notifications
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  // Security Verification Guard
  const canAccess = isAuthorizedUserManager(currentUser);

  // Filtered Users List
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.phone && u.phone.includes(searchTerm)) ||
        (u.department && u.department.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesStatus = statusFilter === 'all' || u.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  // Statistics
  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === 'Ativo').length;
    const admins = users.filter((u) => u.role === 'Administrador').length;
    const technical = users.filter((u) => ['Técnico', 'Supervisor', 'Manutenção', 'Planejamento'].includes(u.role)).length;
    return { total, active, admins, technical };
  }, [users]);

  // Handle open create modal
  const handleOpenCreate = () => {
    setEditingUser(null);
    setFormName('');
    setFormEmail('');
    setFormPassword('admin');
    setFormPhone('');
    setFormRole('Técnico');
    setFormCompany(companies[0]?.name || 'T&A Industrial Service Ltda.');
    setFormUnit(units[0]?.name || 'Planta Principal - Joinville');
    setFormDepartment(departments[0]?.name || 'Usinagem Pesada');
    setFormStatus('Ativo');
    setShowPassword(false);
    setIsFormModalOpen(true);
  };

  // Handle open edit modal
  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setFormName(user.name);
    setFormEmail(user.email);
    setFormPassword(user.password || '');
    setFormPhone(user.phone || '');
    setFormRole(user.role);
    setFormCompany(user.company || companies[0]?.name || 'T&A Industrial Service Ltda.');
    setFormUnit(user.unit || units[0]?.name || 'Planta Principal - Joinville');
    setFormDepartment(user.department || departments[0]?.name || 'Usinagem Pesada');
    setFormStatus(user.status);
    setShowPassword(false);
    setIsFormModalOpen(true);
  };

  // Handle open quick password modal
  const handleOpenPasswordModal = (user: User) => {
    setPasswordTargetUser(user);
    setNewPassword(user.password || '');
    setShowPassword(false);
    setIsPasswordModalOpen(true);
  };

  // Generate a random secure password
  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#%';
    let generated = '';
    for (let i = 0; i < 8; i++) {
      generated += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return generated;
  };

  // Save user (Create or Update)
  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formName.trim() || !formEmail.trim()) {
      showToast('error', 'Nome e E-mail são campos obrigatórios.');
      return;
    }

    if (editingUser) {
      const res = updateUser(editingUser.id, {
        name: formName.trim(),
        email: formEmail.trim(),
        password: formPassword.trim() || 'admin',
        phone: formPhone.trim(),
        role: formRole,
        company: formCompany,
        unit: formUnit,
        department: formDepartment,
        status: formStatus
      });

      if (res.success) {
        showToast('success', `Usuário "${formName}" atualizado com sucesso!`);
        setIsFormModalOpen(false);
      } else {
        showToast('error', res.error || 'Erro ao atualizar usuário.');
      }
    } else {
      const res = addUser({
        name: formName.trim(),
        email: formEmail.trim(),
        password: formPassword.trim() || 'admin',
        phone: formPhone.trim(),
        role: formRole,
        company: formCompany,
        unit: formUnit,
        department: formDepartment,
        status: formStatus
      });

      if (res.success) {
        showToast('success', `Novo usuário "${formName}" cadastrado com sucesso!`);
        setIsFormModalOpen(false);
      } else {
        showToast('error', res.error || 'Erro ao criar usuário.');
      }
    }
  };

  // Quick Password Change
  const handleSaveQuickPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordTargetUser) return;
    if (!newPassword.trim()) {
      showToast('error', 'A senha não pode estar em branco.');
      return;
    }

    const res = updateUser(passwordTargetUser.id, { password: newPassword.trim() });
    if (res.success) {
      showToast('success', `Senha do usuário "${passwordTargetUser.name}" redefinida com sucesso!`);
      setIsPasswordModalOpen(false);
      setPasswordTargetUser(null);
    } else {
      showToast('error', res.error || 'Erro ao redefinir senha.');
    }
  };

  // Toggle user status (Active / Inactive)
  const handleToggleStatus = (user: User) => {
    if (user.email.toLowerCase() === 'microwasmel@gmail.com' || user.isMaster) {
      showToast('error', 'A conta Master não pode ser inativada.');
      return;
    }
    if (user.email.toLowerCase() === 'thales@tsindustrial.com' || user.id === 'user-thales') {
      showToast('error', 'A conta de Thales não pode ser inativada.');
      return;
    }

    const nextStatus = user.status === 'Ativo' ? 'Inativo' : 'Ativo';
    const res = updateUser(user.id, { status: nextStatus });
    if (res.success) {
      showToast('success', `Status de "${user.name}" alterado para ${nextStatus}.`);
    } else {
      showToast('error', res.error || 'Erro ao alterar status.');
    }
  };

  // Delete User Confirmation
  const handleConfirmDelete = () => {
    if (!userToDelete) return;
    const res = deleteUser(userToDelete.id);
    if (res.success) {
      showToast('success', `Usuário "${userToDelete.name}" removido com sucesso.`);
    } else {
      showToast('error', res.error || 'Erro ao remover usuário.');
    }
    setUserToDelete(null);
  };

  // If unauthorized user somehow accesses this view, display access restricted view
  if (!canAccess) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-100">Acesso Exclusivo Restrito</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Esta tela de criação e edição de usuários é restrita exclusivamente aos administradores designados:
            <strong className="block text-amber-400 mt-1">Thales e Administrador Master (microwasmel@gmail.com)</strong>.
          </p>
          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-400">
            Usuário conectado: <span className="text-slate-200 font-semibold">{currentUser?.name}</span> ({currentUser?.email})
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification Banner */}
      {notification && (
        <div
          className={`fixed top-16 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-xs font-semibold backdrop-blur-md transition-all animate-in fade-in slide-in-from-top-3 ${
            notification.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/40 shadow-emerald-950/40'
              : 'bg-rose-950/90 text-rose-200 border-rose-500/40 shadow-rose-950/40'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Top Banner & Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <UserCog className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight">
                Gestão de Usuários e Acessos
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-wide">
                Exclusivo Thales & Master
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Crie novas contas de acesso, edite perfis, altere senhas e defina os níveis de permissão (RBAC) do sistema. Visível somente para Thales e microwasmel@gmail.com.
            </p>
          </div>

          <button
            id="btn-create-user"
            onClick={handleOpenCreate}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Novo Usuário</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800/80">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-medium text-slate-400">Total de Usuários</span>
            <div className="text-xl font-bold text-slate-100 mt-0.5">{stats.total}</div>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-medium text-slate-400">Usuários Ativos</span>
            <div className="text-xl font-bold text-emerald-400 mt-0.5">{stats.active}</div>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-medium text-slate-400">Administradores</span>
            <div className="text-xl font-bold text-amber-400 mt-0.5">{stats.admins}</div>
          </div>
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-medium text-slate-400">Corpo Técnico</span>
            <div className="text-xl font-bold text-cyan-400 mt-0.5">{stats.technical}</div>
          </div>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between shadow-lg">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome, e-mail, telefone ou setor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-amber-500/50"
          >
            <option value="all">Todos os Cargos / Perfis</option>
            <option value="Administrador">Administrador</option>
            <option value="Gerente">Gerente</option>
            <option value="Supervisor">Supervisor</option>
            <option value="Planejamento">Planejamento</option>
            <option value="Manutenção">Manutenção</option>
            <option value="Almoxarifado">Almoxarifado</option>
            <option value="Técnico">Técnico</option>
            <option value="Operador">Operador</option>
            <option value="Solicitante">Solicitante</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 focus:outline-none focus:border-amber-500/50"
          >
            <option value="all">Todos os Status</option>
            <option value="Ativo">Ativos</option>
            <option value="Inativo">Inativos</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                <th className="py-3.5 px-4">Usuário</th>
                <th className="py-3.5 px-4">Contato</th>
                <th className="py-3.5 px-4">Perfil & Acesso</th>
                <th className="py-3.5 px-4">Lotação / Departamento</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Senha</th>
                <th className="py-3.5 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-xs">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    <Users className="w-8 h-8 mx-auto mb-2 text-slate-500 stroke-1" />
                    Nenhum usuário encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isCurrent = currentUser?.id === user.id;
                  const isMasterAcc = user.isMaster || user.email.toLowerCase() === 'microwasmel@gmail.com';
                  const isThalesAcc = user.email.toLowerCase() === 'thales@tsindustrial.com' || user.id === 'user-thales' || user.name.toLowerCase() === 'thales';
                  const roleStyle = ROLE_COLORS[user.role] || { bg: 'bg-slate-800', text: 'text-slate-300', border: 'border-slate-700' };

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-800/40 transition-colors group"
                    >
                      {/* Name & Badge */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs border ${
                            isMasterAcc
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm shadow-amber-500/20'
                              : isThalesAcc
                              ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}>
                            {isMasterAcc ? <Crown className="w-4 h-4 text-amber-400" /> : user.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-100">{user.name}</span>
                              {isMasterAcc && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-amber-500 text-slate-950 uppercase">
                                  MASTER
                                </span>
                              )}
                              {isThalesAcc && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 uppercase">
                                  THALES
                                </span>
                              )}
                              {isCurrent && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                                  Você
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono block">
                              ID: {user.id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="py-3.5 px-4 space-y-1">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-mono text-[11px]">{user.email}</span>
                        </div>
                        {user.phone && (
                          <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{user.phone}</span>
                          </div>
                        )}
                      </td>

                      {/* Role */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${roleStyle.bg} ${roleStyle.text} ${roleStyle.border}`}>
                          <ShieldCheck className="w-3 h-3" />
                          <span>{user.role}</span>
                        </span>
                      </td>

                      {/* Organization */}
                      <td className="py-3.5 px-4 text-[11px] text-slate-300 space-y-0.5">
                        <div className="font-medium text-slate-200">{user.department || 'Geral'}</div>
                        <div className="text-slate-400 flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[160px]">{user.company || 'T&A Industrial Service'}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => handleToggleStatus(user)}
                          title="Clique para alternar status"
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors ${
                            user.status === 'Ativo'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                              : 'bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'Ativo' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                          <span>{user.status}</span>
                        </button>
                      </td>

                      {/* Password Info & Quick Reset */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => handleOpenPasswordModal(user)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-300 hover:text-amber-400 hover:border-amber-500/40 transition-colors"
                          title="Alterar Senha de Acesso"
                        >
                          <KeyRound className="w-3 h-3 text-amber-400" />
                          <span>••••••</span>
                        </button>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(user)}
                            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-amber-500 hover:text-slate-950 text-slate-300 border border-slate-700 transition-colors"
                            title="Editar Dados do Usuário"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {!isMasterAcc && !isThalesAcc && (
                            <button
                              onClick={() => setUserToDelete(user)}
                              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-500 hover:text-white text-slate-400 border border-slate-700 transition-colors"
                              title="Excluir Usuário"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Create / Edit Modal */}
      {isFormModalOpen && (
        <Modal
          isOpen={isFormModalOpen}
          onClose={() => setIsFormModalOpen(false)}
          title={editingUser ? `Editar Usuário: ${editingUser.name}` : 'Cadastrar Novo Usuário do Sistema'}
          maxWidth="2xl"
        >
          <form onSubmit={handleSaveUser} className="space-y-4">
            {/* Identity Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Roberto Carlos Pereira"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  E-mail de Login *
                </label>
                <input
                  type="email"
                  required
                  placeholder="usuario@tsindustrial.com"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500/50"
                />
              </div>
            </div>

            {/* Password and Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase">
                    Senha de Acesso *
                  </label>
                  <button
                    type="button"
                    onClick={() => setFormPassword(generateRandomPassword())}
                    className="text-[10px] text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Gerar Segura
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Senha de acesso"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full pl-3 pr-10 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  placeholder="(47) 99999-0000"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-amber-500/50"
                />
              </div>
            </div>

            {/* Role & Permissions Level */}
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <label className="block text-xs font-semibold text-slate-300 uppercase">
                Perfil de Acesso & Nível RBAC *
              </label>
              <select
                value={formRole}
                onChange={(e) => setFormRole(e.target.value as UserRole)}
                disabled={editingUser?.email?.toLowerCase() === 'microwasmel@gmail.com' || editingUser?.isMaster}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs font-bold text-amber-400 focus:outline-none focus:border-amber-500/50"
              >
                <option value="Administrador">Administrador (Controle Total, Configurações e Gestão)</option>
                <option value="Gerente">Gerente (Gestão Operacional, Aprovações e Relatórios)</option>
                <option value="Supervisor">Supervisor (Supervisão Técnica, PCM e Fechamento de OS)</option>
                <option value="Planejamento">Planejamento / PCM (Cronogramas e Recursos)</option>
                <option value="Manutenção">Manutenção (Execução Preventiva e Corretiva)</option>
                <option value="Almoxarifado">Almoxarifado (Gestão de Peças, Estoque e Compras)</option>
                <option value="Técnico">Técnico de Campo (Apontamento de OS, Horas e Peças)</option>
                <option value="Operador">Operador de Máquina (Abertura de Chamados e Consulta)</option>
                <option value="Solicitante">Solicitante (Abertura de Chamados Básicos)</option>
              </select>
              <p className="text-[11px] text-slate-400">
                O perfil selecionado define os módulos acessíveis e botões de ação permitidos para este usuário na interface.
              </p>
            </div>

            {/* Organizational Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Empresa
                </label>
                <select
                  value={formCompany}
                  onChange={(e) => setFormCompany(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Unidade Operacional
                </label>
                <select
                  value={formUnit}
                  onChange={(e) => setFormUnit(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                  Departamento / Setor
                </label>
                <select
                  value={formDepartment}
                  onChange={(e) => setFormDepartment(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-amber-500/50"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Status Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">
                Status da Conta
              </label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    value="Ativo"
                    checked={formStatus === 'Ativo'}
                    onChange={() => setFormStatus('Ativo')}
                    className="text-amber-500 focus:ring-amber-500 bg-slate-900"
                  />
                  <span>Ativo (Acesso Liberado)</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    value="Inativo"
                    checked={formStatus === 'Inativo'}
                    onChange={() => setFormStatus('Inativo')}
                    disabled={editingUser?.email?.toLowerCase() === 'microwasmel@gmail.com' || editingUser?.isMaster}
                    className="text-amber-500 focus:ring-amber-500 bg-slate-900"
                  />
                  <span>Inativo (Bloqueado)</span>
                </label>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsFormModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 rounded-xl border border-slate-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-all shadow-md shadow-amber-500/20 active:scale-95"
              >
                {editingUser ? 'Salvar Alterações' : 'Cadastrar Usuário'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Quick Password Reset Modal */}
      {isPasswordModalOpen && passwordTargetUser && (
        <Modal
          isOpen={isPasswordModalOpen}
          onClose={() => setIsPasswordModalOpen(false)}
          title={`Alterar Senha: ${passwordTargetUser.name}`}
          maxWidth="sm"
        >
          <form onSubmit={handleSaveQuickPassword} className="space-y-4">
            <p className="text-xs text-slate-400">
              Defina uma nova senha para o usuário <strong className="text-slate-200">{passwordTargetUser.email}</strong>.
            </p>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-400 uppercase">
                  Nova Senha *
                </label>
                <button
                  type="button"
                  onClick={() => setNewPassword(generateRandomPassword())}
                  className="text-[10px] text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  Gerar
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-3 pr-10 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 rounded-xl border border-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl transition-all shadow-md shadow-amber-500/20"
              >
                Atualizar Senha
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Confirm Delete Dialog */}
      {userToDelete && (
        <ConfirmDialog
          isOpen={Boolean(userToDelete)}
          title="Excluir Usuário"
          message={`Tem certeza que deseja excluir o usuário "${userToDelete.name}" (${userToDelete.email})? Esta ação revoga imediatamente o acesso deste usuário ao sistema.`}
          confirmLabel="Sim, Excluir Usuário"
          cancelLabel="Cancelar"
          variant="danger"
          onConfirm={handleConfirmDelete}
          onCancel={() => setUserToDelete(null)}
        />
      )}
    </div>
  );
};
