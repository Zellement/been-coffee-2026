<template>
  <aside
    class="rounded-lg px-4 py-3"
    :class="
      promo.tone === 'tuscany' ? 'bg-tuscany-500 text-white' : 'bg-butterscotch-400 text-navy-500'
    "
  >
    <p class="font-riverside text-lg leading-tight uppercase">{{ promo.title }}</p>
    <p class="font-krete text-sm">{{ promo.text }}</p>
  </aside>
</template>

<script lang="ts" setup>
import type { MenuPromo } from '~/types/menu'

defineProps<{
  promo: MenuPromo
}>()
</script>
