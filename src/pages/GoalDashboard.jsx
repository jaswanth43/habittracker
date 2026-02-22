import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { getGoal, markGoalComplete, useFreeze, getGoalLogs, deleteGoal, updateLogNotes } from '../services/goalService';
import { checkAndAwardBadges, getUserBadges, getBadgeById } from '../services/badgeService';
import AnimatedCounter from '../components/Dashboard/AnimatedCounter';
import CelebrationOverlay from '../components/Celebration/CelebrationOverlay';
import CalendarGrid from '../components/Calendar/CalendarGrid';
import EditGoalModal from '../components/Goals/EditGoalModal';
import DailyNotesModal from '../components/Goals/DailyNotesModal';
import { FiArrowLeft, FiExternalLink, FiTrash2, FiCheck, FiEdit2, FiFileText } from 'react-icons/fi';
import { BsFire, BsSnow2 } from 'react-icons/bs';
import { format } from 'date-fns';
import './GoalDashboard.css';

export default function GoalDashboard() {
    const { goalId } = useParams();
    const { user, userProfile } = useAuth();
    const navigate = useNavigate();
    const [goal, setGoal] = useState(null);
    const [logs, setLogs] = useState([]);
    const [badges, setBadges] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCelebration, setShowCelebration] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    const [showNotes, setShowNotes] = useState(false);
    const [selectedLogForNotes, setSelectedLogForNotes] = useState(null);
    const [marking, setMarking] = useState(false);
    const [freezing, setFreezing] = useState(false);
    const [celebrationStreak, setCelebrationStreak] = useState(0);
    const [pendingNoteLogId, setPendingNoteLogId] = useState(null);

    useEffect(() => {
        loadGoalData();
    }, [goalId]);

    async function loadGoalData() {
        try {
            const [goalData, logsData, badgesData] = await Promise.all([
                getGoal(goalId),
                getGoalLogs(goalId),
                getUserBadges(user.uid)
            ]);
            setGoal(goalData);
            setLogs(logsData);
            setBadges(badgesData);
        } catch (err) {
            console.error('Error loading goal:', err);
        } finally {
            setLoading(false);
        }
    }

    async function handleMarkComplete() {
        if (marking) return;
        setMarking(true);
        try {
            const result = await markGoalComplete(goalId);
            if (result.alreadyDone) {
                setMarking(false);
                return;
            }
            setCelebrationStreak(result.currentStreak);
            setGoal(prev => ({
                ...prev,
                currentStreak: result.currentStreak,
                highestStreak: result.highestStreak,
                freezeCount: result.freezeCount
            }));
            setShowCelebration(true);

            // Check badges
            const allGoals = [{ ...goal, currentStreak: result.currentStreak, highestStreak: result.highestStreak }];
            await checkAndAwardBadges(user.uid, allGoals, { [goalId]: logs });

            await loadGoalData();

            // After celebration, show notes modal
            setTimeout(() => {
                // Find today's log to get its ID for notes
                const todayStr = format(new Date(), 'yyyy-MM-dd');
                const todayLog = logs.find(l => l.date === todayStr) || null;
                setPendingNoteLogId(todayLog?.id || 'pending');
                setShowNotes(true);
            }, 500);
        } catch (err) {
            console.error('Error marking complete:', err);
        } finally {
            setMarking(false);
        }
    }

    async function handleSaveNotes(notes) {
        // Find today's log
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        const todayLog = logs.find(l => l.date === todayStr);
        if (todayLog) {
            await updateLogNotes(todayLog.id, notes);
        }
        // Also update if viewing a different log
        if (selectedLogForNotes) {
            await updateLogNotes(selectedLogForNotes.id, notes);
        }
        setShowNotes(false);
        setSelectedLogForNotes(null);
        await loadGoalData();
    }

    function handleViewLogNotes(log) {
        setSelectedLogForNotes(log);
        setShowNotes(true);
    }

    async function handleUseFreeze() {
        if (freezing || !goal || goal.freezeCount <= 0) return;
        setFreezing(true);
        try {
            const result = await useFreeze(goalId);
            setGoal(prev => ({ ...prev, freezeCount: result.freezeCount }));
            await loadGoalData();
        } catch (err) {
            console.error('Error using freeze:', err);
        } finally {
            setFreezing(false);
        }
    }

    async function handleDelete() {
        if (!window.confirm('Move this goal to Bin?')) return;
        try {
            await deleteGoal(goalId);
            navigate('/goals');
        } catch (err) {
            console.error('Error deleting goal:', err);
        }
    }

    function handleGoalUpdated(updatedGoal) {
        setGoal(updatedGoal);
        setShowEdit(false);
    }

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const completedToday = logs.some(l => l.date === todayStr && l.completed);
    const todayLog = logs.find(l => l.date === todayStr);

    // Build log map for calendar
    const logMap = {};
    logs.forEach(l => {
        logMap[l.date] = l;
    });

    if (loading) {
        return (
            <div className="goal-dashboard-loading">
                <div className="skeleton" style={{ height: 200, borderRadius: 16 }} />
                <div className="skeleton" style={{ height: 300, borderRadius: 16 }} />
            </div>
        );
    }

    if (!goal) {
        return (
            <div className="empty-state-full">
                <h2>Goal not found</h2>
                <button className="btn btn-primary" onClick={() => navigate('/goals')}>Back to Goals</button>
            </div>
        );
    }

    // Get recent logs with notes for display
    const logsWithNotes = logs.filter(l => l.notes && l.notes.trim());

    return (
        <div className="goal-dashboard">
            <CelebrationOverlay
                show={showCelebration}
                streak={celebrationStreak}
                onClose={() => setShowCelebration(false)}
                soundEnabled={userProfile?.soundEnabled}
            />

            <AnimatePresence>
                {showEdit && (
                    <EditGoalModal
                        goal={goal}
                        onClose={() => setShowEdit(false)}
                        onUpdated={handleGoalUpdated}
                    />
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showNotes && (
                    <DailyNotesModal
                        date={selectedLogForNotes ? selectedLogForNotes.date : todayStr}
                        existingNotes={selectedLogForNotes ? (selectedLogForNotes.notes || '') : (todayLog?.notes || '')}
                        onSave={handleSaveNotes}
                        onClose={() => { setShowNotes(false); setSelectedLogForNotes(null); }}
                    />
                )}
            </AnimatePresence>

            <button className="btn btn-ghost back-btn" onClick={() => navigate('/goals')}>
                <FiArrowLeft size={18} /> Back to Goals
            </button>

            {/* Hero Section */}
            <motion.div
                className="goal-hero glass-card-static"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
            >
                <div className="goal-hero-info">
                    <h1>{goal.title}</h1>
                    {goal.description && <p className="goal-hero-desc">{goal.description}</p>}
                    {goal.url && (
                        <a href={goal.url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline goal-url-btn">
                            <FiExternalLink size={14} /> Open Link
                        </a>
                    )}
                </div>
                <div className="goal-hero-streak">
                    <div className={`goal-streak-ring ${goal.currentStreak > 0 ? 'animate-glow' : ''}`}>
                        <span className="goal-streak-number">
                            <AnimatedCounter value={goal.currentStreak} />
                        </span>
                        <span className="goal-streak-fire">🔥</span>
                    </div>
                    <span className="goal-streak-subtitle">Day Streak</span>
                </div>
            </motion.div>

            {/* Action bar */}
            <div className="goal-actions">
                <motion.button
                    className={`btn btn-lg ${completedToday ? 'btn-completed' : 'btn-success'}`}
                    onClick={handleMarkComplete}
                    disabled={marking || completedToday}
                    whileHover={!completedToday ? { scale: 1.02 } : {}}
                    whileTap={!completedToday ? { scale: 0.98 } : {}}
                >
                    <FiCheck size={20} />
                    {completedToday ? 'Completed Today ✓' : marking ? 'Marking...' : 'Mark as Done'}
                </motion.button>

                <button
                    className="btn btn-outline btn-lg"
                    onClick={handleUseFreeze}
                    disabled={freezing || goal.freezeCount <= 0}
                >
                    <BsSnow2 size={18} />
                    Use Freeze ({goal.freezeCount})
                </button>

                {completedToday && (
                    <button
                        className="btn btn-outline btn-icon"
                        onClick={() => { setSelectedLogForNotes(null); setShowNotes(true); }}
                        title="Add/Edit today's notes"
                    >
                        <FiFileText size={18} />
                    </button>
                )}

                <button className="btn btn-outline btn-icon" onClick={() => setShowEdit(true)} title="Edit goal">
                    <FiEdit2 size={18} />
                </button>

                <button className="btn btn-ghost btn-icon" onClick={handleDelete} title="Move to Bin">
                    <FiTrash2 size={18} />
                </button>
            </div>

            {/* Stats Row */}
            <div className="goal-stats-row">
                <div className="goal-stat-card glass-card-static">
                    <BsFire size={20} className="stat-icon fire" />
                    <div>
                        <span className="stat-number">{goal.currentStreak}</span>
                        <span className="stat-label">Current Streak</span>
                    </div>
                </div>
                <div className="goal-stat-card glass-card-static">
                    <span className="stat-icon trophy">🏆</span>
                    <div>
                        <span className="stat-number">{goal.highestStreak}</span>
                        <span className="stat-label">Highest Streak</span>
                    </div>
                </div>
                <div className="goal-stat-card glass-card-static">
                    <BsSnow2 size={20} className="stat-icon freeze" />
                    <div>
                        <span className="stat-number">{goal.freezeCount}</span>
                        <span className="stat-label">Freezes</span>
                    </div>
                </div>
                <div className="goal-stat-card glass-card-static">
                    <span className="stat-icon badge-icon">🏅</span>
                    <div>
                        <span className="stat-number">{badges.length}</span>
                        <span className="stat-label">Badges</span>
                    </div>
                </div>
            </div>

            {/* Calendar Heatmap */}
            <motion.div
                className="goal-calendar-section glass-card-static"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
            >
                <h2>Activity Calendar</h2>
                <CalendarGrid logMap={logMap} onDateClick={(date) => {
                    const log = logMap[date];
                    if (log) handleViewLogNotes(log);
                }} />
            </motion.div>

            {/* Daily Notes History */}
            {logsWithNotes.length > 0 && (
                <motion.div
                    className="goal-notes-section glass-card-static"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 }}
                >
                    <h2><FiFileText size={20} /> Daily Notes</h2>
                    <div className="notes-history">
                        {logsWithNotes.slice(0, 10).map(log => (
                            <div
                                key={log.id}
                                className="notes-entry"
                                onClick={() => handleViewLogNotes(log)}
                            >
                                <span className="notes-entry-date">{log.date}</span>
                                <div className="log-notes">{log.notes}</div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            )}

            {/* Badges */}
            {badges.length > 0 && (
                <motion.div
                    className="goal-badges-section glass-card-static"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                >
                    <h2>Badges Earned</h2>
                    <div className="badges-grid-compact">
                        {badges.map(b => {
                            const badge = getBadgeById(b.badgeId);
                            if (!badge) return null;
                            return (
                                <div key={b.id} className="badge-item-compact">
                                    <span className="badge-icon-lg">{badge.icon}</span>
                                    <span className="badge-name-sm">{badge.name}</span>
                                </div>
                            );
                        })}
                    </div>
                </motion.div>
            )}
        </div>
    );
}
