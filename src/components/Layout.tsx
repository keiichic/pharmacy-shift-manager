import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Building2, 
  Users, 
  CalendarRange, 
  CalendarDays, 
  AlertTriangle, 
  Download, 
  Settings as SettingsIcon,
  Menu,
  X
} from 'lucide-react';

interface LayoutProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ currentTab, setCurrentTab, children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = [
    { id: 'dashboard', label: 'ダッシュボード', icon: LayoutDashboard },
    { id: 'pharmacies', label: '薬局管理', icon: Building2 },
    { id: 'pharmacists', label: '薬剤師管理', icon: Users },
    { id: 'create-shift', label: 'シフト作成', icon: CalendarRange },
    { id: 'shift-board', label: 'シフト表', icon: CalendarDays },
    { id: 'warnings', label: '警告一覧', icon: AlertTriangle },
    { id: 'csv', label: 'CSV出力', icon: Download },
    { id: 'settings', label: '設定', icon: SettingsIcon },
  ];

  const handleTabClick = (tabId: string) => {
    setCurrentTab(tabId);
    setSidebarOpen(false);
  };

  const getHeaderTitle = () => {
    const activeItem = menuItems.find(item => item.id === currentTab);
    return activeItem ? activeItem.label : '薬局シフト管理システム';
  };

  return (
    <div className="app-container">
      {/* Sidebar overlay for mobile */}
      {sidebarOpen && (
        <div 
          className="modal-overlay no-print" 
          onClick={() => setSidebarOpen(false)}
          style={{ zIndex: 95 }}
        />
      )}

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''} no-print`}>
        <div className="sidebar-logo">
          <CalendarDays size={28} />
          <h1>薬局シフト管理</h1>
          <button 
            className="menu-toggle" 
            style={{ marginLeft: 'auto', color: 'white' }}
            onClick={() => setSidebarOpen(false)}
          >
            <X size={24} />
          </button>
        </div>

        <nav style={{ flexGrow: 1 }}>
          <ul className="sidebar-menu">
            {menuItems.map(item => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <li key={item.id} className="sidebar-item">
                  <a 
                    className={`sidebar-link ${isActive ? 'active' : ''}`}
                    onClick={() => handleTabClick(item.id)}
                  >
                    <Icon size={20} />
                    <span>{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="main-content">
        <header className="header no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <Menu size={24} />
            </button>
            <div className="header-title">
              <h2>{getHeaderTitle()}</h2>
            </div>
          </div>
          <div className="header-actions">
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              デモモード稼働中
            </span>
          </div>
        </header>

        <main className="content-body">
          {children}
        </main>
      </div>
    </div>
  );
};
