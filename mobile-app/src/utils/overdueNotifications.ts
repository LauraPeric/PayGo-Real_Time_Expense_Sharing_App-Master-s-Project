import * as Notifications from "expo-notifications";

export interface OverdueNotificationItem {
  id: string;
  tripId: string;
  tripName: string;
  currency: string;
  creditor: string;
  debtor: string;
  amount: number;
  daysOverdue: number;
  message: string;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function getOverduePaymentItems(
  trips: any[],
  currentUserHandle: string,
  nowMs: number = Date.now(),
): OverdueNotificationItem[] {
  const result: OverdueNotificationItem[] = [];
  const me = (currentUserHandle || "").trim().toLowerCase();

  (trips || []).forEach((trip) => {
    const expenses = Array.isArray(trip?.expenses) ? trip.expenses : [];

    expenses.forEach((exp: any, expIdx: number) => {
      if (exp?.settled === true) return;

      const createdMs =
        typeof exp?.createdAt === "number"
          ? exp.createdAt
          : exp?.date
            ? new Date(exp.date).getTime()
            : NaN;

      if (!Number.isFinite(createdMs)) return;

      const daysOverdue = Math.floor((nowMs - createdMs) / MS_PER_DAY);
      if (daysOverdue < 1) return;

      const payer = String(exp?.paidBy || trip?.members?.[0] || "").trim();
      const totalAmount = Number(exp?.amount) || 0;
      if (!payer || totalAmount <= 0) return;

      const participants: string[] =
        Array.isArray(exp?.participants) && exp.participants.length > 0
          ? exp.participants.filter(Boolean)
          : Array.isArray(trip?.members)
            ? trip.members.filter(Boolean)
            : [];

      const debtors = participants.filter(
        (p) => p.trim().toLowerCase() !== payer.toLowerCase(),
      );
      if (debtors.length === 0) return;

      const sharePerPerson = totalAmount / (debtors.length + 1);
      const dayLabel =
        daysOverdue === 1 ? "prošao je 1 dan" : `prošlo je ${daysOverdue} dana`;

      debtors.forEach((debtor) => {
        const cleanDebtor = debtor.trim();
        const isCurrentUserDebtor = me && cleanDebtor.toLowerCase() === me;
        const isCurrentUserCreditor = me && payer.toLowerCase() === me;

        if (!isCurrentUserDebtor && !isCurrentUserCreditor) return;

        const formattedAmount = sharePerPerson.toFixed(2).replace(".", ",");
        const text = isCurrentUserDebtor
          ? `Duguješ ${formattedAmount} ${trip.currency || "EUR"} u grupi ${trip.name} — ${dayLabel}.`
          : `${cleanDebtor} duguje ${formattedAmount} ${trip.currency || "EUR"} — ${dayLabel}.`;

        result.push({
          id: `${trip.id}_${exp.id || expIdx}_${cleanDebtor}_d${daysOverdue}`,
          tripId: String(trip.id),
          tripName: String(trip.name || "Grupa"),
          currency: String(trip.currency || "EUR"),
          creditor: payer,
          debtor: cleanDebtor,
          amount: Number(sharePerPerson.toFixed(2)),
          daysOverdue,
          message: text,
        });
      });
    });
  });

  return result.sort((a, b) => b.daysOverdue - a.daysOverdue);
}

export async function triggerOverdueMobileNotifications(
  items: OverdueNotificationItem[],
  sentKeys: Set<string>,
): Promise<string[]> {
  const newlySent: string[] = [];

  for (const item of items) {
    if (sentKeys.has(item.id)) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Kašnjenje s plaćanjem",
        body: item.message,
        data: { tripId: item.tripId },
      },
      trigger: null,
    });

    sentKeys.add(item.id);
    newlySent.push(item.id);
  }

  return newlySent;
}
