import type { Pharmacy, Pharmacist, Shift, TimeSlot } from '../types';

// 薬局のサンプルデータ (10店舗)
export const samplePharmacies: Pharmacy[] = [
  {
    id: 'ph-01',
    name: 'ひまわり薬局 駅前店',
    address: '東京都新宿区新宿3-1-20',
    prescriptionCountPerDay: 120,
    monthlySales: 1500,
    specialties: ['面対応', 'OTC', '循環器'],
    openDays: [1, 2, 3, 4, 5, 6], // 月〜土
    openingHoursByDay: {
      1: '09:00-19:00',
      2: '09:00-19:00',
      3: '09:00-19:00',
      4: '09:00-19:00',
      5: '09:00-19:00',
      6: '09:00-14:00',
    },
    requiredStaffByTimeSlot: {
      1: { morning: 3, afternoon: 3, evening: 2 },
      2: { morning: 3, afternoon: 3, evening: 2 },
      3: { morning: 3, afternoon: 3, evening: 2 },
      4: { morning: 3, afternoon: 3, evening: 2 },
      5: { morning: 3, afternoon: 3, evening: 2 },
      6: { morning: 2, afternoon: 1, evening: 0 },
      0: { morning: 0, afternoon: 0, evening: 0 },
    },
    requiredSkills: ['manager', 'alone'],
    notes: '駅チカで非常に忙しい店舗です。面対応のため幅広い処方箋が来ます。',
  },
  {
    id: 'ph-02',
    name: 'さくら薬局 在宅センター',
    address: '東京都世田谷区桜丘2-10-5',
    prescriptionCountPerDay: 40,
    monthlySales: 900,
    specialties: ['在宅', '施設調剤'],
    openDays: [1, 2, 3, 4, 5], // 月〜金
    openingHoursByDay: {
      1: '09:00-18:00',
      2: '09:00-18:00',
      3: '09:00-18:00',
      4: '09:00-18:00',
      5: '09:00-18:00',
    },
    requiredStaffByTimeSlot: {
      1: { morning: 2, afternoon: 2, evening: 1 },
      2: { morning: 2, afternoon: 2, evening: 1 },
      3: { morning: 2, afternoon: 2, evening: 1 },
      4: { morning: 2, afternoon: 2, evening: 1 },
      5: { morning: 2, afternoon: 2, evening: 1 },
      6: { morning: 0, afternoon: 0, evening: 0 },
      0: { morning: 0, afternoon: 0, evening: 0 },
    },
    requiredSkills: ['home'],
    notes: '在宅訪問が中心の薬局です。クリーンベンチ等も備えています。',
  },
  {
    id: 'ph-03',
    name: 'つくしこどもクリニック前薬局',
    address: '東京都武蔵野市中町1-15-3',
    prescriptionCountPerDay: 80,
    monthlySales: 800,
    specialties: ['小児科', 'OTC'],
    openDays: [1, 2, 3, 5, 6], // 月火水金土
    openingHoursByDay: {
      1: '09:00-18:00',
      2: '09:00-18:00',
      3: '09:00-18:00',
      5: '09:00-18:00',
      6: '09:00-13:00',
    },
    requiredStaffByTimeSlot: {
      1: { morning: 2, afternoon: 2, evening: 1 },
      2: { morning: 2, afternoon: 2, evening: 1 },
      3: { morning: 2, afternoon: 2, evening: 1 },
      4: { morning: 0, afternoon: 0, evening: 0 }, // 木曜休
      5: { morning: 2, afternoon: 2, evening: 1 },
      6: { morning: 2, afternoon: 0, evening: 0 },
      0: { morning: 0, afternoon: 0, evening: 0 },
    },
    requiredSkills: ['alone'],
    notes: '小児科門前の薬局です。粉薬や水薬の調剤が多く、説明に丁寧さが求められます。',
  },
  {
    id: 'ph-04',
    name: 'あおぞら薬局 内科・糖尿病クリニック前',
    address: '東京都豊島区池袋2-45-8',
    prescriptionCountPerDay: 70,
    monthlySales: 1100,
    specialties: ['糖尿病', '循環器'],
    openDays: [1, 2, 3, 4, 5, 6],
    openingHoursByDay: {
      1: '09:00-18:30',
      2: '09:00-18:30',
      3: '09:00-18:30',
      4: '09:00-13:00',
      5: '09:00-18:30',
      6: '09:00-13:00',
    },
    requiredStaffByTimeSlot: {
      1: { morning: 2, afternoon: 2, evening: 1 },
      2: { morning: 2, afternoon: 2, evening: 1 },
      3: { morning: 2, afternoon: 2, evening: 1 },
      4: { morning: 2, afternoon: 0, evening: 0 },
      5: { morning: 2, afternoon: 2, evening: 1 },
      6: { morning: 1, afternoon: 0, evening: 0 },
      0: { morning: 0, afternoon: 0, evening: 0 },
    },
    requiredSkills: ['manager'],
    notes: '糖尿病や循環器内科の門前で、長期処方や自己注射の指導が多いです。',
  },
  {
    id: 'ph-05',
    name: 'ひだまり薬局 メンタルクリニック前',
    address: '東京都渋谷区道玄坂1-30-2',
    prescriptionCountPerDay: 60,
    monthlySales: 750,
    specialties: ['精神科'],
    openDays: [1, 2, 4, 5, 6], // 水曜休
    openingHoursByDay: {
      1: '09:30-19:00',
      2: '09:30-19:00',
      4: '09:30-19:00',
      5: '09:30-19:00',
      6: '09:30-14:00',
    },
    requiredStaffByTimeSlot: {
      1: { morning: 2, afternoon: 2, evening: 2 },
      2: { morning: 2, afternoon: 2, evening: 2 },
      3: { morning: 0, afternoon: 0, evening: 0 },
      4: { morning: 2, afternoon: 2, evening: 2 },
      5: { morning: 2, afternoon: 2, evening: 2 },
      6: { morning: 1, afternoon: 1, evening: 0 },
      0: { morning: 0, afternoon: 0, evening: 0 },
    },
    requiredSkills: ['manager', 'alone'],
    notes: '精神科・心療内科の門前薬局で、細やかなコミュニケーションとプライバシーへの配慮が重視されます。',
  },
  {
    id: 'ph-06',
    name: 'メディカルゲート薬局（面対応総合）',
    address: '東京都千代田区大手町1-5-1',
    prescriptionCountPerDay: 200,
    monthlySales: 3000,
    specialties: ['面対応', '無菌調製', '在宅', '漢方'],
    openDays: [1, 2, 3, 4, 5, 6],
    openingHoursByDay: {
      1: '08:30-20:00',
      2: '08:30-20:00',
      3: '08:30-20:00',
      4: '08:30-20:00',
      5: '08:30-20:00',
      6: '08:30-17:00',
    },
    requiredStaffByTimeSlot: {
      1: { morning: 5, afternoon: 4, evening: 3 },
      2: { morning: 5, afternoon: 4, evening: 3 },
      3: { morning: 5, afternoon: 4, evening: 3 },
      4: { morning: 5, afternoon: 4, evening: 3 },
      5: { morning: 5, afternoon: 4, evening: 3 },
      6: { morning: 3, afternoon: 2, evening: 1 },
      0: { morning: 0, afternoon: 0, evening: 0 },
    },
    requiredSkills: ['manager', 'home'],
    notes: '大型の総合面対応薬局です。無菌室を備え、広域処方箋に対応しています。',
  },
  {
    id: 'ph-07',
    name: 'ドラッグプラザ薬局 みなみ野店',
    address: '東京都八王子市みなみ野3-22-1',
    prescriptionCountPerDay: 50,
    monthlySales: 1200,
    specialties: ['OTC', '面対応'],
    openDays: [1, 2, 3, 4, 5, 6, 0], // 年中無休
    openingHoursByDay: {
      1: '09:00-21:00',
      2: '09:00-21:00',
      3: '09:00-21:00',
      4: '09:00-21:00',
      5: '09:00-21:00',
      6: '09:00-21:00',
      0: '10:00-19:00',
    },
    requiredStaffByTimeSlot: {
      1: { morning: 2, afternoon: 2, evening: 2 },
      2: { morning: 2, afternoon: 2, evening: 2 },
      3: { morning: 2, afternoon: 2, evening: 2 },
      4: { morning: 2, afternoon: 2, evening: 2 },
      5: { morning: 2, afternoon: 2, evening: 2 },
      6: { morning: 2, afternoon: 2, evening: 1 },
      0: { morning: 1, afternoon: 1, evening: 1 },
    },
    requiredSkills: ['alone'],
    notes: 'ドラッグストア併設型の調剤薬局で、日曜も開局しています。',
  },
  {
    id: 'ph-08',
    name: '中央調剤薬局 施設調剤センター',
    address: '東京都江東区木場5-12-8',
    prescriptionCountPerDay: 150,
    monthlySales: 2200,
    specialties: ['施設調剤', '在宅'],
    openDays: [1, 2, 3, 4, 5, 6],
    openingHoursByDay: {
      1: '09:00-18:00',
      2: '09:00-18:00',
      3: '09:00-18:00',
      4: '09:00-18:00',
      5: '09:00-18:00',
      6: '09:00-13:00',
    },
    requiredStaffByTimeSlot: {
      1: { morning: 4, afternoon: 4, evening: 2 },
      2: { morning: 4, afternoon: 4, evening: 2 },
      3: { morning: 4, afternoon: 4, evening: 2 },
      4: { morning: 4, afternoon: 4, evening: 2 },
      5: { morning: 4, afternoon: 4, evening: 2 },
      6: { morning: 2, afternoon: 1, evening: 0 },
      0: { morning: 0, afternoon: 0, evening: 0 },
    },
    requiredSkills: ['manager'],
    notes: '高齢者施設等への一包化調剤を大量に行う薬局です。監査支援システム導入済み。',
  },
  {
    id: 'ph-09',
    name: 'ハートフル薬局 循環器クリニック前',
    address: '東京都杉並区荻窪4-30-15',
    prescriptionCountPerDay: 50,
    monthlySales: 850,
    specialties: ['循環器', '糖尿病'],
    openDays: [1, 2, 3, 5, 6], // 木曜休
    openingHoursByDay: {
      1: '09:00-18:00',
      2: '09:00-18:00',
      3: '09:00-18:00',
      5: '09:00-18:00',
      6: '09:00-13:00',
    },
    requiredStaffByTimeSlot: {
      1: { morning: 2, afternoon: 2, evening: 1 },
      2: { morning: 2, afternoon: 2, evening: 1 },
      3: { morning: 2, afternoon: 2, evening: 1 },
      4: { morning: 0, afternoon: 0, evening: 0 },
      5: { morning: 2, afternoon: 2, evening: 1 },
      6: { morning: 1, afternoon: 0, evening: 0 },
      0: { morning: 0, afternoon: 0, evening: 0 },
    },
    requiredSkills: ['alone'],
    notes: '循環器専門クリニックの門前です。抗凝固薬等のきめ細かな服薬指導が必要です。',
  },
  {
    id: 'ph-10',
    name: 'ホリデー調剤薬局 休日夜間対応店',
    address: '東京都港区新橋2-18-5',
    prescriptionCountPerDay: 60,
    monthlySales: 1000,
    specialties: ['面対応', 'OTC'],
    openDays: [1, 2, 3, 4, 5, 6, 0], // 土日祝日も開局
    openingHoursByDay: {
      1: '10:00-20:00',
      2: '10:00-20:00',
      3: '10:00-20:00',
      4: '10:00-20:00',
      5: '10:00-20:00',
      6: '10:00-20:00',
      0: '10:00-18:00',
    },
    requiredStaffByTimeSlot: {
      1: { morning: 2, afternoon: 2, evening: 2 },
      2: { morning: 2, afternoon: 2, evening: 2 },
      3: { morning: 2, afternoon: 2, evening: 2 },
      4: { morning: 2, afternoon: 2, evening: 2 },
      5: { morning: 2, afternoon: 2, evening: 2 },
      6: { morning: 2, afternoon: 2, evening: 1 },
      0: { morning: 2, afternoon: 2, evening: 1 },
    },
    requiredSkills: ['manager', 'alone'],
    notes: '土日もフル稼働する薬局で、新橋駅周辺のビジネスパーソンや休日の急患が利用します。',
  },
];

