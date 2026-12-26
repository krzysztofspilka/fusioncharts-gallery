/**
 * Technology companies that went public in the United States, year by year from 1980 to 2026.
 *
 * From the tables of Jay R. Ritter, University of Florida, updated on 21 December 2026 (table 4a):
 * https://site.warrington.ufl.edu/ritter/ipo-data/. They leave out very small offers, foreign companies' depositary shares
 * and empty-shell companies. The money doesn't include the extra shares banks may sell later, and it is adjusted here to
 * the dollars of 2026 with the consumer price index (https://fred.stlouisfed.org/series/CPIAUCNS).
 *
 * SpaceX sold 555,555,555 shares at $135 and Anthropic 980,000,000 at $83, by their own announcements. Renaissance Capital
 * counts the same $156.3 billion for the two: https://www.renaissancecapital.com/review/2026USReview_Press.pdf.
 */
export const DEBUTS_FROM = 1980;

/** How many went public. */
export const DEBUTS = [22, 72, 42, 173, 50, 37, 77, 59, 28, 35, 32, 71, 115, 127, 115, 205, 276, 174, 113, 370, 261, 24, 20, 18, 61, 45, 48, 76, 6, 14, 33, 36, 40, 45, 53, 38, 21, 30, 40, 38, 48, 126, 6, 9, 15, 34, 32];
/** The age of the typical one, in years since it was founded: half were older, half were younger. */
export const AGE = [6.5, 9, 5, 6, 6.5, 7, 6, 5, 5.5, 6, 8.5, 9, 8, 8, 9, 8, 7, 8, 6.5, 4, 5, 9, 9, 8.5, 8, 9, 9, 8, 14, 11, 11, 10, 9.5, 9, 11, 11, 10, 13, 12, 11.5, 12, 12, 15, 6, 13, 12.5, 11];
/** What they raised together, in billions of 2026 dollars. */
export const RAISED = [1.5, 3.1, 2.2, 10.9, 1.8, 1.2, 3.7, 3.9, 2.5, 2, 1.9, 6.7, 13.9, 13.2, 8.1, 21.4, 34.5, 15.5, 16.6, 67, 82.3, 11, 4.8, 4.1, 16, 11.9, 8.1, 20.2, 1.8, 6.4, 6.6, 13.9, 30.3, 12.4, 14, 14.2, 3.5, 10.7, 16.2, 29.8, 38, 73, 1.3, 2.1, 6.4, 23.1, 205.7];
/** What each of the two largest raised in 2026, in billions of dollars. */
export const LARGEST = { SpaceX: 75, Anthropic: 81.3 };
