<template>
    <div>
        <g-page-header :title="$t('admin.import')" :breadcrumb="[{ label: $t('admin.title'), to: '/admin' }, { label: $t('admin.import') }]" />

        <div class="panel space-y-4">
            <div class="flex gap-2">
                <button type="button" class="btn" :class="entity === 'student' ? 'btn-primary' : 'btn-outline-primary'" @click="entity = 'student'">{{ $t('nav.students') }}</button>
                <button type="button" class="btn" :class="entity === 'staff' ? 'btn-primary' : 'btn-outline-primary'" @click="entity = 'staff'">{{ $t('nav.staff') }}</button>
            </div>

            <div class="flex flex-wrap items-center gap-2">
                <button type="button" class="btn btn-outline-primary btn-sm" @click="downloadTemplate">{{ $t('admin.downloadTemplate') }}</button>
                <label class="btn btn-outline-primary btn-sm cursor-pointer">
                    {{ $t('admin.uploadCsv') }}
                    <input type="file" accept=".csv" class="hidden" @change="onFile" />
                </label>
            </div>

            <div v-if="parsed.length" class="space-y-3">
                <div class="flex gap-4 text-sm">
                    <span class="text-success">{{ $t('admin.rowsOk', { n: validCount }) }}</span>
                    <span v-if="errorCount" class="text-danger">{{ $t('admin.rowsFailed', { n: errorCount }) }}</span>
                </div>
                <div class="max-h-80 overflow-auto rounded-lg border border-[#e0e6ed] dark:border-[#191e3a]">
                    <table class="w-full text-xs">
                        <thead><tr class="bg-gray-50 text-left dark:bg-[#1a2941]"><th class="p-2">#</th><th v-for="h in headers" :key="h.key" class="p-2">{{ h.label }}</th><th class="p-2">✓</th></tr></thead>
                        <tbody>
                            <tr v-for="(row, i) in parsed" :key="i" class="border-t border-[#e0e6ed] dark:border-[#191e3a]" :class="rowErrors(i).length ? 'bg-danger/5' : ''">
                                <td class="p-2">{{ i + 1 }}</td>
                                <td v-for="h in headers" :key="h.key" class="p-2" :class="fieldError(i, h.key) ? 'text-danger' : ''">
                                    {{ row[h.key] }}
                                    <span v-if="fieldError(i, h.key)" class="block text-[10px]">{{ fieldError(i, h.key) }}</span>
                                </td>
                                <td class="p-2">{{ rowErrors(i).length ? '✗' : '✓' }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <button type="button" class="btn btn-primary" :disabled="!validCount || importing" @click="doImport">{{ $t('admin.import') }} ({{ validCount }})</button>
            </div>

            <div v-if="result" class="rounded-lg bg-success/10 p-4 text-sm">
                <p class="font-semibold text-success">{{ $t('admin.importResult') }}</p>
                <p>{{ $t('admin.rowsOk', { n: result.imported }) }} · {{ $t('admin.rowsFailed', { n: result.errors.length }) }}</p>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import type { CsvImportReport, CsvRowError } from '@gymcrm/api-client';

    definePageMeta({ permission: 'admin.access' });
    const api = useApi();
    const { t } = useI18n();

    const entity = ref<'student' | 'staff'>('student');
    const headers = ref<{ key: string; label: string; required: boolean }[]>([]);
    const parsed = ref<Record<string, string>[]>([]);
    const errors = ref<CsvRowError[]>([]);
    const result = ref<CsvImportReport | null>(null);
    const importing = ref(false);

    const validCount = computed(() => parsed.value.length - new Set(errors.value.map((e) => e.row)).size);
    const errorCount = computed(() => new Set(errors.value.map((e) => e.row)).size);
    const rowErrors = (i: number) => errors.value.filter((e) => e.row === i + 1);
    const fieldError = (i: number, key: string) => errors.value.find((e) => e.row === i + 1 && e.field === key)?.code;

    watch(entity, loadHeaders);
    async function loadHeaders() {
        headers.value = (await api.admin.csvTemplate(entity.value)).headers;
        parsed.value = [];
        errors.value = [];
        result.value = null;
    }
    function downloadTemplate() {
        const line = headers.value.map((h) => h.label + (h.required ? '*' : '')).join(',');
        const blob = new Blob(['\ufeff' + line + '\n'], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${entity.value}_template.csv`;
        a.click();
        URL.revokeObjectURL(url);
    }
    async function onFile(e: Event) {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const text = await file.text();
        const lines = text.replace(/^\ufeff/, '').trim().split('\n');
        const cols = lines[0].split(',').map((c) => c.replace('*', '').trim());
        // 對應 header label → key
        const labelToKey = new Map(headers.value.map((h) => [h.label, h.key]));
        const keyCols = cols.map((c) => labelToKey.get(c) ?? c);
        parsed.value = lines.slice(1).map((ln) => {
            const vals = ln.split(',');
            return Object.fromEntries(keyCols.map((k, i) => [k, (vals[i] ?? '').trim()]));
        });
        const report = await api.admin.importCsv(entity.value, parsed.value, { commit: false });
        errors.value = report.errors;
        result.value = null;
    }
    async function doImport() {
        importing.value = true;
        try {
            result.value = await api.admin.importCsv(entity.value, parsed.value, { commit: true });
            parsed.value = [];
            errors.value = [];
        } finally {
            importing.value = false;
        }
    }
    onMounted(loadHeaders);
</script>
