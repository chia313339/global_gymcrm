import { describe, expect, it } from 'vitest';
import { DEMO_ORG_NAME, SEED_VERSION } from '../src/index';

describe('@gymcrm/mock-data', () => {
    it('seed 版本為非負整數（bump 觸發重灌）', () => {
        expect(Number.isInteger(SEED_VERSION)).toBe(true);
        expect(SEED_VERSION).toBeGreaterThanOrEqual(0);
    });

    it('示範租戶名稱固定（demo 劇本錨點）', () => {
        expect(DEMO_ORG_NAME).toBe('PowerFit Studio');
    });
});
