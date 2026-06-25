import { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { PharmacyManager } from './components/PharmacyManager';
import { PharmacistManager } from './components/PharmacistManager';
import { ShiftCreator } from './components/ShiftCreator';
import { ShiftBoard } from './components/ShiftBoard';
import { WarningList } from './components/WarningList';
import { CsvExporter } from './components/CsvExporter';
import { Settings } from './components/Settings';

import { db } from './services/db';
import { checkAllShifts } from './services/rules';
import type { Pharmacy, Pharmacist, Shift, Warning, TimeSlot } from './types';

function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');

  // アプリケーション状態
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [pharmacists, setPharmacists] = useState<Pharmacist[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [warnings, setWarnings] = useState<Warning[]>([]);

  // 他画面（警告一覧等）からシフト編集への連携用状態
  const [activeEditShift, setActiveEditShift] = useState<{
    date: string;
    pharmacyId: string;
    timeSlot: TimeSlot;
  } | null>(null);

  // データの初回ロードと再読み込み
  const loadData = () => {
    const data = db.getOrInit();
    setPharmacies(data.pharmacies);
    setPharmacists(data.pharmacists);
    setShifts(data.shifts);
  };

  useEffect(() => {
    loadData();
  }, []);

  // シフト変更時またはマスタ変更時の警告再計算
  useEffect(() => {
    if (pharmacies.length > 0 && pharmacists.length > 0) {
      const activeWarnings = checkAllShifts(shifts, pharmacies, pharmacists);
      setWarnings(activeWarnings);
    } else {
      setWarnings([]);
    }
  }, [shifts, pharmacies, pharmacists]);

  // マスタ保存ハンドラ
  const handleSavePharmacies = (updatedPharmacies: Pharmacy[]) => {
    db.savePharmacies(updatedPharmacies);
    setPharmacies(updatedPharmacies);
  };

  const handleSavePharmacists = (updatedPharmacists: Pharmacist[]) => {
    db.savePharmacists(updatedPharmacists);
    setPharmacists(updatedPharmacists);
  };

  const handleSaveShifts = (updatedShifts: Shift[]) => {
    db.saveShifts(updatedShifts);
    setShifts(updatedShifts);
  };

  // デモデータリセットなどのハンドラ
  const handleDataReset = () => {
    loadData();
  };

  // 警告リストからシフト編集画面へのジャンプ
  const handleJumpToEditShift = (date: string, pharmacyId: string, timeSlot: TimeSlot) => {
    setActiveEditShift({ date, pharmacyId, timeSlot });
    setCurrentTab('shift-board');
  };

  return (
    <Layout currentTab={currentTab} setCurrentTab={setCurrentTab}>
      {currentTab === 'dashboard' && (
        <Dashboard 
          pharmacies={pharmacies} 
          pharmacists={pharmacists} 
          shifts={shifts} 
          warnings={warnings} 
        />
      )}

      {currentTab === 'pharmacies' && (
        <PharmacyManager 
          pharmacies={pharmacies} 
          onSave={handleSavePharmacies} 
        />
      )}

      {currentTab === 'pharmacists' && (
        <PharmacistManager 
          pharmacists={pharmacists} 
          pharmacies={pharmacies} 
          onSave={handleSavePharmacists} 
        />
      )}

      {currentTab === 'create-shift' && (
        <ShiftCreator 
          pharmacies={pharmacies} 
          pharmacists={pharmacists} 
          shifts={shifts} 
          onSaveShifts={handleSaveShifts} 
        />
      )}

      {currentTab === 'shift-board' && (
        <ShiftBoard 
          pharmacies={pharmacies} 
          pharmacists={pharmacists} 
          shifts={shifts} 
          onSaveShifts={handleSaveShifts} 
          warnings={warnings}
          initialEditShift={activeEditShift}
          onClearInitialEditShift={() => setActiveEditShift(null)}
        />
      )}

      {currentTab === 'warnings' && (
        <WarningList 
          warnings={warnings} 
          shifts={shifts} 
          pharmacies={pharmacies} 
          onOpenEditModal={handleJumpToEditShift} 
        />
      )}

      {currentTab === 'csv' && (
        <CsvExporter 
          pharmacies={pharmacies} 
          pharmacists={pharmacists} 
          shifts={shifts} 
          warnings={warnings} 
        />
      )}

      {currentTab === 'settings' && (
        <Settings onDataReset={handleDataReset} />
      )}
    </Layout>
  );
}

export default App;
