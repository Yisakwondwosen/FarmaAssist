import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import FarmForm from './components/FarmForm';
import AlertsPanel from './components/AlertsPanel';
import Sidebar from './components/Sidebar';
import './App.css';
import { MdDashboard, MdAddCircle, MdNotifications } from 'react-icons/md';
import ComingSoon from './components/ComingSoon';

function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [selectedFarm, setSelectedFarm] = useState(null);

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard
          selectedFarm={selectedFarm}
          setSelectedFarm={setSelectedFarm}
          onNavigate={setCurrentView}
        />;
      case 'farmForm':
        return <FarmForm
          onNavigate={setCurrentView}
          onFarmCreated={() => setCurrentView('dashboard')}
        />;
      case 'alerts':
        return <AlertsPanel
          selectedFarm={selectedFarm}
          onNavigate={setCurrentView}
        />;
      case 'news':
        return <ComingSoon title="News" />;
      case 'products':
        return <ComingSoon title="Products" />;
      case 'calendar':
        return <ComingSoon title="Calendar" />;
      default:
        return <Dashboard
          selectedFarm={selectedFarm}
          setSelectedFarm={setSelectedFarm}
          onNavigate={setCurrentView}
        />;
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div>
            <h1 className="app-title">ET_SAFE AI</h1>
            <div className="app-subtitle">Intelligent Farming Solutions</div>
          </div>
          <nav className="nav-menu">
            <button
              className={`nav-button ${currentView === 'dashboard' ? 'active' : ''}`}
              onClick={() => setCurrentView('dashboard')}
            >
              <MdDashboard style={{ verticalAlign: 'middle', fontSize: '1.3em', marginRight: '0.5em' }} />
              Dashboard
            </button>
            <button
              className={`nav-button ${currentView === 'farmForm' ? 'active' : ''}`}
              onClick={() => setCurrentView('farmForm')}
            >
              <MdAddCircle style={{ verticalAlign: 'middle', fontSize: '1.3em', marginRight: '0.5em' }} />
              Add Farm
            </button>
            <button
              className={`nav-button ${currentView === 'alerts' ? 'active' : ''}`}
              onClick={() => setCurrentView('alerts')}
            >
              <MdNotifications style={{ verticalAlign: 'middle', fontSize: '1.3em', marginRight: '0.5em' }} />
              Alerts
            </button>
          </nav>
        </div>
      </header>

      <div className="app-layout">
        <Sidebar currentView={currentView} onNavigate={setCurrentView} />
        <main className="app-main">
          {renderView()}
        </main>
      </div>

      <footer className="app-footer">
        <p>&copy; 2025 ET_SAFE - Intelligent Farming Solutions</p>
      </footer>
    </div>
  );
}

export default App;
