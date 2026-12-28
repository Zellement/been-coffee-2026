<template>
  <div class="w-full max-w-md">
    <h2 class="flex flex-col">
      <DualLineText class="text-xl" :text="`Book a table at`" level="span" />
      <DualLineText
        class="text-tuscany-500 -mt-1 mb-4 text-2xl"
        :text="` ${locationName}`"
        level="span"
      />
    </h2>
    <UForm
      :validate="validate"
      :state="state"
      :class="hasFormSent"
      class="flex flex-col items-stretch gap-2"
      @submit="submitForm"
    >
      <UFormField v-if="availableTypes.length > 1" name="bookingType">
        <URadioGroup
          v-model="state.bookingType"
          legend="What would you like to book? *"
          :items="bookingTypeItems"
        />
      </UFormField>
      <UFormField label="Name *" name="name">
        <UInput
          v-model="state.name"
          class="w-full"
          placeholder="Enter your name"
          autocomplete="name"
        />
      </UFormField>
      <UFormField label="Email *" name="email">
        <UInput
          v-model="state.email"
          class="w-full"
          placeholder="Enter your email"
          type="email"
          autocomplete="email"
        />
      </UFormField>
      <UFormField label="Phone" name="phone">
        <UInput
          v-model="state.phone"
          class="w-full"
          placeholder="Optional"
          type="tel"
          autocomplete="tel"
        />
      </UFormField>
      <template v-if="hasSlots">
        <UFormField label="Date *" name="slotDate" :help="dateTimeHelp" :error="slotDateMessage">
          <UInput
            v-model="slotDate"
            class="w-full"
            type="date"
            :min="minDateTime.slice(0, 10)"
            :loading="slotsLoading"
          />
        </UFormField>
        <UFormField v-if="showTimes" label="Time *" name="dateTime">
          <URadioGroup v-model="slotTime" orientation="horizontal" :items="slotItems" />
        </UFormField>
      </template>
      <UFormField v-else label="Date &amp; time *" name="dateTime" :help="dateTimeHelp">
        <UInput v-model="state.dateTime" class="w-full" type="datetime-local" :min="minDateTime" />
      </UFormField>
      <UFormField v-if="isBeenAndBrewed" name="hasGiftCard">
        <UCheckbox v-model="state.hasGiftCard" label="I have a Been & Brewed gift card" required />
      </UFormField>
      <UFormField label="Number of people *" name="people">
        <UInput
          v-model="state.people"
          class="w-full"
          type="number"
          :min="bookingLimits.minPeople"
          :max="bookingLimits.maxPeople"
        />
      </UFormField>
      <UFormField label="More information" name="details">
        <UTextarea
          v-model="state.details"
          class="w-full"
          placeholder="Anything we should know? e.g. high chair, birthday, accessibility"
          :maxlength="bookingLimits.maxDetailsLength"
        />
      </UFormField>

      <!-- Honeypot: hidden from people and screen readers; bots tend to fill it in -->
      <div class="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label :for="honeypotId">Website</label>
        <UInput :id="honeypotId" v-model="state.website" tabindex="-1" autocomplete="off" />
      </div>

      <TurnstileWidget ref="turnstile" v-model="state.turnstileToken" class="mt-2" />

      <p class="mt-4 text-sm">
        By submitting this form, you agree to our
        <a href="/privacy-policy" class="text-tuscany-500 underline">privacy policy</a> and to be
        contacted by Been Coffee regarding your reservation.
      </p>
      <UButton class="btn mt-4 self-end" type="submit" :loading="sending">
        {{ isBeenAndBrewed ? 'Book Been & Brewed' : 'Book table' }}
      </UButton>
    </UForm>
    <div
      v-if="errorMessage"
      role="alert"
      class="mt-8 rounded bg-red-700 px-2 py-1 text-center text-white"
    >
      {{ errorMessage }}
    </div>
    <div
      v-if="success"
      ref="completeMessage"
      class="mt-8 scroll-m-10 rounded bg-green-700 px-4 py-3 text-white"
    >
      <p class="text-center">
        Thank you, your {{ isBeenAndBrewed ? 'Been & Brewed' : 'table' }} is booked! We've sent a
        confirmation to your email.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { FormError } from '@nuxt/ui'

interface Props {
  location: BookingLocationKey
}

