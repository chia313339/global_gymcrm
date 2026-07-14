import { describe, expect, it } from 'vitest';
import { formatCurrency } from '../src/index';

describe('@gymcrm/ui formatCurrency', () => {
    it('TWD 無小數、含千分位', () => {
        const s = formatCurrency(12000);
        expect(s).toContain('12,000');
        expect(s).not.toContain('.');
    });

    it('可依語系切換格式', () => {
        expect(formatCurrency(12000, 'ja', 'TWD')).toContain('12,000');
    });
});
