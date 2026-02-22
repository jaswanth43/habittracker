import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { getOverallStreak } from '../../services/goalService';
import { FiSun, FiMoon, FiMenu, FiX, FiLogOut, FiUser } from 'react-icons/fi';
import { BsFire } from 'react-icons/bs';
import './Navbar.css';

export default function Navbar({ onToggleSidebar, sidebarOpen }) {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const [showDropdown, setShowDropdown] = useState(false);
    const [overallStreak, setOverallStreak] = useState(0);

    useEffect(() => {
        if (user) loadStreak();
    }, [user]);

    async function loadStreak() {
        try {
            const streak = await getOverallStreak(user.uid);
            setOverallStreak(streak);
        } catch (err) {
            console.warn('Could not load overall streak:', err);
        }
    }

    return (
        <nav className="navbar">
            <div className="navbar-inner">
                <div className="navbar-left">
                    <button className="btn-icon sidebar-toggle" onClick={onToggleSidebar}>
                        {sidebarOpen ? <FiX size={20} /> : <FiMenu size={20} />}
                    </button>
                    <Link to="/" className="navbar-brand">
                        <span className="brand-icon">🔥</span>
                        <span className="brand-text">Streak<span className="text-gradient">Forge</span></span>
                    </Link>
                </div>

                <div className="navbar-right">
                    {/* Overall Streak Badge */}
                    {user && (
                        <div className={`overall-streak-badge ${overallStreak > 0 ? 'active' : ''}`} title={`Overall streak: ${overallStreak} day${overallStreak !== 1 ? 's' : ''} (all goals completed)`}>
                            <BsFire size={16} className="streak-badge-icon" />
                            <span className="streak-badge-count">{overallStreak}</span>
                        </div>
                    )}

                    <button className="btn-icon theme-toggle" onClick={toggleTheme} title="Toggle theme">
                        {theme === 'dark' ? <FiSun size={18} /> : <FiMoon size={18} />}
                    </button>

                    {user && (
                        <div className="user-menu">
                            <button
                                className="user-avatar-btn"
                                onClick={() => setShowDropdown(!showDropdown)}
                            >
                                <img
                                    src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}&background=6C63FF&color=fff`}
                                    alt={user.displayName}
                                    className="user-avatar"
                                />
                            </button>

                            {showDropdown && (
                                <>
                                    <div className="dropdown-backdrop" onClick={() => setShowDropdown(false)} />
                                    <div className="dropdown-menu">
                                        <div className="dropdown-header">
                                            <p className="dropdown-name">{user.displayName}</p>
                                            <p className="dropdown-email">{user.email}</p>
                                        </div>
                                        <div className="dropdown-divider" />
                                        <Link to="/settings" className="dropdown-item" onClick={() => setShowDropdown(false)}>
                                            <FiUser size={16} />
                                            Settings
                                        </Link>
                                        <button className="dropdown-item dropdown-logout" onClick={logout}>
                                            <FiLogOut size={16} />
                                            Sign Out
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
}
