export type EmploymentType = '正社員' | 'パート' | 'アルバイト';
export type TimeSlot = 'morning' | 'afternoon' | 'evening';

export interface Pharmacy {
  id: string;
  name: string;
  address: string;
  prescriptionCountPerDay: number; // 1日処方箋枚数
  monthlySales: number; // 月間売上 (万円)
  specialties: string[]; // 専門性・特徴 (例: 在宅, 施設調剤, 無菌調製, 漢方, OTC, 糖尿病, 循環器, 精神科, 小児科, 面対応など)
  openDays: number[]; // 開局曜日 (0: 日曜日, 1: 月曜日, ..., 6: 土曜日)
  openingHoursByDay: { [key: number]: string }; // 曜日ごとの開局時間 (例: { 1: "09:00-18:00", 6: "09:00-13:00" })
  requiredStaffByTimeSlot: {
    [dayOfWeek: number]: {
      morning: number;
      afternoon: number;
      evening: number;
    };
  };
  requiredSkills: string[]; // 必須スキル (例: 'manager' (管理薬剤師経験者), 'alone' (一人薬剤師対応可能者), 'home' (在宅対応可能者))
  notes: string;
}

export interface Pharmacist {
  id: string;
  name: string;
  address: string;
  yearsOfExperience: number;
  specialties: string[]; // 専門性・得意分野
  employmentType: EmploymentType;
  availableDays: number[]; // 勤務可能曜日 (0〜6)
  availableTimeSlots: TimeSlot[]; // 勤務可能時間帯
  maxWeeklyHours: number; // 週勤務時間上限
  maxMonthlyHours: number; // 月勤務時間上限
  preferredDays: number[]; // 希望曜日 (0〜6)
  preferredTimeSlots: TimeSlot[]; // 希望時間帯
  unavailableDays: number[]; // 勤務不可曜日
  unavailableTimeSlots: { [dayOfWeek: number]: TimeSlot[] }; // 勤務不可時間帯 (曜日ごと)
  preferredLocations: string[]; // 希望勤務地 (薬局ID)
  avoidLocations: string[]; // 避けたい勤務地 (薬局ID)
  canBeManager: boolean; // 管理薬剤師対応可否
  canWorkAlone: boolean; // 一人薬剤師対応可否
  notes: string;
}

export interface Shift {
  id: string;
  date: string; // "YYYY-MM-DD"
  dayOfWeek: number; // 0〜6
  pharmacyId: string;
  timeSlot: TimeSlot;
  pharmacistIds: string[]; // 割り当てられた薬剤師IDの配列
  notes: string;
}

export type WarningSeverity = 'error' | 'warning';

export interface Warning {
  id: string;
  shiftId: string; // 関連するシフトID
  type: string;
  severity: WarningSeverity;
  message: string;
}
