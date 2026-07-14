import { ApiError, type Org, type OrgSettings, type Subscription } from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { nowIso } from '../util';

export function createOrgService(engine: MockEngine) {
    return {
        async getCurrent(): Promise<Org> {
            await engine.begin();
            engine.actor();
            return engine.org();
        },

        async update(patch: Partial<Pick<Org, 'name' | 'timezone' | 'currency' | 'defaultLocale' | 'logoAssetId'>>): Promise<Org> {
            await engine.begin();
            engine.assertCan('admin.access');
            const org = { ...engine.org(), ...patch, updatedAt: nowIso() };
            return engine.save('orgs', org);
        },

        async updateSettings(patch: Partial<OrgSettings>): Promise<Org> {
            await engine.begin();
            engine.assertCan('admin.access');
            const org = engine.org();
            const next = { ...org, settings: { ...org.settings, ...patch }, updatedAt: nowIso() };
            return engine.save('orgs', next);
        },

        async subscription(): Promise<Subscription & { usage: { branches: number; staff: number; students: number } }> {
            await engine.begin();
            engine.actor();
            const sub = engine.all('subscriptions')[0];
            if (!sub) throw new ApiError('NOT_FOUND', 'subscription');
            return {
                ...sub,
                usage: {
                    branches: engine.all('branches').filter((b) => b.active).length,
                    staff: engine.all('staff').filter((s) => s.status !== 'left').length,
                    students: engine.all('students').filter((s) => !s.archived).length,
                },
            };
        },
    };
}
