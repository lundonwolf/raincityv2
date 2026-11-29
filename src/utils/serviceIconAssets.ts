import iconTireRepair from '../assets/images/icon_tire_repair_1795987655678.jpg';
import iconBrakeAdjustment from '../assets/images/icon_brake_adjustment_1795987656386.jpg';
import iconElectricalDiagnostics from '../assets/images/icon_electrical_diagnostics_1795987657196.jpg';
import iconBatteryHealth from '../assets/images/icon_battery_health_1795987657792.jpg';
import type { CoreServiceIconKey } from './serviceIcons';

export const SERVICE_ICON_SRC: Record<CoreServiceIconKey, string> = {
  'tire-repair': iconTireRepair,
  'brake-adjustment': iconBrakeAdjustment,
  'electrical-diagnostics': iconElectricalDiagnostics,
  'battery-health': iconBatteryHealth,
};
