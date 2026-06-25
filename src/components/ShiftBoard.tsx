import React, { useState, useEffect } from 'react';
import type { Pharmacy, Pharmacist, Shift, Warning, TimeSlot } from '../types';
import { SLOT_HOURS, getWeekKey } from '../services/rules';
import { AlertCircle, UserPlus, Trash2, Printer, Check } from 'lucide-react';

interface ShiftBoardProps {
  pharmacies: Pharmacy[];
  pharmacists: Pharmacist[];
  shifts: Shift[];
  onSaveShifts: (shifts: Shift[]) => void;
  warnings: Warning[];
  initialEditShift?: { date: string; pharmacyId: string; timeSlot: TimeSlot } | null;
  onClearInitialEditShift?: () => void;
}

type ViewType = 'calendar' | 'pharmacy' | 'pharmacist' | 'daily';

export const ShiftBoard: React.FC<ShiftBoardProps> = ({
  pharmacies,
  pharmacists,
  shifts,
  onSaveShifts,
  warnings,
  initialEditShift,
  onClearInitialEditShift,
}) => {
  const [currentView, setCurrentView] = useState<ViewType>('pharmacy');
  const [selectedMonth, setSelectedMonth] = useState('2026-07');
  const [selectedPharmacyId, setSelectedPharmacyId] = useState(pharmacies[0]?.id || '');
  const [selectedPharmacistId, setSelectedPharmacistId] = useState(pharmacists[0]?.id || '');
  const [selectedDay, setSelectedDay] = useState(1); // 1〜31日

  // 手動編集用ステート
  const [editingShiftInfo, setEditingShiftInfo] = useState<{
    date: string;
    pharmacyId: string;
    timeSlot: TimeSlot;
  } | null>(null);
  const [shiftNotes, setShiftNotes] = useState('');

  // 外部からのジャンプ制御
  useEffect(() => {
    if (initialEditShift) {
      const { date, pharmacyId, timeSlot } = initialEditShift;
      const [y, m] = date.split('-');
      setSelectedMonth(`${y}-${m}`);
      setSelectedPharmacyId(pharmacyId);
      setCurrentView('pharmacy');

      setEditingShiftInfo({ date, pharmacyId, timeSlot });
      const existing = shifts.find(s => s.date === date && s.pharmacyId === pharmacyId && s.timeSlot === timeSlot);
      setShiftNotes(existing ? existing.notes : '');

      if (onClearInitialEditShift) {
        onClearInitialEditShift();
      }
    }
  }, [initialEditShift, shifts]);

  const year = parseInt(selectedMonth.split('-')[0]);
  const month = parseInt(selectedMonth.split('-')[1]);
  const daysInMonth = new Date(year, month, 0).getDate();

  // ヘルパー：日付文字列
  const getDateStr = (dayNum: number) => {
    return `${year}-${month.toString().padStart(2, '0')}-${dayNum.toString().padStart(2, '0')}`;
  };

  // 指定のシフト枠 (日付・薬局・スロット) を検索または空枠を返す
  const findOrCreateShift = (dateStr: string, phId: string, slot: TimeSlot): Shift => {
    const dayOfWeek = new Date(dateStr).getDay();
    const existing = shifts.find(s => s.date === dateStr && s.pharmacyId === phId && s.timeSlot === slot);
    if (existing) return existing;
    return {
      id: `sh-temp-${phId}-${dateStr}-${slot}`,
      date: dateStr,
      dayOfWeek,
      pharmacyId: phId,
      timeSlot: slot,
      pharmacistIds: [],
      notes: '',
    };
  };

  // そのシフトの特定の警告
  const getShiftWarnings = (shiftId: string) => {
    return warnings.filter(w => w.shiftId === shiftId);
  };

  // セルの警告状態 (error | warning | none)
  const getCellAlertState = (dateStr: string, phId: string, slot: TimeSlot): 'error' | 'warning' | 'none' => {
    const shift = shifts.find(s => s.date === dateStr && s.pharmacyId === phId && s.timeSlot === slot);
    if (!shift) {
      // 割り当てなしで、必要人数が1名以上なら error (人員不足)
      const dayOfWeek = new Date(dateStr).getDay();
      const ph = pharmacies.find(p => p.id === phId);
      const req = ph?.requiredStaffByTimeSlot[dayOfWeek]?.[slot] ?? 0;
      return req > 0 ? 'error' : 'none';
    }
    const ws = getShiftWarnings(shift.id);
    if (ws.some(w => w.severity === 'error')) return 'error';
    if (ws.some(w => w.severity === 'warning')) return 'warning';
    return 'none';
  };

  // 手動編集モーダルを開く
  const handleOpenEditModal = (dateStr: string, phId: string, slot: TimeSlot) => {
    const shift = findOrCreateShift(dateStr, phId, slot);
    setEditingShiftInfo({ date: dateStr, pharmacyId: phId, timeSlot: slot });
    setShiftNotes(shift.notes);
  };

  // 薬剤師の割当追加・削除
  const handleUpdateShiftAssignment = (pharmacistId: string, action: 'add' | 'remove') => {
    if (!editingShiftInfo) return;
    const { date, pharmacyId, timeSlot } = editingShiftInfo;

    const existingIndex = shifts.findIndex(
      s => s.date === date && s.pharmacyId === pharmacyId && s.timeSlot === timeSlot
    );

    let updatedShifts = [...shifts];
    let targetShift: Shift;

    if (existingIndex >= 0) {
      targetShift = { ...shifts[existingIndex] };
    } else {
      const dayOfWeek = new Date(date).getDay();
      targetShift = {
        id: `sh-${Date.now()}`,
        date,
        dayOfWeek,
        pharmacyId,
        timeSlot,
        pharmacistIds: [],
        notes: '',
      };
    }

    if (action === 'add') {
      if (!targetShift.pharmacistIds.includes(pharmacistId)) {
        targetShift.pharmacistIds = [...targetShift.pharmacistIds, pharmacistId];
      }
    } else {
      targetShift.pharmacistIds = targetShift.pharmacistIds.filter(id => id !== pharmacistId);
    }

    // メモもセット
    targetShift.notes = shiftNotes;

    if (existingIndex >= 0) {
      updatedShifts[existingIndex] = targetShift;
    } else {
      updatedShifts.push(targetShift);
    }

    // 空のシフトはリストから削除してキレイにする
    updatedShifts = updatedShifts.filter(s => s.pharmacistIds.length > 0 || s.notes !== '');

    onSaveShifts(updatedShifts);
  };

  // メモの保存
  const handleSaveNotes = () => {
    if (!editingShiftInfo) return;
    const { date, pharmacyId, timeSlot } = editingShiftInfo;

    const existingIndex = shifts.findIndex(
      s => s.date === date && s.pharmacyId === pharmacyId && s.timeSlot === timeSlot
    );

    let updatedShifts = [...shifts];

    if (existingIndex >= 0) {
      const targetShift = { ...shifts[existingIndex], notes: shiftNotes };
      updatedShifts[existingIndex] = targetShift;
    } else if (shiftNotes.trim() !== '') {
      const dayOfWeek = new Date(date).getDay();
      updatedShifts.push({
        id: `sh-${Date.now()}`,
        date,
        dayOfWeek,
        pharmacyId,
        timeSlot,
        pharmacistIds: [],
        notes: shiftNotes,
      });
    }

    onSaveShifts(updatedShifts);
    alert('備考を保存しました。');
  };

  // 印刷トリガー
  const handlePrint = () => {
    window.print();
  };

  // モーダル表示時に候補者の適合チェック＆ソート
  // 候補者の条件チェック
  const getCandidatePharmacists = () => {
    if (!editingShiftInfo) return [];
    const { date, pharmacyId, timeSlot } = editingShiftInfo;
    const dayOfWeek = new Date(date).getDay();
    const ph = pharmacies.find(p => p.id === pharmacyId)!;
    const slotHours = SLOT_HOURS[timeSlot];
    const weekKey = getWeekKey(date);

    // 既に当月に割り当てられている時間数集計
    const monthlyHours = new Map<string, number>();
    const weeklyHours = new Map<string, number>();

    shifts.forEach(s => {
      const sHours = SLOT_HOURS[s.timeSlot];
      const sWeekKey = getWeekKey(s.date);
      s.pharmacistIds.forEach(id => {
        if (s.date.startsWith(selectedMonth)) {
          monthlyHours.set(id, (monthlyHours.get(id) || 0) + sHours);
        }
        if (sWeekKey === weekKey) {
          weeklyHours.set(id, (weeklyHours.get(id) || 0) + sHours);
        }
      });
    });

    return pharmacists.map(phr => {
      let isAvailable = true;
      let reasonUnavailable = '';
      let isPreferred = false;
      let isAvoid = phr.avoidLocations.includes(pharmacyId);
      
      // 1. スケジュール可能か
      const isDayAvailable = phr.availableDays.includes(dayOfWeek);
      const isSlotAvailable = phr.availableTimeSlots.includes(timeSlot);
      const isUnavailableDay = phr.unavailableDays.includes(dayOfWeek);
      const isUnavailableSlot = phr.unavailableTimeSlots[dayOfWeek]?.includes(timeSlot) ?? false;

      if (!isDayAvailable || !isSlotAvailable || isUnavailableDay || isUnavailableSlot) {
        isAvailable = false;
        reasonUnavailable = 'スケジュール対象外';
      }

      // 2. 同一日時での重複勤務
      const isDuplicate = shifts.some(
        s => s.date === date && s.timeSlot === timeSlot && s.pharmacistIds.includes(phr.id) && s.pharmacyId !== pharmacyId
      );
      if (isDuplicate) {
        isAvailable = false;
        reasonUnavailable = '他店で重複勤務中';
      }

      // 3. 希望合致
      if (phr.preferredDays.includes(dayOfWeek) || phr.preferredTimeSlots.includes(timeSlot)) {
        isPreferred = true;
      }

      // 4. 時間超過
      const curWeekHrs = weeklyHours.get(phr.id) || 0;
      const curMonHrs = monthlyHours.get(phr.id) || 0;
      const isWeeklyOver = curWeekHrs + slotHours > phr.maxWeeklyHours;
      const isMonthlyOver = curMonHrs + slotHours > phr.maxMonthlyHours;

      // 5. 専門性一致
      const specMatch = phr.specialties.some(s => ph.specialties.includes(s));

      // スコア計算
      let score = 0;
      if (!isAvailable) score -= 10000;
      if (isAvoid) score -= 100;
      if (isPreferred) score += 30;
      if (specMatch) score += 40;
      if (isWeeklyOver || isMonthlyOver) score -= 500;
      if (phr.preferredLocations.includes(pharmacyId)) score += 50;

      return {
        pharmacist: phr,
        isAvailable,
        reasonUnavailable,
        isPreferred,
        isAvoid,
        isWeeklyOver,
        isMonthlyOver,
        specMatch,
        curWeekHrs,
        curMonHrs,
        score
      };
    }).sort((a, b) => b.score - a.score);
  };

  const candidates = getCandidatePharmacists();

  return (
    <div className="shift-board-container">
      {/* ビュー・対象月・薬局等の切り替えパネル */}
      <div className="filters-panel no-print" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <div className="filter-group">
            <label htmlFor="board-month">表示対象月</label>
            <input 
              type="month" 
              id="board-month"
              className="input-control" 
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="board-view-select">表示切替</label>
            <select 
              id="board-view-select"
              className="input-control"
              value={currentView}
              onChange={(e) => setCurrentView(e.target.value as ViewType)}
            >
              <option value="pharmacy">薬局別 (時間帯別カレンダー)</option>
              <option value="pharmacist">薬剤師別 (月間予定一覧)</option>
              <option value="calendar">月間カレンダー (統合)</option>
              <option value="daily">日別配置 (全店舗一覧)</option>
            </select>
          </div>

          {currentView === 'pharmacy' && (
            <div className="filter-group">
              <label htmlFor="board-pharmacy-select">対象薬局</label>
              <select 
                id="board-pharmacy-select"
                className="input-control"
                value={selectedPharmacyId}
                onChange={(e) => setSelectedPharmacyId(e.target.value)}
              >
                {pharmacies.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          {currentView === 'pharmacist' && (
            <div className="filter-group">
              <label htmlFor="board-pharmacist-select">対象薬剤師</label>
              <select 
                id="board-pharmacist-select"
                className="input-control"
                value={selectedPharmacistId}
                onChange={(e) => setSelectedPharmacistId(e.target.value)}
              >
                {pharmacists.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.employmentType})</option>
                ))}
              </select>
            </div>
          )}

          {currentView === 'daily' && (
            <div className="filter-group">
              <label htmlFor="board-day-select">表示日</label>
              <select 
                id="board-day-select"
                className="input-control"
                value={selectedDay}
                onChange={(e) => setSelectedDay(Number(e.target.value))}
              >
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => (
                  <option key={d} value={d}>{d}日</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <button className="btn btn-secondary" onClick={handlePrint} style={{ marginTop: '16px' }}>
          <Printer size={16} /> 印刷用表示 / 印刷
        </button>
      </div>

      {/* --- 1. 薬局別表示 (日付×時間帯) --- */}
      {currentView === 'pharmacy' && selectedPharmacyId && (
        <div className="table-container">
          <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {pharmacies.find(p => p.id === selectedPharmacyId)?.name} シフト表 ({selectedMonth.replace('-', '年')}月)
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>
              ※枠をクリックすると、薬剤師の割り当てを追加・変更・削除できます。
            </span>
          </div>
          <div className="table-responsive">
            <table className="shift-grid-table">
              <thead>
                <tr>
                  <th>日付</th>
                  <th>午前 (4h)</th>
                  <th>午後 (4h)</th>
                  <th>夕方 (3h)</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(dayNum => {
                  const dateStr = getDateStr(dayNum);
                  const dateObj = new Date(dateStr);
                  const dayOfWeek = dateObj.getDay();
                  const dayLabel = `${dayNum}日(${['日', '月', '火', '水', '木', '金', '土'][dayOfWeek]})`;
                  
                  const ph = pharmacies.find(p => p.id === selectedPharmacyId)!;
                  const isOpen = ph.openDays.includes(dayOfWeek);

                  if (!isOpen) {
                    return (
                      <tr key={dayNum} style={{ backgroundColor: '#f1f5f9' }}>
                        <td style={{ fontWeight: 600, textAlign: 'center' }}>{dayLabel}</td>
                        <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-light)', fontStyle: 'italic', padding: '12px' }}>
                          休業日
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={dayNum}>
                      <td style={{ fontWeight: 600, textAlign: 'center' }}>
                        <span className={dayOfWeek === 0 ? 'calendar-day-sun' : dayOfWeek === 6 ? 'calendar-day-sat' : ''}>
                          {dayLabel}
                        </span>
                      </td>
                      {(['morning', 'afternoon', 'evening'] as TimeSlot[]).map(slot => {
                        const shift = findOrCreateShift(dateStr, selectedPharmacyId, slot);
                        const alertState = getCellAlertState(dateStr, selectedPharmacyId, slot);
                        const reqStaff = ph.requiredStaffByTimeSlot[dayOfWeek]?.[slot] ?? 0;

                        if (reqStaff === 0) {
                          return <td key={slot} style={{ backgroundColor: '#f8fafc' }} />;
                        }

                        const alertClass = alertState === 'error' ? 'shift-cell-error' : alertState === 'warning' ? 'shift-cell-warning' : '';
                        const shiftWarnings = getShiftWarnings(shift.id);

                        return (
                          <td 
                            key={slot} 
                            className={`shift-grid-cell-interactive ${alertClass}`}
                            onClick={() => handleOpenEditModal(dateStr, selectedPharmacyId, slot)}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                              <span>必要: {reqStaff}名</span>
                              {shiftWarnings.length > 0 && (
                                <span style={{ color: alertState === 'error' ? 'var(--error-color)' : 'var(--warning-color)' }} title={shiftWarnings.map(w => w.message).join('\n')}>
                                  ⚠️ {shiftWarnings.length}
                                </span>
                              )}
                            </div>

                            {shift.pharmacistIds.length === 0 ? (
                              <div className="shift-cell-empty">未割当</div>
                            ) : (
                              <div className="shift-assigned-names">
                                {shift.pharmacistIds.map(pid => {
                                  const name = pharmacists.find(p => p.id === pid)?.name || pid;
                                  return (
                                    <span key={pid} className="shift-assigned-name">
                                      {name}
                                    </span>
                                  );
                                })}
                              </div>
                            )}

                            {shift.notes && (
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-light)', borderTop: '1px dashed var(--border-color)', marginTop: '4px', paddingTop: '2px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                📝 {shift.notes}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- 2. 薬剤師別表示 (薬剤師×日付) --- */}
      {currentView === 'pharmacist' && selectedPharmacistId && (
        <div className="table-container">
          <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {pharmacists.find(p => p.id === selectedPharmacistId)?.name} 月間シフトカレンダー ({selectedMonth.replace('-', '年')}月)
            </h3>
          </div>
          <div className="table-responsive">
            <table className="shift-grid-table">
              <thead>
                <tr>
                  <th>日付</th>
                  <th>アサイン店・時間帯</th>
                  <th>勤務可能曜日/時間帯</th>
                  <th>希望曜日/時間帯</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(dayNum => {
                  const dateStr = getDateStr(dayNum);
                  const dateObj = new Date(dateStr);
                  const dayOfWeek = dateObj.getDay();
                  const dayLabel = `${dayNum}日(${['日', '月', '火', '水', '木', '金', '土'][dayOfWeek]})`;
                  
                  const phr = pharmacists.find(p => p.id === selectedPharmacistId)!;

                  // その日にこの薬剤師がアサインされているシフトを全て抽出
                  const phrShifts = shifts.filter(
                    s => s.date === dateStr && s.pharmacistIds.includes(selectedPharmacistId)
                  );

                  const isAvailableDay = phr.availableDays.includes(dayOfWeek);
                  const isUnavailableDay = phr.unavailableDays.includes(dayOfWeek);

                  return (
                    <tr key={dayNum} style={{ backgroundColor: !isAvailableDay || isUnavailableDay ? '#f8fafc' : 'white' }}>
                      <td style={{ fontWeight: 600, textAlign: 'center' }}>
                        <span className={dayOfWeek === 0 ? 'calendar-day-sun' : dayOfWeek === 6 ? 'calendar-day-sat' : ''}>
                          {dayLabel}
                        </span>
                      </td>
                      <td>
                        {phrShifts.length === 0 ? (
                          <span style={{ color: 'var(--text-light)', fontStyle: 'italic', fontSize: '0.8rem' }}>休み</span>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {phrShifts.map(s => {
                              const phName = pharmacies.find(p => p.id === s.pharmacyId)?.name || s.pharmacyId;
                              const slotLabel = s.timeSlot === 'morning' ? '午前' : s.timeSlot === 'afternoon' ? '午後' : '夕方';
                              const cellAlert = getCellAlertState(s.date, s.pharmacyId, s.timeSlot);
                              
                              return (
                                <div 
                                  key={s.id} 
                                  className={`shift-assigned-name ${cellAlert === 'error' ? 'badge-error' : cellAlert === 'warning' ? 'badge-warning' : ''}`}
                                  style={{ padding: '6px', borderRadius: '6px', cursor: 'pointer' }}
                                  onClick={() => handleOpenEditModal(s.date, s.pharmacyId, s.timeSlot)}
                                >
                                  {phName} / {slotLabel}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {isUnavailableDay ? (
                          <span style={{ color: 'var(--error-color)', fontWeight: 600 }}>不可</span>
                        ) : isAvailableDay ? (
                          <span>可能 ({phr.availableTimeSlots.map(t => t === 'morning' ? '午前' : t === 'afternoon' ? '午後' : '夕方').join(', ')})</span>
                        ) : (
                          <span style={{ color: 'var(--text-light)' }}>対象外</span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {phr.preferredDays.includes(dayOfWeek) && (
                          <span className="badge badge-success" style={{ marginRight: '4px' }}>希望日</span>
                        )}
                        {phr.preferredTimeSlots.length > 0 && (
                          <span>希望帯: {phr.preferredTimeSlots.map(t => t === 'morning' ? '午前' : t === 'afternoon' ? '午後' : '夕方').join(', ')}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- 3. 月間カレンダー表示 (統合) --- */}
      {currentView === 'calendar' && (
        <div className="table-container">
          <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              月間統合カレンダー ({selectedMonth.replace('-', '年')}月)
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              ※すべての薬局のアサイン状況を日付順に統合して表示します。
            </span>
          </div>

          <div className="calendar-grid">
            {['日', '月', '火', '水', '木', '金', '土'].map(w => (
              <div key={w} className="calendar-header-cell">{w}曜日</div>
            ))}
            
            {/* カレンダーの日付埋め */}
            {(() => {
              const cells = [];
              const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
              
              // 空セル埋め
              for (let i = 0; i < firstDayOfWeek; i++) {
                cells.push(<div key={`empty-${i}`} className="calendar-cell" style={{ backgroundColor: '#f8fafc' }} />);
              }

              // 日付セル
              for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
                const dateStr = getDateStr(dayNum);
                const dateObj = new Date(dateStr);
                const dayOfWeek = dateObj.getDay();
                
                // その日のシフト
                const dailyShifts = shifts.filter(s => s.date === dateStr);

                cells.push(
                  <div key={dayNum} className="calendar-cell">
                    <div className={`calendar-day-num ${dayOfWeek === 0 ? 'calendar-day-sun' : dayOfWeek === 6 ? 'calendar-day-sat' : ''}`}>
                      {dayNum}日
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px', overflowY: 'auto', maxHeight: '110px' }}>
                      {dailyShifts.map(s => {
                        const ph = pharmacies.find(p => p.id === s.pharmacyId);
                        const phName = ph ? ph.name.replace('薬局', '') : s.pharmacyId;
                        const slotLabel = s.timeSlot === 'morning' ? '前' : s.timeSlot === 'afternoon' ? '後' : '夕';
                        const cellAlert = getCellAlertState(s.date, s.pharmacyId, s.timeSlot);

                        return (
                          <div 
                            key={s.id} 
                            className={`calendar-slot-item ${cellAlert === 'error' ? 'shift-cell-error' : cellAlert === 'warning' ? 'shift-cell-warning' : ''}`}
                            onClick={() => handleOpenEditModal(dateStr, s.pharmacyId, s.timeSlot)}
                            style={{ cursor: 'pointer', padding: '2px 4px', fontSize: '0.7rem' }}
                            title={`${ph?.name} [${slotLabel}] アサイン: ${s.pharmacistIds.map(id => pharmacists.find(p => p.id === id)?.name).join(', ')}`}
                          >
                            <span style={{ fontWeight: 600 }}>{phName}({slotLabel})</span>
                            <span>{s.pharmacistIds.length}名</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }
              
              return cells;
            })()}
          </div>
        </div>
      )}

      {/* --- 4. 日別配置表示 --- */}
      {currentView === 'daily' && (
        <div className="table-container">
          <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
              {selectedMonth.replace('-', '年')}月 {selectedDay}日 配置詳細一覧
            </h3>
          </div>
          <div className="table-responsive">
            <table className="shift-grid-table">
              <thead>
                <tr>
                  <th>薬局名</th>
                  <th>午前 (morning)</th>
                  <th>午後 (afternoon)</th>
                  <th>夕方 (evening)</th>
                </tr>
              </thead>
              <tbody>
                {pharmacies.map(ph => {
                  const dateStr = getDateStr(selectedDay);
                  const dateObj = new Date(dateStr);
                  const dayOfWeek = dateObj.getDay();
                  const isOpen = ph.openDays.includes(dayOfWeek);

                  if (!isOpen) {
                    return (
                      <tr key={ph.id} style={{ backgroundColor: '#f1f5f9' }}>
                        <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{ph.name}</td>
                        <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-light)', fontStyle: 'italic' }}>
                          店舗休業日
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={ph.id}>
                      <td style={{ fontWeight: 600, color: 'var(--primary-color)' }}>{ph.name}</td>
                      {(['morning', 'afternoon', 'evening'] as TimeSlot[]).map(slot => {
                        const shift = findOrCreateShift(dateStr, ph.id, slot);
                        const alertState = getCellAlertState(dateStr, ph.id, slot);
                        const reqStaff = ph.requiredStaffByTimeSlot[dayOfWeek]?.[slot] ?? 0;

                        if (reqStaff === 0) {
                          return <td key={slot} style={{ backgroundColor: '#f8fafc' }} />;
                        }

                        const alertClass = alertState === 'error' ? 'shift-cell-error' : alertState === 'warning' ? 'shift-cell-warning' : '';
                        const shiftWarnings = getShiftWarnings(shift.id);

                        return (
                          <td 
                            key={slot} 
                            className={`shift-grid-cell-interactive ${alertClass}`}
                            onClick={() => handleOpenEditModal(dateStr, ph.id, slot)}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                              <span>必要: {reqStaff}名</span>
                              {shiftWarnings.length > 0 && (
                                <span style={{ color: 'var(--error-color)', fontWeight: 'bold' }}>
                                  ⚠️ {shiftWarnings.length}
                                </span>
                              )}
                            </div>

                            {shift.pharmacistIds.length === 0 ? (
                              <div className="shift-cell-empty">未割当</div>
                            ) : (
                              <div className="shift-assigned-names">
                                {shift.pharmacistIds.map(pid => {
                                  const name = pharmacists.find(p => p.id === pid)?.name || pid;
                                  return (
                                    <span key={pid} className="shift-assigned-name">
                                      {name}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- 手動修正モーダルダイアログ --- */}
      {editingShiftInfo && (() => {
        const { date, pharmacyId, timeSlot } = editingShiftInfo;
        const ph = pharmacies.find(p => p.id === pharmacyId)!;
        const slotLabel = timeSlot === 'morning' ? '午前' : timeSlot === 'afternoon' ? '午後' : '夕方';
        const shift = findOrCreateShift(date, pharmacyId, timeSlot);
        const shiftWarnings = getShiftWarnings(shift.id);

        return (
          <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: '780px' }}>
              <div className="modal-header">
                <h3>シフト割当の編集・手動修正</h3>
                <button type="button" className="btn btn-secondary" style={{ padding: '4px' }} onClick={() => setEditingShiftInfo(null)}>
                  ✕
                </button>
              </div>

              <div className="modal-body" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
                {/* 対象情報 */}
                <div style={{ display: 'flex', gap: '16px', padding: '16px', backgroundColor: '#eef2ff', borderRadius: '12px', marginBottom: '20px' }}>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>日時</span>
                    <p style={{ fontWeight: 600 }}>{date} ({slotLabel})</p>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>薬局名</span>
                    <p style={{ fontWeight: 600, color: 'var(--primary-color)' }}>{ph.name}</p>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>必要スキル</span>
                    <p style={{ fontWeight: 600 }}>{ph.requiredSkills.map(s => s === 'manager' ? '管理薬剤師' : s === 'alone' ? '一人薬剤師' : '在宅').join(', ') || 'なし'}</p>
                  </div>
                </div>

                {/* 警告表示 */}
                {shiftWarnings.length > 0 && (
                  <div style={{ padding: '16px', backgroundColor: 'var(--error-bg)', borderRadius: '12px', border: '1px solid var(--error-border)', marginBottom: '20px' }}>
                    <h4 style={{ color: 'var(--error-color)', fontWeight: 600, fontSize: '0.85rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <AlertCircle size={16} /> このアサインに関する警告
                    </h4>
                    <ul style={{ paddingLeft: '20px', color: 'var(--text-primary)', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {shiftWarnings.map(w => (
                        <li key={w.id} style={{ color: w.severity === 'error' ? 'var(--error-color)' : 'var(--warning-color)' }}>
                          <strong>[{w.severity === 'error' ? '重大' : '注意'}]</strong> {w.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  {/* 現在のアサインリスト */}
                  <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px' }}>
                    <h4 style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      現在割り当てられている薬剤師 ({shift.pharmacistIds.length}名)
                    </h4>
                    
                    {shift.pharmacistIds.length === 0 ? (
                      <p style={{ fontStyle: 'italic', color: 'var(--text-light)', fontSize: '0.8rem', textAlign: 'center', padding: '16px' }}>
                        割り当てられている薬剤師はいません（人員不足）。
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {shift.pharmacistIds.map(pid => {
                          const phr = pharmacists.find(p => p.id === pid);
                          if (!phr) return null;
                          return (
                            <div key={pid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', backgroundColor: 'white', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                              <div>
                                <p style={{ fontWeight: 600, fontSize: '0.85rem' }}>{phr.name}</p>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                  {phr.employmentType} | {phr.yearsOfExperience}年目
                                </span>
                              </div>
                              <button 
                                type="button" 
                                className="btn btn-danger" 
                                style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                onClick={() => handleUpdateShiftAssignment(pid, 'remove')}
                              >
                                <Trash2 size={12} /> 解除
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 備考入力欄 */}
                    <div style={{ marginTop: '20px' }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>シフト備考・引き継ぎ事項</label>
                      <textarea 
                        className="input-control" 
                        rows={3} 
                        value={shiftNotes} 
                        onChange={(e) => setShiftNotes(e.target.value)}
                        placeholder="例: この日は処方箋多数見込みのため残業可能性あり..."
                        style={{ width: '100%', fontSize: '0.8rem' }}
                      />
                      <button 
                        type="button" 
                        className="btn btn-secondary" 
                        style={{ width: '100%', marginTop: '8px', padding: '6px 12px', fontSize: '0.8rem' }}
                        onClick={handleSaveNotes}
                      >
                        備考を保存
                      </button>
                    </div>
                  </div>

                  {/* 割り当て候補者リスト（適合度順） */}
                  <div style={{ padding: '16px', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: '12px', display: 'flex', flexDirection: 'column' }}>
                    <h4 style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '12px' }}>
                      割り当て可能な候補者リスト（適合度順）
                    </h4>
                    
                    <div style={{ flexGrow: 1, overflowY: 'auto', maxHeight: '420px', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px' }}>
                      {candidates.map(({ pharmacist: p, isAvailable, reasonUnavailable, isPreferred, isAvoid, isWeeklyOver, isMonthlyOver, specMatch, curWeekHrs, curMonHrs }) => {
                        const isAssigned = shift.pharmacistIds.includes(p.id);

                        return (
                          <div 
                            key={p.id} 
                            style={{ 
                              padding: '10px', 
                              backgroundColor: isAssigned ? '#e0e7ff' : '#f8fafc',
                              border: isAssigned ? '1px solid var(--border-focus)' : '1px solid var(--border-color)',
                              borderRadius: '8px', 
                              opacity: isAvailable ? 1 : 0.6,
                              display: 'flex', 
                              justifyContent: 'space-between', 
                              alignItems: 'center' 
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', maxWidth: '75%' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{p.name}</span>
                                <span className={`badge ${
                                  p.employmentType === '正社員' ? 'badge-info' : p.employmentType === 'パート' ? 'badge-success' : 'badge-warning'
                                }`} style={{ fontSize: '0.65rem', padding: '2px 6px' }}>{p.employmentType}</span>
                              </div>
                              
                              {/* 適合バッジ */}
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                                {specMatch && <span className="badge badge-success" style={{ fontSize: '0.6rem', padding: '1px 4px' }}>専門性一致</span>}
                                {isPreferred && <span className="badge badge-info" style={{ fontSize: '0.6rem', padding: '1px 4px' }}>希望条件◯</span>}
                                {isAvoid && <span className="badge badge-warning" style={{ fontSize: '0.6rem', padding: '1px 4px' }}>避けたい店</span>}
                                {isWeeklyOver && <span className="badge badge-error" style={{ fontSize: '0.6rem', padding: '1px 4px' }}>週時間超過</span>}
                                {isMonthlyOver && <span className="badge badge-error" style={{ fontSize: '0.6rem', padding: '1px 4px' }}>月時間超過</span>}
                              </div>

                              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                                当月勤務: {curMonHrs}h / 週: {curWeekHrs}h
                              </span>

                              {!isAvailable && (
                                <span style={{ fontSize: '0.7rem', color: 'var(--error-color)', fontWeight: 600 }}>
                                  ⚠️ 割当不可: {reasonUnavailable}
                                </span>
                              )}
                            </div>

                            <button 
                              type="button" 
                              className={`btn ${isAssigned ? 'btn-secondary' : 'btn-primary'}`}
                              style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                              onClick={() => handleUpdateShiftAssignment(p.id, isAssigned ? 'remove' : 'add')}
                            >
                              {isAssigned ? (
                                <>
                                  <Check size={12} /> 解除
                                </>
                              ) : (
                                <>
                                  <UserPlus size={12} /> 割当
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingShiftInfo(null)}>
                  閉じる
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
