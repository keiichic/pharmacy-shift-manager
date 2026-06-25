import type { Pharmacy, Pharmacist, Shift, TimeSlot } from '../types';
import { SLOT_HOURS, getWeekKey } from './rules';

export interface AllocatorOptions {
  year: number;
  month: number; // 1-12
}

export const autoAllocate = (
  pharmacies: Pharmacy[],
  pharmacists: Pharmacist[],
  options: AllocatorOptions
): Shift[] => {
  const { year, month } = options;
  const daysInMonth = new Date(year, month, 0).getDate();
  const shifts: Shift[] = [];
  let idCounter = 1;

  // 薬剤師ごとの月間勤務時間
  const pharmacistMonthlyHours = new Map<string, number>();
  // 薬剤師ごと・週ごとの勤務時間
  const pharmacistWeeklyHours = new Map<string, number>();

  // 1. 各スロットの必要枠をリスト化する
  // 割当精度を上げるため、制約が厳しいものから順にソートして割り当てると良いですが、
  // 今回はシンプルに日付順 -> 薬局順 -> スロット順で処理します。
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    const dateObj = new Date(year, month - 1, day);
    const dayOfWeek = dateObj.getDay();

    pharmacies.forEach(ph => {
      // 開局曜日でなければスキップ
      if (!ph.openDays.includes(dayOfWeek)) return;

      const req = ph.requiredStaffByTimeSlot[dayOfWeek];
      if (!req) return;

      (['morning', 'afternoon', 'evening'] as TimeSlot[]).forEach(slot => {
        const reqStaff = req[slot] ?? 0;
        if (reqStaff === 0) return;

        // このスロット用のシフトオブジェクトを作成
        const newShift: Shift = {
          id: `sh-auto-${idCounter++}`,
          date: dateStr,
          dayOfWeek,
          pharmacyId: ph.id,
          timeSlot: slot,
          pharmacistIds: [],
          notes: '',
        };

        // スロットが必要とする人数分アサインを試みる
        const slotHours = SLOT_HOURS[slot];
        const weekKey = getWeekKey(dateStr);

        for (let staffIdx = 0; staffIdx < reqStaff; staffIdx++) {
          let bestPharmacistId: string | null = null;
          let bestScore = -999999;

          // 現時点でこのシフトに既に割り当てられている薬剤師のスキル状態を把握
          const assignedPhrList = newShift.pharmacistIds
            .map(id => pharmacists.find(p => p.id === id))
            .filter((p): p is Pharmacist => !!p);

          const hasManager = assignedPhrList.some(p => p.canBeManager);
          const hasAlone = assignedPhrList.some(p => p.canWorkAlone);
          const hasHome = assignedPhrList.some(p => p.specialties.includes('在宅') || p.specialties.includes('施設'));

          pharmacists.forEach(phr => {
            // スコアリング
            let score = 0;

            // 制約1: 既にこのスロットのこのシフトに入っているか
            if (newShift.pharmacistIds.includes(phr.id)) {
              return; // スキップ
            }

            // 制約2: 同一時間帯に他の薬局で既に割り当てられているか
            const isAssignedElsewhere = shifts.some(
              s => s.date === dateStr && s.timeSlot === slot && s.pharmacistIds.includes(phr.id)
            );
            if (isAssignedElsewhere) {
              return; // スキップ（同一時間帯重複勤務は絶対に避ける）
            }

            // 制約3: 勤務可能曜日・時間帯に入っているか
            const isDayAvailable = phr.availableDays.includes(dayOfWeek);
            const isSlotAvailable = phr.availableTimeSlots.includes(slot);
            const isUnavailableDay = phr.unavailableDays.includes(dayOfWeek);
            const isUnavailableSlot = phr.unavailableTimeSlots[dayOfWeek]?.includes(slot) ?? false;

            if (!isDayAvailable || !isSlotAvailable || isUnavailableDay || isUnavailableSlot) {
              score -= 10000; // 基本的に割り当てない
            }

            // 制約4: 週勤務時間・月勤務時間上限
            const curWeeklyHours = pharmacistWeeklyHours.get(`${weekKey}_${phr.id}`) || 0;
            const curMonthlyHours = pharmacistMonthlyHours.get(phr.id) || 0;

            if (curWeeklyHours + slotHours > phr.maxWeeklyHours) {
              score -= 800; // 上限超過ペナルティ（強）
            }
            if (curMonthlyHours + slotHours > phr.maxMonthlyHours) {
              score -= 800; // 上限超過ペナルティ（強）
            }

            // 制約5: 避けたい勤務地
            if (phr.avoidLocations.includes(ph.id)) {
              score -= 500;
            }

            // 加点要素1: 必須スキルの充足度
            // この枠で manager が必要で、まだいなくて、この人が manager 対応可の場合
            if (ph.requiredSkills.includes('manager') && !hasManager && phr.canBeManager) {
              score += 300;
            }
            // この枠で alone が必要で、まだいなくて、この人が alone 対応可の場合
            if (ph.requiredSkills.includes('alone') && !hasAlone && phr.canWorkAlone) {
              score += 200;
            }
            // この枠で home が必要で、まだいなくて、この人が在宅対応可の場合
            if (ph.requiredSkills.includes('home') && !hasHome && (phr.specialties.includes('在宅') || phr.specialties.includes('施設'))) {
              score += 150;
            }

            // 加点要素2: 専門性のマッチ
            const matchingSpecs = phr.specialties.filter(spec => ph.specialties.includes(spec));
            score += matchingSpecs.length * 40;

            // 加点要素3: 希望条件 (曜日・時間帯)
            if (phr.preferredDays.includes(dayOfWeek)) {
              score += 30;
            }
            if (phr.preferredTimeSlots.includes(slot)) {
              score += 30;
            }

            // 加点要素4: 希望勤務地
            if (phr.preferredLocations.includes(ph.id)) {
              score += 50;
            }

            // 加点要素5: 勤務の偏り防止 (累積勤務時間が少ない人を優先)
            // 勤務時間が長い人ほどスコアを下げる
            score -= curMonthlyHours * 2;

            if (score > bestScore) {
              bestScore = score;
              bestPharmacistId = phr.id;
            }
          });

          // スコアが一番マシな薬剤師を割り当てる (利用可能な候補者が誰もいない場合は割り当てない)
          if (bestPharmacistId && bestScore > -5000) {
            newShift.pharmacistIds.push(bestPharmacistId);

            // 勤務時間の集計を更新
            const curWeeklyKey = `${weekKey}_${bestPharmacistId}`;
            pharmacistWeeklyHours.set(curWeeklyKey, (pharmacistWeeklyHours.get(curWeeklyKey) || 0) + slotHours);
            pharmacistMonthlyHours.set(bestPharmacistId, (pharmacistMonthlyHours.get(bestPharmacistId) || 0) + slotHours);
          }
        }

        shifts.push(newShift);
      });
    });
  }

  return shifts;
};
