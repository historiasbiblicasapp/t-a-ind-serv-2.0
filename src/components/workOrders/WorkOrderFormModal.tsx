import React, { useState, useEffect } from 'react';
import { WorkOrder, WorkOrderStatus, WorkOrderType, WorkOrderPriority } from '../../types';
import { Modal } from '../common/Modal';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { generateUUID } from '../../lib/utils';
import { ClipboardList, Plus, Building, Factory, MapPin, Phone } from 'lucide-react';

interface WorkOrderFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: WorkOrder | null;
  initialCompanySelection?: { company?: string; unit?: string } | null;
}

export const WorkOrderFormModal: React.FC<WorkOrderFormModalProps> = ({
  isOpen,
  onClose,
  initialData,
  initialCompanySelection,
}) => {
  const {
    equipment,
    employees,
    companies,
    units,
    departments,
    areas,
    saveWorkOrder,
    workOrders,
    saveCompany,
    saveUnit
  } = useData();
  const { currentUser } = useAuth();

  const isEditing = Boolean(initialData);

  const [orderNumber, setOrderNumber] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  // Organizational & Address Fields (Requested by user: Empresa, CNPJ, Endereço, Cidade, Estado, CEP, Nº, Telefone, Unidade, Setor, Área)
  const [company, setCompany] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [companyType, setCompanyType] = useState<'Própria' | 'Cliente'>('Cliente');
  const [companyCnpj, setCompanyCnpj] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyNumber, setCompanyNumber] = useState('');
  const [companyNeighborhood, setCompanyNeighborhood] = useState('');
  const [companyCity, setCompanyCity] = useState('');
  const [companyState, setCompanyState] = useState('SC');
  const [companyZipCode, setCompanyZipCode] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');

  const [unit, setUnit] = useState('');
  const [unitId, setUnitId] = useState('');
  const [department, setDepartment] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [area, setArea] = useState('');
  const [areaId, setAreaId] = useState('');

  // Inline Quick Add Modals
  const [showQuickAddCompany, setShowQuickAddCompany] = useState(false);
  const [quickCompName, setQuickCompName] = useState('');
  const [quickCompCnpj, setQuickCompCnpj] = useState('');
  const [quickCompCity, setQuickCompCity] = useState('');
  const [quickCompState, setQuickCompState] = useState('SC');
  const [quickCompPhone, setQuickCompPhone] = useState('');
  const [quickCompAddress, setQuickCompAddress] = useState('');
  const [quickCompNumber, setQuickCompNumber] = useState('');
  const [quickCompZip, setQuickCompZip] = useState('');

  const [showQuickAddUnit, setShowQuickAddUnit] = useState(false);
  const [quickUnitName, setQuickUnitName] = useState('');
  const [quickUnitCode, setQuickUnitCode] = useState('');

  const [equipmentId, setEquipmentId] = useState('');
  const [type, setType] = useState<WorkOrderType>('Corretiva');
  const [priority, setPriority] = useState<WorkOrderPriority>('Normal');
  const [description, setDescription] = useState('');
  const [responsibleId, setResponsibleId] = useState('');
  const [status, setStatus] = useState<WorkOrderStatus>('Aberta');
  const [deadlineDate, setDeadlineDate] = useState('');
  const [deadlineTime, setDeadlineTime] = useState('17:00');
  const [observations, setObservations] = useState('');

  // Populate helper from Company object
  const applyCompanyData = (compObj?: typeof companies[0]) => {
    if (!compObj) return;
    setCompany(compObj.name);
    setCompanyId(compObj.id);
    setCompanyType(compObj.type || 'Cliente');
    setCompanyCnpj(compObj.cnpj || '');
    setCompanyAddress(compObj.address || '');
    setCompanyNumber(compObj.number || '');
    setCompanyNeighborhood(compObj.neighborhood || '');
    setCompanyCity(compObj.city || '');
    setCompanyState(compObj.state || 'SC');
    setCompanyZipCode(compObj.zipCode || '');
    setCompanyPhone(compObj.phone || '');

    // Check available units for this company
    const availableUnits = units.filter(u => u.companyId === compObj.id);
    if (availableUnits.length > 0) {
      applyUnitData(availableUnits[0]);
    } else {
      setUnit('Unidade Principal');
      setUnitId('');
    }
  };

  // Populate helper from Unit object
  const applyUnitData = (unitObj?: typeof units[0]) => {
    if (!unitObj) return;
    setUnit(unitObj.name);
    setUnitId(unitObj.id);
    if (unitObj.city) setCompanyCity(unitObj.city);
    if (unitObj.state) setCompanyState(unitObj.state);
    if (unitObj.address) setCompanyAddress(unitObj.address);
    if (unitObj.number) setCompanyNumber(unitObj.number);
    if (unitObj.zipCode) setCompanyZipCode(unitObj.zipCode);
    if (unitObj.phone) setCompanyPhone(unitObj.phone);

    // Filter departments for this unit
    const unitDepts = departments.filter(d => d.unitId === unitObj.id);
    if (unitDepts.length > 0) {
      applyDepartmentData(unitDepts[0]);
    } else {
      setDepartment(departments[0]?.name || 'Manutenção Geral');
      setDepartmentId(departments[0]?.id || '');
      setArea(areas[0]?.name || 'Área Geral 01');
      setAreaId(areas[0]?.id || '');
    }
  };

  const applyDepartmentData = (deptObj?: typeof departments[0]) => {
    if (!deptObj) return;
    setDepartment(deptObj.name);
    setDepartmentId(deptObj.id);

    const deptAreas = areas.filter(a => a.departmentId === deptObj.id);
    if (deptAreas.length > 0) {
      setArea(deptAreas[0].name);
      setAreaId(deptAreas[0].id);
    } else {
      setArea('Linha 01');
      setAreaId('');
    }
  };

  useEffect(() => {
    if (initialData) {
      setOrderNumber(initialData.orderNumber);
      setRequesterName(initialData.requesterName);
      setDate(initialData.date);
      setTime(initialData.time);

      setCompany(initialData.company);
      setCompanyId(initialData.companyId || '');
      setCompanyType(initialData.companyType || 'Cliente');
      setCompanyCnpj(initialData.companyCnpj || '');
      setCompanyAddress(initialData.companyAddress || '');
      setCompanyNumber(initialData.companyNumber || '');
      setCompanyNeighborhood(initialData.companyNeighborhood || '');
      setCompanyCity(initialData.companyCity || '');
      setCompanyState(initialData.companyState || 'SC');
      setCompanyZipCode(initialData.companyZipCode || '');
      setCompanyPhone(initialData.companyPhone || '');

      setUnit(initialData.unit);
      setUnitId(initialData.unitId || '');
      setDepartment(initialData.department);
      setDepartmentId(initialData.departmentId || '');
      setArea(initialData.area);
      setAreaId(initialData.areaId || '');

      // If address fields were missing from an old order, lookup in company
      if (!initialData.companyCnpj) {
        const matchedComp = companies.find(c => c.name.toLowerCase() === initialData.company.toLowerCase());
        if (matchedComp) {
          setCompanyCnpj(matchedComp.cnpj || '');
          setCompanyAddress(matchedComp.address || '');
          setCompanyNumber(matchedComp.number || '');
          setCompanyCity(matchedComp.city || '');
          setCompanyState(matchedComp.state || 'SC');
          setCompanyZipCode(matchedComp.zipCode || '');
          setCompanyPhone(matchedComp.phone || '');
        }
      }

      setEquipmentId(initialData.equipmentId);
      setType(initialData.type);
      setPriority(initialData.priority);
      setDescription(initialData.description);
      setResponsibleId(initialData.responsibleId || '');
      setStatus(initialData.status);
      setDeadlineDate(initialData.deadlineDate);
      setDeadlineTime(initialData.deadlineTime || '17:00');
      setObservations(initialData.observations || '');
    } else {
      const now = new Date();
      const currentYear = now.getFullYear();
      const nextNum = String(workOrders.length + 95).padStart(4, '0');
      
      setOrderNumber(`OS-${currentYear}-${nextNum}`);
      setRequesterName(currentUser?.name || '');
      setDate(now.toISOString().split('T')[0]);
      setTime(now.toTimeString().substring(0, 5));

      // Check if preselected company/unit was passed
      const targetComp = initialCompanySelection?.company
        ? companies.find(c => c.name === initialCompanySelection.company)
        : companies[0];

      if (targetComp) {
        applyCompanyData(targetComp);
        if (initialCompanySelection?.unit) {
          const targetUnit = units.find(u => u.name === initialCompanySelection.unit && u.companyId === targetComp.id);
          if (targetUnit) applyUnitData(targetUnit);
        }
      } else {
        setCompany('T&A Industrial Service Ltda.');
        setUnit('Planta Principal - Joinville');
        setDepartment('Usinagem Pesada');
        setArea('Linha CNC 01');
      }

      setEquipmentId(equipment[0]?.id || '');
      setType('Corretiva');
      setPriority('Normal');
      setDescription('');
      setResponsibleId(employees[0]?.id || '');
      setStatus('Aberta');
      
      // Default deadline = tomorrow
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      setDeadlineDate(tomorrow.toISOString().split('T')[0]);
      setDeadlineTime('17:00');
      setObservations('');
    }
  }, [initialData, isOpen, currentUser, equipment, employees, companies, units, departments, areas, workOrders.length, initialCompanySelection]);

  const handleEquipmentChange = (eqId: string) => {
    setEquipmentId(eqId);
    const selected = equipment.find(e => e.id === eqId);
    if (selected) {
      if (selected.company) {
        const matchedComp = companies.find(c => c.name === selected.company);
        if (matchedComp) {
          applyCompanyData(matchedComp);
        } else {
          setCompany(selected.company);
        }
      }
      if (selected.unit) setUnit(selected.unit);
      if (selected.department) setDepartment(selected.department);
      if (selected.area) setArea(selected.area);
    }
  };

  const handleCompanySelect = (selectedName: string) => {
    const compObj = companies.find(c => c.name === selectedName);
    if (compObj) {
      applyCompanyData(compObj);
    } else {
      setCompany(selectedName);
    }
  };

  const handleUnitSelect = (selectedUnitName: string) => {
    const unitObj = units.find(u => u.name === selectedUnitName);
    if (unitObj) {
      applyUnitData(unitObj);
    } else {
      setUnit(selectedUnitName);
    }
  };

  const handleDepartmentSelect = (selectedDeptName: string) => {
    const deptObj = departments.find(d => d.name === selectedDeptName);
    if (deptObj) {
      applyDepartmentData(deptObj);
    } else {
      setDepartment(selectedDeptName);
    }
  };

  // Quick Add Company Submit
  const handleQuickAddCompanySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCompName.trim() || !quickCompCnpj.trim()) return;

    const newComp = {
      id: generateUUID(),
      name: quickCompName.trim(),
      cnpj: quickCompCnpj.trim(),
      type: 'Cliente' as const,
      address: quickCompAddress.trim(),
      number: quickCompNumber.trim() || 'S/N',
      city: quickCompCity.trim() || 'Joinville',
      state: quickCompState.trim().toUpperCase() || 'SC',
      zipCode: quickCompZip.trim(),
      phone: quickCompPhone.trim(),
      status: 'Ativo' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    saveCompany(newComp);
    applyCompanyData(newComp);
    setShowQuickAddCompany(false);
  };

  // Quick Add Unit Submit
  const handleQuickAddUnitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickUnitName.trim() || !company) return;

    const currentCompObj = companies.find(c => c.name === company);
    const newUnit = {
      id: generateUUID(),
      companyId: currentCompObj?.id || generateUUID(),
      companyName: company,
      name: quickUnitName.trim(),
      code: quickUnitCode.trim() || `PLT-0${units.length + 1}`,
      address: companyAddress,
      number: companyNumber,
      city: companyCity,
      state: companyState,
      zipCode: companyZipCode,
      phone: companyPhone,
      status: 'Ativo' as const
    };

    saveUnit(newUnit);
    applyUnitData(newUnit);
    setShowQuickAddUnit(false);
  };

  // Filter units for the currently selected company
  const filteredUnitsForCurrentCompany = units.filter(u => {
    const currentComp = companies.find(c => c.name === company);
    if (!currentComp) return true;
    return u.companyId === currentComp.id;
  });

  // Filter departments for the currently selected unit
  const filteredDepartmentsForCurrentUnit = departments.filter(d => {
    const currentUnitObj = units.find(u => u.name === unit);
    if (!currentUnitObj) return true;
    return d.unitId === currentUnitObj.id;
  });

  // Filter areas for current department
  const filteredAreasForCurrentDept = areas.filter(a => {
    const currentDeptObj = departments.find(d => d.name === department);
    if (!currentDeptObj) return true;
    return a.departmentId === currentDeptObj.id;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedEq = equipment.find(e => e.id === equipmentId) || equipment[0];
    const selectedResp = employees.find(e => e.id === responsibleId);

    const baseOrder: WorkOrder = initialData ? {
      ...initialData,
      updatedAt: new Date().toISOString()
    } : {
      id: generateUUID(),
      orderNumber,
      requesterName,
      requesterId: currentUser?.id,
      date,
      time,
      company: company || 'T&A Industrial Service Ltda.',
      companyId,
      companyType,
      companyCnpj,
      companyAddress,
      companyNumber,
      companyNeighborhood,
      companyCity,
      companyState,
      companyZipCode,
      companyPhone,
      unit,
      unitId,
      department,
      departmentId,
      area,
      areaId,
      equipmentId: selectedEq?.id || '',
      equipmentCode: selectedEq?.code || 'EQ-00',
      equipmentName: selectedEq?.name || 'Equipamento',
      type,
      priority,
      description,
      responsibleId: selectedResp?.id,
      responsibleName: selectedResp?.name || 'Não atribuído',
      status,
      deadlineDate,
      deadlineTime,
      observations,
      scope: [
        {
          id: generateUUID(),
          itemNumber: '001',
          description: description || 'Diagnóstico e reparo técnico',
          peopleCount: 1,
          startDate: `${date} ${time}`,
          endDate: `${deadlineDate} ${deadlineTime}`,
          responsibleId: selectedResp?.id,
          responsibleName: selectedResp?.name
        }
      ],
      labor: [],
      resources: [],
      values: {
        laborCost: 0,
        partsCost: 0,
        materialsCost: 0,
        servicesCost: 0,
        resourcesCost: 0,
        additionalCosts: 0,
        travelDistanceKm: 0,
        travelRatePerKm: 2.50,
        travelCost: 0,
        taxPercent: 0,
        taxAmount: 0,
        subtotalCost: 0,
        totalCost: 0
      },
      milestones: [
        { id: generateUUID(), title: 'Diagnóstico e Liberação de Escopo', targetDate: deadlineDate, status: 'Pendente', responsibleName: selectedResp?.name }
      ],
      executions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const updatedOrder: WorkOrder = {
      ...baseOrder,
      orderNumber,
      requesterName,
      date,
      time,
      company: company || 'T&A Industrial Service Ltda.',
      companyId,
      companyType,
      companyCnpj,
      companyAddress,
      companyNumber,
      companyNeighborhood,
      companyCity,
      companyState,
      companyZipCode,
      companyPhone,
      unit,
      unitId,
      department,
      departmentId,
      area,
      areaId,
      equipmentId: selectedEq?.id || '',
      equipmentCode: selectedEq?.code || 'EQ-00',
      equipmentName: selectedEq?.name || 'Equipamento',
      type,
      priority,
      description,
      responsibleId: selectedResp?.id,
      responsibleName: selectedResp?.name || 'Não atribuído',
      status,
      deadlineDate,
      deadlineTime,
      observations
    };

    saveWorkOrder(updatedOrder);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Editar Ordem de Serviço: ${orderNumber}` : 'Nova Ordem de Serviço'}
      subtitle="Preencha os dados cadastrais da Ordem de Serviço Industrial"
      icon={<ClipboardList className="w-5 h-5 text-amber-400" />}
      maxWidth="4xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Top Identification Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-950/40 p-4 rounded-xl border border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              Número da OS *
            </label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-amber-400 font-mono font-bold focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              Solicitante *
            </label>
            <input
              type="text"
              required
              value={requesterName}
              onChange={(e) => setRequesterName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Data Abertura *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Hora *
              </label>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Section: Empresa, Cliente & Endereço Completo */}
        <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                Dados da Empresa / Cliente & Localização
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              Preenchimento automático ao selecionar a empresa
            </span>
          </div>

          {/* Row 1: Empresa, CNPJ, Telefone */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Empresa / Cliente *
                </label>
                <button
                  type="button"
                  onClick={() => setShowQuickAddCompany(true)}
                  className="text-[11px] text-amber-400 hover:text-amber-300 font-medium inline-flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" />
                  Nova
                </button>
              </div>
              <select
                value={company}
                onChange={(e) => handleCompanySelect(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500 font-medium"
              >
                {companies.map(c => (
                  <option key={c.id} value={c.name}>
                    {c.name} {c.type === 'Própria' ? '(Própria)' : '(Cliente)'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                CNPJ
              </label>
              <input
                type="text"
                placeholder="00.000.000/0000-00"
                value={companyCnpj}
                onChange={(e) => setCompanyCnpj(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-200 font-mono focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Telefone de Contato
              </label>
              <input
                type="text"
                placeholder="(47) 3451-0000"
                value={companyPhone}
                onChange={(e) => setCompanyPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Row 2: Endereço, Nº, Bairro, CEP */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">Endereço (Logradouro)</label>
              <input
                type="text"
                placeholder="Rua das Indústrias"
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Nº</label>
              <input
                type="text"
                placeholder="1250 ou S/N"
                value={companyNumber}
                onChange={(e) => setCompanyNumber(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">CEP</label>
              <input
                type="text"
                placeholder="89219-500"
                value={companyZipCode}
                onChange={(e) => setCompanyZipCode(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Row 3: Cidade, Estado, Unidade */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Cidade</label>
              <input
                type="text"
                placeholder="Joinville"
                value={companyCity}
                onChange={(e) => setCompanyCity(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Estado (UF)</label>
              <input
                type="text"
                maxLength={2}
                placeholder="SC"
                value={companyState}
                onChange={(e) => setCompanyState(e.target.value.toUpperCase())}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-200 uppercase focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-300">
                  Unidade Operacional *
                </label>
                <button
                  type="button"
                  onClick={() => setShowQuickAddUnit(true)}
                  className="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium inline-flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" />
                  Nova Unidade
                </button>
              </div>
              <select
                value={unit}
                onChange={(e) => handleUnitSelect(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500 font-medium"
              >
                {(filteredUnitsForCurrentCompany.length > 0 ? filteredUnitsForCurrentCompany : units).map(u => (
                  <option key={u.id} value={u.name}>
                    {u.name} {u.code ? `(${u.code})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 4: Setor, Área */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Setor (Departamento) *
              </label>
              <select
                value={department}
                onChange={(e) => handleDepartmentSelect(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              >
                {(filteredDepartmentsForCurrentUnit.length > 0 ? filteredDepartmentsForCurrentUnit : departments).map(d => (
                  <option key={d.id} value={d.name}>
                    {d.name} {d.code ? `(${d.code})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Área / Linha *
              </label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              >
                {(filteredAreasForCurrentDept.length > 0 ? filteredAreasForCurrentDept : areas).map(a => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Quick Add Company Inline Modal */}
        {showQuickAddCompany && (
          <div className="p-4 bg-slate-900 border border-amber-500/40 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 uppercase">
                Cadastrar Nova Empresa Rapidamente
              </span>
              <button
                type="button"
                onClick={() => setShowQuickAddCompany(false)}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Fechar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Nome da Empresa *"
                value={quickCompName}
                onChange={e => setQuickCompName(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded text-slate-100"
              />
              <input
                type="text"
                placeholder="CNPJ *"
                value={quickCompCnpj}
                onChange={e => setQuickCompCnpj(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded text-slate-100 font-mono"
              />
              <input
                type="text"
                placeholder="Telefone"
                value={quickCompPhone}
                onChange={e => setQuickCompPhone(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                placeholder="Endereço"
                value={quickCompAddress}
                onChange={e => setQuickCompAddress(e.target.value)}
                className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded text-slate-100"
              />
              <input
                type="text"
                placeholder="Nº"
                value={quickCompNumber}
                onChange={e => setQuickCompNumber(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded text-slate-100"
              />
              <input
                type="text"
                placeholder="Cidade / UF"
                value={quickCompCity}
                onChange={e => setQuickCompCity(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded text-slate-100"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowQuickAddCompany(false)}
                className="px-3 py-1 text-xs text-slate-400 hover:bg-slate-800 rounded"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleQuickAddCompanySubmit}
                className="px-3 py-1 bg-amber-500 text-slate-950 text-xs font-bold rounded hover:bg-amber-400"
              >
                Salvar e Selecionar
              </button>
            </div>
          </div>
        )}

        {/* Quick Add Unit Inline Modal */}
        {showQuickAddUnit && (
          <div className="p-4 bg-slate-900 border border-emerald-500/40 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400 uppercase">
                Cadastrar Nova Unidade para {company}
              </span>
              <button
                type="button"
                onClick={() => setShowQuickAddUnit(false)}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Fechar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nome da Unidade (ex: Fábrica Curitiba) *"
                value={quickUnitName}
                onChange={e => setQuickUnitName(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded text-slate-100 font-semibold"
              />
              <input
                type="text"
                placeholder="Código (ex: PLT-03)"
                value={quickUnitCode}
                onChange={e => setQuickUnitCode(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded text-emerald-400 font-mono"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowQuickAddUnit(false)}
                className="px-3 py-1 text-xs text-slate-400 hover:bg-slate-800 rounded"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleQuickAddUnitSubmit}
                className="px-3 py-1 bg-emerald-500 text-slate-950 text-xs font-bold rounded hover:bg-emerald-400"
              >
                Salvar e Selecionar Unidade
              </button>
            </div>
          </div>
        )}

        {/* Equipment Selection & Classification */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              Equipamento *
            </label>
            <select
              required
              value={equipmentId}
              onChange={(e) => handleEquipmentChange(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500 font-medium"
            >
              {equipment.map(eq => (
                <option key={eq.id} value={eq.id}>
                  {eq.code} - {eq.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              Tipo de Manutenção *
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as WorkOrderType)}
              className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500 font-semibold"
            >
              <option value="Corretiva">Corretiva</option>
              <option value="Preventiva">Preventiva</option>
              <option value="Preditiva">Preditiva</option>
              <option value="Inspeção">Inspeção</option>
              <option value="Melhoria">Melhoria</option>
              <option value="Emergencial">Emergencial</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              Prioridade *
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as WorkOrderPriority)}
              className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500 font-semibold"
            >
              <option value="Baixa">Baixa</option>
              <option value="Normal">Normal</option>
              <option value="Alta">Alta</option>
              <option value="Crítica">Crítica</option>
            </select>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Descrição do Problema / Serviço Solicitado *
          </label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descreva detalhadamente o sintoma, falha mecânica, elétrica ou escopo do serviço a ser realizado..."
            className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
          />
        </div>

        {/* Responsible, Status & Deadline */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              Responsável Técnico
            </label>
            <select
              value={responsibleId}
              onChange={(e) => setResponsibleId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
            >
              <option value="">Não atribuído</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.positionName || 'Técnico'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              Status da OS *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as WorkOrderStatus)}
              className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500 font-semibold"
            >
              <option value="Aberta">Aberta</option>
              <option value="Aguardando">Aguardando</option>
              <option value="Planejada">Planejada</option>
              <option value="Em execução">Em execução</option>
              <option value="Pausada">Pausada</option>
              <option value="Concluída">Concluída</option>
              <option value="Cancelada">Cancelada</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Prazo Limite *
              </label>
              <input
                type="date"
                required
                value={deadlineDate}
                onChange={(e) => setDeadlineDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Hora Limite
              </label>
              <input
                type="time"
                value={deadlineTime}
                onChange={(e) => setDeadlineTime(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Observations */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
            Observações / Restrições de Parada
          </label>
          <input
            type="text"
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            placeholder="Ex: Parada autorizada pelo gerente. Necessário LOTO e andaime."
            className="w-full px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-slate-100 hover:bg-slate-800 rounded-lg border border-slate-700 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2 text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-all shadow-lg shadow-amber-500/20"
          >
            <Plus className="w-4 h-4" />
            {isEditing ? 'Salvar Alterações' : 'Criar Ordem de Serviço'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
