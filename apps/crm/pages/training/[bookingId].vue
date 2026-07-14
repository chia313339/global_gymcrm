<template>
    <div v-if="booking">
        <g-page-header :title="$t('booking.writeRecord')" :subtitle="`${studentName} · ${fdate(booking.startAt, true)}`" :breadcrumb="[{ label: $t('training.title'), to: '/training' }, { label: studentName }]" />

        <div class="panel space-y-4">
            <!-- 動作清單 -->
            <div v-for="(item, idx) in items" :key="idx" class="rounded-lg border border-[#e0e6ed] p-3 dark:border-[#191e3a]">
                <div class="mb-2 flex items-center justify-between">
                    <select v-model="item.exerciseId" class="form-select w-auto flex-1 text-sm">
                        <optgroup v-for="grp in exerciseGroups" :key="grp.label" :label="grp.label">
                            <option v-for="ex in grp.items" :key="ex.id" :value="ex.id">{{ ex.name }}</option>
                        </optgroup>
                    </select>
                    <button type="button" class="ltr:ml-2 text-danger" @click="items.splice(idx, 1)"><icon-x /></button>
                </div>

                <template v-if="item.type === 'strength'">
                    <div v-for="(set, si) in item.sets" :key="si" class="mb-1 flex items-center gap-2 text-sm">
                        <span class="w-6 text-white-dark">{{ si + 1 }}</span>
                        <input v-model.number="set.reps" type="number" inputmode="numeric" class="form-input w-20" :placeholder="$t('training.reps')" />
                        <span class="text-white-dark">×</span>
                        <input v-model.number="set.weightKg" type="number" inputmode="decimal" class="form-input w-24" :placeholder="$t('training.weight')" />
                        <span class="text-xs text-white-dark">kg</span>
                        <button type="button" class="ltr:ml-auto text-danger" @click="item.sets.splice(si, 1)">✕</button>
                    </div>
                    <button type="button" class="btn btn-sm btn-outline-primary mt-1" @click="addSet(item)">＋ {{ $t('training.addSet') }}</button>
                    <button type="button" class="btn btn-sm btn-outline-info mt-1 ltr:ml-2" @click="copyLast(item)">{{ $t('training.copyLast') }}</button>
                </template>
                <div v-else class="flex items-center gap-2 text-sm">
                    <input v-model.number="item.cardio!.durationMin" type="number" class="form-input w-24" :placeholder="$t('training.duration')" />
                    <span class="text-xs text-white-dark">min</span>
                </div>
            </div>

            <div class="flex gap-2">
                <button type="button" class="btn btn-outline-primary btn-sm" @click="addItem('strength')">＋ {{ $t('training.addExercise') }}</button>
                <button type="button" class="btn btn-outline-primary btn-sm" @click="addItem('cardio')">＋ Cardio</button>
            </div>

            <div><label class="mb-1 block text-sm font-semibold">{{ $t('training.coachNote') }}</label><textarea v-model="coachNote" rows="2" class="form-textarea" /></div>
            <div><label class="mb-1 block text-sm font-semibold">{{ $t('training.internalNote') }}</label><textarea v-model="internalNote" rows="2" class="form-textarea" /></div>

            <div class="flex items-center justify-between border-t border-[#e0e6ed] pt-4 dark:border-[#191e3a]">
                <span v-if="savedMsg" class="text-sm text-success">{{ savedMsg }}</span>
                <button type="button" class="btn btn-primary ltr:ml-auto" :disabled="saving" @click="save">{{ saving ? $t('common.loading') : $t('common.save') }}</button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import type { BookingListItem } from '@gymcrm/api-client';
    import type { Exercise, TrainingItem } from '@gymcrm/schemas';
    import { formatDate } from '@gymcrm/i18n';

    definePageMeta({ permission: 'training.manage' });
    const api = useApi();
    const route = useRoute();
    const { t } = useI18n();
    const fdate = (s: string, wt = false) => formatDate(s, { withTime: wt });

    const booking = ref<BookingListItem | null>(null);
    const studentName = ref('');
    const exercises = ref<Exercise[]>([]);
    const items = ref<TrainingItem[]>([]);
    const coachNote = ref('');
    const internalNote = ref('');
    const saving = ref(false);
    const savedMsg = ref('');

    const MUSCLE_LABELS: Record<string, string> = { chest: t('training.mChest'), back: t('training.mBack'), legs: t('training.mLegs'), shoulders: t('training.mShoulders'), arms: t('training.mArms'), core: t('training.mCore'), full_body: t('training.mFullBody') };
    const exerciseGroups = computed(() => {
        const groups: { label: string; items: Exercise[] }[] = [];
        const byCat = new Map<string, Exercise[]>();
        for (const ex of exercises.value) {
            const key = ex.muscleGroups[0] ?? 'other';
            if (!byCat.has(key)) byCat.set(key, []);
            byCat.get(key)!.push(ex);
        }
        for (const [cat, list] of byCat) groups.push({ label: MUSCLE_LABELS[cat] ?? cat, items: list });
        return groups;
    });

    const addItem = (type: 'strength' | 'cardio') => {
        const firstEx = type === 'cardio' ? exercises.value.find((e) => e.category === 'cardio') : exercises.value.find((e) => e.category === 'strength');
        items.value.push({
            exerciseId: firstEx?.id ?? exercises.value[0]?.id ?? '',
            order: items.value.length,
            type,
            sets: type === 'strength' ? [{ setNo: 1, reps: 10, weightKg: 20 }] : [],
            cardio: type === 'cardio' ? { durationMin: 15 } : undefined,
        });
    };
    const addSet = (item: TrainingItem) => {
        const last = item.sets[item.sets.length - 1];
        item.sets.push({ setNo: item.sets.length + 1, reps: last?.reps ?? 10, weightKg: last?.weightKg ?? 20 });
    };
    async function copyLast(item: TrainingItem) {
        const res = await api.training.lastSets(booking.value!.studentIds[0], item.exerciseId, booking.value!.startAt.slice(0, 10));
        if (res) item.sets = res.sets.map((s, i) => ({ ...s, setNo: i + 1 }));
    }

    async function save() {
        saving.value = true;
        savedMsg.value = '';
        try {
            await api.training.save(route.params.bookingId as string, { items: items.value, coachNote: coachNote.value, internalNote: internalNote.value, draft: booking.value!.status !== 'completed' });
            savedMsg.value = t('training.saved');
        } finally {
            saving.value = false;
        }
    }

    onMounted(async () => {
        const id = route.params.bookingId as string;
        booking.value = await api.bookings.get(id);
        studentName.value = booking.value.studentNames[0];
        exercises.value = await api.training.exercises();
        const existing = await api.training.byBooking(id);
        if (existing) {
            items.value = existing.items;
            coachNote.value = existing.coachNote;
            internalNote.value = existing.internalNote;
        }
    });
</script>
