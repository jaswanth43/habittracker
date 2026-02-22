const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

// ============================================================
// STREAK EVALUATION - Runs daily at midnight IST (18:30 UTC)
// ============================================================
exports.evaluateStreaks = onSchedule({
    schedule: "30 18 * * *", // 18:30 UTC = 00:00 IST
    timeZone: "Asia/Kolkata",
    region: "asia-south1",
}, async (event) => {
    console.log("Running streak evaluation at midnight IST...");

    const today = getISTDateString();
    const yesterday = getISTDateString(-1);

    try {
        const goalsSnap = await db.collection("goals").get();

        for (const goalDoc of goalsSnap.docs) {
            const goal = goalDoc.data();
            const goalId = goalDoc.id;

            // Check if completed yesterday
            const logSnap = await db.collection("goalLogs")
                .where("goalId", "==", goalId)
                .where("date", "==", yesterday)
                .get();

            if (logSnap.empty) {
                // No log for yesterday - check freeze
                if (goal.freezeCount > 0) {
                    // Auto-apply freeze
                    await db.collection("goalLogs").add({
                        goalId,
                        date: yesterday,
                        completed: false,
                        freezeUsed: true,
                        timestamp: FieldValue.serverTimestamp(),
                    });
                    await goalDoc.ref.update({
                        freezeCount: goal.freezeCount - 1,
                    });
                    console.log(`Freeze auto-applied for goal ${goalId}`);
                } else {
                    // Reset streak
                    await goalDoc.ref.update({
                        currentStreak: 0,
                    });
                    console.log(`Streak reset for goal ${goalId}`);
                }
            } else {
                const log = logSnap.docs[0].data();
                if (!log.completed && !log.freezeUsed) {
                    // Missed without freeze
                    await goalDoc.ref.update({
                        currentStreak: 0,
                    });
                }
            }
        }

        console.log("Streak evaluation completed.");
    } catch (error) {
        console.error("Streak evaluation error:", error);
    }
});

// ============================================================
// BADGE EVALUATION - Triggered on goal updates
// ============================================================
exports.evaluateBadges = onDocumentWritten("goals/{goalId}", async (event) => {
    const goalData = event.data?.after?.data();
    if (!goalData) return;

    const userId = goalData.userId;
    const currentStreak = goalData.currentStreak || 0;
    const highestStreak = goalData.highestStreak || 0;
    const maxStreak = Math.max(currentStreak, highestStreak);

    const badgesToCheck = [
        { id: "first_goal", check: () => maxStreak >= 1 },
        { id: "streak_7", check: () => maxStreak >= 7 },
        { id: "streak_14", check: () => maxStreak >= 14 },
        { id: "streak_30", check: () => maxStreak >= 30 },
        { id: "streak_50", check: () => maxStreak >= 50 },
        { id: "streak_100", check: () => maxStreak >= 100 },
        { id: "streak_365", check: () => maxStreak >= 365 },
    ];

    for (const badge of badgesToCheck) {
        if (badge.check()) {
            // Check if already awarded
            const existing = await db.collection("userBadges")
                .where("userId", "==", userId)
                .where("badgeId", "==", badge.id)
                .get();

            if (existing.empty) {
                await db.collection("userBadges").add({
                    userId,
                    badgeId: badge.id,
                    awardedAt: FieldValue.serverTimestamp(),
                });
                console.log(`Badge ${badge.id} awarded to user ${userId}`);
            }
        }
    }
});

// ============================================================
// WHATSAPP REMINDERS (Twilio) - 7 AM and 7 PM IST
// ============================================================
exports.sendMorningReminder = onSchedule({
    schedule: "30 1 * * *", // 01:30 UTC = 07:00 IST
    timeZone: "Asia/Kolkata",
    region: "asia-south1",
}, async (event) => {
    await sendReminders("morning");
});

exports.sendEveningReminder = onSchedule({
    schedule: "30 13 * * *", // 13:30 UTC = 19:00 IST
    timeZone: "Asia/Kolkata",
    region: "asia-south1",
}, async (event) => {
    await sendReminders("evening");
});

async function sendReminders(period) {
    console.log(`Sending ${period} reminders...`);

    const today = getISTDateString();

    try {
        // Get all goals with reminders enabled
        const goalsSnap = await db.collection("goals")
            .where("reminderEnabled", "==", true)
            .get();

        for (const goalDoc of goalsSnap.docs) {
            const goal = goalDoc.data();
            const goalId = goalDoc.id;

            // Check if already completed today
            const logSnap = await db.collection("goalLogs")
                .where("goalId", "==", goalId)
                .where("date", "==", today)
                .where("completed", "==", true)
                .get();

            if (!logSnap.empty) continue; // Already completed

            // Check reminder count for today
            const reminderSnap = await db.collection("reminderLogs")
                .where("goalId", "==", goalId)
                .where("date", "==", today)
                .get();

            if (reminderSnap.size >= 3) continue; // Max 3 reminders

            // Get user's WhatsApp number
            const userDoc = await db.collection("users").doc(goal.userId).get();
            if (!userDoc.exists) continue;

            const userData = userDoc.data();
            const whatsappNumber = userData.whatsappNumber;

            if (!whatsappNumber) continue;

            // Send WhatsApp message via Twilio
            try {
                await sendWhatsAppMessage(
                    whatsappNumber,
                    `🔥 StreakForge Reminder: Don't forget to complete "${goal.title}" today! Your current streak is ${goal.currentStreak} days. Keep it going! 💪`
                );

                // Log reminder
                await db.collection("reminderLogs").add({
                    goalId,
                    userId: goal.userId,
                    date: today,
                    period,
                    sentAt: FieldValue.serverTimestamp(),
                });

                console.log(`Reminder sent for goal ${goalId} to ${whatsappNumber}`);
            } catch (err) {
                console.error(`Failed to send reminder for goal ${goalId}:`, err);
            }
        }
    } catch (error) {
        console.error("Reminder error:", error);
    }
}

async function sendWhatsAppMessage(to, body) {
    // Twilio credentials from environment variables
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886";

    if (!accountSid || !authToken) {
        console.warn("Twilio credentials not configured. Skipping WhatsApp message.");
        return;
    }

    const twilio = require("twilio")(accountSid, authToken);

    await twilio.messages.create({
        from: fromNumber,
        to: `whatsapp:${to}`,
        body,
    });
}

// ============================================================
// UTILITY FUNCTIONS
// ============================================================
function getISTDateString(offsetDays = 0) {
    const now = new Date();
    const ist = new Date(now.getTime() + (5.5 * 60 * 60 * 1000)); // UTC + 5:30
    ist.setDate(ist.getDate() + offsetDays);
    return ist.toISOString().split("T")[0];
}
