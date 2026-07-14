<template>
    <g-drawer v-model="open" :title="$t('booking.newBooking')">
        <div class="space-y-3">
            <div>
                <label class="mb-1 block text-sm font-semibold">{{ $t('students.colStudent') }} *</label>
                <input v-model="studentSearch" type="search" :placeholder="$t('booking.selectStudent')" class="form-input" @input="searchStudents" />
                <div v-if="!form.studentId" class="mt-1 max-h-40 space-y-1 overflow-y-auto">
                    <button v-for="s in studentResults" :key="s.id" type="button" class="flex w-full items-center gap-2 rounded border border-[#e0e6ed] p-2 text-left text-sm dark:border-[#191e3a]" @click="pickStudent(s)">
                        <span class="grid h-7 w-7 place-content-center rounded-full bg-primary/10 text-xs font-bold text-primary">{{ s.name.slice(0, 1) }}</span>
                        <span>{{ s.name }}</span>
                    </button>
                </div>
                <div v-else class="mt-1 flex items-center justify-between rounded bg-primary/5 p-2 text-sm">
                    <span class="font-semibold">{{ pickedStudentName }}</span>
                    <button type="button" class="text-danger" @click="clearStudent">✕</button>
                </div>
            </div>

            <div v-if="form.studentId">
                <label class="mb-1 block text-sm font-semibold">{{ $t('nav.contracts') }}</label>
                <select v-model="form.contractId" class="form-select" @change="onContract">
                    <option value="">— {{ $t('contracts.statusTrial') }} —</option>
                    <option v-for="c in contracts" :key="c.id" :value="c.id">{{ c.courseTypeName }} ({{ $t('common.remainingSessions', { count: c.remaining }) }})</option>
                </select>
            </div>

            <div class="grid grid-cols-2 gap-2">
                <div>
                    <label class="mb-1 block text-sm font-semibold">{{ $t('booking.coach') }} *</label>
                    <select v-model="form.coachId" class="form-select"><option v-for="c in coaches" :key="c.id" :value="c.id">{{ c.name }}</option></select>
                </div>
                <div>
                    <label class="mb-1 block text-sm font-semibold">{{ $t('contracts.courseType') }} *</label>
                    <select v-model="form.courseTypeId" class="form-select"><option v-for="ct in courseTypes" :key="ct.id" :value="ct.id">{{ ct.name }}</option></select>
                </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.date') }} *</label><input v-model="date" type="date" class="form-input" /></div>
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.time') }} *</label><input v-model="time" type="time" class="form-input" /></div>
            </div>

            <div>
                <label class="mb-1 block text-sm font-semibold">{{ $t('booking.repeatWeeks') }}</label>
                <input v-model.number="form.repeatWeeks" type="number" min="1" max="12" class="form-input" />
            </div>

            <p v-if="error" class="text-sm text-danger">{{ error }}</p>
            <label v-if="conflictError" class="flex items-center gap-2 text-sm text-warning">
                <input v-model="force" type="checkbox" class="form-checkbox" />{{ $t('booking.conflictForce') }}
            </label>
        </div>
        <template #footer>
            <div class="flex justify-end gap-2">
                <button type="button" class="btn btn-outline-primary" @click="open = false">{{ $t('common.cancel') }}</button>
                <button type="button" class="btn btn-primary" :disabled="saving || !ready" @click="submit">{{ $t('common.save') }}</button>
            </div>
        </template>
    </g-drawer>
</template>

<script setup lang="ts">
    import { ApiError } from '@gymcrm/schemas';
    import type { StudentListItem } from '@gymcrm/api-client';

    const props = defineProps<{ modelValue: boolean; initialStart?: string; branchId: string }>();
    const emit = defineEmits<{ 'update:modelValue': [boolean]; saved: [] }>();
    const open = computed({ get: () => props.modelValue, set: (v) => emit('update:modelValue', v) });

    const api = useApi();
    const { t } = useI18n();

    const studentSearch = ref('');
    const studentResults = ref<StudentListItem[]>([]);
    const pickedStudentName = ref('');
    const contracts = ref<{ id: string; courseTypeName: string; remaining: number; courseTypeId: string; coachId?: string }[]>([]);
    const coaches = ref<{ id: string; name: string }[]>([]);
    const courseTypes = ref<{ id: string; name: string; durationMin: number }[]>([]);

    const date = ref('');
    const time = ref('10:00');
    const form = ref({ studentId: '', contractId: '', coachId: '', courseTypeId: '', repeatWeeks: 1 });
    const saving = ref(false);
    const error = ref('');
    const conflictError = ref(false);
    const force = ref(false);

    const ready = computed(() => form.value.studentId && form.value.coachId && form.value.courseTypeId && date.value && time.value);

    watch(open, async (v) => {
        if (!v) return;
        error.value = '';
        conflictError.value = false;
        force.value = false;
        form.value = { studentId: '', contractId: '', coachId: '', courseTypeId: '', repeatWeeks: 1 };
        pickedStudentName.value = '';
        if (props.initialStart) {
            const d = new Date(props.initialStart);
            date.value = d.toISOString().slice(0, 10);
            time.value = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        } else {
            date.value = new Date().toISOString().slice(0, 10);
        }
        coaches.value = (await api.staff.list({ pageSize: 100 })).data.filter((s) => s.assignments.some((a) => a.roleKey === 'coach')).map((s) => ({ id: s.id, name: s.name }));
        courseTypes.value = (await api.contracts.courseTypes()).filter((c) => c.active);
        form.value.coachId = coaches.value[0]?.id ?? '';
        form.value.courseTypeId = courseTypes.value[0]?.id ?? '';
        await searchStudents();
    });

    async function searchStudents() {
        studentResults.value = (await api.students.list({ search: studentSearch.value, pageSize: 15 })).data;
    }
    async function pickStudent(s: StudentListItem) {
        form.value.studentId = s.id;
        pickedStudentName.value = s.name;
        const cs = await api.contracts.byStudent(s.id);
        contracts.value = cs.filter((c) => c.status === 'active').map((c) => ({ id: c.id, courseTypeName: c.courseTypeName, remaining: c.remainingSessions, courseTypeId: c.courseTypeId, coachId: c.coachId }));
        if (contracts.value.length === 1) {
            form.value.contractId = contracts.value[0].id;
            onContract();
        }
    }
    function clearStudent() {
        form.value.studentId = '';
        form.value.contractId = '';
        contracts.value = [];
    }
    function onContract() {
        const c = contracts.value.find((x) => x.id === form.value.contractId);
        if (c) {
            form.value.courseTypeId = c.courseTypeId;
            if (c.coachId) form.value.coachId = c.coachId;
        }
    }

    async function submit() {
        saving.value = true;
        error.value = '';
        try {
            const ct = courseTypes.value.find((c) => c.id === form.value.courseTypeId)!;
            const startAt = new Date(`${date.value}T${time.value}:00`);
            const endAt = new Date(startAt.getTime() + ct.durationMin * 60000);
            await api.bookings.create({
                branchId: props.branchId,
                coachId: form.value.coachId,
                studentIds: [form.value.studentId],
                contractId: form.value.contractId || undefined,
                courseTypeId: form.value.courseTypeId,
                startAt: startAt.toISOString(),
                endAt: endAt.toISOString(),
                repeatWeeks: form.value.repeatWeeks,
                force: force.value,
            });
            open.value = false;
            emit('saved');
        } catch (e) {
            if (e instanceof ApiError) {
                error.value = t(`errors.${e.code}`);
                conflictError.value = e.code === 'BOOKING_CONFLICT';
            }
        } finally {
            saving.value = false;
        }
    }
</script>
