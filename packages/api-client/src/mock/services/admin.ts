import {
    ApiError,
    type CustomFieldDef,
    type CustomFieldEntity,
    type OptionSet,
} from '@gymcrm/schemas';
import type { MockEngine } from '../engine';
import { nowIso, uid } from '../util';

export interface CsvRowError {
    row: number; // 1-based（不含表頭）
    field: string;
    code: string; // REQUIRED / INVALID_EMAIL / EMAIL_TAKEN / DUP_IN_FILE / INVALID_OPTION / INVALID_DATE / UNKNOWN_BRANCH
}
export interface CsvImportReport {
    total: number;
    validCount: number;
    errors: CsvRowError[];
    imported: number;
}

const CSV_LIMIT_ROWS = 500;

export function createAdminService(engine: MockEngine) {
    // ---------- 自訂欄位 ----------
    const fields = {
        async list(entity?: CustomFieldEntity): Promise<CustomFieldDef[]> {
            await engine.begin();
            engine.assertCan('admin.access');
            let rows = engine.all('customFieldDefs');
            if (entity) rows = rows.filter((f) => f.entity === entity);
            return [...rows].sort((a, b) => a.order - b.order);
        },

        /** 表單渲染用（不需 admin 權限）：active 自訂欄位 */
        async forEntity(entity: CustomFieldEntity): Promise<CustomFieldDef[]> {
            await engine.begin();
            engine.actor();
            return engine
                .all('customFieldDefs')
                .filter((f) => f.entity === entity && f.active && !f.system)
                .sort((a, b) => a.order - b.order);
        },

        async save(input: Partial<CustomFieldDef> & { entity: CustomFieldEntity; label: string }): Promise<CustomFieldDef> {
            await engine.begin();
            engine.assertCan('admin.access');
            const now = nowIso();
            if (input.id) {
                const cur = engine.byId('customFieldDefs', input.id);
                if (cur.system) {
                    // 系統欄位：僅可改 label 與順序（docs/07-crm/11 🔒）
                    return engine.save('customFieldDefs', { ...cur, label: input.label, order: input.order ?? cur.order, updatedAt: now });
                }
                if ((input.type && input.type !== cur.type) || (input.key && input.key !== cur.key)) {
                    throw new ApiError('SYSTEM_PROTECTED', 'key/type locked after creation');
                }
                return engine.save('customFieldDefs', {
                    ...cur,
                    label: input.label,
                    required: input.required ?? cur.required,
                    order: input.order ?? cur.order,
                    active: input.active ?? cur.active,
                    optionSetId: input.optionSetId ?? cur.optionSetId,
                    updatedAt: now,
                });
            }
            const key = (input.key ?? input.label)
                .trim()
                .toLowerCase()
                .replace(/\s+/g, '_')
                .replace(/[^a-z0-9_一-鿿]/g, '');
            if (!key) throw new ApiError('VALIDATION_FAILED', 'key', { key: ['REQUIRED'] });
            if (engine.all('customFieldDefs').some((f) => f.entity === input.entity && f.key === key)) {
                throw new ApiError('VALIDATION_FAILED', 'key taken', { key: ['KEY_TAKEN'] });
            }
            if ((input.type === 'select' || input.type === 'multiselect') && !input.optionSetId) {
                throw new ApiError('VALIDATION_FAILED', 'optionSet required', { optionSetId: ['REQUIRED'] });
            }
            const row: CustomFieldDef = {
                id: uid(),
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                createdBy: engine.currentStaff().id,
                entity: input.entity,
                key,
                label: input.label,
                type: input.type ?? 'text',
                optionSetId: input.optionSetId,
                required: input.required ?? false,
                order: input.order ?? 99,
                active: true,
                system: false,
            };
            return engine.save('customFieldDefs', row);
        },

        /** 有資料值的欄位只能停用不能刪（docs/07-crm/11） */
        async delete(id: string): Promise<{ deactivatedInstead: boolean }> {
            await engine.begin();
            engine.assertCan('admin.access');
            const cur = engine.byId('customFieldDefs', id);
            if (cur.system) throw new ApiError('SYSTEM_PROTECTED', cur.key);
            const collection = cur.entity === 'student' ? 'students' : cur.entity === 'staff' ? 'staff' : cur.entity === 'contract' ? 'contracts' : 'bookings';
            const hasData = engine.all(collection).some((r) => {
                const custom = (r as { custom?: Record<string, unknown> }).custom;
                return custom && custom[cur.key] !== undefined && custom[cur.key] !== null && custom[cur.key] !== '';
            });
            if (hasData) {
                engine.save('customFieldDefs', { ...cur, active: false, updatedAt: nowIso() });
                return { deactivatedInstead: true };
            }
            engine.remove('customFieldDefs', id);
            return { deactivatedInstead: false };
        },

        async reorder(entity: CustomFieldEntity, orderedIds: string[]): Promise<void> {
            await engine.begin();
            engine.assertCan('admin.access');
            orderedIds.forEach((id, i) => {
                const cur = engine.byId('customFieldDefs', id);
                if (cur.entity === entity) engine.save('customFieldDefs', { ...cur, order: i, updatedAt: nowIso() });
            });
        },
    };

    // ---------- 選項集 ----------
    const optionSets = {
        async list(): Promise<OptionSet[]> {
            await engine.begin();
            engine.actor();
            return engine.all('optionSets');
        },

        async byKey(key: string): Promise<OptionSet | null> {
            await engine.begin();
            engine.actor();
            return engine.all('optionSets').find((o) => o.key === key) ?? null;
        },

        async save(input: Partial<OptionSet> & { name: string }): Promise<OptionSet> {
            await engine.begin();
            engine.assertCan('admin.access');
            const now = nowIso();
            if (input.id) {
                const cur = engine.byId('optionSets', input.id);
                return engine.save('optionSets', { ...cur, name: input.name, values: input.values ?? cur.values, updatedAt: now });
            }
            const key = (input.key ?? input.name).trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
            if (engine.all('optionSets').some((o) => o.key === key)) throw new ApiError('VALIDATION_FAILED', 'key taken', { key: ['KEY_TAKEN'] });
            return engine.save('optionSets', {
                id: uid(),
                orgId: engine.org().id,
                createdAt: now,
                updatedAt: now,
                key,
                name: input.name,
                system: false,
                values: input.values ?? [],
            });
        },

        async delete(id: string): Promise<void> {
            await engine.begin();
            engine.assertCan('admin.access');
            const cur = engine.byId('optionSets', id);
            if (cur.system) throw new ApiError('SYSTEM_PROTECTED', cur.key);
            if (engine.all('customFieldDefs').some((f) => f.optionSetId === id)) {
                throw new ApiError('VALIDATION_FAILED', 'in use', { optionSet: ['IN_USE'] });
            }
            engine.remove('optionSets', id);
        },
    };

    // ---------- CSV 匯入（docs/07-crm/11 匯入中心） ----------
    async function importCsv(
        entity: 'student' | 'staff',
        rows: Record<string, string>[],
        opts: { commit: boolean },
    ): Promise<CsvImportReport> {
        await engine.begin();
        engine.assertCan('admin.access');
        if (rows.length > CSV_LIMIT_ROWS) throw new ApiError('CSV_INVALID', `max ${CSV_LIMIT_ROWS} rows`);
        const errors: CsvRowError[] = [];
        const branches = engine.all('branches');
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const dateRe = /^\d{4}-\d{2}-\d{2}$/;
        const customDefs = engine.all('customFieldDefs').filter((f) => f.entity === entity && f.active && !f.system);
        const seenEmails = new Set<string>();
        const existingEmails = new Set(
            (entity === 'student' ? engine.all('students').map((s) => s.email) : engine.all('staff').map((s) => s.email)).map((e) => e.toLowerCase()),
        );

        const validRows: { row: Record<string, string>; custom: Record<string, unknown>; branchId?: string }[] = [];
        rows.forEach((row, idx) => {
            const rowNo = idx + 1;
            const before = errors.length;
            const name = row.name?.trim();
            const email = row.email?.trim().toLowerCase();
            if (!name) errors.push({ row: rowNo, field: 'name', code: 'REQUIRED' });
            if (!email) errors.push({ row: rowNo, field: 'email', code: 'REQUIRED' });
            else if (!emailRe.test(email)) errors.push({ row: rowNo, field: 'email', code: 'INVALID_EMAIL' });
            else if (seenEmails.has(email)) errors.push({ row: rowNo, field: 'email', code: 'DUP_IN_FILE' });
            else if (existingEmails.has(email)) errors.push({ row: rowNo, field: 'email', code: 'EMAIL_TAKEN' });
            if (email) seenEmails.add(email);

            let branchId: string | undefined;
            if (entity === 'student') {
                const branchRaw = row.branch?.trim();
                if (!branchRaw) errors.push({ row: rowNo, field: 'branch', code: 'REQUIRED' });
                else {
                    const b = branches.find((x) => x.name === branchRaw || x.code === branchRaw || x.id === branchRaw);
                    if (!b) errors.push({ row: rowNo, field: 'branch', code: 'UNKNOWN_BRANCH' });
                    else branchId = b.id;
                }
            }
            if (row.birthday?.trim() && !dateRe.test(row.birthday.trim())) errors.push({ row: rowNo, field: 'birthday', code: 'INVALID_DATE' });

            const custom: Record<string, unknown> = {};
            for (const def of customDefs) {
                const raw = row[def.key]?.trim() ?? '';
                if (def.required && !raw) {
                    errors.push({ row: rowNo, field: def.key, code: 'REQUIRED' });
                    continue;
                }
                if (!raw) continue;
                if (def.type === 'select' || def.type === 'multiselect') {
                    const set = engine.all('optionSets').find((o) => o.id === def.optionSetId);
                    const labels = raw.split(/[;,]/).map((s) => s.trim());
                    const values: string[] = [];
                    for (const label of labels) {
                        const v = set?.values.find((x) => x.label === label || x.value === label);
                        if (!v) {
                            errors.push({ row: rowNo, field: def.key, code: 'INVALID_OPTION' });
                        } else values.push(v.value);
                    }
                    custom[def.key] = def.type === 'select' ? values[0] : values;
                } else if (def.type === 'number') {
                    const n = Number(raw);
                    if (Number.isNaN(n)) errors.push({ row: rowNo, field: def.key, code: 'INVALID_NUMBER' });
                    else custom[def.key] = n;
                } else if (def.type === 'date') {
                    if (!dateRe.test(raw)) errors.push({ row: rowNo, field: def.key, code: 'INVALID_DATE' });
                    else custom[def.key] = raw;
                } else if (def.type === 'boolean') {
                    custom[def.key] = ['1', 'true', 'y', 'yes', '是'].includes(raw.toLowerCase());
                } else {
                    custom[def.key] = raw;
                }
            }
            if (errors.length === before) validRows.push({ row, custom, branchId });
        });

        let imported = 0;
        if (opts.commit && validRows.length) {
            const now = nowIso();
            for (const { row, custom, branchId } of validRows) {
                if (entity === 'student') {
                    engine.save('students', {
                        id: uid(),
                        orgId: engine.org().id,
                        createdAt: now,
                        updatedAt: now,
                        createdBy: engine.currentStaff().id,
                        name: (row.name ?? '').trim(),
                        email: (row.email ?? '').trim().toLowerCase(),
                        phone: row.phone?.trim(),
                        birthday: row.birthday?.trim() || undefined,
                        primaryBranchId: branchId!,
                        status: 'trial',
                        tags: [],
                        coachIds: [],
                        healthProfile: { goals: [], injuries: [], conditions: [], emergencyContact: { name: '', phone: '', relation: '' }, trainingNotes: '' },
                        hubStatus: 'not_invited',
                        note: '',
                        archived: false,
                        custom,
                    });
                } else {
                    const staffId = uid();
                    engine.save('staff', {
                        id: staffId,
                        orgId: engine.org().id,
                        createdAt: now,
                        updatedAt: now,
                        createdBy: engine.currentStaff().id,
                        name: (row.name ?? '').trim(),
                        email: (row.email ?? '').trim().toLowerCase(),
                        phone: row.phone?.trim(),
                        status: 'invited',
                        calendarColor: '#4361ee',
                        custom,
                    });
                    engine.save('roleAssignments', {
                        id: uid(),
                        orgId: engine.org().id,
                        createdAt: now,
                        updatedAt: now,
                        staffId,
                        roleKey: 'coach',
                        scope: 'branch',
                        branchId: engine.all('branches')[0]?.id,
                    });
                }
                imported++;
            }
        }
        return { total: rows.length, validCount: validRows.length, errors, imported };
    }

    /** 匯入範本欄位（動態含自訂欄位，docs/07-crm/11） */
    async function csvTemplate(entity: 'student' | 'staff'): Promise<{ headers: { key: string; label: string; required: boolean; hint?: string }[] }> {
        await engine.begin();
        engine.assertCan('admin.access');
        const base =
            entity === 'student'
                ? [
                      { key: 'name', label: '姓名', required: true },
                      { key: 'email', label: 'Email', required: true },
                      { key: 'phone', label: '電話', required: false },
                      { key: 'branch', label: '分店（名稱或代碼）', required: true },
                      { key: 'birthday', label: '生日（YYYY-MM-DD）', required: false },
                  ]
                : [
                      { key: 'name', label: '姓名', required: true },
                      { key: 'email', label: 'Email', required: true },
                      { key: 'phone', label: '電話', required: false },
                  ];
        const custom = engine
            .all('customFieldDefs')
            .filter((f) => f.entity === entity && f.active && !f.system)
            .map((f) => ({ key: f.key, label: f.label, required: f.required, hint: f.type }));
        return { headers: [...base, ...custom] };
    }

    return { fields, optionSets, importCsv, csvTemplate };
}
