import React, { useState, useMemo, useEffect } from 'react';
import {
  Building,
  Building2,
  Plus,
  Search,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Globe,
  CheckCircle2,
  XCircle,
  FileText,
  Factory,
  ChevronRight,
  PlusCircle,
  ClipboardList,
  Layers,
  MapPinned,
  ExternalLink,
  Info,
  Briefcase,
  AlertTriangle,
  Link2Off,
  X,
  CheckCircle
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Company, OperationalUnit, Department, WorkArea, CompanyType } from '../types/organizational';
import { WorkOrder } from '../types/workOrder';
import { Equipment } from '../types/equipment';
import { Modal } from '../components/common/Modal';
import { generateUUID } from '../lib/utils';

interface CompaniesViewProps {
  onOpenNewOSWithCompany?: (companyName: string, unitName?: string) => void;
}

interface DeleteTarget {
  type: 'unit' | 'company';
  id: string;
  name: string;
  code?: string;
  linkedOrders: WorkOrder[];
  linkedUnits?: OperationalUnit[];
  linkedEquipment?: Equipment[];
}

export const CompaniesView: React.FC<CompaniesViewProps> = ({ onOpenNewOSWithCompany }) => {
  const {
    companies,
    units,
    departments,
    areas,
    equipment,
    saveCompany,
    deleteCompany,
    saveUnit,
    deleteUnit,
    saveDepartment,
    deleteDepartment,
    saveArea,
    deleteArea,
    workOrders
  } = useData();

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'Própria' | 'Cliente' | 'UNITS'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Ativo' | 'Inativo'>('ALL');

  // Modal States
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<OperationalUnit | null>(null);
  const [preselectedCompanyId, setPreselectedCompanyId] = useState<string>('');

  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [preselectedUnitId, setPreselectedUnitId] = useState<string>('');
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptCode, setNewDeptCode] = useState('');
  const [newDeptManager, setNewDeptManager] = useState('');
  const [newDeptAreas, setNewDeptAreas] = useState<string[]>([]);
  const [areaInput, setAreaInput] = useState('');

  // Delete Feedback & Interactive Modal
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error' | 'info';
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 6000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Form State for Company
  const [compName, setCompName] = useState('');
  const [compTradeName, setCompTradeName] = useState('');
  const [compCnpj, setCompCnpj] = useState('');
  const [compType, setCompType] = useState<CompanyType>('Cliente');
  const [compAddress, setCompAddress] = useState('');
  const [compNumber, setCompNumber] = useState('');
  const [compComplement, setCompComplement] = useState('');
  const [compNeighborhood, setCompNeighborhood] = useState('');
  const [compCity, setCompCity] = useState('');
  const [compState, setCompState] = useState('SC');
  const [compZipCode, setCompZipCode] = useState('');
  const [compPhone, setCompPhone] = useState('');
  const [compEmail, setCompEmail] = useState('');
  const [compContactName, setCompContactName] = useState('');
  const [compStatus, setCompStatus] = useState<'Ativo' | 'Inativo'>('Ativo');

  // Form State for Unit
  const [unitCompanyId, setUnitCompanyId] = useState('');
  const [unitName, setUnitName] = useState('');
  const [unitCode, setUnitCode] = useState('');
  const [unitAddress, setUnitAddress] = useState('');
  const [unitNumber, setUnitNumber] = useState('');
  const [unitNeighborhood, setUnitNeighborhood] = useState('');
  const [unitCity, setUnitCity] = useState('');
  const [unitState, setUnitState] = useState('SC');
  const [unitZipCode, setUnitZipCode] = useState('');
  const [unitPhone, setUnitPhone] = useState('');
  const [unitContact, setUnitContact] = useState('');
  const [unitStatus, setUnitStatus] = useState<'Ativo' | 'Inativo'>('Ativo');

  // Filtering Companies
  const filteredCompanies = useMemo(() => {
    return companies.filter(comp => {
      const matchesSearch =
        comp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (comp.tradeName && comp.tradeName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        comp.cnpj.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (comp.city && comp.city.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (comp.phone && comp.phone.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesType =
        typeFilter === 'ALL' ||
        typeFilter === 'UNITS' ||
        (typeFilter === 'Própria' && comp.type === 'Própria') ||
        (typeFilter === 'Cliente' && (comp.type === 'Cliente' || !comp.type));

      const matchesStatus =
        statusFilter === 'ALL' || comp.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [companies, searchTerm, typeFilter, statusFilter]);

  // Handler for Opening Company Modal
  const handleOpenCompanyModal = (comp?: Company) => {
    setDeleteError(null);
    if (comp) {
      setEditingCompany(comp);
      setCompName(comp.name);
      setCompTradeName(comp.tradeName || '');
      setCompCnpj(comp.cnpj);
      setCompType(comp.type || 'Cliente');
      setCompAddress(comp.address || '');
      setCompNumber(comp.number || '');
      setCompComplement(comp.complement || '');
      setCompNeighborhood(comp.neighborhood || '');
      setCompCity(comp.city || '');
      setCompState(comp.state || 'SC');
      setCompZipCode(comp.zipCode || '');
      setCompPhone(comp.phone || '');
      setCompEmail(comp.email || '');
      setCompContactName(comp.contactName || '');
      setCompStatus(comp.status || 'Ativo');
    } else {
      setEditingCompany(null);
      setCompName('');
      setCompTradeName('');
      setCompCnpj('');
      setCompType('Cliente');
      setCompAddress('');
      setCompNumber('');
      setCompComplement('');
      setCompNeighborhood('');
      setCompCity('');
      setCompState('SC');
      setCompZipCode('');
      setCompPhone('');
      setCompEmail('');
      setCompContactName('');
      setCompStatus('Ativo');
    }
    setIsCompanyModalOpen(true);
  };

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compName.trim() || !compCnpj.trim()) return;

    const companyToSave: Company = {
      id: editingCompany ? editingCompany.id : generateUUID(),
      name: compName.trim(),
      tradeName: compTradeName.trim() || undefined,
      cnpj: compCnpj.trim(),
      type: compType,
      address: compAddress.trim(),
      number: compNumber.trim(),
      complement: compComplement.trim() || undefined,
      neighborhood: compNeighborhood.trim() || undefined,
      city: compCity.trim(),
      state: compState.trim().toUpperCase(),
      zipCode: compZipCode.trim(),
      phone: compPhone.trim(),
      email: compEmail.trim() || undefined,
      contactName: compContactName.trim() || undefined,
      status: compStatus,
      createdAt: editingCompany?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    saveCompany(companyToSave);
    setIsCompanyModalOpen(false);
  };

  const handleDeleteCompany = (id: string) => {
    setDeleteError(null);
    const comp = companies.find(c => c.id === id);
    if (!comp) return;

    const linkedOrders = workOrders.filter(
      w => w.companyId === id || (w.company && w.company.trim().toLowerCase() === comp.name.trim().toLowerCase())
    );
    const linkedUnits = units.filter(u => u.companyId === id);

    setDeleteTarget({
      type: 'company',
      id,
      name: comp.name,
      code: comp.cnpj,
      linkedOrders,
      linkedUnits
    });
  };

  // Handler for Unit Modal
  const handleOpenUnitModal = (unitItem?: OperationalUnit, forCompanyId?: string) => {
    setDeleteError(null);
    const targetCompId = forCompanyId || unitItem?.companyId || companies[0]?.id || '';
    setUnitCompanyId(targetCompId);

    if (unitItem) {
      setEditingUnit(unitItem);
      setUnitName(unitItem.name);
      setUnitCode(unitItem.code);
      setUnitAddress(unitItem.address || '');
      setUnitNumber(unitItem.number || '');
      setUnitNeighborhood(unitItem.neighborhood || '');
      setUnitCity(unitItem.city || '');
      setUnitState(unitItem.state || 'SC');
      setUnitZipCode(unitItem.zipCode || '');
      setUnitPhone(unitItem.phone || '');
      setUnitContact(unitItem.contactName || '');
      setUnitStatus(unitItem.status || 'Ativo');
    } else {
      setEditingUnit(null);
      const matchedComp = companies.find(c => c.id === targetCompId);
      setUnitName('');
      setUnitCode(`PLT-0${units.length + 1}`);
      setUnitAddress(matchedComp?.address || '');
      setUnitNumber(matchedComp?.number || '');
      setUnitNeighborhood(matchedComp?.neighborhood || '');
      setUnitCity(matchedComp?.city || '');
      setUnitState(matchedComp?.state || 'SC');
      setUnitZipCode(matchedComp?.zipCode || '');
      setUnitPhone(matchedComp?.phone || '');
      setUnitContact(matchedComp?.contactName || '');
      setUnitStatus('Ativo');
    }
    setIsUnitModalOpen(true);
  };

  const handleCopyCompanyAddressToUnit = () => {
    const parentComp = companies.find(c => c.id === unitCompanyId);
    if (parentComp) {
      if (parentComp.address) setUnitAddress(parentComp.address);
      if (parentComp.number) setUnitNumber(parentComp.number);
      if (parentComp.neighborhood) setUnitNeighborhood(parentComp.neighborhood);
      if (parentComp.city) setUnitCity(parentComp.city);
      if (parentComp.state) setUnitState(parentComp.state);
      if (parentComp.zipCode) setUnitZipCode(parentComp.zipCode);
      if (parentComp.phone) setUnitPhone(parentComp.phone);
      if (parentComp.contactName) setUnitContact(parentComp.contactName);
    }
  };

  const handleSaveUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName.trim() || !unitCompanyId) return;

    const parentComp = companies.find(c => c.id === unitCompanyId);

    const unitToSave: OperationalUnit = {
      id: editingUnit ? editingUnit.id : generateUUID(),
      companyId: unitCompanyId,
      companyName: parentComp?.name || '',
      name: unitName.trim(),
      code: unitCode.trim() || `PLT-0${units.length + 1}`,
      address: unitAddress.trim(),
      number: unitNumber.trim(),
      neighborhood: unitNeighborhood.trim(),
      city: unitCity.trim() || parentComp?.city || '',
      state: (unitState.trim() || parentComp?.state || 'SC').toUpperCase(),
      zipCode: unitZipCode.trim(),
      phone: unitPhone.trim() || parentComp?.phone || '',
      contactName: unitContact.trim(),
      status: unitStatus
    };

    saveUnit(unitToSave);
    setIsUnitModalOpen(false);
  };

  const handleDeleteUnit = (id: string) => {
    setDeleteError(null);
    const unitItem = units.find(u => u.id === id);
    if (!unitItem) return;

    const linkedOrders = workOrders.filter(
      w => w.unitId === id || (w.unit && w.unit.trim().toLowerCase() === unitItem.name.trim().toLowerCase())
    );
    const linkedEq = equipment.filter(
      e => e.unitId === id || (e.unit && e.unit.trim().toLowerCase() === unitItem.name.trim().toLowerCase())
    );

    setDeleteTarget({
      type: 'unit',
      id,
      name: unitItem.name,
      code: unitItem.code,
      linkedOrders,
      linkedEquipment: linkedEq
    });
  };

  const handleConfirmDelete = (force: boolean = false) => {
    if (!deleteTarget) return;

    if (deleteTarget.type === 'unit') {
      const res = deleteUnit(deleteTarget.id, force);
      if (res.success) {
        setToastMessage({
          type: 'success',
          title: 'Unidade Excluída',
          message: force && (deleteTarget.linkedOrders.length > 0 || (deleteTarget.linkedEquipment?.length || 0) > 0)
            ? `A unidade "${deleteTarget.name}" foi excluída e ${deleteTarget.linkedOrders.length} ordens de serviço / ${deleteTarget.linkedEquipment?.length || 0} equipamentos foram desvinculados com segurança, mantendo todo o histórico de manutenção intacto.`
            : `A unidade "${deleteTarget.name}" foi excluída com sucesso.`
        });
        setDeleteTarget(null);
        setDeleteError(null);
      } else {
        setDeleteError(res.error || 'Não foi possível excluir a unidade.');
        setToastMessage({
          type: 'error',
          title: 'Exclusão Bloqueada',
          message: res.error || 'A unidade possui registros vinculados que impedem a exclusão direta.'
        });
      }
    } else if (deleteTarget.type === 'company') {
      const res = deleteCompany(deleteTarget.id, force);
      if (res.success) {
        setToastMessage({
          type: 'success',
          title: 'Empresa Excluída',
          message: force && deleteTarget.linkedOrders.length > 0
            ? `A empresa "${deleteTarget.name}" foi excluída e ${deleteTarget.linkedOrders.length} ordens foram desvinculadas mantendo o histórico intacto.`
            : `A empresa "${deleteTarget.name}" foi excluída com sucesso.`
        });
        setDeleteTarget(null);
        setDeleteError(null);
      } else {
        setDeleteError(res.error || 'Não foi possível excluir a empresa.');
        setToastMessage({
          type: 'error',
          title: 'Exclusão Bloqueada',
          message: res.error || 'A empresa possui registros vinculados que impedem a exclusão direta.'
        });
      }
    }
  };

  // Handler for adding Department & Areas
  const handleOpenDeptModal = (unitId: string) => {
    setPreselectedUnitId(unitId);
    setNewDeptName('');
    setNewDeptCode(`SET-0${departments.length + 1}`);
    setNewDeptManager('');
    setNewDeptAreas([]);
    setAreaInput('');
    setIsDeptModalOpen(true);
  };

  const handleAddAreaTag = () => {
    if (areaInput.trim() && !newDeptAreas.includes(areaInput.trim())) {
      setNewDeptAreas([...newDeptAreas, areaInput.trim()]);
      setAreaInput('');
    }
  };

  const handleRemoveAreaTag = (tag: string) => {
    setNewDeptAreas(newDeptAreas.filter(a => a !== tag));
  };

  const handleSaveDeptWithAreas = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim() || !preselectedUnitId) return;

    const deptId = generateUUID();
    const newDept: Department = {
      id: deptId,
      unitId: preselectedUnitId,
      name: newDeptName.trim(),
      code: newDeptCode.trim() || `SET-0${departments.length + 1}`,
      managerName: newDeptManager.trim() || undefined
    };

    saveDepartment(newDept);

    // Save individual areas
    if (newDeptAreas.length > 0) {
      newDeptAreas.forEach((areaName, idx) => {
        saveArea({
          id: generateUUID(),
          departmentId: deptId,
          name: areaName,
          code: `AREA-${idx + 1}`
        });
      });
    } else {
      // Default area
      saveArea({
        id: generateUUID(),
        departmentId: deptId,
        name: 'Área Geral 01',
        code: 'AREA-01'
      });
    }

    setIsDeptModalOpen(false);
  };

  // Counting metrics
  const totalCompaniesCount = companies.length;
  const clientCompaniesCount = companies.filter(c => c.type === 'Cliente' || !c.type).length;
  const ownCompaniesCount = companies.filter(c => c.type === 'Própria').length;
  const totalUnitsCount = units.length;
  const totalDeptCount = departments.length;
  const totalAreaCount = areas.length;

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner Alert if delete error */}
      {deleteError && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <XCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
            <span>{deleteError}</span>
          </div>
          <button
            onClick={() => setDeleteError(null)}
            className="text-xs text-rose-400 hover:text-rose-200 underline ml-4"
          >
            Fechar
          </button>
        </div>
      )}

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-lg">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">Total de Empresas</span>
            <span className="text-xl font-bold text-slate-100">{totalCompaniesCount}</span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              {ownCompaniesCount} Própria • {clientCompaniesCount} Clientes
            </span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-lg">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">Clientes Contratantes</span>
            <span className="text-xl font-bold text-blue-400">{clientCompaniesCount}</span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              Tomadores de serviço
            </span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg">
            <Factory className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">Unidades Fabris</span>
            <span className="text-xl font-bold text-emerald-400">{totalUnitsCount}</span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              Plantas operacionais
            </span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3.5 shadow-sm">
          <div className="p-3 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-lg">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">Setores & Áreas</span>
            <span className="text-xl font-bold text-purple-400">{totalDeptCount} / {totalAreaCount}</span>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              Estrutura física fabril
            </span>
          </div>
        </div>
      </div>

      {/* Action Toolbar & Search */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por Empresa, CNPJ, Cidade, Telefone..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-sm text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => handleOpenUnitModal()}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 rounded-lg text-sm font-medium transition-colors"
            >
              <Factory className="w-4 h-4 text-emerald-400" />
              <span>+ Nova Unidade</span>
            </button>

            <button
              onClick={() => handleOpenCompanyModal()}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-sm font-semibold transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>+ Cadastrar Empresa</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800/70 overflow-x-auto">
          <button
            onClick={() => setTypeFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              typeFilter === 'ALL'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            Todas as Empresas ({totalCompaniesCount})
          </button>
          <button
            onClick={() => setTypeFilter('Cliente')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              typeFilter === 'Cliente'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            Clientes ({clientCompaniesCount})
          </button>
          <button
            onClick={() => setTypeFilter('Própria')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              typeFilter === 'Própria'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            Empresa Própria ({ownCompaniesCount})
          </button>
          <button
            onClick={() => setTypeFilter('UNITS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              typeFilter === 'UNITS'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            Plantas & Unidades ({totalUnitsCount})
          </button>
        </div>
      </div>

      {/* Main Content Area: Companies & Units */}
      {filteredCompanies.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
          <Building2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-200">Nenhuma empresa encontrada</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {searchTerm
              ? 'Nenhum resultado corresponde à busca realizada.'
              : 'Cadastre a empresa prestadora (T&A) ou os clientes para alimentar as ordens de serviço.'}
          </p>
          <button
            onClick={() => handleOpenCompanyModal()}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-amber-500 text-slate-950 text-xs font-semibold rounded-lg hover:bg-amber-400 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Cadastrar Empresa Agora
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCompanies.map(company => {
            const companyUnits = units.filter(u => u.companyId === company.id);
            const isOwnCompany = company.type === 'Própria';
            const companyWorkOrdersCount = workOrders.filter(
              w => w.companyId === company.id || w.company?.toLowerCase() === company.name.toLowerCase()
            ).length;

            return (
              <div
                key={company.id}
                className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden hover:border-slate-700 transition-colors shadow-sm"
              >
                {/* Company Header Card */}
                <div className="p-5 border-b border-slate-800/80 bg-slate-900/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                          isOwnCompany
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                        }`}
                      >
                        {isOwnCompany ? 'Empresa Prestadora (Própria)' : 'Cliente Contratante'}
                      </span>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded ${
                          company.status === 'Ativo'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {company.status}
                      </span>
                      <span className="text-xs font-mono font-medium text-slate-300 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                        CNPJ: {company.cnpj}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                      {company.name}
                      {company.tradeName && (
                        <span className="text-sm font-normal text-slate-400">
                          ({company.tradeName})
                        </span>
                      )}
                    </h3>

                    {/* Address Line */}
                    <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-400 pt-1">
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                        <span>
                          {company.address ? `${company.address}, Nº ${company.number || 'S/N'}` : 'Endereço não informado'}
                          {company.neighborhood ? ` - ${company.neighborhood}` : ''}
                          {company.city ? ` • ${company.city}/${company.state}` : ''}
                          {company.zipCode ? ` • CEP ${company.zipCode}` : ''}
                        </span>
                      </div>

                      {company.phone && (
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <Phone className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                          <span>{company.phone}</span>
                        </div>
                      )}

                      {company.email && (
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <Mail className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                          <span>{company.email}</span>
                        </div>
                      )}

                      {company.contactName && (
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <span className="text-slate-400">Contato:</span>
                          <strong className="text-slate-200">{company.contactName}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions Column */}
                  <div className="flex items-center gap-2 self-start md:self-center">
                    {onOpenNewOSWithCompany && (
                      <button
                        onClick={() => onOpenNewOSWithCompany(company.name, companyUnits[0]?.name)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-semibold transition-colors"
                        title="Abrir Nova OS para este Cliente"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>Nova OS</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleOpenUnitModal(undefined, company.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-emerald-400 border border-slate-700 rounded-lg text-xs font-medium transition-colors"
                      title="Adicionar Unidade Operacional a esta empresa"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Unidade</span>
                    </button>

                    <button
                      onClick={() => handleOpenCompanyModal(company)}
                      className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Editar Empresa"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDeleteCompany(company.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Excluir Empresa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Sub-section: Operational Units & Departments */}
                <div className="p-5 bg-slate-950/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Factory className="w-3.5 h-3.5 text-emerald-400" />
                      Unidades Operacionais & Áreas ({companyUnits.length})
                    </span>
                    <button
                      onClick={() => handleOpenUnitModal(undefined, company.id)}
                      className="text-xs text-amber-400 hover:text-amber-300 font-medium inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Nova Unidade para {company.name}
                    </button>
                  </div>

                  {companyUnits.length === 0 ? (
                    <div className="p-4 bg-slate-900/60 border border-dashed border-slate-800 rounded-lg text-center text-xs text-slate-400">
                      Nenhuma unidade cadastrada para esta empresa. Cadastre uma unidade (ex: Planta Joinville, Filial Curitiba) para organizar setores e áreas.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {companyUnits.map(unit => {
                        const unitDepts = departments.filter(d => d.unitId === unit.id);

                        return (
                          <div
                            key={unit.id}
                            className="bg-slate-900/90 border border-slate-800 rounded-lg p-3.5 space-y-2 hover:border-slate-700 transition-colors"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                    {unit.code}
                                  </span>
                                  <h4 className="text-sm font-bold text-slate-200">{unit.name}</h4>
                                </div>
                                <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-1">
                                  <MapPinned className="w-3 h-3 text-slate-400 flex-shrink-0" />
                                  <span>
                                    {unit.address ? `${unit.address}, ${unit.number || 'S/N'}` : ''}
                                    {unit.city ? ` - ${unit.city}/${unit.state}` : ''}
                                    {unit.phone ? ` • Tel: ${unit.phone}` : ''}
                                  </span>
                                </p>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleOpenDeptModal(unit.id)}
                                  className="p-1 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded transition-colors"
                                  title="Adicionar Setor e Áreas a esta Unidade"
                                >
                                  <PlusCircle className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleOpenUnitModal(unit)}
                                  className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
                                  title="Editar Unidade"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteUnit(unit.id)}
                                  className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
                                  title="Excluir Unidade"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Departments List in Unit */}
                            <div className="pt-2 border-t border-slate-800 space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] text-slate-400">
                                <span>Setores Cadastrados ({unitDepts.length}):</span>
                                <button
                                  onClick={() => handleOpenDeptModal(unit.id)}
                                  className="text-amber-400 hover:underline"
                                >
                                  + Add Setor
                                </button>
                              </div>

                              {unitDepts.length === 0 ? (
                                <span className="text-[11px] text-slate-400 italic block">
                                  Nenhum setor cadastrado nesta unidade.
                                </span>
                              ) : (
                                <div className="space-y-1">
                                  {unitDepts.map(dept => {
                                    const deptAreas = areas.filter(a => a.departmentId === dept.id);

                                    return (
                                      <div
                                        key={dept.id}
                                        className="text-xs bg-slate-950/60 p-2 rounded border border-slate-850 flex flex-col gap-1"
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center gap-1.5 font-medium text-slate-300">
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                                            <span>{dept.name}</span>
                                            {dept.code && (
                                              <span className="text-[10px] text-slate-400 font-mono">({dept.code})</span>
                                            )}
                                          </div>
                                          <button
                                            onClick={() => deleteDepartment(dept.id)}
                                            className="text-slate-400 hover:text-rose-400 p-0.5"
                                            title="Excluir Setor"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>

                                        {/* Areas Tags */}
                                        {deptAreas.length > 0 && (
                                          <div className="flex flex-wrap gap-1 pt-0.5 pl-3">
                                            {deptAreas.map(ar => (
                                              <span
                                                key={ar.id}
                                                className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700/60"
                                              >
                                                {ar.name}
                                              </span>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: Cadastrar / Editar Empresa */}
      <Modal
        isOpen={isCompanyModalOpen}
        onClose={() => setIsCompanyModalOpen(false)}
        title={editingCompany ? 'Editar Dados da Empresa / Cliente' : 'Cadastrar Nova Empresa / Cliente'}
        subtitle="Preencha os dados completos para emissão de Ordens de Serviço"
        icon={<Building className="w-5 h-5 text-amber-400" />}
        maxWidth="3xl"
      >
        <form onSubmit={handleSaveCompany} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Tipo */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Tipo de Empresa *
              </label>
              <select
                value={compType}
                onChange={e => setCompType(e.target.value as CompanyType)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              >
                <option value="Cliente">Cliente Contratante</option>
                <option value="Própria">Empresa Própria (T&A)</option>
              </select>
            </div>

            {/* CNPJ */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                CNPJ *
              </label>
              <input
                type="text"
                required
                placeholder="00.000.000/0000-00"
                value={compCnpj}
                onChange={e => setCompCnpj(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 font-mono focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Status *
              </label>
              <select
                value={compStatus}
                onChange={e => setCompStatus(e.target.value as 'Ativo' | 'Inativo')}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              >
                <option value="Ativo">Ativo</option>
                <option value="Inativo">Inativo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Razão Social */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Razão Social / Nome da Empresa *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: T&A Industrial Service Ltda."
                value={compName}
                onChange={e => setCompName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500 font-medium"
              />
            </div>

            {/* Nome Fantasia */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Nome Fantasia
              </label>
              <input
                type="text"
                placeholder="Ex: T&A Industrial"
                value={compTradeName}
                onChange={e => setCompTradeName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Endereço Completo */}
          <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800 space-y-3">
            <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider block">
              Endereço & Localização
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Logradouro / Endereço *</label>
                <input
                  type="text"
                  required
                  placeholder="Rua, Avenida, Rodovia..."
                  value={compAddress}
                  onChange={e => setCompAddress(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Número *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 1250 ou S/N"
                  value={compNumber}
                  onChange={e => setCompNumber(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Bairro</label>
                <input
                  type="text"
                  placeholder="Distrito Industrial"
                  value={compNeighborhood}
                  onChange={e => setCompNeighborhood(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Cidade *</label>
                <input
                  type="text"
                  required
                  placeholder="Joinville"
                  value={compCity}
                  onChange={e => setCompCity(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Estado (UF) *</label>
                <input
                  type="text"
                  required
                  maxLength={2}
                  placeholder="SC"
                  value={compState}
                  onChange={e => setCompState(e.target.value.toUpperCase())}
                  className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 uppercase focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">CEP *</label>
                <input
                  type="text"
                  required
                  placeholder="89200-000"
                  value={compZipCode}
                  onChange={e => setCompZipCode(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Contato & Telefones */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Telefone / WhatsApp *
              </label>
              <input
                type="text"
                required
                placeholder="(47) 3451-0000"
                value={compPhone}
                onChange={e => setCompPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                E-mail de Contato
              </label>
              <input
                type="email"
                placeholder="contato@empresa.com"
                value={compEmail}
                onChange={e => setCompEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Nome do Responsável
              </label>
              <input
                type="text"
                placeholder="Eng. Fernando"
                value={compContactName}
                onChange={e => setCompContactName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsCompanyModalOpen(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-sm font-semibold transition-colors shadow-sm"
            >
              {editingCompany ? 'Salvar Alterações' : 'Cadastrar Empresa'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Cadastrar / Editar Unidade Operacional */}
      <Modal
        isOpen={isUnitModalOpen}
        onClose={() => setIsUnitModalOpen(false)}
        title={editingUnit ? 'Editar Unidade Operacional' : 'Nova Unidade Operacional'}
        subtitle="Vincule uma planta industrial, filial ou fábrica à empresa"
        icon={<Factory className="w-5 h-5 text-emerald-400" />}
        maxWidth="2xl"
      >
        <form onSubmit={handleSaveUnit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Empresa Matriz *
              </label>
              <select
                required
                value={unitCompanyId}
                onChange={e => setUnitCompanyId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500 font-medium"
              >
                {companies.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.type === 'Própria' ? '(Própria)' : '(Cliente)'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Código da Unidade *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: PLT-01, FIL-02"
                value={unitCode}
                onChange={e => setUnitCode(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-emerald-400 font-mono font-bold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              Nome da Unidade *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Planta Principal - Joinville, Fábrica de Motores"
              value={unitName}
              onChange={e => setUnitName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500 font-semibold"
            />
          </div>

          {/* Botão Copiar Endereço */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Localização da Unidade
            </span>
            <button
              type="button"
              onClick={handleCopyCompanyAddressToUnit}
              className="text-xs text-amber-400 hover:text-amber-300 font-medium underline"
            >
              Copiar endereço da empresa matriz
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">Endereço da Unidade</label>
              <input
                type="text"
                placeholder="Rua das Indústrias"
                value={unitAddress}
                onChange={e => setUnitAddress(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Número</label>
              <input
                type="text"
                placeholder="1250"
                value={unitNumber}
                onChange={e => setUnitNumber(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Cidade *</label>
              <input
                type="text"
                required
                placeholder="Joinville"
                value={unitCity}
                onChange={e => setUnitCity(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Estado *</label>
              <input
                type="text"
                required
                maxLength={2}
                placeholder="SC"
                value={unitState}
                onChange={e => setUnitState(e.target.value.toUpperCase())}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 uppercase focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Telefone da Unidade</label>
              <input
                type="text"
                placeholder="(47) 3451-8000"
                value={unitPhone}
                onChange={e => setUnitPhone(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsUnitModalOpen(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-sm font-semibold transition-colors shadow-sm"
            >
              {editingUnit ? 'Salvar Alterações' : 'Cadastrar Unidade'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Adicionar Setor & Áreas à Unidade */}
      <Modal
        isOpen={isDeptModalOpen}
        onClose={() => setIsDeptModalOpen(false)}
        title="Cadastrar Novo Setor & Áreas Industriais"
        subtitle="Defina o setor (departamento) e as áreas físicas da unidade"
        icon={<Layers className="w-5 h-5 text-amber-400" />}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveDeptWithAreas} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Nome do Setor *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Usinagem Pesada, Manutenção Geral, Caldeiraria"
                value={newDeptName}
                onChange={e => setNewDeptName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500 font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Código
              </label>
              <input
                type="text"
                placeholder="SET-01"
                value={newDeptCode}
                onChange={e => setNewDeptCode(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-amber-400 font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              Gestor / Responsável pelo Setor
            </label>
            <input
              type="text"
              placeholder="Ex: Carlos Silveira"
              value={newDeptManager}
              onChange={e => setNewDeptManager(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Adicionar Áreas / Linhas */}
          <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 space-y-2">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Áreas / Linhas Operacionais do Setor
            </label>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ex: Linha CNC 01, Pátio de Carga, Sala de Compressores"
                value={areaInput}
                onChange={e => setAreaInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddAreaTag();
                  }
                }}
                className="flex-1 px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={handleAddAreaTag}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg transition-colors border border-slate-700"
              >
                + Adicionar Área
              </button>
            </div>

            {newDeptAreas.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {newDeptAreas.map(tag => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-2 py-1 bg-slate-800 text-slate-200 text-xs rounded border border-slate-700"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAreaTag(tag)}
                      className="text-slate-400 hover:text-rose-400"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setIsDeptModalOpen(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-sm font-semibold transition-colors shadow-sm"
            >
              Salvar Setor & Áreas
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Interativo de Exclusão e Resolução de Conflitos */}
      {deleteTarget && (
        <Modal
          isOpen={true}
          onClose={() => setDeleteTarget(null)}
          title={
            deleteTarget.linkedOrders.length > 0 ||
            (deleteTarget.linkedEquipment?.length || 0) > 0 ||
            (deleteTarget.linkedUnits?.length || 0) > 0
              ? `Vínculos Detectados: ${deleteTarget.type === 'unit' ? 'Unidade' : 'Empresa'} "${deleteTarget.name}"`
              : `Excluir ${deleteTarget.type === 'unit' ? 'Unidade' : 'Empresa'}`
          }
        >
          <div className="space-y-4">
            {deleteTarget.linkedOrders.length > 0 ||
            (deleteTarget.linkedEquipment?.length || 0) > 0 ||
            (deleteTarget.linkedUnits?.length || 0) > 0 ? (
              <>
                <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-200/90 leading-relaxed space-y-1">
                    <p className="font-semibold text-amber-300 text-sm">
                      Esta {deleteTarget.type === 'unit' ? 'unidade' : 'empresa'} possui histórico ativo no sistema
                    </p>
                    <p>
                      Por segurança, o sistema bloqueia exclusões diretas para evitar orfandade de dados e quebra de relatórios históricos.
                    </p>
                  </div>
                </div>

                {/* Badges de vínculos */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex items-center justify-between">
                    <span className="text-slate-400">Ordens de Serviço:</span>
                    <span className="font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full">
                      {deleteTarget.linkedOrders.length} OS
                    </span>
                  </div>
                  {deleteTarget.type === 'unit' ? (
                    <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex items-center justify-between">
                      <span className="text-slate-400">Equipamentos:</span>
                      <span className="font-bold text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded-full">
                        {deleteTarget.linkedEquipment?.length || 0}
                      </span>
                    </div>
                  ) : (
                    <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex items-center justify-between">
                      <span className="text-slate-400">Unidades:</span>
                      <span className="font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">
                        {deleteTarget.linkedUnits?.length || 0}
                      </span>
                    </div>
                  )}
                </div>

                {/* Pré-visualização das Ordens Vinculadas */}
                {deleteTarget.linkedOrders.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-slate-400 block">
                      Ordens de Serviço que utilizam este cadastro:
                    </span>
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 border border-slate-800 rounded-xl p-2 bg-slate-950/60">
                      {deleteTarget.linkedOrders.slice(0, 5).map(order => (
                        <div
                          key={order.id}
                          className="flex items-center justify-between p-2 rounded-lg bg-slate-900 border border-slate-800/80 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-semibold text-slate-200">OS #{order.orderNumber}</span>
                            <span className="text-slate-400 ml-2 truncate inline-block max-w-[200px] align-bottom">
                              {order.title || order.description}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              order.status === 'Concluída'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                                : order.status === 'Em execução'
                                ? 'bg-blue-500/15 text-blue-400 border border-blue-500/20'
                                : 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                      ))}
                      {deleteTarget.linkedOrders.length > 5 && (
                        <p className="text-[11px] text-center text-slate-500 pt-1">
                          + {deleteTarget.linkedOrders.length - 5} outras ordens vinculadas
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-xs text-slate-300 leading-relaxed">
                  <p className="font-medium text-slate-200 mb-1">💡 Desvincular e Excluir com Segurança:</p>
                  <p>
                    A unidade será removida da lista ativa de cadastros. As ordens e equipamentos permanecerão com o registro histórico marcado como <span className="text-amber-400 font-mono">"{deleteTarget.name} (Desativada)"</span>, garantindo rastreabilidade total.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmDelete(true)}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Link2Off className="w-3.5 h-3.5" />
                    Desvincular e Excluir com Segurança
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Tem certeza de que deseja excluir {deleteTarget.type === 'unit' ? 'a unidade' : 'a empresa'}{' '}
                  <strong className="text-white">"{deleteTarget.name}"</strong>?
                </p>
                <p className="text-xs text-slate-400">
                  Esta {deleteTarget.type === 'unit' ? 'unidade não possui ordens de serviço vinculadas' : 'empresa não possui vínculos'}. A exclusão será imediata e definitiva.
                </p>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmDelete(false)}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Confirmar Exclusão
                  </button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}

      {/* Toast Flutuante de Feedback */}
      {toastMessage && (
        <div
          id="companies-floating-toast"
          className="fixed bottom-5 right-5 z-50 max-w-md w-[calc(100%-2.5rem)] bg-slate-900/95 border border-slate-700 shadow-2xl rounded-2xl p-4 flex items-start gap-3 backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-5"
        >
          {toastMessage.type === 'success' ? (
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          ) : toastMessage.type === 'error' ? (
            <div className="w-8 h-8 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <XCircle className="w-5 h-5" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Info className="w-5 h-5" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-slate-100 text-sm">{toastMessage.title}</h4>
            <p className="text-slate-300 text-xs mt-1 leading-relaxed">{toastMessage.message}</p>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors flex-shrink-0"
            title="Fechar notificação"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
