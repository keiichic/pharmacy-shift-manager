import type { Shift, Pharmacy, Pharmacist, Warning, TimeSlot } from '../types';

// スロットごとの時間換算 (週・月勤務時間計算用)
// 午前: 4時間, 午後: 4時間, 夕方: 3時間
export const SLOT_HOURS: { [key in TimeSlot]: number } = {
  morning: 4,
  afternoon: 4,
  evening: 3,
};

// 日付から週番号 (年と週の識別キー) を取得するヘルパー
// 週の始まりは月曜日とします
export const getWeekKey = (dateStr: string): string => {
  const date = new Date(dateStr);
  // ISO週番号の簡易計算、または単純に年と月・日で週の始まりを特定
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1); // 月曜日を取得
  const monday = new Date(date.setDate(diff));
  return `${monday.getFullYear()}-W${getWeekNumber(monday)}`;
};

const getWeekNumber = (d: Date): number => {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return weekNo;
};

// 全シフトの警告をチェックする関数
export const checkAllShifts = (
  shifts: Shift[],
  pharmacies: Pharmacy[],
  pharmacists: Pharmacist[]
): Warning[] => {
  const warnings: Warning[] = [];
  const pharmacyMap = new Map<string, Pharmacy>(pharmacies.map(p => [p.id, p]));
  const pharmacistMap = new Map<string, Pharmacist>(pharmacists.map(p => [p.id, p]));

  // 1. 同一時間帯の重複勤務チェック用マップ
  // キー: `date_timeSlot_pharmacistId` -> シフトIDの配列
  const duplicateCheckMap = new Map<string, string[]>();

  // 2. 週ごと・薬剤師ごとの勤務時間集計用
  // キー: `weekKey_pharmacistId` -> 勤務時間合計
  const weeklyHoursMap = new Map<string, number>();

  // 3. 月ごと・薬剤師ごとの勤務時間集計用
  // キー: `pharmacistId` -> 勤務時間合計 (単一月と仮定するため薬剤師IDのみで集計)
  const monthlyHoursMap = new Map<string, number>();

  // まず時間集計と重複チェック用マップの構築
  shifts.forEach(shift => {
    const hours = SLOT_HOURS[shift.timeSlot];
    const weekKey = getWeekKey(shift.date);

    shift.pharmacistIds.forEach(phrId => {
      // 重複チェック用
      const dupKey = `${shift.date}_${shift.timeSlot}_${phrId}`;
      const existing = duplicateCheckMap.get(dupKey) || [];
      existing.push(shift.id);
      duplicateCheckMap.set(dupKey, existing);

      // 週労働時間集計
      const weekPhrKey = `${weekKey}_${phrId}`;
      weeklyHoursMap.set(weekPhrKey, (weeklyHoursMap.get(weekPhrKey) || 0) + hours);

      // 月労働時間集計
      monthlyHoursMap.set(phrId, (monthlyHoursMap.get(phrId) || 0) + hours);
    });
  });

  // 各シフトに対する警告チェック
  shifts.forEach(shift => {
    const ph = pharmacyMap.get(shift.pharmacyId);
    if (!ph) return;

    const assignedCount = shift.pharmacistIds.length;
    const reqStaff = ph.requiredStaffByTimeSlot[shift.dayOfWeek]?.[shift.timeSlot] ?? 0;

    // --- 警告項目1: 人員不足 ---
    if (assignedCount < reqStaff) {
      warnings.push({
        id: `w-understaff-${shift.id}`,
        shiftId: shift.id,
        type: 'understaffed',
        severity: 'error',
        message: `必要人数 ${reqStaff}名に対し、${assignedCount}名しか割り当てられていません。`,
      });
    }

    // --- 警告項目2: 必須スキル不足 ---
    // 薬局の必要スキルが設定されている場合
    if (ph.requiredSkills.length > 0 && assignedCount > 0) {
      const assignedPharmacists = shift.pharmacistIds
        .map(id => pharmacistMap.get(id))
        .filter((p): p is Pharmacist => !!p);

      ph.requiredSkills.forEach(skill => {
        let hasSkill = false;
        if (skill === 'manager') {
          hasSkill = assignedPharmacists.some(p => p.canBeManager);
        } else if (skill === 'alone') {
          hasSkill = assignedPharmacists.some(p => p.canWorkAlone);
        } else if (skill === 'home') {
          // 在宅対応可能者 (専門性に '在宅' が含まれるなど)
          hasSkill = assignedPharmacists.some(p => p.specialties.includes('在宅') || p.specialties.includes('施設'));
        }

        if (!hasSkill) {
          const skillLabel = skill === 'manager' ? '管理薬剤師' : skill === 'alone' ? '一人薬剤師対応者' : '在宅対応可能者';
          warnings.push({
            id: `w-skill-${shift.id}-${skill}`,
            shiftId: shift.id,
            type: 'missing_skill',
            severity: 'error',
            message: `必須スキル「${skillLabel}」を持つ薬剤師が割り当てられていません。`,
          });
        }
      });
    }

    // 割り当てられている薬剤師個別のバリデーション
    shift.pharmacistIds.forEach(phrId => {
      const phr = pharmacistMap.get(phrId);
      if (!phr) return;

      // --- 警告項目3: 勤務可能時間外に割り当てている ---
      const isDayAvailable = phr.availableDays.includes(shift.dayOfWeek);
      const isSlotAvailable = phr.availableTimeSlots.includes(shift.timeSlot);
      const isUnavailableDay = phr.unavailableDays.includes(shift.dayOfWeek);
      const isUnavailableSlot = phr.unavailableTimeSlots[shift.dayOfWeek]?.includes(shift.timeSlot) ?? false;

      if (!isDayAvailable || !isSlotAvailable || isUnavailableDay || isUnavailableSlot) {
        warnings.push({
          id: `w-out-of-hours-${shift.id}-${phrId}`,
          shiftId: shift.id,
          type: 'outside_hours',
          severity: 'error',
          message: `${phr.name} さんは勤務可能時間外（または勤務不可）に割り当てられています。`,
        });
      }

      // --- 警告項目4: 希望曜日・希望時間と一致していない ---
      // 勤務可能時間内ではあるが、希望時間に入っていない場合 (warning レベル)
      const hasPreferredDay = phr.preferredDays.length > 0;
      const hasPreferredSlot = phr.preferredTimeSlots.length > 0;
      const isPreferredDay = phr.preferredDays.includes(shift.dayOfWeek);
      const isPreferredSlot = phr.preferredTimeSlots.includes(shift.timeSlot);

      if ((hasPreferredDay && !isPreferredDay) || (hasPreferredSlot && !isPreferredSlot)) {
        warnings.push({
          id: `w-not-preferred-${shift.id}-${phrId}`,
          shiftId: shift.id,
          type: 'not_preferred',
          severity: 'warning',
          message: `${phr.name} さんの希望条件（希望曜日・時間帯）と合致していません。`,
        });
      }

      // --- 警告項目8: 避けたい勤務地に割り当てられている ---
      if (phr.avoidLocations.includes(shift.pharmacyId)) {
        warnings.push({
          id: `w-avoid-location-${shift.id}-${phrId}`,
          shiftId: shift.id,
          type: 'avoid_location',
          severity: 'warning',
          message: `${phr.name} さんが避けたい勤務地（${ph.name}）に割り当てられています。`,
        });
      }

      // --- 警告項目9: 一人薬剤師対応不可の人が一人枠に入っている ---
      if (assignedCount === 1 && !phr.canWorkAlone) {
        warnings.push({
          id: `w-alone-incapable-${shift.id}-${phrId}`,
          shiftId: shift.id,
          type: 'alone_incapable',
          severity: 'error',
          message: `一人配置の枠ですが、${phr.name} さんは一人薬剤師対応不可です。`,
        });
      }

      // --- 警告項目10: 管理薬剤師対応が必要な枠に、対応不可の人が入っている ---
      // (薬局必須スキルに manager があり、この人が canBeManager = false、かつ他に管理薬剤師がいない場合)
      if (ph.requiredSkills.includes('manager') && !phr.canBeManager) {
        const assignedPharmacists = shift.pharmacistIds
          .map(id => pharmacistMap.get(id))
          .filter((p): p is Pharmacist => !!p);
        const hasManager = assignedPharmacists.some(p => p.canBeManager);
        if (!hasManager) {
          warnings.push({
            id: `w-manager-incapable-${shift.id}-${phrId}`,
            shiftId: shift.id,
            type: 'manager_incapable',
            severity: 'error',
            message: `管理薬剤師の配置が必要ですが、${phr.name} さんは管理薬剤師対応不可です。`,
          });
        }
      }
    });
  });

  // 重複勤務・週上限・月上限などの全体集計警告
  // これらはシフト単位で警告を登録します（そのシフトに関連する薬剤師分）
  shifts.forEach(shift => {
    const weekKey = getWeekKey(shift.date);

    shift.pharmacistIds.forEach(phrId => {
      const phr = pharmacistMap.get(phrId);
      if (!phr) return;

      // --- 警告項目5: 週勤務時間上限を超えている ---
      const weekPhrKey = `${weekKey}_${phrId}`;
      const weeklyHours = weeklyHoursMap.get(weekPhrKey) || 0;
      if (weeklyHours > phr.maxWeeklyHours) {
        warnings.push({
          id: `w-weekly-over-${shift.id}-${phrId}`,
          shiftId: shift.id,
          type: 'weekly_over',
          severity: 'error',
          message: `${phr.name} さんの週勤務時間（${weeklyHours}時間）が上限（${phr.maxWeeklyHours}時間）を超過しています。`,
        });
      }

      // --- 警告項目6: 月勤務時間上限を超えている ---
      const monthlyHours = monthlyHoursMap.get(phrId) || 0;
      if (monthlyHours > phr.maxMonthlyHours) {
        warnings.push({
          id: `w-monthly-over-${shift.id}-${phrId}`,
          shiftId: shift.id,
          type: 'monthly_over',
          severity: 'error',
          message: `${phr.name} さんの月勤務時間（${monthlyHours}時間）が上限（${phr.maxMonthlyHours}時間）を超過しています。`,
        });
      }

      // --- 警告項目7: 同じ薬剤師が同一時間帯に複数薬局へ割り当てられている ---
      const dupKey = `${shift.date}_${shift.timeSlot}_${phrId}`;
      const dupShifts = duplicateCheckMap.get(dupKey) || [];
      if (dupShifts.length > 1) {
        warnings.push({
          id: `w-duplicate-${shift.id}-${phrId}`,
          shiftId: shift.id,
          type: 'duplicate',
          severity: 'error',
          message: `${phr.name} さんが同一時間帯の複数店舗（シフトID: ${dupShifts.join(', ')}）に重複して割り当てられています。`,
        });
      }
    });
  });

  return warnings;
};
