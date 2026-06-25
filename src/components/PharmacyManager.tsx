import React, { useState } from 'react';
import type { Pharmacy, TimeSlot } from '../types';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';

interface PharmacyManagerProps {
  pharmacies: Pharmacy[];
  onSave: (pharmacies: Pharmacy[]) => void;
}

const ALL_SPECIALTIES = ['在宅', '施設調剤', '無菌調製', '漢方', 'OTC', '糖尿病', '循環器', '精神科', '小児科', '面対応'];
const ALL_SKILLS = [
  { id: 'manager', label: '管理薬剤師経験者' },
  { id: 'alone', label: '一人薬剤師対応可能者' },
  { id: 'home', label: '在宅対応可能者' },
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

export const PharmacyManager: React.FC<PharmacyManagerProps> = ({ pharmacies, onSave }) => {
  const [searchName, setSearchName] = useState('');
  const [searchSpecialty, setSearchSpecialty] = useState('');

  // 編集・新規登録用ステート
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPharmacy, setEditingPharmacy] = useState<Pharmacy | null>(null);

  // フォームステート
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formPrescriptionCount, setFormPrescriptionCount] = useState(0);
  const [formSales, setFormSales] = useState(0);
  const [formSpecialties, setFormSpecialties] = useState<string[]>([]);
  const [formOpenDays, setFormOpenDays] = useState<number[]>([]);
  const [formOpeningHours, setFormOpeningHours] = useState<{ [key: number]: string }>({});
  const [formRequiredStaff, setFormRequiredStaff] = useState<{
    [key: number]: { morning: number; afternoon: number; evening: number };
  }>({});
  const [formRequiredSkills, setFormRequiredSkills] = useState<string[]>([]);
  const [formNotes, setFormNotes] = useState('');

  // フィルタリング
  const filteredPharmacies = pharmacies.filter(ph => {
    const matchesName = ph.name.toLowerCase().includes(searchName.toLowerCase());
    const matchesSpecialty = searchSpecialty === '' || ph.specialties.includes(searchSpecialty);
    return matchesName && matchesSpecialty;
  });

  const handleOpenAddModal = () => {
    setEditingPharmacy(null);
    setFormId(`ph-${Date.now().toString().slice(-4)}`);
    setFormName('');
    setFormAddress('');
    setFormPrescriptionCount(50);
    setFormSales(800);
    setFormSpecialties([]);
    setFormOpenDays([1, 2, 3, 4, 5]); // 初期値: 月〜金
    
    // 開局時間と必要人数のデフォルト初期化
    const hours: { [key: number]: string } = {};
    const staff: { [key: number]: { morning: number; afternoon: number; evening: number } } = {};
    [1, 2, 3, 4, 5, 6, 0].forEach(d => {
      hours[d] = d === 6 ? '09:00-13:00' : '09:00-18:00';
      staff[d] = { morning: 2, afternoon: 2, evening: 1 };
    });
    setFormOpeningHours(hours);
    setFormRequiredStaff(staff);
    setFormRequiredSkills([]);
    setFormNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (ph: Pharmacy) => {
    setEditingPharmacy(ph);
    setFormId(ph.id);
    setFormName(ph.name);
    setFormAddress(ph.address);
    setFormPrescriptionCount(ph.prescriptionCountPerDay);
    setFormSales(ph.monthlySales);
    setFormSpecialties(ph.specialties);
    setFormOpenDays(ph.openDays);
    setFormOpeningHours({ ...ph.openingHoursByDay });
    
    const staffCopy: typeof formRequiredStaff = {};
    [1, 2, 3, 4, 5, 6, 0].forEach(d => {
      staffCopy[d] = ph.requiredStaffByTimeSlot[d] 
        ? { ...ph.requiredStaffByTimeSlot[d] } 
        : { morning: 0, afternoon: 0, evening: 0 };
    });
    setFormRequiredStaff(staffCopy);
    setFormRequiredSkills(ph.requiredSkills);
    setFormNotes(ph.notes);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('本当にこの薬局を削除しますか？')) {
      const updated = pharmacies.filter(ph => ph.id !== id);
      onSave(updated);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert('薬局名を入力してください。');
      return;
    }

    const newPharmacy: Pharmacy = {
      id: formId,
      name: formName,
      address: formAddress,
      prescriptionCountPerDay: formPrescriptionCount,
      monthlySales: formSales,
      specialties: formSpecialties,
      openDays: formOpenDays,
      openingHoursByDay: formOpeningHours,
      requiredStaffByTimeSlot: formRequiredStaff,
      requiredSkills: formRequiredSkills,
      notes: formNotes,
    };

    let updated: Pharmacy[];
    if (editingPharmacy) {
      updated = pharmacies.map(ph => (ph.id === formId ? newPharmacy : ph));
    } else {
      updated = [...pharmacies, newPharmacy];
    }

    onSave(updated);
    setIsModalOpen(false);
  };

  const toggleSpecialty = (spec: string) => {
    setFormSpecialties(prev => 
      prev.includes(spec) ? prev.filter(s => s !== spec) : [...prev, spec]
    );
  };

  const toggleSkill = (skill: string) => {
    setFormRequiredSkills(prev => 
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    );
  };

  const toggleOpenDay = (day: number) => {
    setFormOpenDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const handleHourChange = (day: number, val: string) => {
    setFormOpeningHours(prev => ({ ...prev, [day]: val }));
  };

  const handleStaffChange = (day: number, slot: TimeSlot, val: number) => {
    setFormRequiredStaff(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [slot]: val
      }
    }));
  };

  return (
    <div>
      {/* 検索・追加フィルタバー */}
      <div className="filters-panel">
        <div className="filter-group">
          <label htmlFor="search-pharmacy-name">薬局名で検索</label>
          <div style={{ position: 'relative' }}>
            <input 
              type="text" 
              id="search-pharmacy-name"
              className="input-control" 
              placeholder="薬局名を入力..." 
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              style={{ paddingLeft: '32px' }}
            />
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-light)' }} />
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-pharmacy-specialty">専門性で絞り込み</label>
          <select 
            id="filter-pharmacy-specialty"
            className="input-control"
            value={searchSpecialty}
            onChange={(e) => setSearchSpecialty(e.target.value)}
          >
            <option value="">すべて</option>
            {ALL_SPECIALTIES.map(spec => (
              <option key={spec} value={spec}>{spec}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" onClick={handleOpenAddModal} style={{ marginLeft: 'auto', marginTop: '16px' }}>
          <Plus size={16} /> 薬局を新規登録
        </button>
      </div>

      {/* 薬局一覧テーブル */}
      <div className="table-container">
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>薬局名</th>
                <th>住所</th>
                <th>1日処方箋</th>
                <th>売上/月</th>
                <th>専門性・特徴</th>
                <th>必須スキル</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredPharmacies.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-light)', fontStyle: 'italic' }}>
                    該当する薬局がありません。
                  </td>
                </tr>
              ) : (
                filteredPharmacies.map(ph => (
                  <tr key={ph.id}>
                    <td style={{ fontWeight: 600 }}>{ph.id}</td>
                    <td style={{ fontWeight: 600, color: 'var(--primary-color)' }}>{ph.name}</td>
                    <td style={{ fontSize: '0.8rem', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ph.address}</td>
                    <td>{ph.prescriptionCountPerDay} 枚</td>
                    <td>{ph.monthlySales} 万円</td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {ph.specialties.map(spec => (
                          <span key={spec} className="badge badge-info">{spec}</span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {ph.requiredSkills.map(skill => {
                          const label = ALL_SKILLS.find(s => s.id === skill)?.label || skill;
                          return (
                            <span key={skill} className="badge badge-warning">{label}</span>
                          );
                        })}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-secondary" style={{ padding: '6px 12px' }} onClick={() => handleOpenEditModal(ph)}>
                          <Edit2 size={14} /> 編集
                        </button>
                        <button className="btn btn-danger" style={{ padding: '6px 12px', backgroundColor: '#fee2e2', color: '#ef4444' }} onClick={() => handleDelete(ph.id)}>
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
                <h3>{editingPharmacy ? '薬局情報の編集' : '薬局の新規登録'}</h3>
                <button type="button" className="btn btn-secondary" style={{ padding: '4px' }} onClick={() => setIsModalOpen(false)}>
                  ✕
                </button>
              </div>

              <div className="modal-body">
                <div className="form-grid">
                  <div className="filter-group">
                    <label>薬局ID</label>
                    <input type="text" className="input-control" value={formId} disabled />
                  </div>
                  <div className="filter-group">
                    <label>薬局名 *</label>
                    <input type="text" className="input-control" value={formName} onChange={(e) => setFormName(e.target.value)} required />
                  </div>
                  <div className="filter-group form-group-full">
                    <label>住所</label>
                    <input type="text" className="input-control" value={formAddress} onChange={(e) => setFormAddress(e.target.value)} />
                  </div>
                  <div className="filter-group">
                    <label>1日処方箋枚数</label>
                    <input type="number" className="input-control" value={formPrescriptionCount} onChange={(e) => setFormPrescriptionCount(Number(e.target.value))} />
                  </div>
                  <div className="filter-group">
                    <label>月間売上 (万円)</label>
                    <input type="number" className="input-control" value={formSales} onChange={(e) => setFormSales(Number(e.target.value))} />
                  </div>

                  <div className="filter-group form-group-full">
                    <label>専門性・特徴</label>
                    <div className="checkbox-group">
                      {ALL_SPECIALTIES.map(spec => (
                        <label key={spec} className="checkbox-label">
                          <input type="checkbox" checked={formSpecialties.includes(spec)} onChange={() => toggleSpecialty(spec)} />
                          {spec}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="filter-group form-group-full">
                    <label>必須スキル条件（1名以上の配置必須）</label>
                    <div className="checkbox-group" style={{ gridTemplateColumns: '1fr' }}>
                      {ALL_SKILLS.map(skill => (
                        <label key={skill.id} className="checkbox-label">
                          <input type="checkbox" checked={formRequiredSkills.includes(skill.id)} onChange={() => toggleSkill(skill.id)} />
                          {skill.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 曜日ごとの開局設定・時間・必要人数 */}
                  <div className="filter-group form-group-full">
                    <label style={{ marginBottom: '8px', display: 'block' }}>開局曜日・時間・必要人数設定</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {DAYS_OF_WEEK.map(day => {
                        const isOpen = formOpenDays.includes(day.value);
                        return (
                          <div key={day.value} style={{ display: 'grid', gridTemplateColumns: '80px 150px 1fr', gap: '16px', alignItems: 'center', padding: '8px', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
                            <label className="checkbox-label">
                              <input type="checkbox" checked={isOpen} onChange={() => toggleOpenDay(day.value)} />
                              <span style={{ fontWeight: 600 }}>{day.label}曜</span>
                            </label>
                            
                            <input 
                              type="text" 
                              placeholder="09:00-18:00" 
                              className="input-control" 
                              value={formOpeningHours[day.value] || ''} 
                              disabled={!isOpen}
                              onChange={(e) => handleHourChange(day.value, e.target.value)}
                            />

                            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>必要人数：</span>
                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <span style={{ fontSize: '0.75rem' }}>午前</span>
                                <input type="number" min="0" max="10" className="input-control" style={{ width: '50px', padding: '4px' }} disabled={!isOpen} value={formRequiredStaff[day.value]?.morning ?? 0} onChange={(e) => handleStaffChange(day.value, 'morning', Number(e.target.value))} />
                              </div>
                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <span style={{ fontSize: '0.75rem' }}>午後</span>
                                <input type="number" min="0" max="10" className="input-control" style={{ width: '50px', padding: '4px' }} disabled={!isOpen} value={formRequiredStaff[day.value]?.afternoon ?? 0} onChange={(e) => handleStaffChange(day.value, 'afternoon', Number(e.target.value))} />
                              </div>
                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <span style={{ fontSize: '0.75rem' }}>夕方</span>
                                <input type="number" min="0" max="10" className="input-control" style={{ width: '50px', padding: '4px' }} disabled={!isOpen} value={formRequiredStaff[day.value]?.evening ?? 0} onChange={(e) => handleStaffChange(day.value, 'evening', Number(e.target.value))} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="filter-group form-group-full">
                    <label>備考</label>
                    <textarea className="input-control" rows={3} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="店舗固有の引き継ぎ事項や注意点..." />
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
