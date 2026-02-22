import { NavLink } from 'react-router-dom';
import { FiHome, FiTarget, FiCalendar, FiUsers, FiAward, FiSettings, FiTrendingUp, FiTrash2 } from 'react-icons/fi';
import './Sidebar.css';

const navItems = [
    { path: '/', icon: FiHome, label: 'Dashboard' },
    { path: '/goals', icon: FiTarget, label: 'Goals' },
    { path: '/calendar', icon: FiCalendar, label: 'Calendar' },
    { path: '/friends', icon: FiUsers, label: 'Friends' },
    { path: '/leaderboard', icon: FiTrendingUp, label: 'Leaderboard' },
    { path: '/badges', icon: FiAward, label: 'Badges' },
    { path: '/bin', icon: FiTrash2, label: 'Bin' },
    { path: '/settings', icon: FiSettings, label: 'Settings' },
];

export default function Sidebar({ isOpen, onClose }) {
    return (
        <>
            {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
            <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
                <nav className="sidebar-nav">
                    {navItems.map(item => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === '/'}
                            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                            onClick={onClose}
                        >
                            <item.icon size={20} />
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="sidebar-quote">
                        <p>"Consistency beats intensity."</p>
                    </div>
                </div>
            </aside>
        </>
    );
}
