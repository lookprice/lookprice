export type HorecaStation = "kitchen" | "bar" | "both" | "none";
export type StationKey = "kitchen" | "bar";

export interface StationPrinterConfig {
  enabled: boolean;
  label: string;
  connectionType: "usb" | "lan";
  usbPrinterName: string;
  ip: string;
  port: number;
  paperWidthMm: 80 | 58;
  copies: 1 | 2;
  cutPaper: boolean;
  buzzer: boolean;
}

export interface HorecaPrinterSystemConfig {
  enabled: boolean;
  user_configured?: boolean;
  updated_at?: string;
  auto_print_qr_orders: boolean;
  print_delta_only: boolean;
  print_cancel_slips: boolean;
  bill_printer_station: "bar" | "kitchen" | "browser";
  default_unmapped_station: "auto" | "kitchen" | "bar";
  printers: {
    kitchen: StationPrinterConfig;
    bar: StationPrinterConfig;
  };
  category_stations: Record<string, HorecaStation>;
  product_stations: Record<string, HorecaStation>;
}

export interface HorecaThermalPrintersPanelProps {
  currentStoreId?: number;
  branding: any;
  onBrandingChange: (field: string, value: any) => void;
  onDownloadBridge: () => void;
  lang: string;
}

export const DEFAULT_CONFIG: HorecaPrinterSystemConfig = {
  enabled: true,
  auto_print_qr_orders: true,
  print_delta_only: true,
  print_cancel_slips: true,
  bill_printer_station: "bar",
  default_unmapped_station: "auto",
  printers: {
    kitchen: {
      enabled: true,
      label: "MUTFAK",
      connectionType: "usb",
      usbPrinterName: "MUTFAK",
      ip: "192.168.1.201",
      port: 9100,
      paperWidthMm: 80,
      copies: 1,
      cutPaper: true,
      buzzer: true,
    },
    bar: {
      enabled: true,
      label: "BAR",
      connectionType: "usb",
      usbPrinterName: "BAR",
      ip: "192.168.1.202",
      port: 9100,
      paperWidthMm: 80,
      copies: 1,
      cutPaper: true,
      buzzer: false,
    },
  },
  category_stations: {},
  product_stations: {},
};
