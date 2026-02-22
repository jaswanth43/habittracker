import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { getUserGoals, getGoalLogs } from '../services/goalService';
import CalendarGrid from '../components/Calendar/CalendarGrid';
import './CalendarPage.css';

export default function CalendarPage() {
    const { user } = useAuth();
    const [goals, setGoals] = useState([]);
    const [selectedGoal, setSelectedGoal] = useState(null);
    const [logMap, setLogMap] = useState({});
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState(null);

    useEffect(() => {
        if (user) loadGoals();
    }, [user]);

    async function loadGoals() {
        try {
            const data = await getUserGoals(user.uid);
            setGoals(data);
            if (data.length > 0) {
                setSelectedGoal(data[0]);
                await loadLogs(data[0].id);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    async function loadLogs(goalId) {
        try {
            const logs = await getGoalLogs(goalId);
            const map = {};
            logs.forEach(l => { map[l.date] = l; });
            setLogMap(map);
        } catch (err) {
            console.error(err);
        }
    }

    async function handleGoalSelect(goal) {
        setSelectedGoal(goal);
        await loadLogs(goal.id);
    }

    function handleDateClick(dateStr, log) {
        setSelectedDate({ date: dateStr, log });
    }

    return (
        <div className="calendar-page">
            <div className="page-header">
                <div>
                    <h1>Calendar View</h1>
                    <p>Track your consistency over time</p>
                </div>
            </div>

            {goals.length > 0 && (
                <div className="goal-tabs">
                    {goals.map(g => (
                        <button
                            key={g.id}
                            className={`goal-tab ${selectedGoal?.id === g.id ? 'active' : ''}`}
                            onClick={() => handleGoalSelect(g)}
                        >
                            {g.title}
                        </button>
                    ))}
                </div>
            )}

            <div className="calendar-main">
                <motion.div
                    className="calendar-card glass-card-static"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    {loading ? (
                        <div className="skeleton" style={{ height: 400, borderRadius: 12 }} />
                    ) : goals.length === 0 ? (
                        <div className="empty-state">
                            <span className="empty-icon">📅</span>
                            <p>Create goals to see your activity calendar</p>
                        </div>
                    ) : (
                        <CalendarGrid logMap={logMap} onDateClick={handleDateClick} />
                    )}
                </motion.div>

                {selectedDate && (
                    <motion.div
                        className="date-detail glass-card-static"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                    >
                        <h3>{selectedDate.date}</h3>
                        {selectedDate.log ? (
                            <div className="date-detail-info">
                                <span className={`date-status ${selectedDate.log.completed ? 'status-completed' : selectedDate.log.freezeUsed ? 'status-freeze' : 'status-missed'}`}>
                                    {selectedDate.log.completed ? '✅ Completed' : selectedDate.log.freezeUsed ? '🧊 Freeze Used' : '❌ Missed'}
                                </span>
                            </div>
                        ) : (
                            <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>No activity recorded</p>
                        )}
                    </motion.div>
                )}
            </div>
        </div>
    );
}
