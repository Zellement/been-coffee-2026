import type { H3Event } from 'h3'

interface SlotAvailability {
  time: string
  label: string
  available: boolean
}

interface SlotsResponse {
  /** False when the booking type doesn't run on this day at this location */
  open: boolean
  slots: SlotAvailability[]
}

const RATE_LIMIT = 60
const RATE_WINDOW_MS = 10 * 60 * 1000

/** "2026-12-24" -> "2026-12-25" */
const nextDate = (date: string): string => {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10)
}

const badRequest = (message: string): Error =>
  createError({ statusCode: 400, statusMessage: message })

/**
 * Free and taken start times for a one-per-slot booking type on one date, e.g.
 * GET /api/booking-slots?type=been-and-brewed&location=long-eaton&date=2026-12-24
 */
export default defineEventHandler(async (event: H3Event): Promise<SlotsResponse> => {
  const ip = getRequestIP(event, { xForwardedFor: true })
  if (isRateLimited(`slots:${ip ?? 'unknown'}`, RATE_LIMIT, RATE_WINDOW_MS)) {
    throw createError({
      statusCode: 429,
      statusMessage: 'Too many requests, please try again later',
    })
  }

  const query = getQuery(event)
  const date = typeof query.date === 'string' ? query.date : ''
  if (!isBookingTypeKey(query.type)) throw badRequest('Unknown booking type')
  if (!isBookingLocationKey(query.location)) throw badRequest('Unknown location')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw badRequest('A valid date is required')

  const type = bookingTypes[query.type]
  const location = bookingLocations[query.location]
  const rules = bookingTimeRulesFor(type, location.key)
  if (!rules?.slots) throw badRequest(`${type.label} has no fixed times at this location`)

  const fromIso = londonLocalToIso(`${date}T00:00`)
  const toIso = londonLocalToIso(`${nextDate(date)}T00:00`)
  if (!fromIso || !toIso) throw badRequest('A valid date is required')

  if (!isBookableDay(rules, date)) return { open: false, slots: [] }

  const config = useRuntimeConfig(event)
  let taken: Set<string>
  try {
    const booked = await findBookedDateTimes(
      {
        spaceId: config.contentfulSpaceId,
        environmentId: config.contentfulEnvironmentId,
        cmaToken: config.contentfulCmaAccessToken,
      },
      location.contentfulId,
      beenAndBrewedContentfulLabels,
      fromIso,
      toIso
    )
    taken = new Set(booked.map((iso: string): string => isoToLondonLocal(iso).slice(11, 16)))
  } catch (error) {
    console.error('[booking-slots] Contentful lookup failed', error)
    throw createError({
      statusCode: 502,
      statusMessage: 'We could not check availability, please try again',
    })
  }

  const now = Date.now()
  return {
    open: true,
    slots: rules.slots.map((time: string): SlotAvailability => {
      const local = `${date}T${time}`
      const iso = londonLocalToIso(local)
      const tooSoon =
        !iso || bookingTypeTimeError(type, rules, local, new Date(iso).getTime(), now) !== null
      return { time, label: formatSlotTime(time), available: !tooSoon && !taken.has(time) }
    }),
  }
})
