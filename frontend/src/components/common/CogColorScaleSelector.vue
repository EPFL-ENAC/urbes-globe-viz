<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { validColorScaleRange } from "@/utils/cogColorScale";
import type { ColorScaleMode, ColorScaleRange } from "@/utils/cogColorScale";

const props = defineProps<{
  mode: ColorScaleMode;
  range: ColorScaleRange;
  regionLabel?: string;
  unit?: string;
}>();
const emit = defineEmits<{
  "update:mode": [mode: ColorScaleMode];
  apply: [range: ColorScaleRange];
}>();
const modes = [
  { value: "global", label: "Global" },
  { value: "local", label: "Local" },
  { value: "custom", label: "Custom" },
] as const;
const minInput = ref<string | number>(0);
const maxInput = ref<string | number>(1);
watch(() => [props.mode, props.range[0], props.range[1]], () => {
  minInput.value = props.range[0];
  maxInput.value = props.range[1];
}, { immediate: true });
const draft = computed<ColorScaleRange | null>(() => {
  if (String(minInput.value).trim() === "" || String(maxInput.value).trim() === "") return null;
  const range: ColorScaleRange = [Number(minInput.value), Number(maxInput.value)];
  return validColorScaleRange(range) ? range : null;
});
function apply() {
  if (draft.value) emit("apply", draft.value);
}
</script>

<template>
  <div class="scale-selector map-control">
    <div class="map-micro-label">Colour scale</div>
    <div class="scale-modes" role="group" aria-label="Colour scale mode">
      <button
        v-for="item in modes" :key="item.value" type="button" class="map-chip"
        :class="{ active: mode === item.value }" :aria-pressed="mode === item.value"
        @click="emit('update:mode', item.value)"
      >{{ item.label }}</button>
    </div>
    <div v-if="mode === 'local'" class="scale-note" aria-live="polite">
      {{ regionLabel ? `Local: ${regionLabel}` : 'Global range — zoom into a configured region' }}
    </div>
    <form v-if="mode === 'custom'" class="scale-form" @submit.prevent="apply">
      <label>Min {{ unit ? `(${unit})` : '' }}<input v-model="minInput" type="number" step="any" required /></label>
      <label>Max {{ unit ? `(${unit})` : '' }}<input v-model="maxInput" type="number" step="any" required /></label>
      <button class="map-chip" type="submit" :disabled="!draft">Apply</button>
      <span v-if="!draft" class="scale-error" role="status">Min must be less than max.</span>
    </form>
  </div>
</template>

<style scoped>
.scale-selector { padding: 8px 10px; font-size: 11px; }
.scale-modes { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
.scale-modes .map-chip { flex: 1; padding: 4px 5px; }
.scale-note { margin-top: 7px; line-height: 1.3; }
.scale-form { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
.scale-form label { display: flex; flex-direction: column; min-width: 0; gap: 3px; }
.scale-form input { min-width: 0; width: 100%; color: inherit; background: transparent; border: 1px solid var(--color-border-strong); padding: 4px; }
.scale-form button, .scale-error { grid-column: 1 / -1; }
.scale-form button:disabled { opacity: 0.5; cursor: not-allowed; }
@media (max-width: 1023px) {
  .scale-selector { padding: 6px 8px; font-size: 12px; }
  .scale-modes { row-gap: 12px; }
}
</style>
