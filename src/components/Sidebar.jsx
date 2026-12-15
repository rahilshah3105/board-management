import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, IndianRupee, CircleDashed, Users, LogOut, LogIn, Sun, Moon, Trophy, BookOpen, Image, Layers, Settings } from 'lucide-react';
import { useStore, showConfirm } from '../store/useStore';
import { DEFAULT_BOARD, DEFAULT_BOARD_ID } from '../data/boardTemplates';
import ExportData from './ExportData';
import './Sidebar.css';

const Sidebar = () => {
  const { theme, toggleTheme, isAdmin, logout, adminName, boards = [DEFAULT_BOARD], activeBoardId = DEFAULT_BOARD_ID } = useStore();
  const activeBoard = boards.find((b) => b.id === activeBoardId) || boards[0] || DEFAULT_BOARD;
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const confirmed = await showConfirm('Are you sure you want to logout?');
    if (!confirmed) return;
    logout();
  };

  const isDefaultBoard = activeBoard.id === DEFAULT_BOARD_ID;

  const navItems = isDefaultBoard
    ? [
        { path: '/', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
        { path: '/boards', label: `Boards (${boards.length})`, icon: <Layers size={20} /> },
        { path: '/funds', label: activeBoard.fundsLabel || 'Fund Management', icon: <IndianRupee size={20} /> },
        { path: '/balls', label: activeBoard.inventoryLabel || 'Ball Inventory', icon: <CircleDashed size={20} /> },
        { path: '/players', label: activeBoard.membersLabel || 'Players', icon: <Users size={20} /> },
        { path: '/rules', label: activeBoard.rulesLabel || 'Rules', icon: <BookOpen size={20} /> },
        { path: '/matches', label: activeBoard.eventsLabel || 'Matches', icon: <Trophy size={20} /> },
        { path: '/gallery', label: 'Gallery', icon: <Image size={20} /> },
      ]
    : [
        { path: '/boards?tab=ledger', label: activeBoard.fundsLabel || 'Ledger', icon: <IndianRupee size={20} /> },
        { path: '/boards?tab=items', label: activeBoard.inventoryLabel || 'Items & Assets', icon: <CircleDashed size={20} /> },
        { path: '/boards?tab=members', label: activeBoard.membersLabel || 'Members', icon: <Users size={20} /> },
        { path: '/boards?tab=settings', label: 'Categories & Setup', icon: <Settings size={20} /> },
        { path: '/boards', label: `All Boards (${boards.length})`, icon: <Layers size={20} /> },
      ];

  const isFundManagementActive =
    location.pathname === '/funds' ||
    location.pathname === '/stumps-contribution' ||
    location.pathname === '/balls-contribution' ||
    location.pathname === '/bats-contribution';

  return (
    <aside className="sidebar">
      <div className="sidebar-header" onClick={() => navigate('/boards')} style={{ cursor: 'pointer' }} title="Switch or create organization board">
        <div className="logo-icon">{activeBoard.icon || '🏏'}</div>
        <div>
          <h2>{activeBoard.name}{isAdmin ? ' · Admin' : ''}</h2>
          {isAdmin && adminName && (
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Logged in as {adminName}
            </p>
          )}
        </div>
      </div>
      
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const currentTab = new URLSearchParams(location.search).get('tab');
          return (
            <NavLink 
              key={item.path} 
              to={item.path} 
              className={({ isActive }) => {
                if (item.path === '/funds') {
                  return isFundManagementActive ? 'nav-item active' : 'nav-item';
                }
                if (item.path.startsWith('/boards?tab=')) {
                  const targetTab = item.path.split('tab=')[1];
                  return location.pathname === '/boards' && currentTab === targetTab ? 'nav-item active' : 'nav-item';
                }
                if (item.path === '/boards') {
                  return location.pathname === '/boards' && !currentTab ? 'nav-item active' : 'nav-item';
                }
                return isActive ? 'nav-item active' : 'nav-item';
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        {isAdmin && <ExportData />}
        <button className="nav-item theme-toggle-btn" onClick={toggleTheme} style={{ width: '100%', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer', textAlign: 'left', marginBottom: '0.5rem', marginTop: '0.5rem' }}>
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
        </button>

        {isAdmin ? (
          <button className="nav-item logout-btn" onClick={handleLogout} style={{ width: '100%', background: 'transparent', color: 'var(--text-color)', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        ) : (
          <button className="nav-item login-btn" onClick={() => navigate('/login')} style={{ width: '100%', background: 'transparent', color: 'var(--primary-color)', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
            <LogIn size={20} />
            <span>Admin Login</span>
          </button>
        )}

        <nav className="sidebar-legal-links" aria-label="Legal">
          <a href="/privacy.html">Privacy</a>
          <a href="/terms.html">Terms</a>
          <a href="https://rahilshah.netlify.app/" target="_blank" rel="noopener noreferrer">Contact</a>
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;
