<template>
    <div>
        <g-page-header :title="$t('contracts.addContract')" :breadcrumb="[{ label: $t('contracts.title'), to: '/contracts' }, { label: $t('contracts.addContract') }]" />

        <!-- 步驟指示 -->
        <div class="panel mb-4">
            <div class="flex items-center justify-between">
                <div v-for="(s, i) in steps" :key="i" class="flex flex-1 items-center">
                    <div class="flex flex-col items-center">
                        <span class="grid h-8 w-8 place-content-center rounded-full text-sm font-bold" :class="i <= step ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500 dark:bg-gray-700'">{{ i + 1 }}</span>
                        <span class="mt-1 hidden text-xs sm:block" :class="i === step ? 'font-semibold text-primary' : 'text-white-dark'">{{ s }}</span>
                    </div>
                    <div v-if="i < steps.length - 1" class="mx-2 h-0.5 flex-1" :class="i < step ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-700'" />
                </div>
            </div>
        </div>

        <div class="panel">
            <!-- 步驟 1：學生 -->
            <div v-show="step === 0" class="space-y-3">
                <label class="block text-sm font-semibold">{{ $t('contracts.stepStudent') }}</label>
                <input v-model="studentSearch" type="search" :placeholder="$t('common.search')" class="form-input" @input="searchStudents" />
                <div class="max-h-72 space-y-1 overflow-y-auto">
                    <button
                        v-for="s in studentResults"
                        :key="s.id"
                        type="button"
                        class="flex w-full items-center gap-2 rounded-lg border p-2 text-left text-sm"
                        :class="form.studentId === s.id ? 'border-primary bg-primary/5' : 'border-[#e0e6ed] dark:border-[#191e3a]'"
                        @click="selectStudent(s)"
                    >
                        <span class="grid h-8 w-8 place-content-center rounded-full bg-primary/10 text-xs font-bold text-primary">{{ s.name.slice(0, 1) }}</span>
                        <div><div class="font-semibold">{{ s.name }}</div><div class="text-xs text-white-dark">{{ s.email }}</div></div>
                    </button>
                </div>
            </div>

            <!-- 步驟 2：課程 -->
            <div v-show="step === 1" class="grid gap-4 sm:grid-cols-2">
                <div>
                    <label class="mb-1 block text-sm font-semibold">{{ $t('admin.templates') }}</label>
                    <select v-model="form.templateId" class="form-select" @change="onTemplate">
                        <option v-for="tpl in templates" :key="tpl.id" :value="tpl.id">{{ tpl.name }}</option>
                    </select>
                </div>
                <div>
                    <label class="mb-1 block text-sm font-semibold">{{ $t('contracts.courseType') }} *</label>
                    <select v-model="form.courseTypeId" class="form-select">
                        <option v-for="ct in courseTypes" :key="ct.id" :value="ct.id">{{ ct.name }}</option>
                    </select>
                </div>
                <div>
                    <label class="mb-1 block text-sm font-semibold">{{ $t('contracts.coach') }}</label>
                    <select v-model="form.coachId" class="form-select">
                        <option value="">—</option>
                        <option v-for="c in coaches" :key="c.id" :value="c.id">{{ c.name }}</option>
                    </select>
                </div>
                <div>
                    <label class="mb-1 block text-sm font-semibold">{{ $t('contracts.totalSessions') }} *</label>
                    <input v-model.number="form.totalSessions" type="number" min="1" class="form-input" />
                </div>
                <div>
                    <label class="mb-1 block text-sm font-semibold">{{ $t('contracts.bonusSessions') }}</label>
                    <input v-model.number="form.bonusSessions" type="number" min="0" class="form-input" />
                </div>
                <div>
                    <label class="mb-1 block text-sm font-semibold">{{ $t('contracts.startDate') }} *</label>
                    <input v-model="form.startDate" type="date" class="form-input" />
                </div>
            </div>

            <!-- 步驟 3：金額分期 -->
            <div v-show="step === 2" class="space-y-4">
                <div class="grid gap-4 sm:grid-cols-3">
                    <div><label class="mb-1 block text-sm font-semibold">{{ $t('contracts.price') }} *</label><input v-model.number="form.price" type="number" min="0" class="form-input" @input="recalc" /></div>
                    <div><label class="mb-1 block text-sm font-semibold">{{ $t('contracts.discount') }}</label><input v-model.number="form.discount" type="number" min="0" class="form-input" @input="recalc" /></div>
                    <div><label class="mb-1 block text-sm font-semibold">{{ $t('contracts.installmentCount') }}</label><input v-model.number="installmentCount" type="number" min="1" max="24" class="form-input" @input="recalc" /></div>
                </div>
                <div class="rounded-lg border border-[#e0e6ed] p-3 dark:border-[#191e3a]">
                    <div v-for="(ins, i) in installments" :key="i" class="flex items-center gap-2 py-1">
                        <span class="w-16 text-sm text-white-dark">{{ i + 1 }}</span>
                        <input v-model="ins.dueDate" type="date" class="form-input flex-1" />
                        <input v-model.number="ins.amount" type="number" class="form-input w-32 text-right" />
                    </div>
                    <div class="mt-2 flex justify-between border-t border-[#e0e6ed] pt-2 text-sm dark:border-[#191e3a]">
                        <span class="text-white-dark">Σ</span>
                        <span class="font-semibold" :class="sumOk ? 'text-success' : 'text-danger'">{{ money(installmentSum) }} / {{ money(payable) }}</span>
                    </div>
                    <p v-if="!sumOk" class="mt-1 text-xs text-danger">{{ $t('contracts.installmentSum') }}</p>
                </div>
            </div>

            <!-- 步驟 4：確認 -->
            <div v-show="step === 3" class="space-y-4">
                <div class="rounded-lg bg-gray-50 p-4 text-sm dark:bg-[#1a2941]">
                    <div class="flex justify-between py-1"><span class="text-white-dark">{{ $t('students.colStudent') }}</span><span class="font-semibold">{{ selectedStudentName }}</span></div>
                    <div class="flex justify-between py-1"><span class="text-white-dark">{{ $t('contracts.courseType') }}</span><span>{{ courseTypeName }}</span></div>
                    <div class="flex justify-between py-1"><span class="text-white-dark">{{ $t('contracts.totalSessions') }}</span><span>{{ $t('common.sessions', { count: (form.totalSessions || 0) + (form.bonusSessions || 0) }) }}</span></div>
                    <div class="flex justify-between py-1"><span class="text-white-dark">{{ $t('contracts.price') }}</span><span class="font-semibold">{{ money(payable) }}</span></div>
                </div>
                <div v-if="termsText" class="max-h-40 overflow-y-auto rounded-lg border border-[#e0e6ed] p-3 text-xs text-white-dark dark:border-[#191e3a]" v-html="termsText" />
                <p v-if="submitError" class="text-sm text-danger">{{ submitError }}</p>
            </div>

            <!-- 導覽 -->
            <div class="mt-6 flex justify-between border-t border-[#e0e6ed] pt-4 dark:border-[#191e3a]">
                <button type="button" class="btn btn-outline-primary" :disabled="step === 0" @click="step--">{{ $t('common.prev') }}</button>
                <div class="flex gap-2">
                    <button v-if="step === 3" type="button" class="btn btn-outline-primary" :disabled="saving" @click="submit(true)">{{ $t('contracts.saveDraft') }}</button>
                    <button v-if="step < 3" type="button" class="btn btn-primary" :disabled="!canNext" @click="step++">{{ $t('common.next') }}</button>
                    <button v-else type="button" class="btn btn-primary" :disabled="saving || !sumOk" @click="submit(false)">{{ saving ? $t('common.loading') : $t('contracts.activate') }}</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { ApiError, splitInstallments } from '@gymcrm/schemas';
    import { formatCurrency } from '@gymcrm/i18n';
    import type { StudentListItem } from '@gymcrm/api-client';

    definePageMeta({ permission: 'contracts.manage' });

    const api = useApi();
    const route = useRoute();
    const router = useRouter();
    const { t, locale } = useI18n();

    const steps = computed(() => [t('contracts.stepStudent'), t('contracts.stepCourse'), t('contracts.stepPayment'), t('contracts.stepConfirm')]);
    const step = ref(0);
    const money = (n: number) => formatCurrency(n, locale.value);

    const templates = ref<{ id: string; name: string; defaultInstallments: number; termsText: string }[]>([]);
    const courseTypes = ref<{ id: string; name: string }[]>([]);
    const coaches = ref<{ id: string; name: string }[]>([]);
    const studentResults = ref<StudentListItem[]>([]);
    const studentSearch = ref('');
    const selectedStudentName = ref('');

    const today = new Date().toISOString().slice(0, 10);
    const form = ref({ studentId: '', branchId: '', templateId: '', courseTypeId: '', coachId: '', totalSessions: 10, bonusSessions: 0, price: 18000, discount: 0, startDate: today });
    const installmentCount = ref(1);
    const installments = ref<{ dueDate: string; amount: number }[]>([]);
    const saving = ref(false);
    const submitError = ref('');

    const payable = computed(() => (form.value.price || 0) - (form.value.discount || 0));
    const installmentSum = computed(() => installments.value.reduce((s, i) => s + (i.amount || 0), 0));
    const sumOk = computed(() => installmentSum.value === payable.value);
    const courseTypeName = computed(() => courseTypes.value.find((c) => c.id === form.value.courseTypeId)?.name ?? '');
    const termsText = computed(() => templates.value.find((t2) => t2.id === form.value.templateId)?.termsText ?? '');
    const canNext = computed(() => {
        if (step.value === 0) return !!form.value.studentId;
        if (step.value === 1) return !!form.value.courseTypeId && form.value.totalSessions > 0 && !!form.value.startDate;
        return true;
    });

    function addMonths(dateStr: string, months: number) {
        const d = new Date(dateStr + 'T00:00:00');
        const day = d.getDate();
        d.setMonth(d.getMonth() + months);
        if (d.getDate() !== day) d.setDate(0);
        return d.toISOString().slice(0, 10);
    }
    function recalc() {
        const amounts = splitInstallments(payable.value, installmentCount.value);
        installments.value = amounts.map((amount, i) => ({ dueDate: i === 0 ? form.value.startDate : addMonths(form.value.startDate, i), amount }));
    }
    watch(step, (s) => {
        if (s === 2 && !installments.value.length) recalc();
    });

    async function searchStudents() {
        const res = await api.students.list({ search: studentSearch.value, pageSize: 20 });
        studentResults.value = res.data;
    }
    function selectStudent(s: StudentListItem) {
        form.value.studentId = s.id;
        form.value.branchId = s.primaryBranchId;
        selectedStudentName.value = s.name;
        if (s.coachIds[0]) form.value.coachId = s.coachIds[0];
    }
    function onTemplate() {
        const tpl = templates.value.find((x) => x.id === form.value.templateId);
        if (tpl) installmentCount.value = tpl.defaultInstallments;
    }

    async function submit(asDraft: boolean) {
        saving.value = true;
        submitError.value = '';
        try {
            const c = await api.contracts.create({ ...form.value, installments: installments.value, asDraft });
            await router.push(`/contracts/${c.id}`);
        } catch (e) {
            submitError.value = e instanceof ApiError ? t(`errors.${e.code}`) : t('errors.INTERNAL_ERROR');
        } finally {
            saving.value = false;
        }
    }

    onMounted(async () => {
        templates.value = await api.contracts.templates();
        courseTypes.value = (await api.contracts.courseTypes()).filter((c) => c.active);
        coaches.value = (await api.staff.list({ pageSize: 100 })).data.filter((s) => s.assignments.some((a) => a.roleKey === 'coach')).map((s) => ({ id: s.id, name: s.name }));
        form.value.templateId = templates.value[0]?.id ?? '';
        form.value.courseTypeId = courseTypes.value[0]?.id ?? '';
        onTemplate();
        await searchStudents();
        const preStudent = route.query.studentId as string | undefined;
        if (preStudent) {
            const s = studentResults.value.find((x) => x.id === preStudent) ?? (await api.students.get(preStudent));
            if (s) selectStudent(s as StudentListItem);
        }
    });
</script>
