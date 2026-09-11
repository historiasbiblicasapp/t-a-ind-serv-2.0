export type CompanyType = 'Própria' | 'Cliente';

export interface Company {
  id: string;
  name: string; // Razão Social / Nome Oficial
  tradeName?: string; // Nome Fantasia
  cnpj: string;
  type?: CompanyType; // 'Própria' (T&A Industrial Service) ou 'Cliente'
  address?: string; // Endereço / Logradouro
  number?: string; // Nº
  complement?: string; // Complemento
  neighborhood?: string; // Bairro
  city?: string; // Cidade
  state?: string; // Estado (UF)
  zipCode?: string; // CEP
  phone?: string; // Telefone
  email?: string; // E-mail
  contactName?: string; // Contato / Responsável
  status: 'Ativo' | 'Inativo';
  createdAt?: string;
  updatedAt?: string;
}

export interface OperationalUnit {
  id: string;
  companyId: string;
  companyName?: string;
  name: string; // Nome da Unidade (ex: "Planta Principal - Joinville")
  code: string; // Código operacional (ex: "PLT-01")
  address?: string;
  number?: string;
  neighborhood?: string;
  city: string;
  state: string;
  zipCode?: string;
  phone?: string;
  contactName?: string;
  status?: 'Ativo' | 'Inativo';
}

export interface Department {
  id: string;
  unitId: string;
  name: string; // Ex: "Usinagem", "Manutenção Geral", "Caldeiraria", "Elétrica"
  code: string;
  managerName?: string;
}

export interface WorkArea {
  id: string;
  departmentId: string;
  name: string; // Ex: "Linha de Montagem A", "Subestação 02", "Pátio de Carga"
  code: string;
}

export interface Position {
  id: string;
  code: string; // Ex: "CARG-001"
  name: string; // Ex: "Eletricista Industrial", "Mecânico Montador", "Técnico Mecatrônico", "Soldador TIG"
  cbo?: string;
  description?: string;
  baseHourlyRate?: number; // R$/hora
  defaultHourlyRate?: number;
  status?: 'Ativo' | 'Inativo';
  active?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Employee {
  id: string;
  name: string;
  cpf?: string;
  registrationNumber: string; // Matrícula (ex: "MAT-2024-089")
  phone?: string;
  email?: string;
  company?: string;
  unit?: string;
  department?: string; // Setor
  area?: string;
  cargo_id?: string;   // Chave estrangeira para Position
  positionName?: string; // Nome do cargo vinculado
  hourlyRate: number;
  shift?: string;
  status?: 'Ativo' | 'Férias' | 'Afastado' | 'Inativo';
  active?: boolean;
  photoUrl?: string;
  admissionDate?: string;
  createdAt: string;
  updatedAt: string;
}
