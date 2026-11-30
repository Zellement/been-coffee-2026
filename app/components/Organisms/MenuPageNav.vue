<template>
  <nav
    aria-label="Menu sections"
    class="bg-seashell-200/95 border-navy-100 sticky bottom-0 z-40 border-t backdrop-blur"
  >
    <ul
      ref="listRef"
      class="container-px container flex [scrollbar-width:none] gap-2 overflow-x-auto py-3 md:justify-center"
    >
      <li v-for="page in pages" :key="page.id" class="shrink-0">
        <a
          :href="`#${page.id}`"
          :data-id="page.id"
          class="font-riverside block rounded-full px-4 py-2 text-sm uppercase transition-colors"
          :class="
            page.id === activeId
              ? 'bg-tuscany-500 text-white'
              : 'text-navy-500 hover:bg-tuscany-50 bg-white'
          "
          :aria-current="page.id === activeId ? 'location' : undefined"
        >
          {{ page.label }}
        </a>
      </li>
    </ul>
  </nav>
</template>

<script lang="ts" setup>
import type { MenuPage } from '~/types/menu'

const props = defineProps<{
  pages: MenuPage[]
  activeId: string
}>()

const listRef: Ref<HTMLUListElement | null> = ref(null)

// Keep the active pill visible in the scrollable bar on small screens
watch(
  (): string => props.activeId,
  (id: string): void => {
    const list = listRef.value
    const link = list?.querySelector<HTMLElement>(`[data-id="${id}"]`)
    if (!list || !link) return
    list.scrollTo({
      left: link.offsetLeft - list.clientWidth / 2 + link.clientWidth / 2,
      behavior: 'smooth',
    })
  }
)
</script>
