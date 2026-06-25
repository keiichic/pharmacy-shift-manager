import type { Pharmacy, Pharmacist, Shift } from '../types';
import { generatePharmacists, samplePharmacies, generateInitialShifts } from './sampleData';

const KEY_PHARMACIES = 'ph_pharmacies';
const KEY_PHARMACISTS = 'ph_pharmacists';
const KEY_SHIFTS = 'ph_shifts';

export const db = {
  // 薬局データ操作
  getPharmacies(): Pharmacy[] {
    const data = localStorage.getItem(KEY_PHARMACIES);
    return data ? JSON.parse(data) : [];
  },

  savePharmacies(pharmacies: Pharmacy[]): void {
    localStorage.setItem(KEY_PHARMACIES, JSON.stringify(pharmacies));
  },

  // 薬剤師データ操作
  getPharmacists(): Pharmacist[] {
    const data = localStorage.getItem(KEY_PHARMACISTS);
    return data ? JSON.parse(data) : [];
  },

  savePharmacists(pharmacists: Pharmacist[]): void {
    localStorage.setItem(KEY_PHARMACISTS, JSON.stringify(pharmacists));
  },

  // シフトデータ操作
  getShifts(): Shift[] {
    const data = localStorage.getItem(KEY_SHIFTS);
    return data ? JSON.parse(data) : [];
  },

  saveShifts(shifts: Shift[]): void {
    localStorage.setItem(KEY_SHIFTS, JSON.stringify(shifts));
  },

  // 初期化・シード
  initializeData(): { pharmacies: Pharmacy[]; pharmacists: Pharmacist[]; shifts: Shift[] } {
    const pharmacists = generatePharmacists();
    const pharmacies = samplePharmacies;
    const shifts = generateInitialShifts(pharmacies, pharmacists);

    this.savePharmacies(pharmacies);
    this.savePharmacists(pharmacists);
    this.saveShifts(shifts);

    return { pharmacies, pharmacists, shifts };
  },

  // サンプルデータ読み込み・上書き
  loadSampleData(): { pharmacies: Pharmacy[]; pharmacists: Pharmacist[]; shifts: Shift[] } {
    return this.initializeData();
  },

  // データ全削除
  clearAll(): void {
    localStorage.removeItem(KEY_PHARMACIES);
    localStorage.removeItem(KEY_PHARMACISTS);
    localStorage.removeItem(KEY_SHIFTS);
  },

  // アプリ起動時のデータ取得（なければ初期化）
  getOrInit(): { pharmacies: Pharmacy[]; pharmacists: Pharmacist[]; shifts: Shift[] } {
    const ph = this.getPharmacies();
    const phr = this.getPharmacists();
    const sh = this.getShifts();

    if (ph.length > 0 && phr.length > 0) {
      return { pharmacies: ph, pharmacists: phr, shifts: sh };
    }

    return this.initializeData();
  }
};
