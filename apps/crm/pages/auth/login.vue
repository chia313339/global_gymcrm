<template>
    <div class="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#eef2ff] to-[#f8fafc] p-4 dark:from-[#0e1726] dark:to-[#060818]">
        <div class="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl dark:bg-[#0e1726]">
            <div class="mb-6 text-center">
                <div class="mx-auto mb-3 grid h-14 w-14 place-content-center rounded-2xl bg-primary text-2xl font-extrabold text-white">G</div>
                <h1 class="text-2xl font-bold text-black dark:text-white">{{ $t('auth.loginTitle') }}</h1>
                <p class="mt-1 text-sm text-white-dark">{{ $t('auth.loginSubtitle') }}</p>
            </div>

            <form class="space-y-4" @submit.prevent="onSubmit">
                <div>
                    <label class="mb-1 block text-sm font-semibold" for="email">{{ $t('auth.emailLabel') }}</label>
                    <input id="email" v-model="email" type="email" class="form-input" placeholder="owner@powerfit.demo" autocomplete="username" />
                </div>
                <div>
                    <label class="mb-1 block text-sm font-semibold" for="password">{{ $t('auth.passwordLabel') }}</label>
                    <input id="password" v-model="password" type="password" class="form-input" placeholder="demo1234" autocomplete="current-password" />
                </div>
                <p v-if="error" class="text-sm text-danger">{{ error }}</p>
                <button type="submit" class="btn btn-primary w-full" :disabled="loading">
                    {{ loading ? $t('common.loading') : $t('auth.signIn') }}
                </button>
            </form>

            <div v-if="demoMode" class="mt-6 border-t border-[#e0e6ed] pt-4 dark:border-[#191e3a]">
                <p class="mb-2 text-center text-xs font-semibold uppercase text-white-dark">{{ $t('auth.quickLogin') }}</p>
                <div class="grid grid-cols-2 gap-2">
                    <button
                        v-for="acc in demoAccounts"
                        :key="acc.email"
                        type="button"
                        class="btn btn-outline-primary btn-sm"
                        :disabled="loading"
                        @click="quickLogin(acc.email)"
                    >
                        {{ acc.label }}
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { DEMO_ACCOUNTS } from '@gymcrm/mock-data';
    import { useSessionStore } from '~/stores/session';

    definePageMeta({ layout: 'auth-layout', public: true });

    const api = useApi();
    const session = useSessionStore();
    const route = useRoute();
    const { t } = useI18n();

    const email = ref('');
    const password = ref('');
    const loading = ref(false);
    const error = ref('');
    const demoMode = useRuntimeConfig().public.demoMode === '1';

    const roleLabels: Record<string, string> = {
        owner: t('auth.roleOwner'),
        branch_manager: t('auth.roleManager'),
        coach: t('auth.roleCoach'),
        front_desk: t('auth.roleDesk'),
    };
    const demoAccounts = DEMO_ACCOUNTS.map((a) => ({ email: a.email, label: roleLabels[a.role] ?? a.role }));

    async function doLogin(mail: string, pass: string) {
        loading.value = true;
        error.value = '';
        try {
            const s = await api.auth.login(mail, pass);
            session.set(s);
            session.ready = true;
            await navigateTo((route.query.redirect as string) || '/');
        } catch {
            error.value = t('auth.invalidCredentials');
        } finally {
            loading.value = false;
        }
    }

    const onSubmit = () => doLogin(email.value, password.value);
    const quickLogin = (mail: string) => doLogin(mail, 'demo1234');
</script>