interface BookingFormState {
  bookingType: BookingTypeKey
  hasGiftCard: boolean
  name: string
  email: string
  phone: string
  dateTime: string
  people: string
  details: string
  website: string
  turnstileToken: string
}

interface BookingTypeItem {
  label: string
  value: BookingTypeKey
}

interface SlotItem {
  label: string
  value: string
  disabled: boolean
}

interface SlotAvailability {
  time: string
  label: string
  available: boolean
}

interface SlotsResponse {
  open: boolean
  slots: SlotAvailability[]
}

interface TurnstileWidgetInstance {
  reset: () => void
}

const props = defineProps<Props>()

const honeypotId = useId()
const locationName = computed((): string => bookingLocations[props.location].name)

const availableTypes = computed((): BookingType[] => bookingTypesFor(props.location))
const bookingTypeItems = computed((): BookingTypeItem[] =>
  availableTypes.value.map(
    (type: BookingType): BookingTypeItem => ({ label: type.label, value: type.key })
  )
)

const state: BookingFormState = reactive({
  bookingType: 'table',
  hasGiftCard: false,
  name: '',
  email: '',
  phone: '',
  dateTime: '',
  people: '',
  details: '',
  website: '',
  turnstileToken: '',
})
const sending: Ref<boolean> = ref(false)
const success: Ref<boolean> = ref(false)
const errorMessage: Ref<string> = ref('')
const completeMessage: Ref<HTMLElement | null> = ref(null)
const turnstile: Ref<TurnstileWidgetInstance | null> = ref(null)

const hasFormSent = computed((): string => (success.value ? 'opacity-50 pointer-events-none' : ''))

// Local "YYYY-MM-DDTHH:mm" for now, so the picker can't go into the past
const minDateTime = computed((): string => {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 16)
})

const selectedType = computed((): BookingType => bookingTypes[state.bookingType])
const isBeenAndBrewed = computed((): boolean => state.bookingType === 'been-and-brewed')

const selectedRules = computed(
  (): BookingTimeRules => bookingTimeRulesFor(selectedType.value, props.location) ?? {}
)

/** Fixed-slot types pick a date, then one of the free times */
const hasSlots = computed((): boolean => Boolean(selectedRules.value.slots?.length))
const slotDate: Ref<string> = ref('')
const slotTime: Ref<string> = ref('')
const slots: Ref<SlotAvailability[]> = ref([])
const slotsOpen: Ref<boolean> = ref(true)
const slotsLoading: Ref<boolean> = ref(false)
const slotsError: Ref<string> = ref('')
/** The date the current slots are for; empty until a check has finished */
const slotsCheckedFor: Ref<string> = ref('')

const slotItems = computed((): SlotItem[] =>
  slots.value.map(
    (slot: SlotAvailability): SlotItem => ({
      label: slot.available ? slot.label : `${slot.label} (booked)`,
      value: slot.time,
      disabled: !slot.available,
    })
  )
)
const hasFreeSlot = computed((): boolean =>
  slots.value.some((slot: SlotAvailability): boolean => slot.available)
)

const loadSlots = async (): Promise<void> => {
  slotTime.value = ''
  slots.value = []
  slotsError.value = ''
  slotsCheckedFor.value = ''
  if (!hasSlots.value || !slotDate.value) return

  const date = slotDate.value
  slotsLoading.value = true
  try {
    const response = await $fetch<SlotsResponse>('/api/booking-slots', {
      query: { type: state.bookingType, location: props.location, date },
    })
    if (date !== slotDate.value) return
    slotsOpen.value = response.open
    slots.value = response.slots
  } catch {
    if (date !== slotDate.value) return
    slotsError.value = 'Sorry, we could not check availability. Please try again.'
  } finally {
    // A newer date may be loading; leave its spinner alone
    if (date === slotDate.value) {
      slotsCheckedFor.value = date
      slotsLoading.value = false
    }
  }
}

const slotsChecked = computed(
  (): boolean => Boolean(slotDate.value) && slotsCheckedFor.value === slotDate.value
)

/** Shown under the date once the check has finished and no time can be picked */
const slotDateMessage = computed((): string | undefined => {
  if (!slotsChecked.value) return undefined
  if (slotsError.value) return slotsError.value
  if (!slotsOpen.value) {
    return `${selectedType.value.label} isn't available on that day. Please choose another date.`
  }
  if (!hasFreeSlot.value) return 'No times are available that day. Please choose another date.'
  return undefined
})

