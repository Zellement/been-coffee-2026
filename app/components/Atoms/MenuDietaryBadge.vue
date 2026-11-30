<template>
  <abbr
    :title="MENU_DIETARY_LABELS[type]"
    class="font-riverside inline-flex size-5 shrink-0 items-center justify-center rounded-full pb-px text-[0.6rem] leading-none text-white uppercase no-underline"
    :class="type === 'lg' ? 'bg-purple-700' : 'bg-green-600'"
  >
    {{ type }}
  </abbr>
</template>

<script lang="ts" setup>
import type { MenuDietary } from '~/types/menu'

defineProps<{
  type: MenuDietary
}>()
</script>
