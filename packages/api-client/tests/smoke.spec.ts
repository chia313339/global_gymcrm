import { describe, expect, it } from 'vitest';
import { API_MODES, NotImplementedError } from '../src/index';

describe('@gymcrm/api-client', () => {
    it('支援 mock 與 http 兩種模式（ADR-002）', () => {
        expect(API_MODES).toEqual(['mock', 'http']);
    });

    it('NotImplementedError 帶出提示', () => {
        const err = new NotImplementedError('students.list');
        expect(err.name).toBe('NotImplementedError');
        expect(err.message).toContain('students.list');
    });
});
