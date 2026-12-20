interface ContentfulConfig {
  spaceId: string
  environmentId: string
  cmaToken: string
}

export interface NewTableBooking {
  bookingTypeLabel: string
  /** Only set for booking types that ask about gift cards */
  hasGiftCard: boolean | null
  name: string
  email: string
  phone: string
  dateTimeIso: string
  people: number
  details: string
  locationId: string
}

interface ContentfulEntryResponse {
  sys: { id: string; version: number; archivedAt?: string }
}

interface ContentfulEntriesResponse {
  items: { fields: { dateTime?: Record<string, string> } }[]
}

/** Thrown when a one-per-slot booking's slot is already held by another booking */
export class SlotTakenError extends Error {
  constructor() {
    super('Slot already booked')
    this.name = 'SlotTakenError'
  }
}

const MAX_SLOT_ATTEMPTS = 5

const statusOf = (error: unknown): number | undefined =>
  (error as { statusCode?: number; response?: { status?: number } }).statusCode ??
  (error as { response?: { status?: number } }).response?.status

const LOCALE = 'en-GB'
const CMA_BASE = 'https://api.contentful.com'

const detailsToRichText = (details: string): Record<string, unknown> => ({
  nodeType: 'document',
  data: {},
  content: details
    .split(/\n+/)
    .map((line: string): string => line.trim())
    .filter((line: string): boolean => line.length > 0)
    .map(
      (line: string): Record<string, unknown> => ({
        nodeType: 'paragraph',
        data: {},
        content: [{ nodeType: 'text', value: line, marks: [], data: {} }],
      })
    ),
})

const entriesUrlFor = (config: ContentfulConfig): string =>
  `${CMA_BASE}/spaces/${config.spaceId}/environments/${config.environmentId}/entries`

const headersFor = (config: ContentfulConfig): Record<string, string> => ({
  Authorization: `Bearer ${config.cmaToken}`,
  'Content-Type': 'application/vnd.contentful.management.v1+json',
})

/**
 * Start times of live (not archived) bookings of the given types at a location between two ISO
 * instants, as ISO strings. Uses the Management API so drafts count as well as published entries,
 * which covers bookings staff are part-way through adding in Contentful.
 */
export const findBookedDateTimes = async (
  config: ContentfulConfig,
  locationId: string,
  bookingTypeLabels: string[],
  fromIso: string,
  toIso: string
): Promise<string[]> => {
  const response = await $fetch<ContentfulEntriesResponse>(entriesUrlFor(config), {
    headers: headersFor(config),
    query: {
      content_type: 'tableBooking',
      'fields.location.sys.id': locationId,
      'fields.bookingType[in]': bookingTypeLabels.join(','),
      'fields.dateTime[gte]': fromIso,
      'fields.dateTime[lt]': toIso,
      'sys.archivedAt[exists]': false,
      select: 'fields.dateTime',
      limit: 100,
    },
  })
  return response.items
    .map(
      (item: ContentfulEntriesResponse['items'][number]): string | undefined =>
        item.fields.dateTime?.[LOCALE]
    )
    .filter((value: string | undefined): value is string => Boolean(value))
}

/**
 * Creates the entry under a fixed ID. Contentful only creates on PUT when the ID is free; if it is
 * held it answers 409 because no version was sent, so of two people booking at once only one gets
 * the slot. An ID held by an archived (cancelled) booking is skipped for the next one in the chain.
 */
const createUnderSlotId = async (
  config: ContentfulConfig,
  slotIdFor: (attempt: number) => string,
  fields: Record<string, Record<string, unknown>>
): Promise<ContentfulEntryResponse> => {
  const entriesUrl = entriesUrlFor(config)
  const headers = headersFor(config)

  for (let attempt = 0; attempt < MAX_SLOT_ATTEMPTS; attempt++) {
    const entryUrl = `${entriesUrl}/${slotIdFor(attempt)}`
    try {
      return await $fetch<ContentfulEntryResponse>(entryUrl, {
        method: 'PUT',
        headers: { ...headers, 'X-Contentful-Content-Type': 'tableBooking' },
        body: { fields },
      })
    } catch (error) {
      if (statusOf(error) !== 409) throw error
      const existing = await $fetch<ContentfulEntryResponse>(entryUrl, { headers })
      if (!existing.sys.archivedAt) throw new SlotTakenError()
    }
  }
  throw new SlotTakenError()
}

/**
 * Creates a tableBooking entry and publishes it, so the staff dashboard (which reads published
 * entries through the delivery API) picks it up. Pass `slotIdFor` for one-per-slot bookings so the
 * entry is created under the slot's fixed ID. Returns the new entry id.
 */
export const createTableBookingEntry = async (
  config: ContentfulConfig,
  booking: NewTableBooking,
  slotIdFor?: (attempt: number) => string
): Promise<string> => {
  const entriesUrl = entriesUrlFor(config)
  const headers = headersFor(config)

  const fields: Record<string, Record<string, unknown>> = {
    name: { [LOCALE]: booking.name },
    email: { [LOCALE]: booking.email },
    location: { [LOCALE]: { sys: { type: 'Link', linkType: 'Entry', id: booking.locationId } } },
    dateTime: { [LOCALE]: booking.dateTimeIso },
    people: { [LOCALE]: booking.people },
    bookingType: { [LOCALE]: booking.bookingTypeLabel },
  }
  if (booking.hasGiftCard !== null) fields.hasGiftCard = { [LOCALE]: booking.hasGiftCard }
  if (booking.phone) fields.telephone = { [LOCALE]: booking.phone }
  if (booking.details) fields.details = { [LOCALE]: detailsToRichText(booking.details) }

  const created = slotIdFor
    ? await createUnderSlotId(config, slotIdFor, fields)
    : await $fetch<ContentfulEntryResponse>(entriesUrl, {
        method: 'POST',
        headers: { ...headers, 'X-Contentful-Content-Type': 'tableBooking' },
        body: { fields },
      })

  try {
    await $fetch(`${entriesUrl}/${created.sys.id}/published`, {
      method: 'PUT',
      headers: { ...headers, 'X-Contentful-Version': String(created.sys.version) },
    })
  } catch (error) {
    // Don't leave an unpublished draft holding the slot: staff can't see it on the dashboard
    await $fetch(`${entriesUrl}/${created.sys.id}`, {
      method: 'DELETE',
      headers: { ...headers, 'X-Contentful-Version': String(created.sys.version) },
    }).catch((cleanupError: unknown): void =>
      console.error('[table-booking] Could not remove unpublished draft', cleanupError)
    )
    throw error
  }

  return created.sys.id
}
