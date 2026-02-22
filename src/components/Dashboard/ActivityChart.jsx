import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { format, subDays, parseISO } from 'date-fns';
import './ActivityChart.css';

export default function ActivityChart({ goals = [], allLogs = {} }) {
    const [hoveredPoint, setHoveredPoint] = useState(null);
    const [period, setPeriod] = useState(14); // 7, 14, 30

    // Build daily completion counts for the last N days
    const chartData = useMemo(() => {
        const today = new Date();
        const data = [];

        for (let i = period - 1; i >= 0; i--) {
            const date = subDays(today, i);
            const dateStr = format(date, 'yyyy-MM-dd');
            let completed = 0;

            // Count how many goals were completed on this date
            Object.values(allLogs).forEach(logs => {
                const log = logs.find(l => l.date === dateStr && l.completed);
                if (log) completed++;
            });

            data.push({
                date: dateStr,
                label: format(date, 'MMM d'),
                shortLabel: format(date, 'd'),
                value: completed,
            });
        }
        return data;
    }, [goals, allLogs, period]);

    const maxValue = Math.max(...chartData.map(d => d.value), 1);
    const totalGoals = goals.length;

    // SVG dimensions
    const width = 600;
    const height = 200;
    const padding = { top: 20, right: 20, bottom: 30, left: 40 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    // Scale functions
    function xScale(i) {
        return padding.left + (i / (chartData.length - 1 || 1)) * chartW;
    }
    function yScale(v) {
        return padding.top + chartH - (v / maxValue) * chartH;
    }

    // Build SVG path
    const linePath = chartData.map((d, i) => {
        const x = xScale(i);
        const y = yScale(d.value);
        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');

    // Area fill (line to bottom)
    const areaPath = linePath +
        ` L ${xScale(chartData.length - 1)} ${padding.top + chartH}` +
        ` L ${xScale(0)} ${padding.top + chartH} Z`;

    // Determine trend
    const lastVal = chartData[chartData.length - 1]?.value || 0;
    const prevVal = chartData[chartData.length - 2]?.value || 0;
    const trend = lastVal > prevVal ? 'up' : lastVal < prevVal ? 'down' : 'flat';

    // Y-axis ticks
    const yTicks = [];
    for (let i = 0; i <= maxValue; i++) {
        yTicks.push(i);
    }

    return (
        <div className="activity-chart">
            <div className="chart-header">
                <div>
                    <h3>Goal Completions</h3>
                    <span className={`chart-trend trend-${trend}`}>
                        {trend === 'up' ? '▲' : trend === 'down' ? '▼' : '─'}{' '}
                        {lastVal}/{totalGoals} today
                    </span>
                </div>
                <div className="chart-period-tabs">
                    {[7, 14, 30].map(p => (
                        <button
                            key={p}
                            className={`period-tab ${period === p ? 'active' : ''}`}
                            onClick={() => setPeriod(p)}
                        >
                            {p}D
                        </button>
                    ))}
                </div>
            </div>

            <div className="chart-container">
                <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="chart-svg">
                    {/* Grid lines */}
                    {yTicks.map(tick => (
                        <g key={tick}>
                            <line
                                x1={padding.left}
                                y1={yScale(tick)}
                                x2={width - padding.right}
                                y2={yScale(tick)}
                                className="grid-line"
                            />
                            <text
                                x={padding.left - 8}
                                y={yScale(tick) + 4}
                                className="axis-label"
                                textAnchor="end"
                            >
                                {tick}
                            </text>
                        </g>
                    ))}

                    {/* Area gradient fill */}
                    <defs>
                        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.3" />
                            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
                        </linearGradient>
                    </defs>
                    <path d={areaPath} fill="url(#areaGrad)" />

                    {/* Line */}
                    <path d={linePath} className="chart-line" />

                    {/* Data points */}
                    {chartData.map((d, i) => (
                        <g key={i}>
                            <circle
                                cx={xScale(i)}
                                cy={yScale(d.value)}
                                r={hoveredPoint === i ? 6 : 3.5}
                                className={`chart-point ${hoveredPoint === i ? 'active' : ''}`}
                                onMouseEnter={() => setHoveredPoint(i)}
                                onMouseLeave={() => setHoveredPoint(null)}
                            />
                            {/* Invisible larger hitbox */}
                            <circle
                                cx={xScale(i)}
                                cy={yScale(d.value)}
                                r={12}
                                fill="transparent"
                                onMouseEnter={() => setHoveredPoint(i)}
                                onMouseLeave={() => setHoveredPoint(null)}
                            />
                        </g>
                    ))}

                    {/* X-axis labels */}
                    {chartData.map((d, i) => {
                        // Show every Nth label depending on period
                        const step = period <= 7 ? 1 : period <= 14 ? 2 : 4;
                        if (i % step !== 0 && i !== chartData.length - 1) return null;
                        return (
                            <text
                                key={i}
                                x={xScale(i)}
                                y={height - 5}
                                className="axis-label"
                                textAnchor="middle"
                            >
                                {d.shortLabel}
                            </text>
                        );
                    })}
                </svg>

                {/* Tooltip */}
                {hoveredPoint !== null && (
                    <div
                        className="chart-tooltip"
                        style={{
                            left: `${(xScale(hoveredPoint) / width) * 100}%`,
                            top: `${(yScale(chartData[hoveredPoint].value) / height) * 100 - 15}%`
                        }}
                    >
                        <span className="tooltip-date">{chartData[hoveredPoint].label}</span>
                        <span className="tooltip-value">{chartData[hoveredPoint].value} / {totalGoals} goals</span>
                    </div>
                )}
            </div>
        </div>
    );
}
