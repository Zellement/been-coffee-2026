<template>
  <section class="flex flex-col">
    <header class="flex items-center gap-4">
      <img
        v-if="section.illustration"
        :src="section.illustration"
        alt=""
        loading="lazy"
        class="h-auto max-h-20 w-auto max-w-24 shrink-0 md:max-h-24 md:max-w-32"
      />
      <div class="flex flex-1 items-center gap-2">
        <!-- Title and subtitle tilt together, like the printed menu -->
        <div class="flex-1 origin-left" :style="{ transform: `rotate(${tilt}deg)` }">
          <h3 class="font-riverside text-tuscany-500 text-2xl leading-[0.95] uppercase">
            {{ section.title }}
          </h3>
          <p
            v-if="section.subtitle"
            class="font-riverside text-butterscotch-600 mt-1 text-sm leading-tight uppercase"
          >
            {{ section.subtitle }}
          </p>
        </div>
        <span v-if="section.size" class="font-riverside text-navy-300 text-sm uppercase">
          {{ section.size }}
        </span>
        <span v-if="section.price !== undefined" class="font-riverside text-tuscany-500 text-xl">
          {{ formatMenuPrice(section.price) }}
        </span>
      </div>
      <img
        v-if="section.logo"
        :src="section.logo"
        alt=""
        loading="lazy"
        class="size-14 shrink-0 rounded-full object-cover"
      />
    </header>

    <p v-if="section.intro" class="font-krete text-navy-500 mt-2 text-base">
      {{ section.intro }}
    </p>

    <ul class="divide-navy-100 text-navy-500 divide-y">
      <MenuItemRow v-for="item in section.items" :key="item.name" :item="item" :font="itemFont" />
    </ul>

    <MenuPromo v-if="section.promo" :promo="section.promo" class="mt-3" />

    <!-- Product photos/videos sit straight under their own list -->
    <MenuMediaTile v-for="media in section.media" :key="media.src" :media="media" class="mt-6" />
  </section>
</template>

<script lang="ts" setup>
import type { MenuItemFont, MenuSection } from '~/types/menu'

withDefaults(
  defineProps<{
    section: MenuSection
    tilt?: number
    itemFont?: MenuItemFont
  }>(),
  { tilt: -2, itemFont: 'riverside' }
)
</script>
