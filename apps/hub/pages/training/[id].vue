<template>
    <div v-if="detail" class="space-y-4">
        <button type="button" class="text-sm text-white-dark" @click="$router.back()">← {{ $t('common.back') }}</button>

        <div class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="text-sm font-semibold">{{ fdate(detail.session.startAt, true) }}</div>
            <div class="text-xs text-white-dark">{{ detail.session.courseTypeName }} · {{ detail.session.coachName }}</div>
        </div>

        <!-- 簽到狀態 -->
        <div class="rounded-2xl p-3" :class="detail.signature ? 'bg-success/10' : 'bg-danger/10'">
            <div v-if="detail.signature" class="flex items-center gap-3">
                <img v-if="sigUrl" :src="sigUrl" class="h-12 rounded border bg-white" />
                <div class="text-sm text-success">✍️ {{ $t('hub.signedAt') }} {{ fdate(detail.signature.signedAt, true) }}</div>
            </div>
            <NuxtLink v-else-if="!detail.readonly" :to="`/sessions/${session_id}/sign`" class="btn btn-danger w-full">✍️ {{ $t('hub.signNow') }}</NuxtLink>
        </div>

        <!-- 訓練內容 -->
        <div v-if="detail.record" class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="mb-2 text-sm font-semibold">💪 {{ $t('nav.training') }}</div>
            <div v-for="(item, i) in detail.record.items" :key="i" class="mb-2 border-b border-[#e0e6ed] pb-2 last:border-0 dark:border-[#191e3a]">
                <div class="text-sm font-semibold">{{ exName(item.exerciseId) }}</div>
                <div v-if="item.type === 'strength'" class="text-xs text-white-dark">
                    {{ item.sets.length }} {{ $t('training.sets') }} · {{ item.sets[0]?.weightKg }}kg × {{ item.sets[0]?.reps }}
                    <span v-if="progress(item.exerciseId, item.sets[0]?.weightKg)" class="text-success">↗ +{{ progress(item.exerciseId, item.sets[0]?.weightKg) }}kg</span>
                </div>
                <div v-else class="text-xs text-white-dark">{{ item.cardio?.durationMin }}min</div>
            </div>
            <p v-if="detail.record.coachNote" class="mt-2 rounded bg-primary/5 p-2 text-sm">📝 {{ detail.record.coachNote }}</p>
        </div>

        <!-- 回饋 -->
        <div v-if="detail.record && !detail.readonly" class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
            <div class="mb-2 text-sm font-semibold">⭐ {{ $t('hub.myRating') }}</div>
            <div class="mb-3 flex gap-1">
                <button v-for="n in 5" :key="n" type="button" class="text-2xl" :class="n <= feedback.rating ? 'text-warning' : 'text-gray-300'" :disabled="!detail.feedbackEditable && submitted" @click="feedback.rating = n">★</button>
            </div>
            <textarea v-model="feedback.comment" rows="2" class="form-textarea mb-2 text-sm" :placeholder="$t('hub.comment')" :disabled="!detail.feedbackEditable && submitted" />
            <button v-if="detail.feedbackEditable || !submitted" type="button" class="btn btn-primary w-full" :disabled="!feedback.rating || saving" @click="submit">{{ $t('hub.submitFeedback') }}</button>
            <p v-else class="text-center text-xs text-success">{{ $t('common.saved') }}</p>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { formatDate } from '@gymcrm/i18n';

    definePageMeta({ layout: 'mobile' });
    const api = useApi();
    const route = useRoute();
    const { locale } = useI18n();
    const fdate = (s: string, wt = false) => formatDate(s, { withTime: wt });

    const session_id = route.params.id as string;
    const detail = ref<Awaited<ReturnType<typeof api.hub.sessionDetail>> | null>(null);
    const sigUrl = ref('');
    const feedback = ref({ rating: 0, comment: '' });
    const submitted = ref(false);
    const saving = ref(false);
    const progressMap = ref<Record<string, number>>({});

    const exName = (id: string) => {
        const ex = detail.value?.exerciseNames[id];
        if (!ex) return '';
        return (ex.nameI18n?.[locale.value] as string) ?? ex.name;
    };
    const progress = (exId: string, weight?: number) => (weight && progressMap.value[exId] ? Math.round((weight - progressMap.value[exId]) * 10) / 10 : 0) || 0;

    async function submit() {
        saving.value = true;
        try {
            await api.hub.submitFeedback(session_id, feedback.value);
            submitted.value = true;
        } finally {
            saving.value = false;
        }
    }
    onMounted(async () => {
        detail.value = await api.hub.sessionDetail(session_id);
        if (detail.value.signature) sigUrl.value = await api.files.getUrl(detail.value.signature.imageAssetId);
        if (detail.value.record?.studentFeedback) {
            feedback.value = { rating: detail.value.record.studentFeedback.rating, comment: detail.value.record.studentFeedback.comment ?? '' };
            submitted.value = true;
        }
        // 進步基準
        for (const item of detail.value.record?.items ?? []) {
            if (item.type === 'strength') {
                const prev = await api.hub.previousSets(session_id, item.exerciseId);
                if (prev) progressMap.value[item.exerciseId] = prev.topWeight;
            }
        }
    });
</script>
