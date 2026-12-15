# Public gig feed

`GET /api/public/bands/<slug>/gigs` lists a band's upcoming gigs for its public website
([ruminators-site](https://github.com/rsalit1516/ruminators-site), `GIG_FEED_URL`). No sign-in.

```json
{
  "gigs": [
    {
      "date": "2027-01-16",
      "startTime": "19:00",
      "endTime": "23:00",
      "venue": {
        "name": "Boca Tiki Bar",
        "streetAddress": "2901 N Federal Hwy",
        "city": "Boca Raton",
        "state": "FL",
        "postalCode": "33431"
      }
    }
  ]
}
```

- Soonest first. Times are 24-hour `HH:mm` local to the venue. Everything except `date` and
  `venue.name` can be `null`. No upcoming gigs is an empty list.
- **Included:** gigs from today on, where "today" follows `Band.timezone`.
- **Private gigs** ("Show the venue on the band's website" unchecked) keep their date and times, but
  the venue is `{"name": "Private gig"}` with every address field `null`.
- **Left out:** gigs that are cancelled or deleted.
- An unknown slug, or an inactive band, is a `404`.
- Responses may be cached for 5 minutes and served stale for 5 more while refreshing, so a change can
  take about 10 minutes to show, plus whatever the website caches itself.

**Everything here is readable by anyone.** The fields are an allow-list in
`lib/services/public-gigs.ts`: never add money, expenses, musicians, notes or setlists. Tests fail if an
unlisted field appears.

Venues entered before city, state and ZIP existed may have the whole address in the street field. Edit
them under Directory → Venues to fill in the separate fields.

## Turning it on for a band

A band has no feed until its `publicSlug` is set, and there is no screen for that yet. New and existing
gigs default to showing their venue, so in this order:

1. Open each upcoming private gig and uncheck **Show the venue on the band's website**, so it is listed
   as "Private gig". A private party's venue may be someone's home address.
2. Set the slug in the Supabase SQL editor (lowercase letters, digits and dashes):

   ```sql
   UPDATE "Band" SET "publicSlug" = 'ruminators' WHERE "id" = '01900000-0000-7000-8000-000000000001';
   ```

3. Open the URL and check the list before pointing the website at it.

To turn it off, set `publicSlug` back to `NULL`.

On the dev site the seed sets the slugs `ruminators` and `test-pilots`, with a public, a private and a
cancelled gig.
