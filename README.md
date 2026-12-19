# FoodFlow

**Frigga Cloud Software Developer Internship assessment**

**Developer** — Mamilla Nihanth

FoodFlow is a MERN application for managing food inventory, planning what to use first and measuring waste by batch.

Two purchases of the same food can expire on different dates. A shopping list can hide the older purchase behind the newer one. FoodFlow tracks each batch separately, highlights approaching expiry dates and records which batches were consumed or wasted. Category-level results help identify recurring waste before the next shopping trip.

[Setup](#local-setup) · [Architecture](#architecture) · [REST API](#rest-api) · [Verification](#verification) · [Screenshots](#screenshots) · [AI development experience](#ai-development-experience)

## Features

| View | What it does |
| --- | --- |
| Overview | Shows active inventory counts, use-first recommendations in earliest-expiry order and completed batch totals. |
| Inventory | Create, edit, search and filter batches by name, category and expiry status. Choose suggested categories and units or enter custom values. Confirm deletion or record a batch as consumed or wasted. |
| Waste Analytics | Compares consumed and wasted counts, the overall waste rate and a bar chart of waste rates by category. |
| History | Lists completed batches newest first with quantity, unit, category, outcome and completion date. Search by name or category and filter by outcome. |

**Expiry rules.** Expired means before today. Expiring soon covers today through seven calendar days ahead, inclusive. The “Not expired” total includes those batches. Use-first recommendations exclude expired and completed batches and show days remaining. The browser compares the stored calendar date against local today. Dates alone cannot establish food safety.

**Waste rate** = 100 × wasted batches ÷ (consumed batches + wasted batches). With no completed batches the rate is 0%. The same calculation applies within each category. Every batch counts once regardless of weight, volume or quantity.

**Completion is permanent.** Marking a batch consumed or wasted moves it to read-only history. Expiry alone never marks a batch wasted. Deleting an active entry removes it without recording an outcome.

## Local setup

Use Node.js 24 with npm, a running local MongoDB server on `127.0.0.1:27017` and a modern browser. Run commands from the project root in Windows PowerShell. On macOS or Linux, use `npm` in place of `npm.cmd`.

### Install both applications

```powershell
npm.cmd --prefix backend install
npm.cmd --prefix frontend install
```

### Configure MongoDB

Start MongoDB locally. On a fresh checkout, copy the [backend environment template](backend/.env.example). This PowerShell command preserves an existing private configuration.

```powershell
if (-not (Test-Path backend/.env)) {
    Copy-Item backend/.env.example backend/.env
}
```

The template provides these local defaults.

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/foodflow
```

Keep `backend/.env` private and out of version control. An explicitly empty `MONGODB_URI` enables health-only mode with the standard start command. Inventory requests then return `503`.

### Start the application

**Terminal 1** — Start Express using the configured database.

```powershell
npm.cmd --prefix backend start
```

Alternatively, run the following command in terminal 1 to force the local `foodflow` database without changing an existing URI.

```powershell
npm.cmd --prefix backend run start:local
```

**Terminal 2** — Start Vite.

```powershell
npm.cmd --prefix frontend run dev
```

Open [FoodFlow](http://localhost:5173/) or the URL printed by Vite. The [health endpoint](http://localhost:5000/api/health) checks Express liveness. The [inventory endpoint](http://localhost:5000/api/food-items) also requires MongoDB connectivity.

## Architecture

The frontend uses React 19, JavaScript, CSS and Vite 8. The Node.js backend uses Express 5, Mongoose 9 and dotenv. MongoDB stores active and completed batches in the same collection.

```mermaid
flowchart LR
    UI["React dashboard"] -->|fetch /api| Proxy["Vite development proxy"]
    Proxy -->|HTTP| API["Express routes"]
    API --> Validation["Input validation"]
    Validation --> Controllers["Inventory and analytics controllers"]
    Controllers --> Model["Mongoose FoodItem"]
    Model <--> DB[("MongoDB")]
    Controllers --> Errors["Central error handler"]
```

The [Vite proxy](frontend/vite.config.js) forwards `/api` requests to `http://127.0.0.1:5000`. Update its target if you change the backend port.

Older documents without `status` remain active without a migration. The API checks active status inside each MongoDB edit, delete and completion operation. Once completion succeeds, concurrent writes cannot modify or delete that completed batch. The server records `completedAt` and Mongoose maintains `createdAt` and `updatedAt`.

### Folder structure

```text
FoodFlow/
├── backend/
│   ├── .env.example          Local configuration template
│   ├── package.json
│   ├── src/
│   │   ├── app.js            Express app and health route
│   │   ├── server.js         Environment, MongoDB and HTTP startup
│   │   ├── controllers/      Inventory operations and analytics
│   │   ├── middleware/       Validation and error responses
│   │   ├── models/           FoodItem schema
│   │   └── routes/           Inventory and lifecycle routes
│   └── test/                 Health and database tests
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js        Development API proxy
│   ├── src/
│   │   ├── main.jsx          React entry point
│   │   ├── App.jsx           Navigation, data loading and actions
│   │   ├── components/       Views, dialogs and icons
│   │   ├── services/         HTTP client
│   │   ├── utils/            Dates, filtering and form helpers
│   │   ├── styles.css
│   │   └── dashboard.css
│   └── test/                 Integration, rendering and utility tests
└── README.md
```

## REST API

Base URL — `http://localhost:5000`. Send JSON bodies with `Content-Type: application/json`. Replace `:id` with a 24-character hexadecimal MongoDB document ID.

| Method | Path | HTTP | Successful response |
| --- | --- | --- | --- |
| GET | `/api/health` | 200 | `{"status":"ok"}` |
| GET | `/api/food-items` | 200 | Array of active batches |
| POST | `/api/food-items` | 201 | Newly created batch |
| GET | `/api/food-items/history` | 200 | Array of completed batches, newest first |
| GET | `/api/food-items/analytics` | 200 | Overall and per-category statistics |
| GET | `/api/food-items/:id` | 200 | One batch in any state |
| PUT | `/api/food-items/:id` | 200 | Active batch after replacing all five editable fields |
| PATCH | `/api/food-items/:id` | 200 | Active batch after changing one or more fields |
| PATCH | `/api/food-items/:id/complete` | 200 | Completed batch with server timestamp |
| DELETE | `/api/food-items/:id` | 204 | Active batch removed, empty response |

**Example create request** — `POST /api/food-items`

```json
{
  "name": "Milk",
  "category": "Dairy",
  "quantity": 1.5,
  "unit": "litres",
  "expiryDate": "2028-02-29"
}
```

Name, category and unit must be nonblank strings. Quantity must be a finite, nonnegative number. Supply a valid `YYYY-MM-DD` date. The API also accepts the UTC-midnight timestamp it returns for that date. Regular create and edit requests reject unknown fields, including lifecycle fields.

**Example completion request** — `PATCH /api/food-items/:id/complete`

```json
{ "status": "consumed" }
```

The only other accepted outcome is `"wasted"`. Analytics returns `consumed`, `wasted`, `completed`, `wastePercentage` and a `categories` array containing the same measures for each category.

Errors use JSON such as `{"error":"Batch already completed"}`. Common responses include `400` for invalid input, `404` for missing records, `409` for attempts to change completed batches, `413` for oversized requests, `415` for unsupported content types and `503` for database unavailability.

## Verification

Run both suites with local MongoDB available. Database integration tests start their own servers and use uniquely named local databases with cleanup after testing.

```powershell
npm.cmd --prefix backend test
npm.cmd --prefix frontend test
npm.cmd --prefix frontend run build
```

### Recorded results

I independently ran both suites and the production build for this assessment.

| Suite | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Backend | 8 | 0 | 0 |
| Frontend | 8 | 0 | 0 |
| **Total** | **16** | **0** | **0** |

**Production build** — Vite completed successfully in **766 ms** on my run. Output goes to `frontend/dist/`. Timing varies by machine and run.

Backend tests cover CRUD, invalid requests, missing records, legacy documents, analytics, duplicate completion and concurrent writes. Frontend tests cover calendar boundaries, recommendations, filtering, validation, component rendering and requests through Vite and Express to MongoDB.

### Manual verification

During initialization, Code0 checked both running servers over HTTP. Express returned `{"status":"ok"}` and the Vite root returned HTTP 200. These checks verified server responses only.

**Pending browser checks** — Interactive desktop and mobile testing has not been recorded. Use disposable batches for these checks.

- [ ] Check navigation, inventory layout and forms at desktop and phone widths.
- [ ] Check keyboard focus, Escape and Cancel in confirmation dialogs.
- [ ] Compare yesterday, today, day 7 and day 8 in the use-first view.
- [ ] Complete one batch each way, reload and compare inventory, history and analytics.
- [ ] Check error feedback and retry behavior when the API is unavailable.

## Screenshots

Screenshots are pending. These relative links reserve the intended filenames and will work once the images are added.

[Overview](screenshots/overview.png) · [Inventory](screenshots/inventory.png) · [Waste Analytics](screenshots/waste-analytics.png) · [History](screenshots/history.png)

## AI development experience

I used Code0 during five stages of development. My independent checks were the final test suites and production build.

| Activity | Code0 contribution | My independent verification and outcome |
| --- | --- | --- |
| Architecture and initialization | Set up React/Vite and Express/Mongoose projects, configuration, Git exclusions and a health endpoint. | My backend suite passed the health check, and my Vite build produced the frontend bundle. |
| MongoDB debugging | Checked dotenv loading and URI parsing with sanitized diagnostics. Atlas SRV and TXT lookups timed out before authentication. A control DNS lookup also timed out. | My integration tests confirmed local MongoDB connectivity. I did not independently establish the cause of the Atlas timeout or verify Atlas credentials. |
| Backend API development | Implemented the schema, CRUD routes, validation, centralized errors and isolated integration tests. | My backend run verified persisted changes, invalid input handling and missing-record responses. |
| Frontend implementation | Connected the dashboard to Express through Vite and implemented forms, filters and calendar-based expiry calculations. | My frontend run passed the API integration, rendering and date tests. The production build succeeded. Interactive browser checks remain pending. |
| Waste reduction lifecycle | Added conditional database writes, history, analytics and use-first recommendations. | My suites passed tests for competing completions, protected history, category calculations and recommendation boundaries. |

Code0 could not authenticate with work-item tracking during later development. Work continued in the local checkout. The test and build results above came from direct command execution.

## Known limitations and future improvements

- Completion applies to a whole batch and is irreversible through the API. Partial consumption and corrections would require a quantity history and an audit trail.
- Analytics count batches. Weight or cost comparisons would require compatible unit conversions or price data.
- Inventory and history are loaded in full. Pagination and server-side filtering would help with larger collections.
- The project targets local use. Shared deployment would require authentication, per-user access controls and production routing for `/api`.
- Automated browser tests would complement the existing component and integration tests.
