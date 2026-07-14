<template>
    <div>
        <g-page-header :title="$t('admin.roles')" :breadcrumb="[{ label: $t('admin.title'), to: '/admin' }, { label: $t('admin.roles') }]">
            <template #actions>
                <button type="button" class="btn btn-primary btn-sm" @click="openCreate"><icon-plus class="h-4 w-4 ltr:mr-1" />{{ $t('admin.addRole') }}</button>
            </template>
        </g-page-header>

        <div class="grid gap-4 lg:grid-cols-3">
            <div class="panel lg:col-span-1">
                <button v-for="r in roles" :key="r.id" type="button" class="flex w-full items-center justify-between border-b border-[#e0e6ed] py-2 text-left last:border-0 dark:border-[#191e3a]" :class="selected?.id === r.id ? 'text-primary' : ''" @click="select(r)">
                    <span class="text-sm font-semibold">{{ r.name }} <span v-if="r.system">🔒</span></span>
                    <span class="text-xs text-white-dark">{{ r.permissions.length }}</span>
                </button>
            </div>

            <div v-if="selected" class="panel lg:col-span-2">
                <div class="mb-3 flex items-center justify-between">
                    <input v-model="selected.name" type="text" class="form-input w-auto font-semibold" :disabled="selected.key === 'owner'" />
                    <button v-if="!selected.system && editable" type="button" class="text-xs text-danger" @click="del">{{ $t('common.delete') }}</button>
                </div>
                <div v-for="(actions, mod) in catalog" :key="mod" class="mb-3">
                    <div class="mb-1 text-xs font-bold uppercase text-white-dark">{{ mod }}</div>
                    <div class="flex flex-wrap gap-2">
                        <label v-for="a in actions" :key="a" class="flex items-center gap-1 text-xs">
                            <input type="checkbox" class="form-checkbox" :checked="has(`${mod}.${a}`)" :disabled="selected.key === 'owner'" @change="toggle(`${mod}.${a}`)" />
                            {{ a }}
                        </label>
                    </div>
                </div>
                <div v-if="selected.key !== 'owner'" class="mt-4 flex items-center justify-between border-t border-[#e0e6ed] pt-4 dark:border-[#191e3a]">
                    <span v-if="affected" class="text-xs text-white-dark">{{ $t('admin.affectedStaff') }}: {{ affected.count }}</span>
                    <button type="button" class="btn btn-primary btn-sm ltr:ml-auto" @click="save">{{ $t('common.save') }}</button>
                </div>
            </div>
        </div>

        <g-drawer v-model="showDrawer" :title="$t('admin.addRole')">
            <div class="space-y-3">
                <div><label class="mb-1 block text-sm font-semibold">{{ $t('common.name') }} *</label><input v-model="newRole.name" type="text" class="form-input" /></div>
                <div>
                    <label class="mb-1 block text-sm font-semibold">{{ $t('staff.scope') }}</label>
                    <select v-model="newRole.scopeLevel" class="form-select">
                        <option value="org">{{ $t('staff.scopeOrg') }}</option>
                        <option value="branch">{{ $t('staff.scopeBranch') }}</option>
                        <option value="own">own</option>
                    </select>
                </div>
                <div v-for="(actions, mod) in catalog" :key="mod">
                    <div class="mb-1 text-xs font-bold uppercase text-white-dark">{{ mod }}</div>
                    <div class="flex flex-wrap gap-2">
                        <label v-for="a in actions" :key="a" class="flex items-center gap-1 text-xs">
                            <input type="checkbox" class="form-checkbox" :value="`${mod}.${a}`" v-model="newRole.permissions" />{{ a }}
                        </label>
                    </div>
                </div>
            </div>
            <template #footer>
                <div class="flex justify-end gap-2">
                    <button type="button" class="btn btn-outline-primary" @click="showDrawer = false">{{ $t('common.cancel') }}</button>
                    <button type="button" class="btn btn-primary" :disabled="!newRole.name" @click="createRole">{{ $t('common.save') }}</button>
                </div>
            </template>
        </g-drawer>
    </div>
</template>

<script setup lang="ts">
    import type { PermissionKey, Role, ScopeLevel } from '@gymcrm/schemas';

    definePageMeta({ permission: 'admin.roles' });
    const api = useApi();
    const { t } = useI18n();

    const roles = ref<Role[]>([]);
    const catalog = ref<Record<string, readonly string[]>>({});
    const selected = ref<Role | null>(null);
    const affected = ref<{ count: number } | null>(null);
    const showDrawer = ref(false);
    const newRole = ref<{ name: string; scopeLevel: ScopeLevel; permissions: string[] }>({ name: '', scopeLevel: 'branch', permissions: [] });

    const editable = computed(() => selected.value && selected.value.key !== 'owner');
    const has = (p: string) => selected.value?.permissions.includes(p);
    const toggle = (p: string) => {
        if (!selected.value) return;
        const i = selected.value.permissions.indexOf(p);
        if (i >= 0) selected.value.permissions.splice(i, 1);
        else selected.value.permissions.push(p);
    };
    async function select(r: Role) {
        selected.value = JSON.parse(JSON.stringify(r));
        affected.value = await api.roles.affectedCount(r.key);
    }
    async function save() {
        if (!selected.value) return;
        await api.roles.save({ id: selected.value.id, name: selected.value.name, permissions: selected.value.permissions as PermissionKey[], scopeLevel: selected.value.scopeLevel });
        await load();
    }
    async function del() {
        if (!selected.value || !window.confirm(t('common.deleteConfirm'))) return;
        await api.roles.delete(selected.value.id);
        selected.value = null;
        await load();
    }
    const openCreate = () => {
        newRole.value = { name: '', scopeLevel: 'branch', permissions: [] };
        showDrawer.value = true;
    };
    async function createRole() {
        await api.roles.save(newRole.value as { name: string; scopeLevel: ScopeLevel; permissions: PermissionKey[] });
        showDrawer.value = false;
        await load();
    }
    async function load() {
        roles.value = await api.roles.list();
        catalog.value = api.roles.catalog();
    }
    onMounted(load);
</script>
