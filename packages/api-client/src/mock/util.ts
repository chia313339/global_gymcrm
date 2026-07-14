import type { ListQuery, Paged } from '@gymcrm/schemas';

export function uid(): string {
    return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Math.random().toString(36).slice(2)}`;
}

export function nowIso(): string {
    return new Date().toISOString();
}

export function todayStr(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function valueAt(row: object, path: string): unknown {
    const r = row as Record<string, unknown>;
    if (path.includes('.')) {
        // 支援巢狀路徑（custom.xxx / booking.startAt）
        return path.split('.').reduce<unknown>((acc, key) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[key] : undefined), r);
    }
    return r[path];
}

/** 通用列表查詢：search（多欄位）→ filters（等值/包含）→ sort → 分頁（docs/03 §2） */
export function applyListQuery<T extends object>(rows: T[], query: ListQuery = {}, searchFields: string[] = []): Paged<T> {
    let out = rows;

    const search = query.search?.trim().toLowerCase();
    if (search && searchFields.length) {
        out = out.filter((row) => searchFields.some((f) => String(valueAt(row, f) ?? '').toLowerCase().includes(search)));
    }

    if (query.branchId) {
        out = out.filter((row) => {
            const r = row as Record<string, unknown>;
            const v = r['branchId'] ?? r['primaryBranchId'];
            return v === query.branchId;
        });
    }

    if (query.filters) {
        for (const [key, raw] of Object.entries(query.filters)) {
            const wanted = Array.isArray(raw) ? raw : [raw];
            if (!wanted.length) continue;
            out = out.filter((row) => {
                const v = valueAt(row, key);
                if (Array.isArray(v)) return wanted.some((w) => (v as unknown[]).includes(w));
                return wanted.includes(String(v ?? ''));
            });
        }
    }

    if (query.sort) {
        const [field, dir = 'asc'] = query.sort.split(':');
        const sign = dir === 'desc' ? -1 : 1;
        out = [...out].sort((a, b) => {
            const av = valueAt(a, field);
            const bv = valueAt(b, field);
            if (av == null && bv == null) return 0;
            if (av == null) return 1;
            if (bv == null) return -1;
            if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sign;
            return String(av).localeCompare(String(bv)) * sign;
        });
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const total = out.length;
    const data = out.slice((page - 1) * pageSize, page * pageSize);
    return { data, meta: { page, pageSize, total } };
}

/** in-range 重疊檢查（頭尾相接不算撞，T-4.3） */
export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
    return aStart < bEnd && bStart < aEnd;
}

export function addDays(dateStr: string, days: number): string {
    const d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addMonths(dateStr: string, months: number): string {
    const d = new Date(dateStr + 'T00:00:00');
    const day = d.getDate();
    d.setMonth(d.getMonth() + months);
    // 月底溢位（1/31 +1月 → 2/28）
    if (d.getDate() !== day) d.setDate(0);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
