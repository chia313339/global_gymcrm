import { buildSeed, SEED_VERSION } from '@gymcrm/mock-data';
import { createApiClient, type Actor, type ApiProvider } from '../../src/index';

/**
 * 契約測試 helper（G4）：對「任一 provider」跑同一組行為測試。
 * demo 期：MockProvider（ephemeral）；M7 起同套測試加跑 HttpProvider（T-7.6）。
 */
export interface TestClient {
    api: ApiProvider;
    as: (actor: Actor | null) => void;
    loginStaff: (email: string) => Promise<void>;
    loginStudent: (email: string) => Promise<void>;
    viewAs: (viewAsStudentId: string) => void;
}

export function createTestClient(): TestClient {
    let actor: Actor | null = null;
    const api = createApiClient({
        mode: 'mock',
        ephemeral: true,
        seedVersion: SEED_VERSION,
        buildSeed: () => buildSeed(new Date()),
        getActor: () => actor,
    });
    return {
        api,
        as: (a) => {
            actor = a;
        },
        loginStaff: async (email) => {
            const s = await api.auth.login(email, 'demo1234');
            actor = { type: 'staff', id: s.staffId };
        },
        loginStudent: async (email) => {
            const s = await api.auth.otpVerify(email, '123456');
            actor = { type: 'student', id: s.studentId };
        },
        viewAs: (viewAsStudentId) => {
            if (!actor) throw new Error('login first');
            actor = { ...actor, viewAsStudentId };
        },
    };
}

export const EMAILS = {
    owner: 'owner@powerfit.demo',
    manager: 'manager.xinyi@powerfit.demo',
    coach: 'coach.alex@powerfit.demo',
    desk: 'desk.amy@powerfit.demo',
    mia: 'mia@student.demo',
    mom: 'mom@family.demo',
};
