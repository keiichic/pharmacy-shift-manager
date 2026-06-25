import React, { useState } from 'react';
import type { Pharmacist, Pharmacy, EmploymentType, TimeSlot } from '../types';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';

interface PharmacistManagerProps {
  pharmacists: Pharmacist[];
  pharmacies: Pharmacy[];
  onSave: (pharmacists: Pharmacist[]) => void;
}

const ALL_SPECIALTIES = ['在宅', '施設', '無菌', 'OTC', '漢方', '糖尿病', '循環器', '精神科', '小児科', '管理薬剤師経験'];
const EMPLOYMENT_TYPES: EmploymentType[] = ['正社員', 'パート', 'アルバイト'];
const TIME_SLOTS: { value: TimeSlot; label: string }[] = [
  { value: 'morning', label: '午前' },
  { value: 'afternoon', label: '午後' },
  { value: 'evening', label: '夕方' },
];
const DAYS_OF_WEEK = [
  { value: 1, label: '月' },
  { value: 2, label: '火' },
  { value: 3, label: '水' },
  { value: 4, label: '木' },
  { value: 5, label: '金' },
  { value: 6, label: '土' },
  { value: 0, label: '日' },
];

export const PharmacistManager: React.FC<PharmacistManagerProps> = ({
  pharmacists,
  pharmacies,
  onSave,
}) => {
  const [searchName, setSearchName] = useState('');
  const [filterType, setFilterType] = useState<EmploymentType | ''>('');
  const [filterSpecialty, setFilterSpecialty] = useState('');

  // 編集・新規登録用ステート
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPharmacist, setEditingPharmacist] = useState<Pharmacist | null>(null);

  // フォームステート
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formYearsOfExperience, setFormYearsOfExperience] = useState(0);
  const [formSpecialties, setFormSpecialties] = useState<string[]>([]);
  const [formEmploymentType, setFormEmploymentType] = useState<EmploymentType>('正社員');
  const [formAvailableDays, setFormAvailableDays] = useState<number[]>([]);
  const [formAvailableTimeSlots, setFormAvailableTimeSlots] = useState<TimeSlot[]>([]);
  const [formMaxWeeklyHours, setFormMaxWeeklyHours] = useState(40);
  const [formMaxMonthlyHours, setFormMaxMonthlyHours] = useState(160);
  const [formPreferredDays, setFormPreferredDays] = useState<number[]>([]);
  const [formPreferredTimeSlots, setFormPreferredTimeSlots] = useState<TimeSlot[]>([]);
  const [formUnavailableDays, setFormUnavailableDays] = useState<number[]>([]);
  const [formUnavailableTimeSlots, setFormUnavailableTimeSlots] = useState<{ [key: number]: TimeSlot[] }>({});
  const [formPreferredLocations, setFormPreferredLocations] = useState<string[]>([]);
  const [formAvoidLocations, setFormAvoidLocations] = useState<string[]>([]);
  const [formCanBeManager, setFormCanBeManager] = useState(false);
  const [formCanWorkAlone, setFormCanWorkAlone] = useState(false);
  const [formNotes, setFormNotes] = useState('');

  // フィルタリング
  const filteredPharmacists = pharmacists.filter(p => {
    const matchesName = p.name.toLowerCase().includes(searchName.toLowerCase());
    const matchesType = filterType === '' || p.employmentType === filterType;
    const matchesSpecialty = filterSpecialty === '' || p.specialties.includes(filterSpecialty);
    return matchesName && matchesType && matchesSpecialty;
  });

  const handleOpenAddModal = () => {
    setEditingPharmacist(null);
    setFormId(`phr-${Date.now().toString().slice(-4)}`);
    setFormName('');
    setFormAddress('');
    setFormYearsOfExperience(3);
    setFormSpecialties([]);
    setFormEmploymentType('正社員');
    setFormAvailableDays([1, 2, 3, 4, 5]); // 月〜金
    setFormAvailableTimeSlots(['morning', 'afternoon']);
    setFormMaxWeeklyHours(40);
    setFormMaxMonthlyHours(160);
    setFormPreferredDays([]);
    setFormPreferredTimeSlots([]);
    setFormUnavailableDays([0]); // 日曜不可
    setFormUnavailableTimeSlots({});
    setFormPreferredLocations([]);
    setFormAvoidLocations([]);
    setFormCanBeManager(false);
    setFormCanWorkAlone(true);
    setFormNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p: Pharmacist) => {
    setEditingPharmacist(p);
    setFormId(p.id);
    setFormName(p.name);
    setFormAddress(p.address);
    setFormYearsOfExperience(p.yearsOfExperience);
    setFormSpecialties(p.specialties);
    setFormEmploymentType(p.employmentType);
    setFormAvailableDays(p.availableDays);
    setFormAvailableTimeSlots(p.availableTimeSlots);
    setFormMaxWeeklyHours(p.maxWeeklyHours);
    setFormMaxMonthlyHours(p.maxMonthlyHours);
    setFormPreferredDays(p.preferredDays);
    setFormPreferredTimeSlots(p.preferredTimeSlots);
    setFormUnavailableDays(p.unavailableDays);
    setFormUnavailableTimeSlots({ ...p.unavailableTimeSlots });
    setFormPreferredLocations(p.preferredLocations);
    setFormAvoidLocations(p.avoidLocations);
    setFormCanBeManager(p.canBeManager);
    setFormCanWorkAlone(p.canWorkAlone);
    setFormNotes(p.notes);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('本当にこの薬剤師を削除しますか？')) {
      const updated = pharmacists.filter(p => p.id !== id);
      onSave(updated);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert('氏名を入力してください。');
      return;
    }

    const newPharmacist: Pharmacist = {
      id: formId,
      name: formName,
      address: formAddress,
      yearsOfExperience: formYearsOfExperience,
      specialties: formSpecialties,
      employmentType: formEmploymentType,
      availableDays: formAvailableDays,
      availableTimeSlots: formAvailableTimeSlots,
      maxWeeklyHours: formMaxWeeklyHours,
      maxMonthlyHours: formMaxMonthlyHours,
      preferredDays: formPreferredDays,
      preferredTimeSlots: formPreferredTimeSlots,
      unavailableDays: formUnavailableDays,
      unavailableTimeSlots: formUnavailableTimeSlots,
      preferredLocations: formPreferredLocations,
      avoidLocations: formAvoidLocations,
      canBeManager: formCanBeManager,
      canWorkAlone: formCanWorkAlone,
      notes: formNotes,
    };

    let updated: Pharmacist[];
    if (editingPharmacist) {
      updated = pharmacists.map(p => (p.id === formId ? newPharmacist : p));
    } else {
      updated = [...pharmacists, newPharmacist];
    }

    onSave(updated);
    setIsModalOpen(false);
  };

  // トグル用ヘルパー
  const toggleArrayVal = <T,>(arr: T[], val: T): T[] => {
    return arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val];
  };

  const handleEmpTypeChange = (type: EmploymentType) => {
    setFormEmploymentType(type);
    if (type === '正社員') {
      setFormMaxWeeklyHours(40);
      setFormMaxMonthlyHours(160);
      setFormAvailableDays([1, 2, 3, 4, 5, 6]);
      setFormAvailableTimeSlots(['morning', 'afternoon', 'evening']);
    } else if (type === 'パート') {
      setFormMaxWeeklyHours(24);
      setFormMaxMonthlyHours(96);
      setFormAvailableDays([1, 2, 3, 4, 5]);
      setFormAvailableTimeSlots(['morning', 'afternoon']);
    } else { // アルバイト
      setFormMaxWeeklyHours(16);
      setFormMaxMonthlyHours(64);
      setFormAvailableDays([6, 0]); // 土日
      setFormAvailableTimeSlots(['morning', 'afternoon', 'evening']);
    }
  };

  return (
    <div>
      {/* フィルター・新規作成 */}
      <div className="filters-panel">
        <div className="filter-group">
          <label htmlFor="search-pharmacist-name">氏名で検索</label>
          <div style={{ position: 'relative' }}>
            <input 
              type="text" 
              id="search-pharmacist-name"
              className="input-control" 
              placeholder="氏名を入力..." 
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              style={{ paddingLeft: '32px' }}
            />
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-light)' }} />
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-pharmacist-type">雇用区分</label>
          <select 
            id="filter-pharmacist-type"
            className="input-control"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as EmploymentType | '')}
          >
            <option value="">すべて</option>
            {EMPLOYMENT_TYPES.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-pharmacist-specialty">専門性</label>
          <select 
            id="filter-pharmacist-specialty"
            className="input-control"
            value={filterSpecialty}
            onChange={(e) => setFilterSpecialty(e.target.value)}
          >
            <option value="">すべて</option>
            {ALL_SPECIALTIES.map(spec => (
              <option key={spec} value={spec}>{spec}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" onClick={handleOpenAddModal} style={{ marginLeft: 'auto', marginTop: '16px' }}>
          <Plus size={16} /> 薬剤師を新規登録
        </button>
      </div>

      {/* 薬剤師一覧テーブル */}
      <div className="table-container">
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>氏名</th>
                <th>雇用区分</th>
                <th>経験年数</th>
                <th>専門性・得意分野</th>
                <th>週可能時間</th>
                <th>希望曜日</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredPharmacists.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-light)', fontStyle: 'italic' }}>
                    該当する薬剤師がありません。
                  </td>
                </tr>
              ) : (
                filteredPharmacists.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.id}</td>
                    <td style={{ fontWeight: 600, color: 'var(--primary-color)' }}>{p.name}</td>
                    <td>
                      <span className={`badge ${
                        p.employmentType === '正社員' ? 'badge-info' : p.employmentType === 'パート' ? 'badge-success' : 'badge-warning'
                      }`}>{p.employmentType}</span>
                    </td>
                    <td>{p.yearsOfExperience} 年</td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {p.specialties.map(spec => (
                          <span key={spec} className="badge badge-info">{spec}</span>
                        ))}
                      </div>
                    </td>
                    <td>{p.maxWeeklyHours} 時間</td>
                    <td>
                      {p.preferredDays.length === 0 ? (
                        <span style={{ color: 'var(--text-light)', fontSize: '0.8rem' }}>指定なし</span>
                      ) : (
                        p.preferredDays.map(d => DAYS_OF_WEEK.find(day => day.value === d)?.label).join(', ') + '曜'
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-secondary" style={{ padding: '6px 12px' }} onClick={() => handleOpenEditModal(p)}>
                          <Edit2 size={14} /> 編集
                        </button>
                        <button className="btn btn-danger" style={{ padding: '6px 12px', backgroundColor: '#fee2e2', color: '#ef4444' }} onClick={() => handleDelete(p.id)}>
                          <Trash2 size={14} /> 削除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 編集・登録用モーダル */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '850px' }}>
            <form onSubmit={handleSave}>
              <div className="modal-header">
                <h3>{editingPharmacist ? '薬剤師情報の編集' : '薬剤師の新規登録'}</h3>
                <button type="button" className="btn btn-secondary" style={{ padding: '4px' }} onClick={() => setIsModalOpen(false)}>
                  ✕
                </button>
              </div>

              <div className="modal-body">
                <div className="form-grid">
                  <div className="filter-group">
                    <label>薬剤師ID</label>
                    <input type="text" className="input-control" value={formId} disabled />
                  </div>
                  <div className="filter-group">
                    <label>氏名 *</label>
                    <input type="text" className="input-control" value={formName} onChange={(e) => setFormName(e.target.value)} required />
                  </div>
                  <div className="filter-group form-group-full">
                    <label>住所</label>
                    <input type="text" className="input-control" value={formAddress} onChange={(e) => setFormAddress(e.target.value)} />
                  </div>
                  <div className="filter-group">
                    <label>経験年数</label>
                    <input type="number" className="input-control" value={formYearsOfExperience} onChange={(e) => setFormYearsOfExperience(Number(e.target.value))} />
                  </div>
                  <div className="filter-group">
                    <label>雇用区分</label>
                    <select 
                      className="input-control" 
                      value={formEmploymentType} 
                      onChange={(e) => handleEmpTypeChange(e.target.value as EmploymentType)}
                    >
                      {EMPLOYMENT_TYPES.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>

                  <div className="filter-group form-group-full">
                    <label>専門性・得意分野</label>
                    <div className="checkbox-group">
                      {ALL_SPECIALTIES.map(spec => (
                        <label key={spec} className="checkbox-label">
                          <input type="checkbox" checked={formSpecialties.includes(spec)} onChange={() => setFormSpecialties(toggleArrayVal(formSpecialties, spec))} />
                          {spec}
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 勤務上限時間 */}
                  <div className="filter-group">
                    <label>週勤務可能時間上限（時間）</label>
                    <input type="number" className="input-control" value={formMaxWeeklyHours} onChange={(e) => setFormMaxWeeklyHours(Number(e.target.value))} />
                  </div>
                  <div className="filter-group">
                    <label>月勤務可能時間上限（時間）</label>
                    <input type="number" className="input-control" value={formMaxMonthlyHours} onChange={(e) => setFormMaxMonthlyHours(Number(e.target.value))} />
                  </div>

                  {/* 勤務条件設定: 曜日・時間帯 */}
                  <div className="filter-group form-group-full" style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px' }}>
                    <h4 style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '12px' }}>【勤務条件】曜日・時間帯</h4>
                    <div className="form-grid" style={{ marginBottom: 0 }}>
                      <div className="filter-group">
                        <label style={{ color: 'var(--primary-color)' }}>勤務可能曜日 (基本)</label>
                        <div className="checkbox-group" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                          {DAYS_OF_WEEK.map(d => (
                            <label key={d.value} className="checkbox-label">
                              <input type="checkbox" checked={formAvailableDays.includes(d.value)} onChange={() => setFormAvailableDays(toggleArrayVal(formAvailableDays, d.value))} />
                              {d.label}
                            </label>
                          ))}
                        </div>
                      </div>
                      <div className="filter-group">
                        <label style={{ color: 'var(--primary-color)' }}>勤務可能時間帯 (基本)</label>
                        <div className="checkbox-group" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                          {TIME_SLOTS.map(slot => (
                            <label key={slot.value} className="checkbox-label">
                              <input type="checkbox" checked={formAvailableTimeSlots.includes(slot.value)} onChange={() => setFormAvailableTimeSlots(toggleArrayVal(formAvailableTimeSlots, slot.value))} />
                              {slot.label}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 希望条件設定 */}
                  <div className="filter-group form-group-full" style={{ padding: '16px', backgroundColor: '#eef2ff', borderRadius: '12px' }}>
                    <h4 style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '12px', color: 'var(--primary-color)' }}>【希望条件】優先的に割り当てたい条件</h4>
                    <div className="form-grid" style={{ marginBottom: 0 }}>
                      <div className="filter-group">
                        <label>希望曜日</label>
                        <div className="checkbox-group" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                          {DAYS_OF_WEEK.map(d => (
                            <label key={d.value} className="checkbox-label">
                              <input type="checkbox" checked={formPreferredDays.includes(d.value)} onChange={() => setFormPreferredDays(toggleArrayVal(formPreferredDays, d.value))} />
                              {d.label}
                            </label>
                          ))}
                        </div>
                      </div>
                      <div className="filter-group">
                        <label>希望時間帯</label>
                        <div className="checkbox-group" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                          {TIME_SLOTS.map(slot => (
                            <label key={slot.value} className="checkbox-label">
                              <input type="checkbox" checked={formPreferredTimeSlots.includes(slot.value)} onChange={() => setFormPreferredTimeSlots(toggleArrayVal(formPreferredTimeSlots, slot.value))} />
                              {slot.label}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 勤務不可条件設定 */}
                  <div className="filter-group form-group-full" style={{ padding: '16px', backgroundColor: '#fee2e2', borderRadius: '12px' }}>
                    <h4 style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: '12px', color: 'var(--error-color)' }}>【勤務不可条件】アサイン禁止の条件</h4>
                    <div className="form-grid" style={{ marginBottom: 0 }}>
                      <div className="filter-group">
                        <label>絶対に勤務できない曜日</label>
                        <div className="checkbox-group" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                          {DAYS_OF_WEEK.map(d => (
                            <label key={d.value} className="checkbox-label">
                              <input type="checkbox" checked={formUnavailableDays.includes(d.value)} onChange={() => setFormUnavailableDays(toggleArrayVal(formUnavailableDays, d.value))} />
                              {d.label}
                            </label>
                          ))}
                        </div>
                      </div>
                      <div className="filter-group">
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          ※特定の曜日・時間帯のみをアサイン不可にする場合は、備考欄に記載するか、勤務可能時間帯のチェックを外してください。
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 希望勤務地・避けたい勤務地 */}
                  <div className="filter-group">
                    <label>希望勤務地（複数選択可）</label>
                    <select 
                      multiple 
                      className="input-control" 
                      style={{ height: '90px' }}
                      value={formPreferredLocations} 
                      onChange={(e) => setFormPreferredLocations(Array.from(e.target.selectedOptions, option => option.value))}
                    >
                      {pharmacies.map(ph => (
                        <option key={ph.id} value={ph.id}>{ph.name}</option>
                      ))}
                    </select>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-light)' }}>Command (Macは⌘) を押しながら選択で複数選択可</span>
                  </div>
                  <div className="filter-group">
                    <label>避けたい勤務地（複数選択可）</label>
                    <select 
                      multiple 
                      className="input-control" 
                      style={{ height: '90px' }}
                      value={formAvoidLocations} 
                      onChange={(e) => setFormAvoidLocations(Array.from(e.target.selectedOptions, option => option.value))}
                    >
                      {pharmacies.map(ph => (
                        <option key={ph.id} value={ph.id}>{ph.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* 役割・資格フラグ */}
                  <div className="filter-group">
                    <label className="checkbox-label" style={{ fontWeight: 600 }}>
                      <input type="checkbox" checked={formCanBeManager} onChange={(e) => setFormCanBeManager(e.target.checked)} />
                      管理薬剤師対応可能
                    </label>
                  </div>
                  <div className="filter-group">
                    <label className="checkbox-label" style={{ fontWeight: 600 }}>
                      <input type="checkbox" checked={formCanWorkAlone} onChange={(e) => setFormCanWorkAlone(e.target.checked)} />
                      一人薬剤師対応可能
                    </label>
                  </div>

                  <div className="filter-group form-group-full">
                    <label>備考</label>
                    <textarea className="input-control" rows={3} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="その他、ダブルワークの状況や希望の働き方について..." />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  キャンセル
                </button>
                <button type="submit" className="btn btn-primary">
                  保存する
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
