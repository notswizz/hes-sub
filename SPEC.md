# Subcontractor Portal - Spec

## Overview
A Next.js app that displays Monday.com subitems for electrical subcontractors. The sub can view their jobs and update status, notes, and completion date — without affecting parent items.

## Monday.com API Details

### Auth
- API Key (server-side only, never expose to client): stored in env var `MONDAY_API_KEY`
- API URL: `https://api.monday.com/v2`
- GraphQL API

### Board Structure
- **Subitems Board ID: 18403373179** ("Subitems of Test IRA")
- **Parent Board ID: 18403373176** ("Test IRA")

### Subitem Columns (board 18403373179)
| Column ID | Title | Type | Notes |
|---|---|---|---|
| name | Name | name | Scope of work (e.g. "Electrical Sub: WH Wiring, Panel Upgrade") |
| color_mm12gex0 | Work Status | status | Labels: Pre-approval (index 5), Contacted (index 3), SOW Reviewed (index 2), Scheduled (index 0), Complete (index 1) |
| text_mm128b6c | Notes | text | Free text notes |
| date_mm0y2kyp | Completion Date | date | ISO date format {"date": "YYYY-MM-DD"} |

### Parent Item Columns to Display (read-only)
| Column ID | Title | Type |
|---|---|---|
| name | Name | name | Homeowner name |
| text_mm0yf4nk | Home Address | text |
| text_mm0yrd81 | Phone Number | text |
| link_mm0ye123 | CompanyCam Project Link | link |

### GraphQL Queries

**Fetch subitems with parent info:**
```graphql
{
  boards(ids: [18403373179]) {
    items_page(limit: 100) {
      items {
        id
        name
        parent_item { id name }
        column_values {
          id
          text
          value
        }
      }
    }
  }
}
```

Then fetch parent details separately by parent item IDs from board 18403373176.

**Update subitem:**
```graphql
mutation ($itemId: ID!, $boardId: ID!, $colVals: JSON!) {
  change_multiple_column_values(item_id: $itemId, board_id: $boardId, column_values: $colVals) {
    id
  }
}
```

Column values format:
- Status: `{"color_mm12gex0": {"label": "Scheduled"}}`
- Notes: `{"text_mm128b6c": "some notes"}`
- Date: `{"date_mm0y2kyp": {"date": "2026-03-28"}}`

## App Requirements

### Auth
- Simple password protection. Password stored in env var `PORTAL_PASSWORD`.
- Login page with password field. On success, set a cookie/session.
- No user accounts needed.

### Pages

#### Login Page (`/`)
- Clean, simple password input
- "Horizon Energy South - Subcontractor Portal" branding
- On success, redirect to `/jobs`

#### Jobs Page (`/jobs`)
- Protected route (requires auth)
- Displays all subitems in a clean card/list layout
- Each card shows:
  - **Scope of work** (subitem name) — bold header
  - **Customer name** (from parent item) — read-only
  - **Address** (from parent) — read-only
  - **Phone** (from parent) — read-only
  - **CompanyCam link** (from parent) — clickable link, read-only
  - **Work Status** — dropdown/select, editable
  - **Notes** — textarea, editable (from subitem text_mm128b6c)
  - **Completion Date** — date picker, editable
  - **Save button** — saves changes to Monday.com
- Sort by status: Pre-approval first, then Contacted, SOW Reviewed, Scheduled, Complete last
- Color-code status badges

### API Routes (Next.js /api)
- `GET /api/jobs` — fetch all subitems + parent info
- `PUT /api/jobs/[id]` — update subitem (status, notes, date)
- `POST /api/auth` — validate password, set session

### Tech Stack
- Next.js 14+ (App Router)
- Tailwind CSS for styling
- No database needed — Monday.com is the source of truth
- Server-side API key only

### Environment Variables (.env.local)
```
MONDAY_API_KEY=eyJhbGciOiJIUzI1NiJ9.eyJ0aWQiOjYzMDEyMDYwNiwiYWFpIjoxMSwidWlkIjoxMDA1MDE5NjMsImlhZCI6IjIwMjYtMDMtMDdUMTA6MjE6MDMuMDAwWiIsInBlciI6Im1lOndyaXRlIiwiYWN0aWQiOjMzOTg2MDE2LCJyZ24iOiJ1c2UxIn0.N84oC1w7CrQUiJxRPEclgtpQXIX-b05fRZWJo-cJYY0
PORTAL_PASSWORD=horizon2026
```

### Design
- Dark theme (professional, clean)
- Mobile-friendly (sub might use phone on job sites)
- Status colors:
  - Pre-approval: gray
  - Contacted: orange
  - SOW Reviewed: blue
  - Scheduled: yellow/amber
  - Complete: green
