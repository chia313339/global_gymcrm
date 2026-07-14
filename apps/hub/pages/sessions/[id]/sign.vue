<template>
    <div class="space-y-4">
        <button type="button" class="text-sm text-white-dark" @click="$router.back()">← {{ $t('common.back') }}</button>
        <h1 class="text-lg font-bold">{{ $t('hub.signTitle') }}</h1>

        <div v-if="session" class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="text-sm font-semibold">{{ fdate(session.startAt, true) }}</div>
            <div class="text-sm text-white-dark">{{ session.courseTypeName }} · {{ session.coachName }}</div>
            <div v-if="contractInfo" class="mt-1 text-xs text-white-dark">{{ $t('booking.complete') }}: {{ contractInfo.deductedSessions }} · {{ $t('hub.remaining') }} {{ contractInfo.remaining }}</div>
        </div>

        <template v-if="!alreadySigned">
            <p class="text-center text-xs text-white-dark">{{ $t('hub.signHint') }}</p>
            <div class="rounded-2xl border-2 border-dashed border-[#c2c8d0] bg-white p-1">
                <canvas ref="canvas" class="h-56 w-full touch-none rounded-xl" />
            </div>
            <p v-if="error" class="text-center text-sm text-danger">{{ error }}</p>
            <div class="flex gap-2">
                <button type="button" class="btn btn-outline-primary flex-1" @click="clear">{{ $t('hub.clear') }}</button>
                <button type="button" class="btn btn-primary flex-1" :disabled="saving || empty" @click="submit">{{ saving ? $t('common.loading') : $t('hub.submitSign') }}</button>
            </div>
        </template>
        <div v-else class="rounded-2xl bg-success/10 p-6 text-center">
            <div class="text-4xl">✅</div>
            <p class="mt-2 font-semibold text-success">{{ $t('hub.signedDone') }}</p>
            <img v-if="signedUrl" :src="signedUrl" class="mx-auto mt-3 h-24 rounded-lg border bg-white" />
        </div>
    </div>
</template>

<script setup lang="ts">
    import SignaturePad from 'signature_pad';
    import { ApiError } from '@gymcrm/schemas';
    import { formatDate } from '@gymcrm/i18n';

    definePageMeta({ layout: 'mobile' });
    const api = useApi();
    const route = useRoute();
    const { t } = useI18n();
    const fdate = (s: string, wt = false) => formatDate(s, { withTime: wt });

    const canvas = ref<HTMLCanvasElement>();
    const session = ref<{ startAt: string; courseTypeName: string; coachName: string } | null>(null);
    const contractInfo = ref<{ deductedSessions: number; remaining: number } | null>(null);
    const alreadySigned = ref(false);
    const signedUrl = ref('');
    const saving = ref(false);
    const error = ref('');
    const empty = ref(true);
    let pad: SignaturePad | null = null;

    function initPad() {
        if (!canvas.value) return;
        const ratio = Math.max(window.devicePixelRatio || 1, 1);
        canvas.value.width = canvas.value.offsetWidth * ratio;
        canvas.value.height = canvas.value.offsetHeight * ratio;
        canvas.value.getContext('2d')?.scale(ratio, ratio);
        pad = new SignaturePad(canvas.value, { penColor: '#1b2e4b', minWidth: 1, maxWidth: 3 });
        pad.addEventListener('endStroke', () => (empty.value = pad?.isEmpty() ?? true));
    }
    function clear() {
        pad?.clear();
        empty.value = true;
    }
    async function submit() {
        if (!pad || pad.isEmpty()) return;
        saving.value = true;
        error.value = '';
        try {
            const dataUrl = pad.toDataURL('image/png');
            await api.hub.sign(route.params.id as string, dataUrl, navigator.userAgent.slice(0, 60));
            signedUrl.value = dataUrl;
            alreadySigned.value = true;
        } catch (e) {
            error.value = e instanceof ApiError ? t(`errors.${e.code}`) : t('errors.INTERNAL_ERROR');
        } finally {
            saving.value = false;
        }
    }

    onMounted(async () => {
        const detail = await api.hub.sessionDetail(route.params.id as string);
        session.value = detail.session;
        contractInfo.value = detail.contractInfo;
        if (detail.signature) {
            alreadySigned.value = true;
            signedUrl.value = await api.files.getUrl(detail.signature.imageAssetId);
        } else {
            await nextTick();
            initPad();
        }
    });
</script>
