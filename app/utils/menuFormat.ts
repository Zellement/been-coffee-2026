import type { MenuDietary } from '~/types/menu'

export const MENU_DIETARY_LABELS: Record<MenuDietary, string> = {
  v: 'Vegetarian',
  ve: 'Vegan',
  lg: 'Very low gluten',
}

export const MENU_DIETARY_TYPES: MenuDietary[] = ['v', 've', 'lg']

export const formatMenuPrice = (price: number): string => price.toFixed(2)
