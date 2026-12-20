export type BookingLocationKey = 'willington' | 'long-eaton'

export interface BookingLocation {
  key: BookingLocationKey
  name: string
  postcode: string
  contentfulId: string
}

export type BookingTypeKey = 'table' | 'been-and-brewed'

export interface BookingTimeRules {
  /** Earliest start time of day, London "HH:mm" */
  earliestTime?: string
  /** Latest start time of day, London "HH:mm" */
  latestTime?: string
  minHoursAhead?: number
  /** Fixed start times, London "HH:mm". When set, these are the only times that can be booked. */
  slots?: string[]
  /** Days of the week it runs, 0 = Sunday to 6 = Saturday. Leave out for every day. */
  days?: number[]
  /** Only one booking of this type per slot at a location */
  onePerSlot?: boolean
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

const BEEN_AND_BREWED_SLOTS: string[] = ['13:30', '14:30']

export const bookingTypes: Record<BookingTypeKey, BookingType> = {
  table: {
    key: 'table',
    label: 'Table',
    availability: {
      willington: {},
      'long-eaton': {},
    },
  },
  'been-and-brewed': {
    key: 'been-and-brewed',
    label: 'Been & Brewed',
    availability: {
      willington: {
        slots: BEEN_AND_BREWED_SLOTS,
        days: [1, 2, 3, 4],
        minHoursAhead: 24,
        onePerSlot: true,
      },
      'long-eaton': { slots: BEEN_AND_BREWED_SLOTS, minHoursAhead: 24, onePerSlot: true },
    },
  },
}

/**
 * Every bookingType value Contentful may hold for Been & Brewed. The old label stays so
 * bookings made before the rename still count when checking whether a slot is taken.
 */
export const beenAndBrewedContentfulLabels: string[] = [
  'Been & Brewed',
  'Been & Brewed Afternoon Tea',
]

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
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** "13:30" -> "1:30pm" */
export const formatSlotTime = (time: string): string => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  const suffix = hours >= 12 ? 'pm' : 'am'
  const hour12 = hours % 12 || 12
  return minutes ? `${hour12}:${String(minutes).padStart(2, '0')}${suffix}` : `${hour12}${suffix}`
}

/** Day of the week (0 = Sunday) for a London "YYYY-MM-DD..." value */
export const dayOfWeek = (local: string): number => {
  const [year = 0, month = 1, day = 1] = local.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

/** Whether a booking type runs on the date of a London "YYYY-MM-DD..." value */
export const isBookableDay = (rules: BookingTimeRules, local: string): boolean =>
  !rules.days || rules.days.includes(dayOfWeek(local))

/** e.g. "Monday to Thursday", or null when it runs every day */
export const bookableDaysLabel = (rules: BookingTimeRules): string | null => {
  const days = rules.days
  if (!days || days.length === 7) return null
  const sorted = [...days].sort((a: number, b: number): number => a - b)
  const isRun = sorted.every(
    (day: number, index: number): boolean => index === 0 || day === sorted[index - 1]! + 1
  )
  if (isRun && sorted.length > 2) {
    return `${DAY_NAMES[sorted[0]!]} to ${DAY_NAMES[sorted[sorted.length - 1]!]}`
  }
  return sorted.map((day: number): string => DAY_NAMES[day]!).join(', ')
}

/**
 * The Contentful entry ID a one-per-slot booking is saved under, e.g.
 * "been-and-brewed-long-eaton-20261224-1330". Contentful refuses a second entry with the same
 * ID, which is what stops two people booking the same slot at the same moment. `attempt` moves
 * on to "...-r1", "...-r2" when an earlier ID is held by a cancelled (archived) booking.
 */
export const slotEntryId = (
  type: BookingTypeKey,
  location: BookingLocationKey,
  local: string,
  attempt: number = 0
): string => {
  const base = `${type}-${location}-${local.slice(0, 10).replaceAll('-', '')}-${local.slice(11, 16).replace(':', '')}`
  return attempt ? `${base}-r${attempt}` : base
}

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
  if (!isBookableDay(rules, local)) {
    return `${type.label} is only available ${bookableDaysLabel(rules)}`
  }
  if (rules.slots && !rules.slots.includes(time)) {
    return `${type.label} can only be booked at ${rules.slots.map(formatSlotTime).join(' or ')}`
  }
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
