export type MenuDietary = 'v' | 've' | 'lg'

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
  dietary?: MenuDietary[]
  options?: MenuOption[]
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
}

export interface MenuPage {
  id: string
  label: string
  // Pages with the same group share a masonry block under one heading (e.g. Food, Drinks)
  group: string
  promo?: MenuPromo
  sections: MenuSection[]
}

export interface Menu {
  pages: MenuPage[]
}
