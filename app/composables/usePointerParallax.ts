import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import {
  type ParallaxPoint,
  approach,
  isSettled,
  normalizePointer,
  toTranslate,
} from '@/utils/parallax';

export interface PointerParallaxOptions {
  /** Max shift along each axis, in px. */
  distance?: number;
  /** Follow stiffness, 0..1 per 60fps frame. */
  ease?: number;
}

const FRAME_MS = 1000 / 60;
const MAX_DELTA_MS = 64;

/**
 * Follows the mouse across the viewport and exposes a smoothed `transform`.
 *
 * Mouse only: touch pointers are ignored, so dragging on a phone never
 * jerks the background. Respects `prefers-reduced-motion` — the layer simply
 * stays put instead of animating. The rAF loop stops as soon as the layer
 * reaches the pointer, so an idle page costs nothing.
 */
export function usePointerParallax(options: PointerParallaxOptions = {}) {
  const distance = options.distance ?? 16;
  const ease = Math.min(1, Math.max(0, options.ease ?? 0.09));

  const current = ref<ParallaxPoint>({ x: 0, y: 0 });
  const target = ref<ParallaxPoint>({ x: 0, y: 0 });

  let frame = 0;
  let lastTime = 0;
  let enabled = false;
  let motionQuery: MediaQueryList | null = null;

  const style = computed(() => ({ transform: toTranslate(current.value, distance) }));

  function schedule(): void {
    if (!enabled || frame !== 0) return;
    frame = requestAnimationFrame(tick);
  }

  function tick(time: number): void {
    frame = 0;

    // Normalize the step so the easing feels the same on 60Hz and 120Hz screens.
    const delta = lastTime === 0 ? FRAME_MS : Math.min(MAX_DELTA_MS, time - lastTime);
    lastTime = time;

    const amount = 1 - (1 - ease) ** (delta / FRAME_MS);
    current.value = approach(current.value, target.value, amount);

    if (isSettled(current.value, target.value)) {
      current.value = { x: target.value.x, y: target.value.y };
      lastTime = 0;
      return;
    }

    schedule();
  }

  function moveTo(point: ParallaxPoint): void {
    target.value = point;
    schedule();
  }

  function onPointerMove(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    moveTo(normalizePointer(event.clientX, event.clientY, window.innerWidth, window.innerHeight));
  }

  /** Pointer left the window (or focus was lost) — drift back to the center. */
  function onPointerLeave(event: PointerEvent): void {
    if (event.pointerType === 'touch' || event.relatedTarget) return;
    moveTo({ x: 0, y: 0 });
  }

  function onWindowBlur(): void {
    moveTo({ x: 0, y: 0 });
  }

  function enable(): void {
    if (enabled || typeof window === 'undefined') return;
    enabled = true;
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerout', onPointerLeave, { passive: true });
    window.addEventListener('blur', onWindowBlur);
  }

  function disable(): void {
    if (!enabled) return;
    enabled = false;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerout', onPointerLeave);
    window.removeEventListener('blur', onWindowBlur);
    if (frame !== 0) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    lastTime = 0;
  }

  /** Reduced motion pins the layer to the center and parks the listeners. */
  function syncMotionPreference(): void {
    if (motionQuery?.matches) {
      disable();
      current.value = { x: 0, y: 0 };
      target.value = { x: 0, y: 0 };
      return;
    }
    enable();
  }

  onMounted(() => {
    motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    motionQuery.addEventListener('change', syncMotionPreference);
    syncMotionPreference();
  });

  onBeforeUnmount(() => {
    disable();
    motionQuery?.removeEventListener('change', syncMotionPreference);
    motionQuery = null;
  });

  return { current, target, style };
}
