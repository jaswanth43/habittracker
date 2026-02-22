import {
    collection, doc, addDoc, getDoc, getDocs, updateDoc, deleteDoc,
    query, where, orderBy, serverTimestamp, Timestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { format } from 'date-fns';

const goalsCol = collection(db, 'goals');
const goalLogsCol = collection(db, 'goalLogs');

export async function createGoal(userId, goalData) {
    const goal = {
        userId,
        title: goalData.title,
        description: goalData.description || '',
        url: goalData.url || '',
        currentStreak: 0,
        highestStreak: 0,
        freezeCount: 0,
        reminderEnabled: goalData.reminderEnabled || false,
        isPublic: goalData.isPublic || false,
        createdAt: serverTimestamp()
    };
    const docRef = await addDoc(goalsCol, goal);
    // Return with a real Date so the local state works before Firestore syncs
    return { id: docRef.id, ...goal, createdAt: new Date() };
}

export async function getUserGoals(userId) {
    try {
        // Try with orderBy first (requires Firestore index)
        const q = query(goalsCol, where('userId', '==', userId), orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);
        return snapshot.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .filter(g => !g.deleted);
    } catch (err) {
        // Fallback: query without orderBy if index doesn't exist yet
        console.warn('Firestore index not ready, using fallback query:', err.message);
        const q = query(goalsCol, where('userId', '==', userId));
        const snapshot = await getDocs(q);
        return snapshot.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .filter(g => !g.deleted);
    }
}

export async function getGoal(goalId) {
    const snap = await getDoc(doc(db, 'goals', goalId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
}

export async function updateGoal(goalId, updates) {
    await updateDoc(doc(db, 'goals', goalId), updates);
}

export async function deleteGoal(goalId) {
    // Soft delete — move to bin
    await updateDoc(doc(db, 'goals', goalId), {
        deleted: true,
        deletedAt: serverTimestamp()
    });
}

export async function getDeletedGoals(userId) {
    const q = query(goalsCol, where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(g => g.deleted === true);
}

export async function restoreGoal(goalId) {
    // Restore from bin — reset streaks to fresh start
    await updateDoc(doc(db, 'goals', goalId), {
        deleted: false,
        deletedAt: null,
        currentStreak: 0,
        highestStreak: 0,
        freezeCount: 0
    });
}

export async function permanentlyDeleteGoal(goalId) {
    // Delete goal document permanently
    await deleteDoc(doc(db, 'goals', goalId));
    // Also delete all associated logs
    const logsQuery = query(goalLogsCol, where('goalId', '==', goalId));
    const logsSnap = await getDocs(logsQuery);
    const deletePromises = logsSnap.docs.map(d => deleteDoc(d.ref));
    await Promise.all(deletePromises);
}

export async function markGoalComplete(goalId, notes = '') {
    const today = format(new Date(), 'yyyy-MM-dd');
    const goalRef = doc(db, 'goals', goalId);
    const goalSnap = await getDoc(goalRef);
    if (!goalSnap.exists()) throw new Error('Goal not found');

    const goal = goalSnap.data();

    // Check if already completed today
    const existingLog = query(
        goalLogsCol,
        where('goalId', '==', goalId),
        where('date', '==', today)
    );
    const existingSnap = await getDocs(existingLog);
    if (!existingSnap.empty) {
        const logData = existingSnap.docs[0].data();
        if (logData.completed) return { alreadyDone: true };
    }

    const newStreak = goal.currentStreak + 1;
    const newHighest = Math.max(newStreak, goal.highestStreak);

    // Award freeze every 7 consecutive days
    const newFreezeCount = newStreak > 0 && newStreak % 7 === 0
        ? goal.freezeCount + 1
        : goal.freezeCount;

    await updateDoc(goalRef, {
        currentStreak: newStreak,
        highestStreak: newHighest,
        freezeCount: newFreezeCount
    });

    if (!existingSnap.empty) {
        await updateDoc(existingSnap.docs[0].ref, { completed: true, freezeUsed: false, notes: notes || '' });
    } else {
        await addDoc(goalLogsCol, {
            goalId,
            date: today,
            completed: true,
            freezeUsed: false,
            notes: notes || '',
            timestamp: serverTimestamp()
        });
    }

    return {
        alreadyDone: false,
        currentStreak: newStreak,
        highestStreak: newHighest,
        freezeCount: newFreezeCount,
        freezeAwarded: newStreak > 0 && newStreak % 7 === 0
    };
}

export async function useFreeze(goalId) {
    const goalRef = doc(db, 'goals', goalId);
    const goalSnap = await getDoc(goalRef);
    if (!goalSnap.exists()) throw new Error('Goal not found');

    const goal = goalSnap.data();
    if (goal.freezeCount <= 0) throw new Error('No freeze available');

    const today = format(new Date(), 'yyyy-MM-dd');

    await updateDoc(goalRef, {
        freezeCount: goal.freezeCount - 1
    });

    await addDoc(goalLogsCol, {
        goalId,
        date: today,
        completed: false,
        freezeUsed: true,
        timestamp: serverTimestamp()
    });

    return { freezeCount: goal.freezeCount - 1 };
}

export async function getGoalLogs(goalId) {
    try {
        const q = query(goalLogsCol, where('goalId', '==', goalId), orderBy('date', 'desc'));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        // Fallback: query without orderBy, sort in JS
        console.warn('Firestore index not ready for goalLogs, using fallback:', err.message);
        const q = query(goalLogsCol, where('goalId', '==', goalId));
        const snapshot = await getDocs(q);
        return snapshot.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    }
}

export async function getGoalLogsForMonth(goalId, year, month) {
    const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const endMonth = month + 1 > 11 ? 0 : month + 1;
    const endYear = month + 1 > 11 ? year + 1 : year;
    const endDate = `${endYear}-${String(endMonth + 1).padStart(2, '0')}-01`;

    const q = query(
        goalLogsCol,
        where('goalId', '==', goalId),
        where('date', '>=', startDate),
        where('date', '<', endDate)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getAllGoalLogsForUser(userId) {
    const goals = await getUserGoals(userId);
    const allLogs = {};
    for (const goal of goals) {
        const logs = await getGoalLogs(goal.id);
        allLogs[goal.id] = logs;
    }
    return allLogs;
}

export async function updateLogNotes(logId, notes) {
    await updateDoc(doc(db, 'goalLogs', logId), { notes });
}

export async function getOverallStreak(userId) {
    // Overall streak: consecutive days where ALL active goals were completed
    const goals = await getUserGoals(userId);
    if (goals.length === 0) return 0;

    const allLogs = await getAllGoalLogsForUser(userId);
    const today = new Date();
    let streak = 0;

    for (let i = 0; i < 365; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = format(checkDate, 'yyyy-MM-dd');

        // Check if ALL goals were completed on this date
        const allCompleted = goals.every(goal => {
            const logs = allLogs[goal.id] || [];
            return logs.some(l => l.date === dateStr && l.completed);
        });

        if (allCompleted) {
            streak++;
        } else {
            // Skip today if not all done yet (it's still in progress)
            if (i === 0) continue;
            break;
        }
    }

    return streak;
}
