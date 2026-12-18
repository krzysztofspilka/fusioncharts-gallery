/** Pilot limits from the specification ("SDK boundaries and integration behavior"). */

/** Largest input analysed: plotted observations per chart, or rows passed to explore. */
export const MAX_ROWS = 10_000;
/** Largest number of fields per row set. */
export const MAX_FIELDS = 20;
/** Rows inspected to *suggest* a role. Every selected column is then validated in full. */
export const PROFILE_SAMPLE_SIZE = 256;
/** Evidence table page size. */
export const EVIDENCE_PAGE_SIZE = 50;
/** Suggested questions shown when the panel opens. */
export const MAX_SUGGESTIONS = 3;
/** A category/value view is drawn as a bar only for this many categories; more become a table. */
export const BAR_MIN_CATEGORIES = 2;
export const BAR_MAX_CATEGORIES = 20;
/** Fraction digits kept when a relative change does not terminate (1/3 and similar). */
export const RELATIVE_FRACTION_DIGITS = 6;
/** Sources that can take part in one workspace review (product plan: up to three in the pilot). */
export const MAX_REVIEW_SOURCES = 3;
