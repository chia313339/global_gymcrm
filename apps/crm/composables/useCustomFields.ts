import type { CustomFieldEntity } from '@gymcrm/schemas';
import type { FormField } from '~/components/g/FormBuilder.vue';

/** 讀取某實體的自訂欄位定義並轉為 FormBuilder 欄位（含選項集展開）。 */
export function useCustomFields(entity: CustomFieldEntity) {
    const api = useApi();
    const fields = ref<FormField[]>([]);

    const load = async () => {
        try {
            const defs = await api.admin.fields.forEntity(entity);
            const sets = await api.admin.optionSets.list();
            fields.value = defs.map((d) => {
                const set = d.optionSetId ? sets.find((s) => s.id === d.optionSetId) : undefined;
                return {
                    key: d.key,
                    label: d.label,
                    type: d.type === 'file' ? 'text' : d.type,
                    required: d.required,
                    custom: true,
                    options: set?.values.filter((v) => v.active).map((v) => ({ value: v.value, label: v.label })),
                } as FormField;
            });
        } catch {
            fields.value = [];
        }
    };

    return { fields, load };
}
