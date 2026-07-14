<template>
    <g-drawer v-model="open" :title="$t('finance.collect')">
        <div v-if="installment" class="space-y-3">
            <div class="rounded-lg bg-gray-50 p-3 text-sm dark:bg-[#1a2941]">
                <div class="flex justify-between"><span class="text-white-dark">{{ $t('finance.amount') }}</span><span class="font-semibold">{{ money(installment.amount) }}</span></div>
            </div>
            <div>
                <label class="mb-1 block text-sm font-semibold">{{ $t('finance.amount') }}</label>
                <input v-model.number="amount" type="number" :max="installment.amount" min="1" class="form-input" />
                <p v-if="amount < installment.amount" class="mt-1 text-xs text-warning">{{ $t('finance.partialCollect') }}</p>
            </div>
            <div>
                <label class="mb-1 block text-sm font-semibold">{{ $t('finance.paymentMethod') }}</label>
                <select v-model="method" class="form-select">
                    <option v-for="m in methods" :key="m.value" :value="m.value">{{ m.label }}</option>
                </select>
            </div>
            <p v-if="error" class="text-sm text-danger">{{ error }}</p>
        </div>
        <template #footer>
            <div class="flex justify-end gap-2">
                <button type="button" class="btn btn-outline-primary" @click="open = false">{{ $t('common.cancel') }}</button>
                <button type="button" class="btn btn-success" :disabled="saving" @click="submit">{{ $t('finance.collect') }}</button>
            </div>
        </template>
    </g-drawer>
</template>

<script setup lang="ts">
    import { ApiError, type Installment } from '@gymcrm/schemas';
    import { formatCurrency } from '@gymcrm/i18n';

    const props = defineProps<{ modelValue: boolean; installmentId: string }>();
    const emit = defineEmits<{ 'update:modelValue': [boolean]; done: [] }>();
    const open = computed({ get: () => props.modelValue, set: (v) => emit('update:modelValue', v) });

    const api = useApi();
    const { t, locale } = useI18n();
    const money = (n: number) => formatCurrency(n, locale.value);

    const installment = ref<Installment | null>(null);
    const amount = ref(0);
    const method = ref('cash');
    const methods = ref<{ value: string; label: string }[]>([]);
    const saving = ref(false);
    const error = ref('');

    watch(open, async (v) => {
        if (!v) return;
        error.value = '';
        const set = await api.admin.optionSets.byKey('payment_methods');
        methods.value = set?.values.filter((x) => x.active).map((x) => ({ value: x.value, label: x.label })) ?? [{ value: 'cash', label: 'Cash' }];
        method.value = methods.value[0]?.value ?? 'cash';
        // 找到該分期
        const all = await api.finance.receivables();
        installment.value = (all.items.find((i) => i.id === props.installmentId) as Installment) ?? null;
        amount.value = installment.value?.amount ?? 0;
    });

    async function submit() {
        saving.value = true;
        error.value = '';
        try {
            await api.finance.payInstallment(props.installmentId, { amount: amount.value, paymentMethod: method.value });
            open.value = false;
            emit('done');
        } catch (e) {
            error.value = e instanceof ApiError ? t(`errors.${e.code}`) : t('errors.INTERNAL_ERROR');
        } finally {
            saving.value = false;
        }
    }
</script>
