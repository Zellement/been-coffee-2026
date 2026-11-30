<template>
  <figure
    ref="tileRef"
    class="bg-seashell-500 overflow-hidden rounded-lg"
    :class="media.tall ? 'aspect-4/5' : 'aspect-4/3'"
  >
    <!-- Videos only load and play while on screen, to keep mobile data down -->
    <video
      v-if="isVideo"
      ref="videoRef"
      :src="isVisible ? media.src : undefined"
      :aria-label="media.alt"
      muted
      loop
      playsinline
      disablepictureinpicture
      preload="none"
      class="h-full w-full object-cover"
    />
    <NuxtImg
      v-else
      :src="media.src"
      :alt="media.alt"
      sizes="100vw md:50vw xl:640px"
      quality="80"
      loading="lazy"
      class="h-full w-full object-cover"
    />
  </figure>
</template>

<script lang="ts" setup>
import type { MenuMedia } from '~/types/menu'

const props = defineProps<{
  media: MenuMedia
}>()

const tileRef: Ref<HTMLElement | null> = ref(null)
const videoRef: Ref<HTMLVideoElement | null> = ref(null)
const isVisible: Ref<boolean> = ref(false)

const isVideo: ComputedRef<boolean> = computed((): boolean => props.media.src.endsWith('.mp4'))

useIntersectionObserver(
  tileRef,
  (entries: IntersectionObserverEntry[]): void => {
    if (!isVideo.value) return
    const inView = entries.some((entry: IntersectionObserverEntry): boolean => entry.isIntersecting)
    if (inView) isVisible.value = true
    nextTick((): void => {
      const video = videoRef.value
      if (!video) return
      if (inView) video.play().catch((): void => {})
      else video.pause()
    })
  },
  { rootMargin: '200px 0px' }
)
</script>
