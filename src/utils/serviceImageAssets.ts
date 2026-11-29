import basicInspectionImg from '../assets/images/hero_scooter_cockpit_1795691529007.jpg';
import silverTuneupImg from '../assets/images/service_silver_tuneup_1795988047187.jpg';
import goldCommuterImg from '../assets/images/mobile_workshop_van_1795691531234.jpg';
import comprehensiveOverhaulImg from '../assets/images/service_comprehensive_overhaul_1795988048200.jpg';
import electricalDiagnosisImg from '../assets/images/service_electrical_diagnosis_1795988047967.jpg';
import tireTubeLaborImg from '../assets/images/service_tire_tube_labor_1795988049272.jpg';
import brakeHydraulicImg from '../assets/images/scooter_hub_brake_detail_1795691530712.jpg';
import electronicsBatteryImg from '../assets/images/service_electronics_battery_1795988049996.jpg';
import mobilityScooterImg from '../assets/images/service_mobility_scooter_1795988049280.jpg';
import type { ServicePhotoKey } from './serviceImages';

export const SERVICE_PHOTO_SRC: Record<ServicePhotoKey, string> = {
  'basic-inspection': basicInspectionImg,
  'silver-tune-up': silverTuneupImg,
  'gold-commuter': goldCommuterImg,
  'comprehensive-service': comprehensiveOverhaulImg,
  'electrical-diagnosis': electricalDiagnosisImg,
  'tire-tube-labor': tireTubeLaborImg,
  'brake-hydraulic-labor': brakeHydraulicImg,
  'electronics-hardware-labor': electronicsBatteryImg,
  'mobility-scooter-labor': mobilityScooterImg,
};
