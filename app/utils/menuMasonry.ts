import type { MenuItemFont, MenuMedia, MenuPage, MenuPromo, MenuSection } from '~/types/menu'

export interface MenuBlock {
  key: string
  pageId: string
  // First block of a page carries the page's anchor id for the section nav
  anchor: boolean
  order: number
  tilt: number
  itemFont?: MenuItemFont
  section?: MenuSection
  promo?: MenuPromo
}

export interface MenuColumns {
  left: MenuBlock[]
  right: MenuBlock[]
}

// Gentle, varied title tilts (degrees) to echo the printed menu
const TITLE_TILTS: number[] = [-3, -1.5, -2.5, -1, -2]

const PROMO_HEIGHT = 2.5
// A half-width 4:3 tile is roughly as tall as 11 "lines"; a 4:5 tile roughly 18
const MEDIA_HEIGHT = 11
const TALL_MEDIA_HEIGHT = 18

// Rough height in "lines", only used to balance the two columns
const estimateSectionHeight = (section: MenuSection): number => {
  const itemLines = section.items.reduce(
    (total: number, item: MenuSection['items'][number]): number =>
      total + 1.5 + (item.description ? 1 : 0) + (item.options?.length ?? 0),
    0
  )
  const mediaLines = (section.media ?? []).reduce(
    (total: number, media: MenuMedia): number =>
      total + (media.tall ? TALL_MEDIA_HEIGHT : MEDIA_HEIGHT),
    0
  )
  return 4 + (section.intro ? 2 : 0) + (section.promo ? 2.5 : 0) + itemLines + mediaLines
}

// Flatten pages into one stream, then drop each block into the shorter column.
// Keeps reading order top-to-bottom while filling the gaps a 2-col grid leaves.
export const buildMenuColumns = (pages: MenuPage[]): MenuColumns => {
  const columns: MenuColumns = { left: [], right: [] }
  const heights = { left: 0, right: 0 }
  let order = 0

  const place = (block: Omit<MenuBlock, 'order' | 'tilt'>, height: number): void => {
    const side: keyof MenuColumns = heights.left <= heights.right ? 'left' : 'right'
    columns[side].push({ ...block, order, tilt: TITLE_TILTS[order % TITLE_TILTS.length] ?? 0 })
    heights[side] += height
    order += 1
  }

  pages.forEach((page: MenuPage): void => {
    if (page.promo) {
      place(
        { key: `${page.id}-promo`, pageId: page.id, anchor: true, promo: page.promo },
        PROMO_HEIGHT
      )
    }
    page.sections.forEach((section: MenuSection, index: number): void => {
      place(
        {
          key: `${page.id}-${section.title}`,
          pageId: page.id,
          anchor: !page.promo && index === 0,
          section,
          itemFont: page.itemFont,
        },
        estimateSectionHeight(section)
      )
    })
  })

  return columns
}

export interface MenuGroup {
  label: string
  columns: MenuColumns
}

// Keep groups (Food, Drinks) separate so each gets its own heading and masonry block
export const buildMenuGroups = (pages: MenuPage[]): MenuGroup[] => {
  const labels: string[] = [...new Set(pages.map((page: MenuPage): string => page.group))]
  return labels.map(
    (label: string): MenuGroup => ({
      label,
      columns: buildMenuColumns(pages.filter((page: MenuPage): boolean => page.group === label)),
    })
  )
}
