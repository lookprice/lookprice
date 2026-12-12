import { Vehicle } from '../../../types';
import {
  formatFuelType,
  formatTransmission,
  formatDateTR,
  formatFileDateTR
} from '../../../utils/formatUtils';

export const createInitialVehicleFormData = (isDemoStore = false): Partial<Vehicle> => ({
  plate: '',
  brand: '',
  model: '',
  year: new Date().getFullYear(),
  type: 'company',
  category: 'otomobil',
  chassis_number: '',
  engine_number: '',
  current_mileage: 0,
  status: 'active',
  package_name: '',
  transmission: 'manual',
  fuel_type: 'gasoline',
  color: '',
  body_type: '',
  paint_report: '{}',
  tramer_amount: 0,
  tramer_currency: 'GBP',
  buying_price: 0,
  buying_currency: 'GBP',
  currency: 'GBP',
  expenses: '[]',
  target_profit_margin: 0,
  description: '',
  market_story: '',
  technical_description: '',
  is_trade_in_available: false,
  images: [],
  virtual_tour_url: '',
  ai_tour_enabled: false,
  is_on_enrakipsiz: !isDemoStore,
  is_on_website: true,
  auto_post_instagram: false
});

export const mapVehicleToFormData = (vehicle: Vehicle): Partial<Vehicle> => ({
  ...vehicle,
  plate: vehicle.plate,
  brand: vehicle.brand,
  model: vehicle.model,
  year: vehicle.year,
  type: vehicle.type,
  chassis_number: vehicle.chassis_number || '',
  engine_number: vehicle.engine_number || '',
  current_mileage: vehicle.current_mileage || 0,
  status: vehicle.status || 'active',
  package_name: vehicle.package_name || '',
  transmission: vehicle.transmission || 'manual',
  fuel_type: vehicle.fuel_type || 'gasoline',
  color: vehicle.color || '',
  body_type: vehicle.body_type || '',
  paint_report: typeof vehicle.paint_report === 'string' ? vehicle.paint_report : JSON.stringify(vehicle.paint_report || {}),
  tramer_amount: vehicle.tramer_amount || 0,
  tramer_currency: vehicle.tramer_currency || 'GBP',
  buying_price: vehicle.buying_price || 0,
  buying_currency: vehicle.buying_currency || 'GBP',
  selling_price: vehicle.selling_price || 0,
  currency: vehicle.currency || 'GBP',
  expenses: typeof vehicle.expenses === 'string' ? vehicle.expenses : JSON.stringify(vehicle.expenses || []),
  target_profit_margin: vehicle.target_profit_margin || 0,
  description: vehicle.description || '',
  market_story: vehicle.market_story || '',
  technical_description: vehicle.technical_description || '',
  is_trade_in_available: vehicle.is_trade_in_available || false,
  images: vehicle.images || [],
  virtual_tour_url: vehicle.virtual_tour_url || '',
  ai_tour_enabled: vehicle.ai_tour_enabled || false,
  category: vehicle.category || 'otomobil',
  is_on_enrakipsiz: vehicle.is_on_enrakipsiz !== undefined ? vehicle.is_on_enrakipsiz : true,
  is_on_website: vehicle.is_on_website !== undefined ? vehicle.is_on_website : true,
  auto_post_instagram: vehicle.auto_post_instagram || false
});

export const safeFormatFleetDate = (
  dateString: string | Date | null | undefined,
  formatStr = 'dd/MM/yy',
  _options?: any
) => {
  if (!dateString) return '-';
  const includeTime = formatStr.includes('HH:mm');
  return formatDateTR(dateString, includeTime);
};

export const generateVehicleTitle = (v: any) => {
  if (!v) return '';
  const year = v.year ? `${v.year} Model` : '';
  const trans = formatTransmission(v.transmission);
  const fuel = formatFuelType(v.fuel_type);
  const brand = v.brand || '';
  const model = v.model || '';
  return `${year} ${trans} ${fuel} ${brand} ${model}`.trim();
};

export const getFleetStatusColor = (status: string) => {
  switch (status) {
    case 'active': return 'bg-green-100 text-green-700';
    case 'in_service': return 'bg-blue-100 text-blue-700';
    case 'broken': return 'bg-red-100 text-red-700';
    case 'sold': return 'bg-gray-100 text-gray-700';
    case 'for_sale': return 'bg-purple-100 text-purple-700';
    default: return 'bg-gray-100 text-gray-700';
  }
};

export const getFleetStatusText = (status: string, t: any, lang: string) => {
  switch (status) {
    case 'active': return t.active;
    case 'in_service': return t.inService;
    case 'broken': return t.broken;
    case 'sold': return t.sold;
    case 'for_sale': return lang === 'tr' ? 'Satışta' : 'For Sale';
    default: return status;
  }
};

export const exportVehiclesToExcel = async (
  vehicles: Vehicle[],
  t: any,
  getStatusText: (status: string) => string,
  getCurrentDriverName: (vehicleId: number) => string
) => {
  const XLSX = await import('xlsx');
  const data = (vehicles || []).map(v => ({
    [t.plate]: v.plate,
    [t.brand]: v.brand,
    [t.model]: v.model,
    [t.year]: v.year,
    [t.vehicleType]: v.type === 'company' ? t.company : t.personal,
    [t.currentMileage]: v.current_mileage,
    [t.status]: getStatusText(v.status),
    [t.driver]: getCurrentDriverName(v.id),
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, t.fleet);
  XLSX.writeFile(wb, `${t.fleetReport}_${formatFileDateTR()}.xlsx`);
};

export const exportVehiclesToPDF = async (
  vehicles: Vehicle[],
  t: any,
  getStatusText: (status: string) => string,
  getCurrentDriverName: (vehicleId: number) => string
) => {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const doc = new jsPDF();
  doc.text(`${t.fleet} (${formatDateTR(new Date())})`, 14, 15);
  autoTable(doc, {
    startY: 20,
    head: [[t.plate, t.brand, t.model, t.year, t.vehicleType, t.currentMileage, t.status, t.driver]],
    body: (vehicles || []).map(v => [
      v.plate, v.brand, v.model, v.year,
      v.type === 'company' ? t.company : t.personal,
      v.current_mileage, getStatusText(v.status), getCurrentDriverName(v.id)
    ]),
  });
  doc.save(`${t.fleetReport}_${formatFileDateTR()}.pdf`);
};
