# Data model
I wanted to know whether someone who votes to bring a film back has already bought tickets and whether I can email them when it returns. I give each person a permanent number, contact_id, so their history stays together even if they change their email address.

I used fictional data as of 8 December 2026. Removing 12 exact duplicates from 564 rows left 141 club sign-ups, 330 bookings and 81 votes.

| Table and primary key | What each record represents |
|---|---|
| source_club · member_id | A sign-up with an email, mobile number and consent. |
| source_bookings · booking_id | A booking with an email, ticket count, price and status. |
| source_votes · vote_id | A film vote with a mobile number and no email. |
| contact_source_link · link_id | One unique source and row ID pair, the contact it belongs to and the matching rule used. |
| contact · contact_id | One person with any number of source links, interactions and consent records. |
| interaction · interaction_id | One dated action by one contact. |
| consent_event · consent_id | One decision about permission for a specific channel. |
| review_queue · review_id | A doubtful match and the people and rows involved. |
| segment · segment_id | A saved rule that runs again each time I open it. |

## How the records fit together

Club, bookings or votes → source link → contact → activity and consent history. Each source row links to one contact. A single contact can have records from all three sources.


## How I decide whether two records belong to the same person

1. I match 411 rows by normalised email when names are compatible. If different names share an address, I keep them separate for review.

2. Without an email, I use the mobile number. I link a unique match or create a contact if there is no match. This covers 82 rows. Multiple matches go to review.

3. When emails differ, I merge only if the mobile matches and names are compatible. I reassign 21 rows. The old ID points to the surviving ID through merged_into.

4. A name and city alone never justify a merge. The 16 review cases cover 5 shared emails, 2 ambiguous mobiles, 3 mobiles with conflicting names and 6 name and city matches. Separately, 17 source rows carry review labels.

5. I keep 21 rows without a usable key separate. Of 236 contacts created, 9 were merged, leaving 227 active contacts.


## Relationships

```mermaid
erDiagram
 CONTACT ||--o{ CONTACT_SOURCE_LINK : owns
 CONTACT ||--o{ INTERACTION : records
 CONTACT ||--o{ CONSENT_EVENT : authorises
 CONTACT o|--o{ CONTACT : merged_into
 SOURCE_CLUB o|--o| CONTACT_SOURCE_LINK : signup
 SOURCE_BOOKINGS o|--o| CONTACT_SOURCE_LINK : booking
 SOURCE_VOTES o|--o| CONTACT_SOURCE_LINK : vote
```

Each link references exactly one of the three source tables. The original contact survives in via_contact_id for reassigned rows. Restoring a merge would require restoring links, interactions and permissions and recalculating the derived fields. The public demo is read-only for these decisions.
