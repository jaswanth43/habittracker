import {
    collection, doc, addDoc, getDocs, query, where, serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';

const BADGE_DEFINITIONS = [
    {
        id: 'first_goal',
        name: 'First Step',
        description: 'Complete your first goal',
        icon: '🎯',
        criteria: { type: 'first_completion' }
    },
    {
        id: 'streak_7',
        name: '7 Days Warrior',
        description: 'Maintain a 7-day streak',
        icon: '⚔️',
        criteria: { type: 'streak', days: 7 }
    },
    {
        id: 'streak_14',
        name: 'Two Week Champion',
        description: 'Maintain a 14-day streak',
        icon: '🏆',
        criteria: { type: 'streak', days: 14 }
    },
    {
        id: 'streak_30',
        name: 'Consistency King',
        description: 'Maintain a 30-day streak',
        icon: '👑',
        criteria: { type: 'streak', days: 30 }
    },
    {
        id: 'streak_50',
        name: 'Half Century Hero',
        description: 'Maintain a 50-day streak',
        icon: '🦸',
        criteria: { type: 'streak', days: 50 }
    },
    {
        id: 'streak_100',
        name: '100 Days Legend',
        description: 'Maintain a 100-day streak',
        icon: '🔥',
        criteria: { type: 'streak', days: 100 }
    },
    {
        id: 'streak_365',
        name: 'Unbreakable',
        description: 'Maintain a 365-day streak',
        icon: '💎',
        criteria: { type: 'streak', days: 365 }
    },
    {
        id: 'freeze_saver',
        name: 'Freeze Saver',
        description: 'Use a freeze to save your streak',
        icon: '🧊',
        criteria: { type: 'freeze_used' }
    },
    {
        id: 'multi_goal_3',
        name: 'Multi-Tasker',
        description: 'Track 3 goals simultaneously',
        icon: '🎪',
        criteria: { type: 'goal_count', count: 3 }
    },
    {
        id: 'multi_goal_5',
        name: 'Goal Master',
        description: 'Track 5 goals simultaneously',
        icon: '🌟',
        criteria: { type: 'goal_count', count: 5 }
    },
    {
        id: 'early_bird',
        name: 'Early Bird',
        description: 'Complete a goal before 8 AM',
        icon: '🌅',
        criteria: { type: 'early_completion' }
    }
];

export function getBadgeDefinitions() {
    return BADGE_DEFINITIONS;
}

export function getBadgeById(badgeId) {
    return BADGE_DEFINITIONS.find(b => b.id === badgeId);
}

export async function getUserBadges(userId) {
    const q = query(collection(db, 'userBadges'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function awardBadge(userId, badgeId) {
    // Check if already awarded
    const q = query(
        collection(db, 'userBadges'),
        where('userId', '==', userId),
        where('badgeId', '==', badgeId)
    );
    const existing = await getDocs(q);
    if (!existing.empty) return null;

    const badge = getBadgeById(badgeId);
    if (!badge) return null;

    const docRef = await addDoc(collection(db, 'userBadges'), {
        userId,
        badgeId,
        awardedAt: serverTimestamp()
    });

    return { id: docRef.id, badgeId, badge };
}

export async function checkAndAwardBadges(userId, goals, goalLogs) {
    const awarded = [];
    const existingBadges = await getUserBadges(userId);
    const existingIds = new Set(existingBadges.map(b => b.badgeId));

    for (const badge of BADGE_DEFINITIONS) {
        if (existingIds.has(badge.id)) continue;

        let earned = false;
        switch (badge.criteria.type) {
            case 'first_completion':
                earned = goals.some(g => g.currentStreak > 0 || g.highestStreak > 0);
                break;
            case 'streak':
                earned = goals.some(g => g.currentStreak >= badge.criteria.days || g.highestStreak >= badge.criteria.days);
                break;
            case 'freeze_used':
                earned = Object.values(goalLogs).flat().some(l => l.freezeUsed);
                break;
            case 'goal_count':
                earned = goals.length >= badge.criteria.count;
                break;
            case 'early_completion': {
                const hour = new Date().getHours();
                earned = hour < 8 && goals.some(g => g.currentStreak > 0);
                break;
            }
        }

        if (earned) {
            const result = await awardBadge(userId, badge.id);
            if (result) awarded.push(result);
        }
    }

    return awarded;
}