// 日本人の苗字と名前の組み合わせで50人生成するためのパーツ
const lastNames = [
  '佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤',
  '吉田', '山田', '佐々木', '山口', '松本', '井上', '木村', '林', '斎藤', '清水',
  '山崎', '森', '池田', '橋本', '阿部', '石川', '山下', '中島', '石井', '小川',
  '前田', '岡田', '長谷川', '藤田', '後藤', '近藤', '村上', '遠藤', '青木', '坂本',
];
const firstNames = [
  '健一', '浩一', '拓也', '翔太', '大輔', '直樹', '和也', '達也', '亮', '修平',
  '陽子', '美穂', '真由美', 'さくら', '結衣', '絵里', '奈々', '舞', '詩織', '千夏',
  '俊介', '雅人', '哲也', '裕介', '慎太郎', '恵介', '剛', '健太', '竜也', '翼',
  '恵子', '久美子', '香織', '優子', '智美', '沙織', 'あゆみ', '里沙', '麻衣', '萌',
];

// 50人の薬剤師データを生成
export const generatePharmacists = (): Pharmacist[] => {
  const pharmacists: Pharmacist[] = [];
  const totalCount = 50;

  // 正社員25人程度、パート20人程度、アルバイト5人程度
  const employmentTypes: ('正社員' | 'パート' | 'アルバイト')[] = [];
  for (let i = 0; i < 25; i++) employmentTypes.push('正社員');
  for (let i = 0; i < 20; i++) employmentTypes.push('パート');
  for (let i = 0; i < 5; i++) employmentTypes.push('アルバイト');

  const specialtiesPool = [
    '在宅', '施設', '無菌', 'OTC', '漢方',
    '糖尿病', '精神科', '小児科', '循環器', '管理薬剤師経験',
  ];

  for (let i = 0; i < totalCount; i++) {
    const id = `phr-${(i + 1).toString().padStart(2, '0')}`;
    const lName = lastNames[i % lastNames.length];
    const fName = firstNames[(i + 7) % firstNames.length];
    const name = `${lName} ${fName}`;
    const address = `東京都${['世田谷区', '杉並区', '新宿区', '中野区', '練馬区', '武蔵野市', '調布市', '渋谷区'][i % 8]}`;
    
    // 経験年数は1年〜30年
    const yearsOfExperience = (i * 3) % 30 + 1;
    const empType = employmentTypes[i];

    // 専門性は2〜3個ランダムに選択
    const specialties: string[] = [];
    const specCount = (i % 2) + 2;
    for (let s = 0; s < specCount; s++) {
      const spec = specialtiesPool[(i + s * 3) % specialtiesPool.length];
      if (!specialties.includes(spec)) {
        specialties.push(spec);
      }
    }

    // 正社員、パート、アルバイトごとの勤務上限・時間帯
    let availableDays = [1, 2, 3, 4, 5]; // 基本月〜金
    let availableTimeSlots: TimeSlot[] = ['morning', 'afternoon', 'evening'];
    let maxWeeklyHours = 40;
    let maxMonthlyHours = 160;
    let preferredDays: number[] = [];
    let preferredTimeSlots: TimeSlot[] = [];
    let unavailableDays: number[] = [0]; // 基本日曜不可
    let unavailableTimeSlots: { [key: number]: TimeSlot[] } = {};

    if (empType === '正社員') {
      availableDays = [1, 2, 3, 4, 5, 6]; // 土曜も可
      if (i % 5 === 0) availableDays.push(0); // 5人に1人は日曜も可
      maxWeeklyHours = 40;
      maxMonthlyHours = 170;
      preferredDays = [1, 2, 3, 4, 5];
      preferredTimeSlots = ['morning', 'afternoon'];
      unavailableDays = [];
    } else if (empType === 'パート') {
      availableDays = [1, 2, 3, 4, 5].filter((_, idx) => (i + idx) % 2 === 0); // 週2-3日
      if (i % 4 === 0) availableDays.push(6); // 土曜も可
      maxWeeklyHours = 24;
      maxMonthlyHours = 96;
      preferredDays = [availableDays[0] || 1];
      preferredTimeSlots = ['morning'];
      // パートの一部は午前のみ希望
      if (i % 3 === 0) {
        availableTimeSlots = ['morning'];
        preferredTimeSlots = ['morning'];
      } else {
        availableTimeSlots = ['morning', 'afternoon'];
        preferredTimeSlots = ['morning', 'afternoon'];
      }
      unavailableDays = [0];
    } else { // アルバイト
      availableDays = [6, 0]; // 土日中心
      if (i % 2 === 0) availableDays.push(5); // 金曜も可
      maxWeeklyHours = 16;
      maxMonthlyHours = 64;
      availableTimeSlots = ['morning', 'afternoon', 'evening'];
      preferredDays = [6];
      preferredTimeSlots = ['afternoon', 'evening'];
      unavailableDays = [1, 2, 3, 4]; // 平日不可
    }

    // 勤務不可の設定
    unavailableDays.forEach(day => {
      unavailableTimeSlots[day] = ['morning', 'afternoon', 'evening'];
    });

    // 資格・スキル
    const canBeManager = yearsOfExperience >= 5 && specialties.includes('管理薬剤師経験') && empType === '正社員';
    const canWorkAlone = yearsOfExperience >= 3;

    // 希望勤務地・避けたい勤務地
    // 希望：駅前 (ph-01) または 総合 (ph-06) を好む人が一部いる
    // 避けたい：遠い店など。わざとph-02（在宅）やph-07などを避けたいにする
    const preferredLocations: string[] = [];
    const avoidLocations: string[] = [];
    
    if (i % 7 === 0) {
      preferredLocations.push('ph-01'); // ひまわり薬局駅前
    } else if (i % 7 === 1) {
      preferredLocations.push('ph-06'); // メディカルゲート
    }

    if (i % 8 === 0) {
      avoidLocations.push('ph-02'); // さくら薬局在宅
    } else if (i % 8 === 1) {
      avoidLocations.push('ph-07'); // ドラッグプラザ
    }

    // 備考
    let notes = '';
    if (empType === 'パート' && i % 3 === 0) {
      notes = '保育園の送迎のため14:00までの勤務（午前のみ）を希望します。';
    } else if (canBeManager) {
      notes = '管理薬剤師の経験が豊富で、店舗責任者対応可能です。';
    } else if (empType === 'アルバイト') {
      notes = '他薬局とのダブルワークのため、土日のみ勤務可能です。';
    } else if (avoidLocations.length > 0) {
      notes = '通勤上の都合により、一部店舗への割り当ては避けてほしいです。';
    }

    pharmacists.push({
      id,
      name,
      address,
      yearsOfExperience,
      specialties,
      employmentType: empType,
      availableDays,
      availableTimeSlots,
      maxWeeklyHours,
      maxMonthlyHours,
      preferredDays,
      preferredTimeSlots,
      unavailableDays,
      unavailableTimeSlots,
      preferredLocations,
      avoidLocations,
      canBeManager,
      canWorkAlone,
      notes,
    });
  }

  return pharmacists;
};