/** Times only appear once the check has finished and at least one is free */
const showTimes = computed((): boolean => slotsChecked.value && !slotDateMessage.value)

watch([slotDate, (): BookingTypeKey => state.bookingType], loadSlots)

// The form validates and submits state.dateTime, so keep it in step with the chosen slot
watch([hasSlots, slotDate, slotTime], (): void => {
  if (hasSlots.value) state.dateTime = slotTime.value ? `${slotDate.value}T${slotTime.value}` : ''
})

const dateTimeHelp = computed((): string | undefined => {
  const rules = selectedRules.value
  const parts: string[] = []
  const days = bookableDaysLabel(rules)
  if (days) parts.push(`Available ${days}.`)
  if (rules.earliestTime) parts.push(`Available from ${rules.earliestTime}.`)
  if (rules.latestTime) parts.push(`Last booking ${rules.latestTime}.`)
  if (rules.bookByDayBefore) {
    parts.push(`Please book by ${formatSlotTime(rules.bookByDayBefore)} the day before.`)
  }
  if (rules.minHoursAhead) {
    parts.push(`Please book at least ${rules.minHoursAhead} hours in advance.`)
  }
  return parts.length ? parts.join(' ') : undefined
})

const validate = (s: BookingFormState): FormError[] => {
  const errors: FormError[] = []
  const people = Number(s.people)
  if (isBeenAndBrewed.value && !s.hasGiftCard)
    errors.push({
      name: 'hasGiftCard',
      message: 'A Been & Brewed gift card is needed to book',
    })
  if (!s.name.trim()) errors.push({ name: 'name', message: 'Name is required' })
  if (!s.email.trim()) errors.push({ name: 'email', message: 'Email is required' })
  else if (!emailPattern.test(s.email.trim()))
    errors.push({ name: 'email', message: 'Please enter a valid email address' })
  if (s.phone.trim() && !/^[\d\s()+-]+$/.test(s.phone.trim()))
    errors.push({ name: 'phone', message: 'Please enter a valid phone number' })
  if (hasSlots.value && !slotDate.value)
    errors.push({ name: 'slotDate', message: 'Please choose a date' })
  else if (!s.dateTime)
    errors.push({
      name: 'dateTime',
      message: hasSlots.value ? 'Please choose a time' : 'Please select a date and time',
    })
  else if (s.dateTime < minDateTime.value)
    errors.push({ name: 'dateTime', message: 'Please choose a date and time in the future' })
  else {
    const timeError = bookingTypeTimeError(
      bookingTypes[s.bookingType],
      selectedRules.value,
      s.dateTime,
      new Date(s.dateTime).getTime(),
      Date.now()
    )
    if (timeError) errors.push({ name: 'dateTime', message: timeError })
  }
  if (!Number.isInteger(people) || people < bookingLimits.minPeople)
    errors.push({ name: 'people', message: 'Please enter the number of people' })
  else if (people > bookingLimits.maxPeople)
    errors.push({
      name: 'people',
      message: `For groups over ${bookingLimits.maxPeople}, please contact us directly`,
    })
  return errors
}

const submitForm = async (): Promise<void> => {
  errorMessage.value = ''
  if (!state.turnstileToken) {
    errorMessage.value = 'Please wait for the spam check to finish, then try again.'
    return
  }

  sending.value = true
  try {
    const payload: TableBookingPayload = {
      ...state,
      hasGiftCard: isBeenAndBrewed.value && state.hasGiftCard,
      people: Number(state.people),
      location: props.location,
    }
    await $fetch('/api/table-booking', { method: 'POST', body: payload })
    success.value = true
    nextTick((): void => completeMessage.value?.scrollIntoView())
  } catch (error: unknown) {
    const message = error as { statusMessage?: string; data?: { statusMessage?: string } }
    errorMessage.value =
      message.data?.statusMessage ||
      message.statusMessage ||
      'Sorry, something went wrong. Please try again or give us a call.'
    turnstile.value?.reset()
    // Someone else may have just taken the slot; show the latest availability
    if (hasSlots.value) await loadSlots()
  } finally {
    sending.value = false
  }
}
</script>
