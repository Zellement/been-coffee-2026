<template>
  <li class="py-3">
    <p v-if="item.eyebrow" class="font-riverside text-tuscany-500 text-sm uppercase">
      {{ item.eyebrow }}
    </p>
    <div class="flex items-baseline gap-2">
      <h4
        class="flex flex-1 flex-wrap items-center gap-x-1.5 gap-y-1"
        :class="isSimple ? 'font-krete text-base' : 'font-riverside text-lg uppercase'"
      >
        {{ item.name }}
        <MenuDietaryBadge v-for="tag in item.dietary" :key="tag" :type="tag" />
      </h4>
      <span v-if="item.size" class="font-riverside text-navy-300 text-sm uppercase">
        {{ item.size }}
      </span>
      <span
        v-if="item.price !== undefined"
        class="font-riverside text-tuscany-500 min-w-12 text-right text-lg"
      >
        {{ formatMenuPrice(item.price) }}
      </span>
    </div>
    <p v-if="item.description" class="font-krete text-navy-400 text-base leading-snug">
      {{ item.description }}
    </p>
    <ul v-if="item.options?.length" class="mt-1 flex flex-col gap-1">
      <li
        v-for="option in item.options"
        :key="option.name"
        class="font-krete flex items-center gap-1.5 text-base"
      >
        <span>{{ option.name }}</span>
        <MenuDietaryBadge v-for="tag in option.dietary" :key="tag" :type="tag" />
        <span v-if="option.price !== undefined" class="font-riverside text-tuscany-500 ml-auto">
          {{ formatMenuPrice(option.price) }}
        </span>
      </li>
    </ul>
    <p
      v-if="item.note"
      class="bg-navy-500 text-butterscotch-500 mt-1 inline-block rounded px-1.5 py-0.5 text-xs tracking-wide uppercase"
    >
      {{ item.note }}
    </p>
  </li>
</template>

<script lang="ts" setup>
import type { MenuItem } from '~/types/menu'

const props = defineProps<{
  item: MenuItem
}>()

// Name-only lines (tea flavours, shake flavours) read as a plain list, not headings
const isSimple: ComputedRef<boolean> = computed(
  (): boolean =>
    props.item.price === undefined && !props.item.description && !props.item.options?.length
)
</script>
