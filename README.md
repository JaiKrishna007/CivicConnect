# 🏛️ Civic Connect - Civic Issue Reporting Platform

Civic Connect is a modern, comprehensive "operating system" for municipal operations built with React, Vite, and Convex. It empowers citizens to seamlessly report local issues (like potholes, garbage, or broken streetlights), track resolution timelines, and collaborate to build a better community.

## ✨ Key Features

### Citizen Portal
- **Real-time Issue Tracking:** Report local issues with detailed descriptions, categories, and photos.
- **Location Support:** Pinpoint issues on a global map for accurate coordination.
- **Community Board:** View, upvote, and comment on public complaints.
- **AI Chatbot Widget:** Real-time assistance for reporting and navigating the platform via an integrated AI chatbot.
- **Status Timelines & Notifications:** Receive in-app notifications and real-time updates as your issue status changes from Pending to In Progress and Resolved.

### Admin Portal
- **Automated AI Routing:** Smart categorization and summarization of issues using AI.
- **Multi-Admin Assignment:** Distribute workloads and assign unhandled tickets to specific government admins or departments.
- **Analytics Dashboard:** Gain insights into community trends, complaint statuses, and departmental operation performance.
- **Global Map View:** A centralized, map-based view giving an overview of all active issues and hotspots in the city.
- **SLA Tracking:** Service Level Agreement (SLA) monitoring with automated warnings and overdue notifications to ensure quick resolution.

## 🛠️ Technology Stack

- **Frontend Core:** React 19, Vite, TypeScript
- **Styling:** Tailwind CSS, `clsx`, `tailwind-merge`
- **UI & Icons:** Lucide React, Sonner (for notifications)
- **Backend & Database:** Convex (Serverless Database, Cloud Functions, real-time data syncing)
- **Authentication:** Convex Auth
- **Geographic Information Systems (GIS):** Leaflet
- **Data Visualization:** Recharts
- **AI Integration:** OpenAI API
- **Emails:** Resend

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer recommended)
- `npm` (or another package manager)
- A [Convex](https://convex.dev/) account for the backend deployment.

### Installation

1. Clone the repository and navigate into the project directory:
   ```bash
   cd civic_issue_reporting_platform\ Final/civic_issue_reporting_platform\ Final
   ```

2. Install project dependencies:
   ```bash
   npm install
   ```

3. Configure your Environment Variables:
   Create a `.env.local` file in the root directory if not present and configure your development server variables:
   ```env
   # Example variables (adjust according to your respective API keys)
   CONVEX_DEPLOYMENT="your-convex-deployment-name"
   VITE_CONVEX_URL="your-convex-url"
   # ... (Add Resend and OpenAI keys if integrated locally)
   ```

### Running the Application Locally

Start both the Vite frontend server and Convex backend development server simultaneously with one command:

```bash
npm run dev
```

This will run `npm-run-all` which automatically boots up Vite and the Convex dev environments. Your browser should open to `http://localhost:5173` automatically.

## 📂 Project Structure

- `/src` — The frontend React source code.
  - `/src/components` — Core features (Citizen Dashboard, Admin Dashboard, Community Board, Map View, Analytics, etc.).
- `/convex` — Backend logic, built with Convex.
  - `schema.ts` — Definition of application tables including `complaints`, `userProfiles`, `notifications`, `chatMessages`, and `upvotes`.
- `/public` — Static assets.

## 🌐 Deployment

For information on how to securely deploy this project robustly, check out the [Convex Hosting and Deployment](https://docs.convex.dev/production/) guide and deploy the frontend to services like Vercel, Netlify, or Cloudflare Pages.

---

*This application was originally scaffolded with [Convex's Chef](https://chef.convex.dev).*