// 1ヶ月分の初期シフトの生成（あえていくつかの警告を含める）
// 対象月は2026年7月 (日数31日、7/1は水曜日、曜日は1=月、..., 6=土、0=日)
export const generateInitialShifts = (
  pharmacies: Pharmacy[],
  pharmacists: Pharmacist[]
): Shift[] => {
  const shifts: Shift[] = [];
  const year = 2026;
  const month = 7; // 7月 (1〜31日)
  const daysInMonth = 31;

  // 簡単にするため、最初の数日間についてある程度手動・ルールベースで設定し、
  // 残りの日程は自動で埋めます（後で自動割当機能も提供するため）。
  // ここでは初期サンプルデータをそのまま格納します。
  // あえて以下の警告を意図的に仕込みます：
  // 1. 人員不足 (ph-01 の 7月1日 午前: 必要3名に対し、2名しか割り当てない)
  // 2. 必須スキル不足 (ph-02 の 7月1日 午前: 在宅対応者がいない)
  // 3. 希望時間外勤務 (希望が午前のみのパート薬剤師 phr-13 を ph-01 7月1日の夜に配置)
  // 4. 週勤務時間超過 (phr-01 を 7月第1週にフルで割り当て、上限40時間を超えさせる)
  // 5. 同一時間帯の重複勤務 (phr-02 を 7月2日 午前 に ph-01 と ph-03 の両方に配置)
  // 6. 避けたい勤務地への割当 (phr-08 が避けたい ph-02 に割り当てられている)
  // 7. 一人薬剤師対応不可の人が一人薬剤師枠に配置 (ph-03 7月6日土曜午前: 1人必要枠に、経験1年の phr-45 を配置)
  // 8. 管理薬剤師が必要な枠に管理薬剤師未対応の人が配置 (ph-04 7月1日午前: manager必要枠に manager未対応の phr-30 を配置)

  // 日付文字列のフォーマット
  const formatDate = (d: number) => `${year}-${month.toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
  
  // 曜日計算 (7/1は水曜日=3)
  const getDayOfWeek = (d: number) => (3 + d - 1) % 7;

  // 1. 2026年7月のカレンダーに対応したスロットを生成し、基本的な割り当てを決定
  // 薬剤師の検索を簡単にするための辞書
  const phrMap = new Map<string, Pharmacist>();
  pharmacists.forEach(p => phrMap.set(p.id, p));



  let shiftIdCounter = 1;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = formatDate(day);
    const dayOfWeek = getDayOfWeek(day);

    pharmacies.forEach(ph => {
      // その薬局がその曜日に開局しているか
      if (!ph.openDays.includes(dayOfWeek)) return;

      const req = ph.requiredStaffByTimeSlot[dayOfWeek];
      if (!req) return;

      (['morning', 'afternoon', 'evening'] as TimeSlot[]).forEach(slot => {
        const needed = req[slot];
        if (needed === 0) return;

        let assigned: string[] = [];

        // 意図的な警告の仕込み
        if (day === 1 && ph.id === 'ph-01' && slot === 'morning') {
          // 1. 人員不足 (必要3名、2名のみ割当)
          assigned = ['phr-01', 'phr-02'];
        }
        else if (day === 1 && ph.id === 'ph-02' && slot === 'morning') {
          // 2. 必須スキル不足 (在宅センター ph-02 は必須スキル 'home'。在宅不可の正社員 phr-12 を配置)
          // phr-12 (在宅専門性なしと仮定)
          assigned = ['phr-12', 'phr-15'];
        }
        else if (day === 1 && ph.id === 'ph-01' && slot === 'evening') {
          // 3. 希望時間外勤務 (phr-13 は午前希望パート。それを evening に配置)
          assigned = ['phr-13', 'phr-03'];
        }
        else if (day === 2 && ph.id === 'ph-01' && slot === 'morning') {
          // 5. 重複勤務のために phr-02 を配置
          assigned = ['phr-02', 'phr-04', 'phr-05'];
        }
        else if (day === 2 && ph.id === 'ph-03' && slot === 'morning') {
          // 5. 重複勤務 (phr-02 をここにも配置)
          assigned = ['phr-02', 'phr-06'];
        }
        else if (day === 3 && ph.id === 'ph-02' && slot === 'morning') {
          // 6. 避けたい勤務地 (phr-08 が避けたい ph-02 に割当)
          // phr-08 は generatePharmacists で avoidLocations.push('ph-02') になる
          assigned = ['phr-08', 'phr-09'];
        }
        else if (day === 4 && ph.id === 'ph-03' && slot === 'morning' && dayOfWeek === 6) { // 土曜午前
          // 7. 一人薬剤師対応不可 (ph-03 土曜午前は必要1人。一人薬剤師不可の phr-45 を配置)
          assigned = ['phr-45'];
        }
        else if (day === 1 && ph.id === 'ph-04' && slot === 'morning') {
          // 8. 管理薬剤師が必要な枠に管理薬剤師未対応の人が配置 (ph-04午前は manager 必須。非対応の phr-30 を配置)
          assigned = ['phr-30', 'phr-31'];
        }
        else {
          // 通常の仮割当 (適当に空きがある人を割り当てる)
          // 曜日・時間帯に一致する正社員やパートから選択
          const candidates = pharmacists.filter(p => {
            // 平日/土日で勤務可能か
            if (!p.availableDays.includes(dayOfWeek)) return false;
            if (!p.availableTimeSlots.includes(slot)) return false;
            // 他の薬局で既にこの日のこの時間帯に割り当てられていないこと
            const isBusy = shifts.some(s => s.date === dateStr && s.timeSlot === slot && s.pharmacistIds.includes(p.id));
            return !isBusy;
          });

          // 必要人数分割り当てる
          for (let k = 0; k < needed; k++) {
            if (candidates[k]) {
              assigned.push(candidates[k].id);
            }
          }
        }

        // 週勤務時間超過用の意図的警告
        // phr-01 (正社員, 週40時間) に7月1日〜5日（第1週）の朝・昼・夕すべてに割り当てる
        if (day >= 1 && day <= 5 && ph.id === 'ph-06') {
          // phr-01を多重配置して労働時間超過
          if (!assigned.includes('phr-01') && assigned.length < needed) {
            assigned.push('phr-01');
          }
        }

        shifts.push({
          id: `sh-${shiftIdCounter++}`,
          date: dateStr,
          dayOfWeek,
          pharmacyId: ph.id,
          timeSlot: slot,
          pharmacistIds: assigned,
          notes: day === 1 ? '引き継ぎ事項あり。処方箋多め見込み。' : '',
        });
      });
    });
  }

  return shifts;
};

// データの読み込み・リセット用ユーティリティ
export const getOrInitData = () => {
  const pharmaciesStr = localStorage.getItem('ph_pharmacies');
  const pharmacistsStr = localStorage.getItem('ph_pharmacists');
  const shiftsStr = localStorage.getItem('ph_shifts');

  if (pharmaciesStr && pharmacistsStr && shiftsStr) {
    return {
      pharmacies: JSON.parse(pharmaciesStr) as Pharmacy[],
      pharmacists: JSON.parse(pharmacistsStr) as Pharmacist[],
      shifts: JSON.parse(shiftsStr) as Shift[],
    };
  }

  // 初期シード
  const pharmacists = generatePharmacists();
  const pharmacies = samplePharmacies;
  const shifts = generateInitialShifts(pharmacies, pharmacists);

  localStorage.setItem('ph_pharmacies', JSON.stringify(pharmacies));
  localStorage.setItem('ph_pharmacists', JSON.stringify(pharmacists));
  localStorage.setItem('ph_shifts', JSON.stringify(shifts));

  return { pharmacies, pharmacists, shifts };
};
