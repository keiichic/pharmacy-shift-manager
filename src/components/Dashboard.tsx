import React, { useState } from 'react';
import type { Pharmacy, Pharmacist, Shift, Warning } from '../types';
import { 
  Building2, 
  Users, 
  AlertCircle, 
  AlertTriangle,
  Clock, 
  Copy,
  CalendarCheck,
  CheckCircle2
} from 'lucide-react';

interface DashboardProps {
  pharmacies: Pharmacy[];
  pharmacists: Pharmacist[];
  shifts: Shift[];
  warnings: Warning[];
}

export const Dashboard: React.FC<DashboardProps> = ({
  pharmacies,
  pharmacists,
  shifts,
  warnings,
}) => {
  // 選択月 (YYYY-MM)
  const [selectedMonth, setSelectedMonth] = useState('2026-07');

  // 選択月でフィルタリングしたシフトと警告
  const monthlyShifts = shifts.filter(s => s.date.startsWith(selectedMonth));
  const monthlyShiftIds = new Set(monthlyShifts.map(s => s.id));
  const monthlyWarnings = warnings.filter(w => monthlyShiftIds.has(w.shiftId));

  // 各種警告数のカウント
  const understaffedCount = monthlyWarnings.filter(w => w.type === 'understaffed').length;
  const skillCount = monthlyWarnings.filter(w => w.type === 'missing_skill').length;
  const notPreferredCount = monthlyWarnings.filter(w => w.type === 'not_preferred').length;
  
  // 勤務時間超過警告 (週・月)
  const overHoursCount = monthlyWarnings.filter(w => w.type === 'weekly_over' || w.type === 'monthly_over').length;
  // 重複勤務警告
  const duplicateCount = monthlyWarnings.filter(w => w.type === 'duplicate').length;

  // 人員不足日数とスキル不足日数のユニーク日数をカウント
  const understaffedDays = new Set(
    monthlyWarnings.filter(w => w.type === 'understaffed').map(w => {
      const shift = monthlyShifts.find(s => s.id === w.shiftId);
      return shift ? shift.date : '';
    }).filter(d => d !== '')
  ).size;

  const skillMissingDays = new Set(
    monthlyWarnings.filter(w => w.type === 'missing_skill').map(w => {
      const shift = monthlyShifts.find(s => s.id === w.shiftId);
      return shift ? shift.date : '';
    }).filter(d => d !== '')
  ).size;

  // シフト作成進捗率の計算
  // 1. その月の開局日における必要総スロット数を計算
  const year = parseInt(selectedMonth.split('-')[0]);
  const month = parseInt(selectedMonth.split('-')[1]);
  const daysInMonth = new Date(year, month, 0).getDate();
  
  let totalRequiredSlots = 0;
  let filledSlots = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateObj = new Date(year, month - 1, day);
    const dayOfWeek = dateObj.getDay();

    pharmacies.forEach(ph => {
      if (ph.openDays.includes(dayOfWeek)) {
        const req = ph.requiredStaffByTimeSlot[dayOfWeek];
        if (req) {
          totalRequiredSlots += (req.morning || 0) + (req.afternoon || 0) + (req.evening || 0);
        }
      }
    });
  }

  // 実際に割り当てられた人数
  monthlyShifts.forEach(s => {
    filledSlots += s.pharmacistIds.length;
  });

  const progressPercent = totalRequiredSlots > 0 
    ? Math.min(100, Math.round((filledSlots / totalRequiredSlots) * 100)) 
    : 0;

  return (
    <div>
      {/* 選択月の切り替え */}
      <div className="filters-panel" style={{ justifyContent: 'space-between' }}>
        <div className="filter-group">
          <label htmlFor="dashboard-month">対象月を選択</label>
          <input 
            type="month" 
            id="dashboard-month"
            className="input-control" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <span className="badge badge-info">対象月: {selectedMonth.replace('-', '年')}月</span>
        </div>
      </div>

      {/* 基本統計グリッド */}
      <div className="grid-cols-4">
        <div className="metric-card">
          <div className="metric-icon" style={{ backgroundColor: '#e0f2fe', color: '#0284c7' }}>
            <Building2 size={24} />
          </div>
          <div className="metric-info">
            <h3>登録薬局数</h3>
            <div className="value">{pharmacies.length} <span style={{ fontSize: '1rem', fontWeight: 500 }}>店舗</span></div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ backgroundColor: '#e0e7ff', color: '#4f46e5' }}>
            <Users size={24} />
          </div>
          <div className="metric-info">
            <h3>登録薬剤師数</h3>
            <div className="value">{pharmacists.length} <span style={{ fontSize: '1rem', fontWeight: 500 }}>名</span></div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ backgroundColor: '#d1fae5', color: '#059669' }}>
            <CalendarCheck size={24} />
          </div>
          <div className="metric-info">
            <h3>シフト作成状況</h3>
            <div className="value">{progressPercent}% <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>({filledSlots}/{totalRequiredSlots})</span></div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ backgroundColor: monthlyWarnings.length > 0 ? '#fee2e2' : '#d1fae5', color: monthlyWarnings.length > 0 ? '#dc2626' : '#059669' }}>
            {monthlyWarnings.length > 0 ? <AlertCircle size={24} /> : <CheckCircle2 size={24} />}
          </div>
          <div className="metric-info">
            <h3>当月警告総数</h3>
            <div className="value" style={{ color: monthlyWarnings.length > 0 ? 'var(--error-color)' : 'var(--success-color)' }}>
              {monthlyWarnings.length} <span style={{ fontSize: '1rem', fontWeight: 500 }}>件</span>
            </div>
          </div>
        </div>
      </div>

      {/* 警告サマリーグリッド */}
      <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.25rem', marginBottom: '16px', fontWeight: 600 }}>シフト警告サマリー</h3>
      <div className="grid-cols-4">
        {/* 人員不足 */}
        <div className="metric-card" style={{ borderColor: understaffedDays > 0 ? 'var(--error-border)' : 'var(--border-color)' }}>
          <div className="metric-icon" style={{ backgroundColor: understaffedDays > 0 ? '#fee2e2' : '#f8fafc', color: understaffedDays > 0 ? '#ef4444' : '#94a3b8' }}>
            <AlertCircle size={24} />
          </div>
          <div className="metric-info">
            <h3>人員不足がある日数</h3>
            <div className="value">{understaffedDays} <span style={{ fontSize: '1rem', fontWeight: 500 }}>日 ({understaffedCount}枠)</span></div>
          </div>
        </div>

        {/* 必須スキル不足 */}
        <div className="metric-card" style={{ borderColor: skillMissingDays > 0 ? 'var(--error-border)' : 'var(--border-color)' }}>
          <div className="metric-icon" style={{ backgroundColor: skillMissingDays > 0 ? '#fee2e2' : '#f8fafc', color: skillMissingDays > 0 ? '#ef4444' : '#94a3b8' }}>
            <AlertTriangle size={24} />
          </div>
          <div className="metric-info">
            <h3>スキル不足がある日数</h3>
            <div className="value">{skillMissingDays} <span style={{ fontSize: '1rem', fontWeight: 500 }}>日 ({skillCount}枠)</span></div>
          </div>
        </div>

        {/* 労働時間超過 */}
        <div className="metric-card" style={{ borderColor: overHoursCount > 0 ? 'var(--error-border)' : 'var(--border-color)' }}>
          <div className="metric-icon" style={{ backgroundColor: overHoursCount > 0 ? '#fee2e2' : '#f8fafc', color: overHoursCount > 0 ? '#ef4444' : '#94a3b8' }}>
            <Clock size={24} />
          </div>
          <div className="metric-info">
            <h3>勤務時間超過の警告数</h3>
            <div className="value">{overHoursCount} <span style={{ fontSize: '1rem', fontWeight: 500 }}>件</span></div>
          </div>
        </div>

        {/* 重複勤務 */}
        <div className="metric-card" style={{ borderColor: duplicateCount > 0 ? 'var(--error-border)' : 'var(--border-color)' }}>
          <div className="metric-icon" style={{ backgroundColor: duplicateCount > 0 ? '#fee2e2' : '#f8fafc', color: duplicateCount > 0 ? '#ef4444' : '#94a3b8' }}>
            <Copy size={24} />
          </div>
          <div className="metric-info">
            <h3>同一時間の重複勤務警告</h3>
            <div className="value">{duplicateCount} <span style={{ fontSize: '1rem', fontWeight: 500 }}>件</span></div>
          </div>
        </div>
      </div>

      <div className="grid-cols-2">
        <div className="metric-card" style={{ borderColor: notPreferredCount > 0 ? 'var(--warning-border)' : 'var(--border-color)' }}>
          <div className="metric-icon" style={{ backgroundColor: notPreferredCount > 0 ? '#fef3c7' : '#f8fafc', color: notPreferredCount > 0 ? '#f59e0b' : '#94a3b8' }}>
            <AlertTriangle size={24} />
          </div>
          <div className="metric-info">
            <h3>希望条件と合わないシフト枠数</h3>
            <div className="value">{notPreferredCount} <span style={{ fontSize: '1rem', fontWeight: 500 }}>枠</span></div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              希望曜日・希望時間帯以外のアサイン数（警告レベル：低）
            </p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>
            <CalendarCheck size={24} />
          </div>
          <div className="metric-info">
            <h3>当月の予定勤務シフト数</h3>
            <div className="value">{monthlyShifts.length} <span style={{ fontSize: '1rem', fontWeight: 500 }}>シフト</span></div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              開局スロットのうち、薬剤師が1人以上割り当てられているスロット数
            </p>
          </div>
        </div>
      </div>

      {/* ビジュアルデータ解析セクション */}
      <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.25rem', marginTop: '32px', marginBottom: '16px', fontWeight: 600 }}>シフトデータ視覚分析</h3>
      <div className="grid-cols-2" style={{ marginBottom: '32px' }}>
        {/* 円形進捗ゲージ */}
        <div className="progress-ring-container">
          <h4 style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-secondary)' }}>配置進捗率</h4>
          <div className="progress-ring">
            <svg width="120" height="120">
              <circle
                className="progress-ring-bg"
                strokeWidth="8"
                fill="transparent"
                r="50"
                cx="60"
                cy="60"
                style={{ stroke: 'var(--border-color)' }}
              />
              <circle
                className="progress-ring-circle"
                strokeWidth="8"
                strokeDasharray={`${2 * Math.PI * 50}`}
                strokeDashoffset={`${2 * Math.PI * 50 * (1 - progressPercent / 100)}`}
                fill="transparent"
                r="50"
                cx="60"
                cy="60"
                strokeLinecap="round"
                style={{
                  stroke: 'var(--primary-color)',
                  transition: 'stroke-dashoffset 0.35s',
                  transform: 'rotate(-90deg)',
                  transformOrigin: '50% 50%'
                }}
              />
            </svg>
            <div className="progress-ring-text">
              {progressPercent}%
              <span className="progress-ring-subtext">割当済み</span>
            </div>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            総必要枠 {totalRequiredSlots}名 に対し {filledSlots}名 をアサイン
          </span>
        </div>

        {/* 警告内訳メーター */}
        <div className="visual-chart-card">
          <h4 style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-secondary)' }}>警告タイプ別の内訳</h4>
          
          <div className="meter-list">
            {/* 人員不足 */}
            <div className="meter-item">
              <div className="meter-header">
                <span className="meter-label">
                  <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--error-color)' }}></span>
                  人員不足
                </span>
                <span>{understaffedCount}件 ({monthlyWarnings.length > 0 ? Math.round((understaffedCount / monthlyWarnings.length) * 100) : 0}%)</span>
              </div>
              <div className="meter-track">
                <div className="meter-fill" style={{ width: `${monthlyWarnings.length > 0 ? (understaffedCount / monthlyWarnings.length) * 100 : 0}%`, backgroundColor: 'var(--error-color)' }}></div>
              </div>
            </div>

            {/* スキル不足 */}
            <div className="meter-item">
              <div className="meter-header">
                <span className="meter-label">
                  <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--warning-color)' }}></span>
                  スキル不足
                </span>
                <span>{skillCount}件 ({monthlyWarnings.length > 0 ? Math.round((skillCount / monthlyWarnings.length) * 100) : 0}%)</span>
              </div>
              <div className="meter-track">
                <div className="meter-fill" style={{ width: `${monthlyWarnings.length > 0 ? (skillCount / monthlyWarnings.length) * 100 : 0}%`, backgroundColor: 'var(--warning-color)' }}></div>
              </div>
            </div>

            {/* 時間超過 */}
            <div className="meter-item">
              <div className="meter-header">
                <span className="meter-label">
                  <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#6366f1' }}></span>
                  勤務時間上限超過
                </span>
                <span>{overHoursCount}件 ({monthlyWarnings.length > 0 ? Math.round((overHoursCount / monthlyWarnings.length) * 100) : 0}%)</span>
              </div>
              <div className="meter-track">
                <div className="meter-fill" style={{ width: `${monthlyWarnings.length > 0 ? (overHoursCount / monthlyWarnings.length) * 100 : 0}%`, backgroundColor: '#6366f1' }}></div>
              </div>
            </div>

            {/* 重複勤務 */}
            <div className="meter-item">
              <div className="meter-header">
                <span className="meter-label">
                  <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#ec4899' }}></span>
                  重複勤務
                </span>
                <span>{duplicateCount}件 ({monthlyWarnings.length > 0 ? Math.round((duplicateCount / monthlyWarnings.length) * 100) : 0}%)</span>
              </div>
              <div className="meter-track">
                <div className="meter-fill" style={{ width: `${monthlyWarnings.length > 0 ? (duplicateCount / monthlyWarnings.length) * 100 : 0}%`, backgroundColor: '#ec4899' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
