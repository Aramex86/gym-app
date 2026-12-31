/* features/onboarding/config/health — tiles of screen 5, verbatim from the design kit. */
import type { DoctorFlag } from '@entities/profile';
import type { SoreArea } from '@entities/exercise';

/** The 6 sore areas in screen order (same order as SORE_AREAS). */
export const SORE_AREA_OPTIONS: readonly { value: SoreArea; label: string }[] = [
  { value: 'back', label: 'Спина' },
  { value: 'knees', label: 'Колени' },
  { value: 'shoulders', label: 'Плечи' },
  { value: 'neck', label: 'Шея' },
  { value: 'elbows', label: 'Локти' },
  { value: 'wrists', label: 'Кисти' },
];

/** The 4 doctor-group tiles in screen order (same order as DOCTOR_FLAGS). */
export const DOCTOR_OPTIONS: readonly { value: DoctorFlag; label: string }[] = [
  { value: 'heart', label: 'Сердце' },
  { value: 'bloodPressure', label: 'Давление' },
  { value: 'surgery', label: 'Операция' },
  { value: 'freshInjury', label: 'Свежая травма' },
];

/** Longest free text of "Подробности", in characters. */
export const HEALTH_DETAILS_MAX = 500;
