/** 期間選擇 → {from, to}（績效模組共用） */
export function usePeriod(kind: 'month' | 'lastMonth' | 'quarter'): { from: string; to: string } {
    const now = new Date();
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    if (kind === 'lastMonth') {
        const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const to = new Date(now.getFullYear(), now.getMonth(), 0);
        return { from: iso(from), to: iso(to) };
    }
    if (kind === 'quarter') {
        const q = Math.floor(now.getMonth() / 3);
        return { from: iso(new Date(now.getFullYear(), q * 3, 1)), to: iso(now) };
    }
    return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(now) };
}
