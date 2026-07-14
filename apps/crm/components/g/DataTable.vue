<template>
    <div>
        <div v-if="loading" class="space-y-2">
            <div v-for="i in 6" :key="i" class="h-11 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
        </div>
        <div v-else-if="error" class="panel flex flex-col items-center gap-3 py-10 text-center">
            <p class="text-danger">{{ error }}</p>
            <button type="button" class="btn btn-outline-primary btn-sm" @click="$emit('retry')">{{ $t('common.retry') }}</button>
        </div>
        <template v-else-if="rows.length">
            <!-- 桌面：表格 -->
            <div class="hidden overflow-x-auto rounded-lg border border-[#e0e6ed] dark:border-[#191e3a] md:block">
                <table class="w-full table-auto">
                    <thead>
                        <tr class="bg-gray-50 text-left text-xs uppercase text-white-dark dark:bg-[#1a2941]">
                            <th
                                v-for="col in columns"
                                :key="col.key"
                                class="whitespace-nowrap px-4 py-3 font-semibold"
                                :class="[col.align === 'right' ? 'text-right' : '', col.sortable ? 'cursor-pointer select-none' : '']"
                                @click="col.sortable && toggleSort(col.key)"
                            >
                                {{ col.label }}
                                <span v-if="col.sortable && sortKey === col.key">{{ sortDir === 'asc' ? '▲' : '▼' }}</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in rows"
                            :key="row.id"
                            class="border-t border-[#e0e6ed] text-sm hover:bg-gray-50 dark:border-[#191e3a] dark:hover:bg-[#1a2941]"
                            :class="rowClickable ? 'cursor-pointer' : ''"
                            @click="rowClickable && $emit('row-click', row)"
                        >
                            <td v-for="col in columns" :key="col.key" class="px-4 py-3" :class="col.align === 'right' ? 'text-right' : ''">
                                <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">{{ row[col.key] }}</slot>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <!-- 手機：卡片 -->
            <div class="space-y-2 md:hidden">
                <div
                    v-for="row in rows"
                    :key="row.id"
                    class="panel !p-4"
                    :class="rowClickable ? 'cursor-pointer active:bg-gray-50' : ''"
                    @click="rowClickable && $emit('row-click', row)"
                >
                    <slot name="card" :row="row">
                        <div v-for="col in columns" :key="col.key" class="flex justify-between gap-2 py-0.5 text-sm">
                            <span class="text-white-dark">{{ col.label }}</span>
                            <span class="text-right"><slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">{{ row[col.key] }}</slot></span>
                        </div>
                    </slot>
                </div>
            </div>
            <!-- 分頁 -->
            <div v-if="total > pageSize" class="mt-4 flex items-center justify-between text-sm">
                <span class="text-white-dark">{{ $t('common.month') }} {{ (page - 1) * pageSize + 1 }}–{{ Math.min(page * pageSize, total) }} / {{ total }}</span>
                <div class="flex gap-1">
                    <button type="button" class="btn btn-sm btn-outline-primary" :disabled="page <= 1" @click="$emit('update:page', page - 1)">‹</button>
                    <button type="button" class="btn btn-sm btn-outline-primary" :disabled="page * pageSize >= total" @click="$emit('update:page', page + 1)">›</button>
                </div>
            </div>
        </template>
        <slot v-else name="empty">
            <g-empty-state :title="$t('common.noData')" />
        </slot>
    </div>
</template>

<script setup lang="ts">
    interface Column {
        key: string;
        label: string;
        align?: 'left' | 'right';
        sortable?: boolean;
    }
    const props = withDefaults(
        defineProps<{
            columns: Column[];
            rows: Record<string, unknown>[];
            loading?: boolean;
            error?: string;
            rowClickable?: boolean;
            total?: number;
            page?: number;
            pageSize?: number;
        }>(),
        { total: 0, page: 1, pageSize: 20 },
    );
    const emit = defineEmits<{ 'row-click': [Record<string, unknown>]; retry: []; 'update:page': [number]; sort: [string, 'asc' | 'desc'] }>();

    const sortKey = ref('');
    const sortDir = ref<'asc' | 'desc'>('asc');
    const toggleSort = (key: string) => {
        if (sortKey.value === key) sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc';
        else {
            sortKey.value = key;
            sortDir.value = 'asc';
        }
        emit('sort', sortKey.value, sortDir.value);
    };
</script>
