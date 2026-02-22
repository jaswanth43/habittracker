import { useState } from 'react';
import {
    format, startOfMonth, endOfMonth, eachDayOfInterval,
    addMonths, subMonths, getDay, isSameDay, isToday
} from 'date-fns';
import { motion } from 'framer-motion';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import './CalendarGrid.css';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarGrid({ logMap = {}, onDateClick }) {
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startPadding = getDay(monthStart);

    function getStatusClass(dateStr) {
        const log = logMap[dateStr];
        if (!log) return '';
        if (log.completed) return 'day-completed';
        if (log.freezeUsed) return 'day-freeze';
        return 'day-missed';
    }

    return (
        <div className="calendar-grid-wrapper">
            <div className="calendar-header">
                <button className="btn btn-icon btn-ghost" onClick={() => setCurrentMonth(prev => subMonths(prev, 1))}>
                    <FiChevronLeft size={18} />
                </button>
                <h3>{format(currentMonth, 'MMMM yyyy')}</h3>
                <button className="btn btn-icon btn-ghost" onClick={() => setCurrentMonth(prev => addMonths(prev, 1))}>
                    <FiChevronRight size={18} />
                </button>
            </div>

            <div className="calendar-weekdays">
                {WEEKDAYS.map(day => (
                    <span key={day} className="weekday">{day}</span>
                ))}
            </div>

            <div className="calendar-days">
                {/* Padding for start of month */}
                {Array.from({ length: startPadding }).map((_, i) => (
                    <div key={`pad-${i}`} className="day-cell day-empty" />
                ))}

                {days.map(day => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const status = getStatusClass(dateStr);
                    const today = isToday(day);

                    return (
                        <motion.div
                            key={dateStr}
                            className={`day-cell ${status} ${today ? 'day-today' : ''}`}
                            onClick={() => onDateClick?.(dateStr, logMap[dateStr])}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                        >
                            <span className="day-number">{format(day, 'd')}</span>
                            {status && <span className="day-dot" />}
                        </motion.div>
                    );
                })}
            </div>

            <div className="calendar-legend">
                <div className="legend-item">
                    <span className="legend-dot legend-completed" />
                    <span>Completed</span>
                </div>
                <div className="legend-item">
                    <span className="legend-dot legend-missed" />
                    <span>Missed</span>
                </div>
                <div className="legend-item">
                    <span className="legend-dot legend-freeze" />
                    <span>Freeze</span>
                </div>
            </div>
        </div>
    );
}
