import React, { useState } from 'react';
import type { Pharmacy, Pharmacist, Shift, Warning } from '../types';
import { Download } from 'lucide-react';

interface CsvExporterProps {
  pharmacies: Pharmacy[];
  pharmacists: Pharmacist[];
  shifts: Shift[];
  warnings: Warning[];
}

export const CsvExporter: React.FC<CsvExporterProps> = ({
  pharmacies,
  pharmacists,
  shifts,
  warnings,
}) => {
  const [selectedMonth, setSelectedMonth] = useState('2026-07');
  const [selectedPharmacyId, setSelectedPharmacyId] = useState(pharmacies[0]?.id || '');
  const [selectedPharmacistId, setSelectedPharmacistId] = useState(pharmacists[0]?.id || '');

  // CSVダウンロードの汎用ヘルパー
  const downloadCsv = (filename: string, csvContent: string) => {
    // Excelで開いたときの文字化け防止のため BOM を付加
    const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
    const blob = new Blob([bom, csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getDayOfWeekLabel = (dayNum: number) => {
    return ['日', '月', '火', '水', '木', '金', '土'][dayNum];
  };

  const getSlotLabel = (slot: string) => {
    return slot === 'morning' ? '午前' : slot === 'afternoon' ? '午後' : '夕方';
  };

  // 1. 月間全体シフトの出力
  const exportAllShifts = () => {
    const monthlyShifts = shifts.filter(s => s.date.startsWith(selectedMonth));
    
    let csv = '日付,曜日,薬局名,時間帯,割り当て薬剤師,必要人数,実配置人数,備考\n';
    
    monthlyShifts.forEach(s => {
      const ph = pharmacies.find(p => p.id === s.pharmacyId);
      const phName = ph ? ph.name : s.pharmacyId;
      const dayOfWeekLabel = getDayOfWeekLabel(s.dayOfWeek);
      const slotLabel = getSlotLabel(s.timeSlot);
      const names = s.pharmacistIds.map(id => pharmacists.find(p => p.id === id)?.name || id).join('; ');
      
      const req = ph ? ph.requiredStaffByTimeSlot[s.dayOfWeek]?.[s.timeSlot] ?? 0 : 0;
      
      csv += `"${s.date}","${dayOfWeekLabel}","${phName}","${slotLabel}","${names}",${req},${s.pharmacistIds.length},"${s.notes.replace(/"/g, '""')}"\n`;
    });

    downloadCsv(`全体シフト_${selectedMonth}.csv`, csv);
  };

  // 2. 薬局別シフトの出力
  const exportPharmacyShifts = () => {
    const ph = pharmacies.find(p => p.id === selectedPharmacyId);
    if (!ph) return;

    const monthlyShifts = shifts.filter(s => s.date.startsWith(selectedMonth) && s.pharmacyId === selectedPharmacyId);
    
    let csv = '日付,曜日,時間帯,割り当て薬剤師,必要人数,実配置人数,備考\n';
    
    monthlyShifts.forEach(s => {
      const dayOfWeekLabel = getDayOfWeekLabel(s.dayOfWeek);
      const slotLabel = getSlotLabel(s.timeSlot);
      const names = s.pharmacistIds.map(id => pharmacists.find(p => p.id === id)?.name || id).join('; ');
      const req = ph.requiredStaffByTimeSlot[s.dayOfWeek]?.[s.timeSlot] ?? 0;
      
      csv += `"${s.date}","${dayOfWeekLabel}","${slotLabel}","${names}",${req},${s.pharmacistIds.length},"${s.notes.replace(/"/g, '""')}"\n`;
    });

    downloadCsv(`薬局別シフト_${ph.name}_${selectedMonth}.csv`, csv);
  };

  // 3. 薬剤師別シフトの出力
  const exportPharmacistShifts = () => {
    const phr = pharmacists.find(p => p.id === selectedPharmacistId);
    if (!phr) return;

    const monthlyShifts = shifts.filter(s => s.date.startsWith(selectedMonth) && s.pharmacistIds.includes(selectedPharmacistId));
    
    let csv = '日付,曜日,時間帯,勤務先薬局,備考\n';
    
    monthlyShifts.forEach(s => {
      const dayOfWeekLabel = getDayOfWeekLabel(s.dayOfWeek);
      const slotLabel = getSlotLabel(s.timeSlot);
      const ph = pharmacies.find(p => p.id === s.pharmacyId);
      const phName = ph ? ph.name : s.pharmacyId;
      
      csv += `"${s.date}","${dayOfWeekLabel}","${slotLabel}","${phName}","${s.notes.replace(/"/g, '""')}"\n`;
    });

    downloadCsv(`薬剤師別シフト_${phr.name}_${selectedMonth}.csv`, csv);
  };

  // 4. 警告一覧の出力
  const exportWarnings = () => {
    const monthlyShifts = shifts.filter(s => s.date.startsWith(selectedMonth));
    const monthlyShiftIds = new Set(monthlyShifts.map(s => s.id));
    const monthlyWarnings = warnings.filter(w => monthlyShiftIds.has(w.shiftId));
    
    let csv = '重要度,日付,曜日,時間帯,薬局名,警告内容\n';
    
    monthlyWarnings.forEach(w => {
      const s = shifts.find(sh => sh.id === w.shiftId)!;
      const ph = pharmacies.find(p => p.id === s.pharmacyId);
      const phName = ph ? ph.name : s.pharmacyId;
      const dayOfWeekLabel = getDayOfWeekLabel(s.dayOfWeek);
      const slotLabel = getSlotLabel(s.timeSlot);
      const severityText = w.severity === 'error' ? '重大' : '注意';
      
      csv += `"${severityText}","${s.date}","${dayOfWeekLabel}","${slotLabel}","${phName}","${w.message.replace(/"/g, '""')}"\n`;
    });

    downloadCsv(`警告一覧_${selectedMonth}.csv`, csv);
  };

  // 5. 薬局マスタの出力
  const exportPharmacyMaster = () => {
    let csv = '薬局ID,薬局名,住所,1日処方箋枚数,月間売上(万円),専門性・特徴,必須スキル,備考\n';
    
    pharmacies.forEach(ph => {
      const specs = ph.specialties.join('; ');
      const skills = ph.requiredSkills.join('; ');
      csv += `"${ph.id}","${ph.name}","${ph.address}",${ph.prescriptionCountPerDay},${ph.monthlySales},"${specs}","${skills}","${ph.notes.replace(/"/g, '""')}"\n`;
    });

    downloadCsv('薬局マスタ.csv', csv);
  };

  // 6. 薬剤師マスタの出力
  const exportPharmacistMaster = () => {
    let csv = '薬剤師ID,氏名,雇用区分,経験年数,専門性・得意分野,週上限時間,月上限時間,管理薬剤師可否,一人薬剤師可否,希望曜日,希望時間帯,避ける店舗ID,備考\n';
    
    pharmacists.forEach(p => {
      const specs = p.specialties.join('; ');
      const prefDays = p.preferredDays.map(d => getDayOfWeekLabel(d)).join('; ');
      const prefSlots = p.preferredTimeSlots.map(t => getSlotLabel(t)).join('; ');
      const avoid = p.avoidLocations.join('; ');
      
      csv += `"${p.id}","${p.name}","${p.employmentType}",${p.yearsOfExperience},"${specs}",${p.maxWeeklyHours},${p.maxMonthlyHours},${p.canBeManager ? '可' : '否'},${p.canWorkAlone ? '可' : '否'},"${prefDays}","${prefSlots}","${avoid}","${p.notes.replace(/"/g, '""')}"\n`;
    });

    downloadCsv('薬剤師マスタ.csv', csv);
  };

  return (
    <div>
      {/* 共通の対象月選択 */}
      <div className="filters-panel" style={{ marginBottom: '24px' }}>
        <div className="filter-group">
          <label htmlFor="csv-target-month">出力対象月</label>
          <input 
            type="month" 
            id="csv-target-month"
            className="input-control" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
        </div>
      </div>

      {/* CSV出力ボタン一覧グリッド */}
      <div className="grid-cols-2">
        {/* 全体・警告・マスタ出力 */}
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
          <h4 style={{ fontWeight: 600, fontSize: '1.05rem', marginBottom: '16px', color: 'var(--text-primary)' }}>
            全体データ & マスタ出力
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={exportAllShifts} style={{ justifyContent: 'flex-start' }}>
              <Download size={16} /> 月間全体シフト CSV 出力
            </button>
            <button className="btn btn-secondary" onClick={exportWarnings} style={{ justifyContent: 'flex-start' }}>
              <Download size={16} /> シフト警告一覧 CSV 出力
            </button>
            <button className="btn btn-secondary" onClick={exportPharmacyMaster} style={{ justifyContent: 'flex-start' }}>
              <Download size={16} /> 薬局マスタ CSV 出力
            </button>
            <button className="btn btn-secondary" onClick={exportPharmacistMaster} style={{ justifyContent: 'flex-start' }}>
              <Download size={16} /> 薬剤師マスタ CSV 出力
            </button>
          </div>
        </div>

        {/* 個別条件指定出力 */}
        <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
          <h4 style={{ fontWeight: 600, fontSize: '1.05rem', marginBottom: '16px', color: 'var(--text-primary)' }}>
            個別条件指定出力
          </h4>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* 薬局指定 */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
              <div className="filter-group" style={{ flexGrow: 1, minWidth: 'auto' }}>
                <label htmlFor="csv-pharmacy-select">薬局を指定</label>
                <select 
                  id="csv-pharmacy-select"
                  className="input-control"
                  value={selectedPharmacyId}
                  onChange={(e) => setSelectedPharmacyId(e.target.value)}
                >
                  {pharmacies.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <button className="btn btn-secondary" onClick={exportPharmacyShifts} style={{ height: '38px' }}>
                <Download size={16} /> 出力
              </button>
            </div>

            {/* 薬剤師指定 */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
              <div className="filter-group" style={{ flexGrow: 1, minWidth: 'auto' }}>
                <label htmlFor="csv-pharmacist-select">薬剤師を指定</label>
                <select 
                  id="csv-pharmacist-select"
                  className="input-control"
                  value={selectedPharmacistId}
                  onChange={(e) => setSelectedPharmacistId(e.target.value)}
                >
                  {pharmacists.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <button className="btn btn-secondary" onClick={exportPharmacistShifts} style={{ height: '38px' }}>
                <Download size={16} /> 出力
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <div style={{ marginTop: '16px', padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        ※ CSVファイルは Microsoft Excel や Google スプレッドシート等の一般的な表計算ソフトで直接開くことができます。文字化け（UTF-8）対策を施して出力しています。
      </div>
    </div>
  );
};
