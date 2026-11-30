<template>
  <div class="flex items-center gap-3 md:gap-5">
    <span class="text-navy-500 text-lg" aria-hidden="true">✱</span>
    <span class="bg-butterscotch-500 h-0.5 flex-1" aria-hidden="true" />
    <h2>
      <DualLineText
        :text="label"
        level="span"
        class="text-navy-500 text-3xl"
        outline-class="after:text-butterscotch-500"
      />
    </h2>
    <span class="bg-butterscotch-500 h-0.5 flex-1" aria-hidden="true" />
    <span class="text-navy-500 text-lg" aria-hidden="true">✱</span>
  </div>
</template>

<script lang="ts" setup>
defineProps<{
  label: string
}>()
</script>
