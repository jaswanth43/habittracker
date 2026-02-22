import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';

export default function AnimatedCounter({ value, duration = 1.5, className = '', prefix = '', suffix = '' }) {
    const count = useMotionValue(0);
    const rounded = useTransform(count, (latest) => Math.round(latest));
    const ref = useRef(null);

    useEffect(() => {
        const controls = animate(count, value, {
            duration,
            ease: [0.25, 0.46, 0.45, 0.94]
        });
        return controls.stop;
    }, [value, duration, count]);

    return (
        <motion.span
            ref={ref}
            className={className}
            style={{ display: 'inline-block', minWidth: '1ch' }}
        >
            <motion.span>
                {prefix}
            </motion.span>
            <motion.span>
                {rounded}
            </motion.span>
            <motion.span>
                {suffix}
            </motion.span>
        </motion.span>
    );
}
