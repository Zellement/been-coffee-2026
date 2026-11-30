export type MenuDietary = 'v' | 've' | 'lg'

export type MenuItemFont = 'riverside' | 'krete'

export interface MenuPromo {
  title: string
  text: string
  tone?: 'butterscotch' | 'tuscany'
}

export interface MenuOption {
  name: string
  price?: number
  dietary?: MenuDietary[]
}

export interface MenuItem {
  name: string
  eyebrow?: string
  price?: number
  size?: string
  description?: string
  note?: string
  // Compact, right-aligned line for minor extras such as sauces
  small?: boolean
  dietary?: MenuDietary[]
  options?: MenuOption[]
}

// A photo or .mp4 video shown as its own tile straight after a section
export interface MenuMedia {
  src: string
  alt: string
  // Portrait crop (4:5) instead of the default landscape (4:3)
  tall?: boolean
}

export interface MenuSection {
  title: string
  subtitle?: string
  size?: string
  price?: number
  illustration?: string
  logo?: string
  intro?: string
  items: MenuItem[]
  promo?: MenuPromo
  media?: MenuMedia[]
}

export interface MenuPage {
  id: string
  label: string
  // Pages with the same group share a masonry block under one heading (e.g. Food, Drinks)
  group: string
  // Font for item names: Riverside (default, like the food pages) or Krete (like the drinks pages)
  itemFont?: MenuItemFont
  promo?: MenuPromo
  sections: MenuSection[]
}

export interface Menu {
  // ISO date (YYYY-MM-DD), shown as a footnote under the menu
  lastUpdated: string
  pages: MenuPage[]
}
