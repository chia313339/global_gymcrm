<template>
    <div v-if="coach" class="space-y-4">
        <button type="button" class="text-sm text-white-dark" @click="$router.back()">← {{ $t('common.back') }}</button>

        <div v-if="photos.length" class="overflow-hidden rounded-2xl">
            <img :src="photos[activePhoto]" class="h-56 w-full object-cover" />
            <div v-if="photos.length > 1" class="mt-2 flex justify-center gap-1">
                <button v-for="(p, i) in photos" :key="i" type="button" class="h-1.5 w-1.5 rounded-full" :class="i === activePhoto ? 'bg-primary' : 'bg-gray-300'" @click="activePhoto = i" />
            </div>
        </div>

        <div>
            <h1 class="text-xl font-bold">{{ coach.name }}</h1>
            <div v-if="coach.published" class="mt-1 flex flex-wrap gap-1">
                <span v-for="s in coach.specialties" :key="s" class="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{{ s }}</span>
            </div>
            <p v-else class="text-sm text-white-dark">{{ $t('hub.profileHidden') }}</p>
        </div>

        <template v-if="coach.published">
            <p v-if="coach.bio" class="text-sm">{{ coach.bio }}</p>
            <div v-if="coach.certifications?.length" class="rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
                <div class="mb-2 text-sm font-semibold">🏅 {{ $t('profile.certifications') }}</div>
                <div v-for="(c, i) in coach.certifications" :key="i" class="text-sm text-white-dark">{{ c.name }} · {{ c.issuer }} {{ c.year }}</div>
            </div>
            <div class="rounded-2xl bg-primary/5 p-4 text-center text-sm">
                {{ $t('hub.togetherSessions', { count: coach.sessionsTogether }) }}
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
    definePageMeta({ layout: 'mobile' });
    const api = useApi();
    const route = useRoute();
    const coach = ref<Awaited<ReturnType<typeof api.hub.coachDetail>> | null>(null);
    const photos = ref<string[]>([]);
    const activePhoto = ref(0);
    onMounted(async () => {
        coach.value = await api.hub.coachDetail(route.params.id as string);
        if (coach.value.published && 'photoAssetIds' in coach.value) {
            photos.value = await Promise.all((coach.value.photoAssetIds ?? []).map((id) => api.files.getUrl(id)));
        }
    });
</script>
