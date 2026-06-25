import React, { useState } from 'react';
import type { Pharmacy, Pharmacist, Shift } from '../types';
import { autoAllocate } from '../services/allocator';
import { checkAllShifts } from '../services/rules';
import { Play, RotateCcw, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface ShiftCreatorProps {
  pharmacies: Pharmacy[];
  pharmacists: Pharmacist[];
  shifts: Shift[];
  onSaveShifts: (shifts: Shift[]) => void;
}

export const ShiftCreator: React.FC<ShiftCreatorProps> = ({
  pharmacies,
  pharmacists,
  shifts,
  onSaveShifts,
}) => {
  const [targetMonth, setTargetMonth] = useState('2026-07');
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultSummary, setResultSummary] = useState<{
    totalSlots: number;
    assignedSlots: number;
    warningCount: number;
    errorCount: number;
  } | null>(null);

  const handleRunAutoAllocate = () => {
    if (pharmacies.length === 0 || pharmacists.length === 0) {
      alert('薬局または薬剤師データが登録されていません。');
      return;
    }

    const [yearStr, monthStr] = targetMonth.split('-');
    const year = parseInt(yearStr);
    const month = parseInt(monthStr);

    if (window.confirm(`${year}年${month}月の既存シフトをクリアし、新しく自動アサインを実行しますか？`)) {
      setIsProcessing(true);

      // タイムアウトを入れて擬似的にローディングを出す (UI/UX向上)
      setTimeout(() => {
        try {
          // 指定月以外のシフトは維持し、指定月のシフトのみ再生成
          const otherMonthShifts = shifts.filter(s => !s.date.startsWith(targetMonth));
          const allocatedShifts = autoAllocate(pharmacies, pharmacists, { year, month });
          const newShifts = [...otherMonthShifts, ...allocatedShifts];

          onSaveShifts(newShifts);

          // 警告のチェック
          const warnings = checkAllShifts(newShifts, pharmacies, pharmacists);
          const monthlyShiftIds = new Set(allocatedShifts.map(s => s.id));
          const monthlyWarnings = warnings.filter(w => monthlyShiftIds.has(w.shiftId));

          const errors = monthlyWarnings.filter(w => w.severity === 'error').length;
          const warns = monthlyWarnings.filter(w => w.severity === 'warning').length;

          // アサイン状況の集計
          let totalRequired = 0;
          let assigned = 0;
          
          allocatedShifts.forEach(s => {
            const dateObj = new Date(s.date);
            const dayOfWeek = dateObj.getDay();
            const ph = pharmacies.find(p => p.id === s.pharmacyId);
            if (ph) {
              const req = ph.requiredStaffByTimeSlot[dayOfWeek]?.[s.timeSlot] ?? 0;
              totalRequired += req;
            }
            assigned += s.pharmacistIds.length;
          });

          setResultSummary({
            totalSlots: totalRequired,
            assignedSlots: assigned,
            warningCount: warns,
            errorCount: errors,
          });

          alert('自動割当が完了しました！');
        } catch (e) {
          console.error(e);
          alert('自動割当中にエラーが発生しました。');
        } finally {
          setIsProcessing(false);
        }
      }, 800);
    }
  };

  const handleClearMonthShifts = () => {
    const [yearStr, monthStr] = targetMonth.split('-');
    if (window.confirm(`${yearStr}年${monthStr}月のシフトデータをすべて削除しますか？（他月のデータは維持されます）`)) {
      const otherMonthShifts = shifts.filter(s => !s.date.startsWith(targetMonth));
      onSaveShifts(otherMonthShifts);
      setResultSummary(null);
      alert('指定月のシフトをクリアしました。');
    }
  };

  return (
    <div>
      {/* 条件指定カード */}
      <div className="filters-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '20px' }}>
        <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.2rem', fontWeight: 600 }}>対象月と割当パラメータの指定</h3>
        
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'flex-end' }}>
          <div className="filter-group" style={{ minWidth: '220px' }}>
            <label htmlFor="creator-month">シフト作成対象月</label>
            <input 
              type="month" 
              id="creator-month"
              className="input-control" 
              value={targetMonth}
              onChange={(e) => {
                setTargetMonth(e.target.value);
                setResultSummary(null);
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              className="btn btn-primary" 
              onClick={handleRunAutoAllocate} 
              disabled={isProcessing}
              style={{ minWidth: '160px', height: '42px' }}
            >
              {isProcessing ? '処理中...' : (
                <>
                  <Play size={16} /> 自動割当を実行
                </>
              )}
            </button>
            
            <button 
              className="btn btn-secondary" 
              onClick={handleClearMonthShifts}
              disabled={isProcessing}
              style={{ height: '42px', border: '1px solid var(--error-border)', color: 'var(--error-color)' }}
            >
              <RotateCcw size={16} /> この月をクリア
            </button>
          </div>
        </div>

        {/* 自動割当ルール説明 */}
        <div style={{ marginTop: '8px', padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          <h4 style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>自動割当エンジン優先順位ガイド</h4>
          <ol style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <li><strong>勤務可能スケジュール (必須):</strong> 薬剤師が基本登録した「勤務可能曜日・時間帯」に合致し、かつ「勤務不可」でない時間帯にのみアサインされます。</li>
            <li><strong>薬局必須スキル (優先高):</strong> 管理薬剤師や一人薬剤師、在宅スキルが必要な枠に、対応可能な人材を優先配置します。</li>
            <li><strong>専門性のマッチング (優先中):</strong> 小児科・在宅・糖尿病など、薬局の特徴と薬剤師の得意分野が一致するアサインを行います。</li>
            <li><strong>希望勤務地 / 避けたい店舗 (優先中):</strong> 希望薬局への配置率を高め、避けたい薬局への配置は極力減らします。</li>
            <li><strong>勤務時間の平準化 (平準化):</strong> 労働時間が偏らないよう、アサインが少ない人から優先的に選出されます。また、週上限・月上限を超過しないよう制限します。</li>
          </ol>
        </div>
      </div>

      {/* 結果プレビュー */}
      {resultSummary && (
        <div style={{ marginTop: '24px', padding: '24px', backgroundColor: 'white', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
          <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.25rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={24} style={{ color: 'var(--success-color)' }} />
            自動割当 処理結果サマリー ({targetMonth.replace('-', '年')}月)
          </h3>
          
          <div className="grid-cols-4" style={{ marginBottom: 0 }}>
            <div className="metric-card">
              <div className="metric-icon" style={{ backgroundColor: '#e0f2fe', color: '#0284c7' }}>
                <CheckCircle2 size={24} />
              </div>
              <div className="metric-info">
                <h3>アサイン完了枠数</h3>
                <div className="value">
                  {resultSummary.assignedSlots} / {resultSummary.totalSlots}
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  必要人数に対し {Math.round((resultSummary.assignedSlots / resultSummary.totalSlots) * 100)}% アサイン完了
                </p>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon" style={{ backgroundColor: resultSummary.errorCount > 0 ? '#fee2e2' : '#d1fae5', color: resultSummary.errorCount > 0 ? '#ef4444' : '#059669' }}>
                <AlertTriangle size={24} />
              </div>
              <div className="metric-info">
                <h3>重大な警告 (Error)</h3>
                <div className="value" style={{ color: resultSummary.errorCount > 0 ? 'var(--error-color)' : 'inherit' }}>
                  {resultSummary.errorCount} <span style={{ fontSize: '1rem' }}>件</span>
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  人員不足、時間外、重複勤務など
                </p>
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-icon" style={{ backgroundColor: resultSummary.warningCount > 0 ? '#fef3c7' : '#d1fae5', color: resultSummary.warningCount > 0 ? '#f59e0b' : '#059669' }}>
                <AlertTriangle size={24} />
              </div>
              <div className="metric-info">
                <h3>軽微な警告 (Warning)</h3>
                <div className="value" style={{ color: resultSummary.warningCount > 0 ? 'var(--warning-color)' : 'inherit' }}>
                  {resultSummary.warningCount} <span style={{ fontSize: '1rem' }}>件</span>
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  希望条件の不一致、避けたい勤務地など
                </p>
              </div>
            </div>
          </div>
          
          <div style={{ marginTop: '20px', display: 'flex', gap: '12px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              ※割り当て結果は<strong>「シフト表」画面</strong>にてカレンダーや薬局・薬剤師別の一覧で確認・手動微修正が可能です。
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
