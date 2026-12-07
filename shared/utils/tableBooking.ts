export type BookingLocationKey = 'willington' | 'long-eaton'

export interface BookingLocation {
  key: BookingLocationKey
  name: string
  postcode: string
  contentfulId: string
}

export type BookingTypeKey = 'table' | 'afternoon-tea'

export interface BookingTimeRules {
  /** Earliest start time of day, London "HH:mm" */
  earliestTime?: string
  /** Latest start time of day, London "HH:mm" */
  latestTime?: string
  minHoursAhead?: number
}

export interface BookingType {
  key: BookingTypeKey
  label: string
  /** Locations offering this type, each with its own time rules. Leave a location out to hide it there. */
  availability: Partial<Record<BookingLocationKey, BookingTimeRules>>
}

export interface TableBookingPayload {
  bookingType: BookingTypeKey
  hasGiftCard: boolean
  name: string
  email: string
  phone: string
  dateTime: string
  people: number
  details: string
  location: BookingLocationKey
  website: string
  turnstileToken: string
}

export const bookingLocations: Record<BookingLocationKey, BookingLocation> = {
  willington: {
    key: 'willington',
    name: 'Willington',
    postcode: 'DE65',
    contentfulId: 'LRgSzXGPkfFfp0j7YQoPU',
  },
  'long-eaton': {
    key: 'long-eaton',
    name: 'Long Eaton',
    postcode: 'NG10',
    contentfulId: '2QkbTXsJQlcWg0F5gLVoCj',
  },
}

export const bookingTypes: Record<BookingTypeKey, BookingType> = {
  table: {
    key: 'table',
    label: 'Table',
    availability: {
      willington: {},
      'long-eaton': {},
    },
  },
  'afternoon-tea': {
    key: 'afternoon-tea',
    label: 'Been & Brewed Afternoon Tea',
    availability: {
      'long-eaton': { earliestTime: '14:00', latestTime: '16:00', minHoursAhead: 24 },
    },
  },
}

export const bookingLimits = {
  minPeople: 1,
  maxPeople: 8,
  maxDaysAhead: 180,
  maxNameLength: 100,
  maxDetailsLength: 1000,
  maxPhoneLength: 30,
} as const

export const emailPattern: RegExp = /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/

export const isBookingLocationKey = (value: unknown): value is BookingLocationKey =>
  typeof value === 'string' && value in bookingLocations

export const isBookingTypeKey = (value: unknown): value is BookingTypeKey =>
  typeof value === 'string' && value in bookingTypes

export const bookingTypesFor = (location: BookingLocationKey): BookingType[] =>
  Object.values(bookingTypes).filter(
    (type: BookingType): boolean => type.availability[location] !== undefined
  )

/** The time rules for a booking type at a location, or null if it isn't offered there. */
export const bookingTimeRulesFor = (
  type: BookingType,
  location: BookingLocationKey
): BookingTimeRules | null => type.availability[location] ?? null

const HOUR_MS = 60 * 60 * 1000

/**
 * Checks a booking time against a booking type's rules at one location. `local` is the London wall-clock
 * "YYYY-MM-DDTHH:mm" value; `bookingTimeMs` and `nowMs` are epoch milliseconds.
 * Returns a message for the customer, or null when the time is allowed.
 */
export const bookingTypeTimeError = (
  type: BookingType,
  rules: BookingTimeRules,
  local: string,
  bookingTimeMs: number,
  nowMs: number
): string | null => {
  const time = local.slice(11, 16)
  if (rules.earliestTime && time < rules.earliestTime) {
    return `${type.label} can be booked from ${rules.earliestTime}`
  }
  if (rules.latestTime && time > rules.latestTime) {
    return `The latest start time for ${type.label} is ${rules.latestTime}`
  }
  if (rules.minHoursAhead && bookingTimeMs < nowMs + rules.minHoursAhead * HOUR_MS) {
    return `${type.label} must be booked at least ${rules.minHoursAhead} hours in advance`
  }
  return null
}
