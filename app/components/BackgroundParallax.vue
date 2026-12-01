<script setup lang="ts">
import { usePointerParallax } from '@/composables/usePointerParallax';

interface Props {
  /** Max shift along each axis, in px. */
  distance?: number;
  /** Pattern class from `assets/styles/patterns.css`. */
  pattern?: string;
}

const props = withDefaults(defineProps<Props>(), {
  distance: 16,
  pattern: 'pattern-swamp',
});

const { style } = usePointerParallax({ distance: props.distance });
</script>

<template>
  <!-- Декоративный слой: сидит за контентом main (у него свой stacking context),
       клипается собственным overflow, чтобы раздутый слой не давал скролла. -->
  <div class="pointer-events-none absolute inset-0 -z-1 overflow-hidden" aria-hidden="true">
    <div class="parallax-layer absolute -inset-8" :class="pattern" :style="style" />
  </div>
</template>
