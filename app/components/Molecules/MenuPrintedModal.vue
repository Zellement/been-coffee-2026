<template>
  <UModal fullscreen title="Printed menu">
    <UButtonDefault color="secondary"> View printed menu </UButtonDefault>

    <template #body>
      <UCarousel
        v-slot="{ item }"
        :items="pages"
        :ui="{ item: 'basis-full' }"
        arrows
        dots
        class="mx-auto w-full max-w-3xl"
      >
        <img :src="item.src" :alt="item.alt" class="h-auto w-full rounded-lg bg-white" />
      </UCarousel>
    </template>
  </UModal>
</template>

<script lang="ts" setup>
const pages: ImageryItem[] = [1, 2, 3, 4, 5, 6].map(
  (page: number): ImageryItem => ({
    src: `/media/menus/0${page}.png`,
    alt: `Been Coffee printed menu, page ${page}`,
  })
)
</script>
