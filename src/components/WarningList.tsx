import React, { useState } from 'react';
import type { Warning, Shift, Pharmacy } from '../types';
import { AlertCircle, AlertTriangle, Search, ExternalLink } from 'lucide-react';

interface WarningListProps {
  warnings: Warning[];
  shifts: Shift[];
  pharmacies: Pharmacy[];
  onOpenEditModal: (date: string, pharmacyId: string, timeSlot: any) => void;
}

export const WarningList: React.FC<WarningListProps> = ({
  warnings,
  shifts,
  pharmacies,
  onOpenEditModal,
}) => {
  const [selectedMonth, setSelectedMonth] = useState('2026-07');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'error' | 'warning'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // 選択月のシフトIDリスト
  const monthlyShifts = shifts.filter(s => s.date.startsWith(selectedMonth));
  const monthlyShiftIds = new Set(monthlyShifts.map(s => s.id));

  // 警告の抽出と付加情報の結合
  const formattedWarnings = warnings
    .filter(w => monthlyShiftIds.has(w.shiftId))
    .map(w => {
      const shift = shifts.find(s => s.id === w.shiftId)!;
      const pharmacy = pharmacies.find(p => p.id === shift.pharmacyId);
      return {
        ...w,
        date: shift.date,
        dayOfWeek: shift.dayOfWeek,
        timeSlot: shift.timeSlot,
        pharmacyId: shift.pharmacyId,
        pharmacyName: pharmacy ? pharmacy.name : shift.pharmacyId,
      };
    });

  // フィルタリング
  const filteredWarnings = formattedWarnings.filter(w => {
    const matchesSeverity = filterSeverity === 'all' || w.severity === filterSeverity;
    const matchesSearch = 
      w.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.pharmacyName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSeverity && matchesSearch;
  });

  const getDayOfWeekLabel = (dayNum: number) => {
    return ['日', '月', '火', '水', '木', '金', '土'][dayNum];
  };

  const getSlotLabel = (slot: string) => {
    return slot === 'morning' ? '午前' : slot === 'afternoon' ? '午後' : '夕方';
  };

  return (
    <div>
      {/* フィルターパネル */}
      <div className="filters-panel">
        <div className="filter-group">
          <label htmlFor="warning-month">表示対象月</label>
          <input 
            type="month" 
            id="warning-month"
            className="input-control" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label htmlFor="warning-severity-select">重要度</label>
          <select 
            id="warning-severity-select"
            className="input-control"
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value as any)}
          >
            <option value="all">すべて</option>
            <option value="error">重大な警告のみ (Error)</option>
            <option value="warning">軽微な警告のみ (Warning)</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="warning-search-input">店舗名・メッセージ検索</label>
          <div style={{ position: 'relative' }}>
            <input 
              type="text" 
              id="warning-search-input"
              className="input-control" 
              placeholder="検索キーワード..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '32px' }}
            />
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-light)' }} />
          </div>
        </div>
      </div>

      {/* 警告一覧テーブル */}
      <div className="table-container">
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>
            {selectedMonth.replace('-', '年')}月 警告一覧 ({filteredWarnings.length}件検出)
          </h3>
        </div>

        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>重要度</th>
                <th>店舗名</th>
                <th>日時</th>
                <th>警告メッセージ</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredWarnings.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--success-color)', padding: '24px', fontWeight: 600 }}>
                    🎉 警告は検出されていません。すべてのシフト条件を満たしています。
                  </td>
                </tr>
              ) : (
                filteredWarnings.map(w => (
                  <tr key={w.id} style={{ backgroundColor: w.severity === 'error' ? '#fff5f5' : '#fffbeb' }}>
                    <td>
                      <span className={`badge ${w.severity === 'error' ? 'badge-error' : 'badge-warning'}`}>
                        {w.severity === 'error' ? (
                          <>
                            <AlertCircle size={12} style={{ marginRight: '4px' }} /> 重大
                          </>
                        ) : (
                          <>
                            <AlertTriangle size={12} style={{ marginRight: '4px' }} /> 注意
                          </>
                        )}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{w.pharmacyName}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {w.date} ({getDayOfWeekLabel(w.dayOfWeek)}) {getSlotLabel(w.timeSlot)}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: w.severity === 'error' ? 'var(--error-color)' : 'var(--warning-color)', fontWeight: 500 }}>
                      {w.message}
                    </td>
                    <td>
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: '6px 12px', fontSize: '0.75rem', backgroundColor: 'white' }}
                        onClick={() => onOpenEditModal(w.date, w.pharmacyId, w.timeSlot)}
                      >
                        <ExternalLink size={12} /> シフトを修正
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
