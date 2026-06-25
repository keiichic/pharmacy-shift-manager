import React from 'react';
import { db } from '../services/db';
import { Database, Trash2, RefreshCw, FileWarning } from 'lucide-react';

interface SettingsProps {
  onDataReset: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ onDataReset }) => {
  
  const handleLoadSample = () => {
    const hasData = localStorage.getItem('ph_pharmacies') !== null;
    if (hasData) {
      if (!window.confirm('既にデータが存在します。既存データを上書きしてサンプルデータを読み込みますか？')) {
        return;
      }
    }
    db.loadSampleData();
    onDataReset();
    alert('サンプルデータを読み込みました。');
  };

  const handleResetSample = () => {
    if (window.confirm('現在のすべての編集内容を破棄し、初期のサンプルデータ状態にリセットしますか？')) {
      db.initializeData();
      onDataReset();
      alert('初期データにリセットしました。');
    }
  };

  const handleClearAll = () => {
    if (window.confirm('警告: ローカルストレージ内のすべてのマスタ（薬局・薬剤師）およびシフトデータが消去されます。本当によろしいですか？')) {
      db.clearAll();
      onDataReset();
      alert('全データを削除しました。マスタが空の状態になります。');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* デモデータ制御カード */}
      <div style={{ backgroundColor: 'white', padding: '32px', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
        <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.25rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600 }}>
          <Database size={24} style={{ color: 'var(--primary-color)' }} />
          デモデータ & データベース操作
        </h3>
        
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: 1.6 }}>
          このアプリケーションは、現在ローカルのブラウザ内ストレージ（localStorage）で動作しています。
          以下の操作により、デモ用のサンプルデータを読み込んだり、作業データを初期化したりできます。
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
          <button className="btn btn-primary" onClick={handleLoadSample} style={{ minWidth: '200px' }}>
            <Database size={16} /> サンプルデータを読み込む
          </button>

          <button className="btn btn-secondary" onClick={handleResetSample} style={{ minWidth: '200px', borderColor: 'var(--primary-color)', color: 'var(--primary-color)' }}>
            <RefreshCw size={16} /> サンプルデータをリセット
          </button>

          <button className="btn btn-danger" onClick={handleClearAll} style={{ minWidth: '200px' }}>
            <Trash2 size={16} /> 全データを削除
          </button>
        </div>
      </div>

      {/* アプリケーション概要・説明カード */}
      <div style={{ backgroundColor: 'white', padding: '32px', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
        <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.25rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600 }}>
          <FileWarning size={24} style={{ color: 'var(--warning-color)' }} />
          将来のシステム連携と法令についての注意
        </h3>

        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '12px', lineHeight: 1.6 }}>
          <p>
            <strong>1. クラウドストレージへの拡張について</strong><br />
            本アプリは、データアクセス層（<code>src/services/db.ts</code>）が完全に分離されて構築されています。
            本番稼働時には、このデータアクセス層を Firebase や Supabase、あるいは Google スプレッドシート API などと通信するAPIクライアントに差し替えるだけで、スムーズにクラウド化・複数人同時編集システムへ移行可能です。
          </p>
          <p>
            <strong>2. 個人情報の暗号化について</strong><br />
            薬剤師の住所や希望条件などの実務データは機微情報（個人情報）に該当します。本番環境のデータベース（Supabase等）に移行する際は、SSL/TLSによる通信暗号化に加え、データベース内の住所情報等をアプリケーションレイヤーで暗号化して保存する機構を追加してください。
          </p>
          <p>
            <strong>3. 法令上の配置基準の適用について</strong><br />
            医療法および薬機法に基づく厳密な薬剤師配置基準（処方箋枚数に応じた必要人員）は本アプリ側にはハードコードしていません。
            実運用上の理由（繁忙度や処方箋の中身による人員調整）に合わせて、薬局マスタ管理画面から各店舗が必要な人数・スキルを柔軟にパラメータ指定できるよう設計されています。
          </p>
        </div>
      </div>
    </div>
  );
};
