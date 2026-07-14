<template>
    <div class="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#eef2ff] to-white px-6 dark:from-[#0e1726] dark:to-[#060818]">
        <div class="mb-8 text-center">
            <div class="mx-auto mb-3 grid h-16 w-16 place-content-center rounded-2xl bg-primary text-3xl font-extrabold text-white">G</div>
            <h1 class="text-xl font-bold text-black dark:text-white">{{ $t('auth.otpTitle') }}</h1>
        </div>

        <div class="w-full max-w-xs">
            <!-- 步驟 1 -->
            <div v-if="step === 'email'">
                <label class="mb-2 block text-sm font-semibold">{{ $t('auth.otpEmailStep') }}</label>
                <input v-model="email" type="email" inputmode="email" class="form-input mb-3 text-center" placeholder="mia@student.demo" @keyup.enter="requestOtp" />
                <p v-if="error" class="mb-2 text-center text-sm text-danger">{{ error }}</p>
                <button type="button" class="btn btn-primary w-full" :disabled="loading || !email" @click="requestOtp">{{ loading ? $t('common.loading') : $t('auth.getCode') }}</button>
            </div>

            <!-- 步驟 2 -->
            <div v-else>
                <p class="mb-3 text-center text-sm text-white-dark">{{ $t('auth.otpSentTo', { email }) }}</p>
                <div class="mb-3 flex justify-center gap-2">
                    <input
                        v-for="(d, i) in 6"
                        :key="i"
                        :ref="(el: unknown) => (inputs[i] = el as HTMLInputElement)"
                        v-model="digits[i]"
                        type="text"
                        inputmode="numeric"
                        maxlength="1"
                        class="form-input h-12 w-10 text-center text-lg font-bold"
                        @input="onDigit(i, $event)"
                        @keydown.backspace="onBackspace(i, $event)"
                        @paste="onPaste"
                    />
                </div>
                <p v-if="error" class="mb-2 text-center text-sm text-danger">{{ error }}</p>
                <div v-if="demoMode" class="mb-3 rounded-lg bg-primary/10 px-3 py-2 text-center text-xs text-primary">{{ $t('auth.demoOtpHint') }}</div>
                <button type="button" class="btn btn-primary w-full" :disabled="loading || code.length < 6" @click="verify">{{ $t('hub.otpVerify') }}</button>
                <button type="button" class="mt-2 w-full text-center text-xs text-white-dark" :disabled="resendSec > 0" @click="requestOtp">
                    {{ resendSec > 0 ? $t('auth.resendIn', { sec: resendSec }) : $t('auth.resend') }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { ApiError } from '@gymcrm/schemas';
    import { useSessionStore } from '~/stores/session';

    definePageMeta({ layout: false, public: true });

    const api = useApi();
    const session = useSessionStore();
    const { t } = useI18n();

    const step = ref<'email' | 'otp'>('email');
    const email = ref('');
    const digits = ref<string[]>(['', '', '', '', '', '']);
    const inputs = ref<HTMLInputElement[]>([]);
    const loading = ref(false);
    const error = ref('');
    const resendSec = ref(0);
    const demoMode = useRuntimeConfig().public.demoMode === '1';

    const code = computed(() => digits.value.join(''));
    let timer: ReturnType<typeof setInterval>;

    async function requestOtp() {
        loading.value = true;
        error.value = '';
        try {
            await api.auth.otpRequest(email.value);
            step.value = 'otp';
            resendSec.value = 60;
            clearInterval(timer);
            timer = setInterval(() => {
                if (resendSec.value > 0) resendSec.value--;
                else clearInterval(timer);
            }, 1000);
            nextTick(() => inputs.value[0]?.focus());
        } catch (e) {
            error.value = e instanceof ApiError ? t(`errors.${e.code === 'NOT_FOUND' ? 'NOT_FOUND' : e.code}`) : '';
            if (e instanceof ApiError && e.code === 'NOT_FOUND') error.value = t('auth.studentNotFound');
        } finally {
            loading.value = false;
        }
    }
    function onDigit(i: number, e: Event) {
        const val = (e.target as HTMLInputElement).value.replace(/\D/g, '');
        digits.value[i] = val.slice(-1);
        if (val && i < 5) inputs.value[i + 1]?.focus();
    }
    function onBackspace(i: number, e: KeyboardEvent) {
        if (!digits.value[i] && i > 0) {
            inputs.value[i - 1]?.focus();
            digits.value[i - 1] = '';
            e.preventDefault();
        }
    }
    function onPaste(e: ClipboardEvent) {
        const txt = (e.clipboardData?.getData('text') ?? '').replace(/\D/g, '').slice(0, 6);
        txt.split('').forEach((c, i) => (digits.value[i] = c));
        e.preventDefault();
    }
    async function verify() {
        loading.value = true;
        error.value = '';
        try {
            const s = await api.auth.otpVerify(email.value, code.value);
            session.set(s);
            session.ready = true;
            await navigateTo('/');
        } catch (e) {
            error.value = e instanceof ApiError ? t('auth.invalidOtp') : '';
            digits.value = ['', '', '', '', '', ''];
            inputs.value[0]?.focus();
        } finally {
            loading.value = false;
        }
    }
    onBeforeUnmount(() => clearInterval(timer));
</script>
