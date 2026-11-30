<template>
  <UPage>
    <HeroStandard title="Menu">
      <div class="flex flex-col items-center gap-4 md:items-start">
        <ul class="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-white">
          <li v-for="type in MENU_DIETARY_TYPES" :key="type" class="flex items-center gap-1.5">
            <MenuDietaryBadge :type="type" />
            {{ MENU_DIETARY_LABELS[type] }}
          </li>
        </ul>
        <MenuPrintedModal />
      </div>
    </HeroStandard>

    <div class="bg-white pb-6">
      <div v-for="group in groups" :key="group.label" class="container-px container pt-10">
        <MenuGroupDivider :label="group.label" />
        <!--
          Masonry: blocks are split into two columns on md+. On mobile the column
          wrappers become `contents` and `order` restores the original menu order.
        -->
        <div class="flex flex-col pt-10 md:grid md:grid-cols-2 md:gap-x-16">
          <div
            v-for="(column, side) in group.columns"
            :key="side"
            class="contents md:flex md:flex-col md:gap-y-14"
          >
            <div
              v-for="block in column"
              :id="block.anchor ? block.pageId : undefined"
              :key="block.key"
              ref="blockRefs"
              :data-page="block.pageId"
              :style="{ order: block.order }"
              class="mb-12 scroll-mt-36 md:mb-0 lg:scroll-mt-28"
            >
              <MenuPromo v-if="block.promo" :promo="block.promo" />
              <MenuSection
                v-else-if="block.section"
                :section="block.section"
                :tilt="block.tilt"
                :item-font="block.itemFont"
              />
            </div>
          </div>
        </div>
      </div>

      <p class="container-px font-krete text-navy-400 container pt-6 text-center text-sm">
        Menu last updated {{ lastUpdated }}
      </p>
    </div>

    <MenuPageNav :pages="menu.pages" :active-id="activeId" />
  </UPage>
</template>

<script setup lang="ts">
import type { Menu, MenuPage } from '~/types/menu'
import menuData from '~/data/menu.json'

const menu = menuData as Menu
const firstPage: MenuPage | undefined = menu.pages[0]

const groups: MenuGroup[] = buildMenuGroups(menu.pages)

// e.g. "30 November 2026". UTC so server and browser render the same text.
const lastUpdated: string = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(menu.lastUpdated))

const blockRefs: Ref<HTMLElement[]> = ref([])
const activeId: Ref<string> = ref(firstPage?.id ?? '')

// Highlight whichever menu page is crossing the middle of the screen
useIntersectionObserver(
  blockRefs,
  (entries: IntersectionObserverEntry[]): void => {
    const visible = entries.find(
      (entry: IntersectionObserverEntry): boolean => entry.isIntersecting
    )
    const id = (visible?.target as HTMLElement | undefined)?.dataset.page
    if (id) activeId.value = id
  },
  { rootMargin: '-45% 0px -50% 0px' }
)

const title = 'Menu - Been Coffee food and drinks menu'
const description =
  'The Been Coffee menu — bagels, cobs, paninis, hot drinks, iced drinks and cold drinks, with vegan and very low gluten options, at our coffee shops in Willington, Derby & Long Eaton, Nottingham.'

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
})
</script>
