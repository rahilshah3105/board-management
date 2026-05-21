# Chintamani Cricket Association (CCA) - System Architecture & Page-Wise Specifications

This document outlines the complete page-wise structure of the Chintamani Cricket Association (CCA) management application, detailing the routes, technical components, key features, and operational use cases.

---

## Page-Wise Specifications & Use Cases

### 1. Dashboard Overview
* **Route:** `/`
* **File:** `src/pages/Dashboard.jsx` & `src/pages/Dashboard.css`
* **Key Features:**
  * **Real-time KPI Metrics:** Cards displaying **Total Balance (₹)**, **Total collected (₹)**, **Active Balls Available**, **Bats Available**, **Balls Lost**, and **Matches Played**.
  * **Recent Matches:** Displays the 3 most recently played or live matches with quick scores and status tags (`LIVE`, `COMPLETED`, `UPCOMING`).
  * **Financial Flow Chart:** Recharts-based interactive line chart showing the trend of club balance and funds flow over time.
  * **Operational Loss Chart:** Recharts-based bar chart categorizing **Lost Balls by Reason** to visually analyze equipment losses.
* **Primary Use Cases:**
  * High-level review of the club's financial health and physical assets.
  * Rapid access to active scorecards or historical match summaries.
  * Visual intelligence to guide club equipment purchasing.

### 2. Fund Management
* **Route:** `/funds`
* **File:** `src/pages/FundManagement.jsx`
* **Key Features:**
  * **General Ledger:** Detailed tabular registry displaying the transaction date, category (Balls, Stumps, Bats, Other), related player, descriptions, transaction types (`PURCHASE` or `RECOVERY`), and relative amounts.
  * **Sub-Ledger Navigation:** Quick buttons routing to specific category contributions sheets (Stumps, Balls, Bats).
  * **Advanced Filters & Search:** Search bar for player/category/description lookup, and dynamic filter dropdowns by year.
  * **CRUD Modals (Admin Only):** Forms to manually create, edit, or delete transaction records.
  * **Bulk Data Import:** Admins can import transaction records by drag-and-dropping a standard JSON file or pasting raw JSON arrays, with automated structure and schema validation.
  * **Data Templates:** Direct download of standard transaction JSON templates for bulk operations.
* **Primary Use Cases:**
  * Maintaining cash flow transparency with a searchable registry of purchases and recovery dues.
  * Bulk seeding or updating financial statements via validated JSON transfers.
  * Reconciling player liabilities (such as charging a player for a lost wind ball).

### 3. Stumps Contribution
* **Route:** `/stumps-contribution`
* **File:** `src/pages/StumpsContribution.jsx`
* **Key Features:**
  * Tabular ledger tracking shared financial contributions dedicated to stump sets.
  * Displays player-specific contribution status, balances, and cumulative milestones.
* **Primary Use Cases:**
  * Tracking how much funding is raised specifically for stump equipment and who contributed.

### 4. Balls Contribution
* **Route:** `/balls-contribution`
* **File:** `src/pages/BallsContribution.jsx`
* **Key Features:**
  * Dedicated sheet for tracking funding specifically raised for match/practice balls.
  * Cross-references player payments against recent ball purchases.
* **Primary Use Cases:**
  * Equalizing costs and logging payments for wind and tennis balls across club members.

### 5. Bats Contribution
* **Route:** `/bats-contribution`
* **File:** `src/pages/BatsContribution.jsx`
* **Key Features:**
  * Sub-ledger logging shared purchase costs and collections for cricket bats.
* **Primary Use Cases:**
  * Managing joint sponsorships and club-funded bats.

### 6. Ball Inventory Management
* **Route:** `/balls`
* **File:** `src/pages/BallManagement.jsx`
* **Key Features:**
  * Detailed asset ledger tracking ball inventory.
  * Logs quantity, ball brand/color (e.g. orange wind ball, yellow wind ball, soft tennis ball), status (Active, Lost), dates, and who adjusted the record.
* **Primary Use Cases:**
  * Tracking live stock levels of balls to ensure sufficient assets are available for upcoming weekend matches.

### 7. Player Management
* **Route:** `/players`
* **File:** `src/pages/PlayerManagement.jsx`
* **Key Features:**
  * **Player Profiles Directory:** Comprehensive listing of all registered club members.
  * **Liability & Balance Sheets:** Aggregated data showcasing each player's individual contribution totals, pending dues, lost ball histories, and payment histories.
  * **Quick Register:** Admin capability to add new players on-the-fly during score entry or transactions.
* **Primary Use Cases:**
  * Checking individual player financial balances and outstanding debts.
  * Monitoring active attendance and historic match participations.

### 8. Match Registry
* **Route:** `/matches`
* **File:** `src/pages/Matches.jsx`
* **Key Features:**
  * Structured repository list of matches sorted chronologically.
  * Shows matching date, venue, status, and dynamic score banners.
* **Primary Use Cases:**
  * Accessing historic scorecards or checking ongoing live score links.

### 9. Match Setup
* **Route:** `/matches/new`
* **File:** `src/pages/MatchSetup.jsx`
* **Key Features:**
  * Squad selector, overs configurator, match time settings, and toss outcome details form.
* **Primary Use Cases:**
  * Preparing and launching a new match ledger before play begins on the field.

### 10. Match Details & Scorecard
* **Route:** `/matches/:id`
* **File:** `src/pages/MatchDetail.jsx`
* **Key Features:**
  * Full-fledged post-match analysis suite.
  * Displays overs breakdown, fall of wickets, partnerships, batsman strike-rates, bowler economy, and match highlights.
* **Primary Use Cases:**
  * Reviewing match results, player records, and statistical achievements.

### 11. Live Scoring Console
* **Route:** `/matches/:id/score`
* **File:** `src/pages/LiveScoring.jsx`
* **Key Features:**
  * **Ball-by-Ball Incrementer:** Fast tap buttons for runs (0, 1, 2, 3, 4, 6), extras (wide, no-ball, bye, leg-bye), and wickets.
  * **Undo Score:** Immediate roll-back of the last recorded ball to easily fix umpire/scorer mistakes.
  * **Real-time Stats Sync:** Instantly syncs scorer actions to player match databases.
* **Primary Use Cases:**
  * Live-updating a match's scorecard from the field ball-by-ball.

### 12. Association Rules
* **Route:** `/rules`
* **File:** `src/pages/Rules.jsx`
* **Key Features:**
  * Constitution directory displaying official bylaws, code of conduct, and fine guidelines (e.g. ₹70 fee for losing a wind ball).
* **Primary Use Cases:**
  * Onboarding reference page to ensure standard club behavior and penalty policy awareness.

### 13. Gallery
* **Route:** `/gallery`
* **File:** `src/pages/Gallery.jsx` & `src/pages/Gallery.css`
* **Key Features:**
  * Visual grid showcasing team photos, match captures, and memorable club highlights.
* **Primary Use Cases:**
  * Commemorating club history and building team engagement.

### 14. Access Gateway
* **Route:** `/login`
* **File:** `src/pages/Login.jsx`
* **Key Features:**
  * Form requesting authorized administrator credentials.
  * Unlocks CRUD write privileges across the application upon success.
* **Primary Use Cases:**
  * Restricting administrative tools (financial imports, ball stock additions, live scoring) to authorized users.
