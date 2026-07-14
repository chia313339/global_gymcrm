<template>
    <teleport to="body">
        <transition name="fade">
            <div v-if="modelValue" class="fixed inset-0 z-[60] bg-black/50" @click.self="close">
                <transition name="slide">
                    <div
                        v-if="modelValue"
                        class="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-xl dark:bg-[#0e1726]"
                        role="dialog"
                        aria-modal="true"
                    >
                        <div class="flex items-center justify-between border-b border-[#e0e6ed] px-5 py-4 dark:border-[#191e3a]">
                            <h2 class="text-lg font-semibold text-black dark:text-white">{{ title }}</h2>
                            <button type="button" class="text-white-dark hover:text-danger" :aria-label="$t('common.close')" @click="close">
                                <icon-x />
                            </button>
                        </div>
                        <div class="flex-1 overflow-y-auto px-5 py-4">
                            <slot />
                        </div>
                        <div v-if="$slots.footer" class="border-t border-[#e0e6ed] px-5 py-3 dark:border-[#191e3a]">
                            <slot name="footer" />
                        </div>
                    </div>
                </transition>
            </div>
        </transition>
    </teleport>
</template>

<script setup lang="ts">
    const props = defineProps<{ modelValue: boolean; title: string }>();
    const emit = defineEmits<{ 'update:modelValue': [boolean] }>();
    const close = () => emit('update:modelValue', false);
    watch(
        () => props.modelValue,
        (open) => {
            if (typeof document !== 'undefined') document.body.style.overflow = open ? 'hidden' : '';
        },
    );
</script>

<style scoped>
    .slide-enter-active,
    .slide-leave-active {
        transition: transform 0.25s ease;
    }
    .slide-enter-from,
    .slide-leave-to {
        transform: translateX(100%);
    }
    .fade-enter-active,
    .fade-leave-active {
        transition: opacity 0.25s ease;
    }
    .fade-enter-from,
    .fade-leave-to {
        opacity: 0;
    }
</style>
