<template>
    <div v-if="profile" class="space-y-5">
        <h1 class="text-lg font-bold">{{ $t('nav.me') }}</h1>

        <!-- 基本資料 -->
        <div class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="mb-3 flex items-center justify-between">
                <span class="text-sm font-semibold">{{ $t('profile.tabBasic') }}</span>
                <button v-if="!readonly" type="button" class="text-xs text-primary" @click="editing = !editing">{{ $t('hub.editProfile') }}</button>
            </div>
            <div class="space-y-2">
                <div><label class="text-xs text-white-dark">{{ $t('common.name') }}</label><input v-model="profile.name" type="text" class="form-input" :disabled="!editing" /></div>
                <div><label class="text-xs text-white-dark">{{ $t('common.email') }}</label><input :value="profile.email" type="text" class="form-input" disabled /></div>
                <div><label class="text-xs text-white-dark">{{ $t('common.phone') }}</label><input v-model="profile.phone" type="text" class="form-input" :disabled="!editing" /></div>
            </div>
            <button v-if="editing" type="button" class="btn btn-primary mt-3 w-full" @click="save">{{ $t('common.save') }}</button>
        </div>

        <!-- 資料授權 -->
        <div v-if="!readonly" class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="mb-3 flex items-center justify-between">
                <span class="text-sm font-semibold">{{ $t('hub.dataSharing') }}</span>
                <button type="button" class="text-xs text-primary" @click="showAdd = !showAdd">＋ {{ $t('hub.addShare') }}</button>
            </div>

            <div v-if="showAdd" class="mb-3 space-y-2 rounded-xl bg-gray-50 p-3 dark:bg-[#1a2941]">
                <input v-model="newGrant.email" type="email" class="form-input" :placeholder="$t('hub.granteeEmail')" />
                <div class="flex flex-wrap gap-2">
                    <label v-for="s in scopeOptions" :key="s.key" class="flex items-center gap-1 text-xs">
                        <input v-model="newGrant.scopes" type="checkbox" :value="s.key" class="form-checkbox" />{{ s.label }}
                    </label>
                </div>
                <p v-if="grantError" class="text-xs text-danger">{{ grantError }}</p>
                <button type="button" class="btn btn-primary btn-sm w-full" @click="addGrant">{{ $t('common.save') }}</button>
            </div>

            <div v-for="g in grants" :key="g.id" class="flex items-center justify-between border-b border-[#e0e6ed] py-2 last:border-0 dark:border-[#191e3a]">
                <div>
                    <div class="text-sm">{{ g.granteeEmail }}</div>
                    <div class="flex gap-1">
                        <span v-for="s in g.scopes" :key="s" class="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">{{ scopeLabel(s) }}</span>
                        <span v-if="g.status === 'pending'" class="text-[10px] text-warning">pending</span>
                    </div>
                </div>
                <button type="button" class="text-xs text-danger" @click="revoke(g.id)">{{ $t('hub.revoke') }}</button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { ApiError, type ShareScope } from '@gymcrm/schemas';

    definePageMeta({ layout: 'mobile' });
    const api = useApi();
    const { t } = useI18n();

    const profile = ref<Awaited<ReturnType<typeof api.hub.profile>> | null>(null);
    const readonly = ref(false);
    const editing = ref(false);
    const grants = ref<Awaited<ReturnType<typeof api.hub.shareGrants>>>([]);
    const showAdd = ref(false);
    const newGrant = ref<{ email: string; scopes: ShareScope[] }>({ email: '', scopes: ['training'] });
    const grantError = ref('');

    const scopeOptions = computed(() => [
        { key: 'training' as const, label: t('hub.scopeTraining') },
        { key: 'contracts' as const, label: t('hub.scopeContracts') },
        { key: 'health' as const, label: t('hub.scopeHealth') },
    ]);
    const scopeLabel = (s: string) => scopeOptions.value.find((x) => x.key === s)?.label ?? s;

    async function save() {
        if (!profile.value) return;
        await api.hub.updateProfile({ name: profile.value.name, phone: profile.value.phone });
        editing.value = false;
    }
    async function addGrant() {
        grantError.value = '';
        try {
            await api.hub.createShareGrant(newGrant.value.email, newGrant.value.scopes);
            showAdd.value = false;
            newGrant.value = { email: '', scopes: ['training'] };
            grants.value = await api.hub.shareGrants();
        } catch (e) {
            grantError.value = e instanceof ApiError ? t(`errors.${e.code}`) : '';
        }
    }
    async function revoke(id: string) {
        await api.hub.revokeShareGrant(id);
        grants.value = await api.hub.shareGrants();
    }

    onMounted(async () => {
        const ctx = await api.hub.context();
        readonly.value = ctx.viewing.readonly;
        try {
            profile.value = await api.hub.profile();
        } catch {
            profile.value = { id: '', name: ctx.viewing.name, email: ctx.me.email, phone: '', branchName: '', goals: [], injuries: [], emergencyContact: { name: '', phone: '', relation: '' } } as never;
        }
        if (!readonly.value) grants.value = await api.hub.shareGrants();
    });
</script>
