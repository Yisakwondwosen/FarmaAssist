import React from 'react';
import { MdNewspaper, MdInventory2, MdWbSunny, MdCalendarMonth, MdSettings, MdHelpCenter, MdDashboard, MdAddCircle, MdNotifications } from 'react-icons/md';

function Sidebar({ currentView, onNavigate }) {
  const NavItem = ({ id, label, Icon, hiddenOnMd }) => (
    <button
      className={`sidebar-link ${currentView === id ? 'active' : ''} ${hiddenOnMd ? 'hidden-md' : ''}`}
      onClick={() => onNavigate(id)}
      type="button"
    >
      <Icon className="sidebar-icon" />
      <span className="sidebar-text">{label}</span>
    </button>
  );

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <div className="brand-badge">ET_SAFE</div>
          <small>Intelligent Farming</small>
        </div>
      </div>

      <nav className="sidebar-nav">
        <NavItem id="dashboard" label="Dashboard" Icon={MdDashboard} />
        <NavItem id="farmForm" label="Add Farm" Icon={MdAddCircle} />
        <NavItem id="alerts" label="Alerts" Icon={MdNotifications} />

        <NavItem id="news" label="News" Icon={MdNewspaper} />
        <NavItem id="products" label="Products" Icon={MdInventory2} />
        <NavItem id="weather-detector" label="Weather" Icon={MdWbSunny} hiddenOnMd />
        <NavItem id="calendar" label="Calendar" Icon={MdCalendarMonth} />
      </nav>

      <div className="sidebar-bottom">
        <NavItem id="settings" label="Settings" Icon={MdSettings} hiddenOnMd />
        <NavItem id="help" label="Help Center" Icon={MdHelpCenter} />
      </div>

      <div className="sidebar-footer">
        © {new Date().getFullYear()} • ET_SAFE v1.0
      </div>
    </aside>
  );
}

export default Sidebar;
