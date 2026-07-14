<template>
    <div v-if="me">
        <g-page-header :title="$t('profile.title')" />
        <div class="mb-4 flex gap-1 border-b border-[#e0e6ed] dark:border-[#191e3a]">
            <button v-for="tb in tabs" :key="tb.key" type="button" class="border-b-2 px-4 py-2 text-sm font-semibold" :class="tab === tb.key ? 'border-primary text-primary' : 'border-transparent text-white-dark'" @click="tab = tb.key">{{ tb.label }}</button>
        </div>

        <!-- 基本 -->
        <div v-if="tab === 'basic'" class="panel max-w-lg space-y-3">
            <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.name') }}</label><input v-model="me.name" type="text" class="form-input" /></div>
            <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.email') }}</label><input :value="me.email" type="text" class="form-input" disabled /></div>
            <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.phone') }}</label><input v-model="me.phone" type="text" class="form-input" /></div>
            <div>
                <label class="mb-1 block text-sm font-semibold">{{ $t('profile.myRoles') }}</label>
                <div class="flex flex-wrap gap-1">
                    <span v-for="a in me.assignments" :key="a.id" class="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{{ roleName(a.roleKey) }}</span>
                </div>
            </div>
            <div>
                <label class="mb-1 block text-sm font-semibold">{{ $t('profile.language') }}</label>
                <select :value="locale" class="form-select" @change="changeLang(($event.target as HTMLSelectElement).value)">
                    <option v-for="l in locales" :key="l.code" :value="l.code">{{ l.label }}</option>
                </select>
            </div>
            <button type="button" class="btn btn-primary" @click="saveBasic">{{ $t('common.save') }}</button>
            <span v-if="saved" class="ltr:ml-2 text-sm text-success">{{ $t('common.saved') }}</span>
        </div>

        <!-- 教練檔案 -->
        <div v-else-if="tab === 'coach'" class="panel max-w-lg space-y-3">
            <div><label class="mb-1 block text-sm font-semibold">{{ $t('profile.bio') }}</label><textarea v-model="coach.bio" rows="3" class="form-textarea" /></div>
            <div>
                <label class="mb-1 block text-sm font-semibold">{{ $t('profile.specialties') }}</label>
                <div class="flex flex-wrap gap-2">
                    <button v-for="sp in specialtyOptions" :key="sp.value" type="button" class="rounded-full border px-3 py-1 text-xs" :class="coach.specialties.includes(sp.label) ? 'border-primary bg-primary text-white' : 'border-[#e0e6ed] dark:border-[#191e3a]'" @click="toggleSpecialty(sp.label)">{{ sp.label }}</button>
                </div>
            </div>
            <label class="flex items-center gap-2 text-sm"><input v-model="coach.published" type="checkbox" class="form-checkbox" />{{ $t('profile.publish') }}</label>
            <button type="button" class="btn btn-primary" @click="saveCoach">{{ $t('common.save') }}</button>
            <span v-if="saved" class="ltr:ml-2 text-sm text-success">{{ $t('common.saved') }}</span>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { LOCALE_LABELS } from '@gymcrm/i18n';
    import type { CoachProfile } from '@gymcrm/schemas';
    import type { StaffWithRoles } from '@gymcrm/api-client';

    const api = useApi();
    const { t, locale, setLocale } = useI18n();

    const me = ref<StaffWithRoles | null>(null);
    const tab = ref<'basic' | 'coach'>('basic');
    const coach = ref<CoachProfile>({ bio: '', specialties: [], certifications: [], photoAssetIds: [], socialLinks: {}, published: false });
    const roleNames = ref<Record<string, string>>({});
    const specialtyOptions = ref<{ value: string; label: string }[]>([]);
    const saved = ref(false);

    const tabs = computed(() => [
        { key: 'basic' as const, label: t('profile.tabBasic') },
        { key: 'coach' as const, label: t('profile.tabCoach') },
    ]);
    const locales = Object.entries(LOCALE_LABELS).map(([code, label]) => ({ code, label }));
    const roleName = (k: string) => roleNames.value[k] ?? k;

    const toggleSpecialty = (label: string) => {
        const i = coach.value.specialties.indexOf(label);
        if (i >= 0) coach.value.specialties.splice(i, 1);
        else coach.value.specialties.push(label);
    };
    function changeLang(code: string) {
        setLocale(code as 'zh-TW');
        if (import.meta.client) localStorage.setItem('i18n_locale', code);
    }
    function flash() {
        saved.value = true;
        setTimeout(() => (saved.value = false), 2000);
    }
    async function saveBasic() {
        if (!me.value) return;
        await api.staff.updateSelf({ name: me.value.name, phone: me.value.phone });
        flash();
    }
    async function saveCoach() {
        await api.staff.updateSelf({ coachProfile: coach.value });
        flash();
    }
    onMounted(async () => {
        me.value = await api.staff.me();
        if (me.value.coachProfile) coach.value = me.value.coachProfile;
        roleNames.value = Object.fromEntries((await api.roles.list()).map((r) => [r.key, r.name]));
        const set = await api.admin.optionSets.byKey('coach_specialties');
        specialtyOptions.value = set?.values.map((v) => ({ value: v.value, label: v.label })) ?? [];
    });
</script>
