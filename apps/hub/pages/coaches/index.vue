<template>
    <div class="space-y-5">
        <div>
            <h1 class="mb-3 text-lg font-bold">{{ $t('hub.myCoaches') }}</h1>
            <div v-if="coaches.length" class="grid grid-cols-2 gap-3">
                <NuxtLink v-for="c in coaches" :key="c.id" :to="`/coaches/${c.id}`" class="overflow-hidden rounded-2xl border border-[#e0e6ed] dark:border-[#191e3a]">
                    <img v-if="c.coverUrl" :src="c.coverUrl" class="h-28 w-full object-cover" />
                    <div v-else class="grid h-28 w-full place-content-center bg-primary/10 text-3xl">🧑‍🏫</div>
                    <div class="p-2">
                        <div class="text-sm font-semibold">{{ c.name }}</div>
                        <div class="text-xs text-white-dark">{{ $t('hub.togetherSessions', { count: c.sessionsTogether }) }}</div>
                    </div>
                </NuxtLink>
            </div>
            <p v-else class="py-6 text-center text-sm text-white-dark">{{ $t('common.noData') }}</p>
        </div>

        <!-- 我的合約 -->
        <div>
            <h2 class="mb-3 text-lg font-bold">{{ $t('hub.myContracts') }}</h2>
            <div class="space-y-2">
                <NuxtLink v-for="c in contracts" :key="c.id" :to="`/contracts/${c.id}`" class="block rounded-2xl border border-[#e0e6ed] p-4 dark:border-[#191e3a]">
                    <div class="flex items-center justify-between">
                        <div>
                            <div class="text-sm font-semibold">{{ c.courseTypeName }}</div>
                            <div class="text-xs text-white-dark">{{ c.coachName }}</div>
                        </div>
                        <div class="text-right">
                            <div class="text-xl font-bold text-primary">{{ c.remaining }}<span class="text-xs font-normal text-white-dark">/{{ c.total }}</span></div>
                            <div v-if="c.endDate" class="text-xs text-white-dark">{{ $t('hub.validUntil') }} {{ fdate(c.endDate) }}</div>
                        </div>
                    </div>
                    <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"><div class="h-full bg-primary" :style="{ width: (c.used / c.total * 100) + '%' }" /></div>
                </NuxtLink>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { formatDate } from '@gymcrm/i18n';

    definePageMeta({ layout: 'mobile' });
    const api = useApi();
    const fdate = (s: string) => formatDate(s);

    const coaches = ref<{ id: string; name: string; sessionsTogether: number; coverUrl?: string }[]>([]);
    const contracts = ref<Awaited<ReturnType<typeof api.hub.myContracts>>>([]);

    onMounted(async () => {
        const cs = await api.hub.myCoaches();
        coaches.value = await Promise.all(cs.map(async (c) => ({ id: c.id, name: c.name, sessionsTogether: c.sessionsTogether, coverUrl: c.coverPhotoId ? await api.files.getUrl(c.coverPhotoId) : undefined })));
        contracts.value = await api.hub.myContracts();
    });
</script>
