<template>
    <form class="space-y-4" @submit.prevent="$emit('submit')">
        <div v-for="field in fields" :key="field.key">
            <label class="mb-1 block text-sm font-semibold" :for="field.key">
                {{ field.label }}
                <span v-if="field.required" class="text-danger">*</span>
            </label>

            <input
                v-if="['text', 'number', 'date'].includes(field.type)"
                :id="field.key"
                :type="field.type"
                :value="model[field.key] ?? ''"
                class="form-input"
                :class="{ '!border-danger': errors[field.key] }"
                @input="set(field, ($event.target as HTMLInputElement).value)"
            />

            <textarea
                v-else-if="field.type === 'textarea'"
                :id="field.key"
                :value="(model[field.key] as string) ?? ''"
                rows="3"
                class="form-textarea"
                :class="{ '!border-danger': errors[field.key] }"
                @input="set(field, ($event.target as HTMLTextAreaElement).value)"
            />

            <select
                v-else-if="field.type === 'select'"
                :id="field.key"
                :value="(model[field.key] as string) ?? ''"
                class="form-select"
                :class="{ '!border-danger': errors[field.key] }"
                @change="set(field, ($event.target as HTMLSelectElement).value)"
            >
                <option value="">—</option>
                <option v-for="opt in field.options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
            </select>

            <div v-else-if="field.type === 'multiselect'" class="flex flex-wrap gap-2">
                <button
                    v-for="opt in field.options"
                    :key="opt.value"
                    type="button"
                    class="rounded-full border px-3 py-1 text-xs"
                    :class="isSelected(field.key, opt.value) ? 'border-primary bg-primary text-white' : 'border-[#e0e6ed] dark:border-[#191e3a]'"
                    @click="toggleMulti(field.key, opt.value)"
                >
                    {{ opt.label }}
                </button>
            </div>

            <label v-else-if="field.type === 'boolean'" class="relative inline-flex cursor-pointer items-center">
                <input type="checkbox" class="peer sr-only" :checked="!!model[field.key]" @change="set(field, ($event.target as HTMLInputElement).checked)" />
                <span class="h-6 w-11 rounded-full bg-gray-300 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-primary peer-checked:after:translate-x-5" />
            </label>

            <p v-if="errors[field.key]" class="mt-1 text-xs text-danger">{{ errors[field.key] }}</p>
        </div>
    </form>
</template>

<script setup lang="ts">
    export interface FormField {
        key: string;
        label: string;
        type: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'multiselect' | 'boolean';
        required?: boolean;
        options?: { value: string; label: string }[];
        custom?: boolean; // writes into the entity custom map
    }
    const props = defineProps<{
        fields: FormField[];
        modelValue: Record<string, unknown>;
        errors?: Record<string, string>;
    }>();
    const emit = defineEmits<{ 'update:modelValue': [Record<string, unknown>]; submit: [] }>();
    const model = computed(() => props.modelValue);
    const errors = computed(() => props.errors ?? {});

    const set = (field: FormField, value: unknown) => {
        const v = field.type === 'number' ? (value === '' ? undefined : Number(value)) : value;
        emit('update:modelValue', { ...props.modelValue, [field.key]: v });
    };
    const isSelected = (key: string, value: string) => Array.isArray(props.modelValue[key]) && (props.modelValue[key] as string[]).includes(value);
    const toggleMulti = (key: string, value: string) => {
        const cur = Array.isArray(props.modelValue[key]) ? [...(props.modelValue[key] as string[])] : [];
        const i = cur.indexOf(value);
        if (i >= 0) cur.splice(i, 1);
        else cur.push(value);
        emit('update:modelValue', { ...props.modelValue, [key]: cur });
    };
</script>
