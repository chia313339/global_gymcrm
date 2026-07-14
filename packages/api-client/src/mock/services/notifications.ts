import type { Notification } from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { nowIso } from '../util';

export function createNotificationService(engine: MockEngine) {
    return {
        async list(): Promise<{ items: Notification[]; unread: number }> {
            await engine.begin();
            const actor = engine.actor();
            const items = engine
                .all('notifications')
                .filter((n) => n.userType === actor.type && n.userId === actor.id)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .slice(0, 30);
            return { items, unread: items.filter((n) => !n.readAt).length };
        },

        async markRead(id: string): Promise<void> {
            await engine.begin();
            const cur = engine.byId('notifications', id);
            if (!cur.readAt) engine.save('notifications', { ...cur, readAt: nowIso(), updatedAt: nowIso() });
        },

        async markAllRead(): Promise<void> {
            await engine.begin();
            const actor = engine.actor();
            const now = nowIso();
            for (const n of engine.all('notifications').filter((n) => n.userType === actor.type && n.userId === actor.id && !n.readAt)) {
                engine.save('notifications', { ...n, readAt: now, updatedAt: now });
            }
        },
    };
}
