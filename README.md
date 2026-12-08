# CWI Soil Arability Web App

A full stack web application built for the **California Water Institute (CWI) at Fresno State** that helps farmers and land managers evaluate the soil composition and pond construction ROI of a selected field area.

---

## What It Does

1. **Draw a field boundary** on an interactive map using polygon drawing tools
2. **Query soil data** for that area using the USDA Soil Data Mart API
3. **Calculate pond and levee earthwork costs** using a live ROI calculator

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, JavaScript |
| Map | Leaflet.js, leaflet-draw |
| Backend | Node.js, Express |
| Soil API | USDA Soil Data Mart (SDA) — `sdmdataaccess.sc.egov.usda.gov` |
| Data parsing | xml2js (XML to JSON conversion) |

---

## How It Works

### Map and Polygon Drawing

The app uses **Leaflet.js** with the **leaflet-draw** plugin to render an interactive map centered on the Fresno area. Users can draw a custom polygon boundary over any field. When the polygon is created, edited, or deleted, the app captures the GeoJSON coordinates and passes them to the soil data component.

### Soil Data Pipeline (`server.cjs`)

The backend server (provided by the instructor per CWI's data access specifications) runs a multi-step pipeline against the USDA SDA REST API:

```
1. Create AOI (Area of Interest) from GeoJSON coordinates
         ↓
2. Retrieve catalog of available soil reports for that AOI
         ↓
3. Find the "Component Legend" report in the catalog
         ↓
4. Fetch report metadata and run the report
         ↓
5. Parse the returned Book XML into JSON
         ↓
6. Sort soil types by acreage and return the dominant soil symbol
```

The server runs on port 5000. The React frontend fetches from `http://localhost:5000/soil?coordinates=...`

### ROI Calculator

A reactive calculator built in React that takes **9 engineering inputs** and computes pond and levee earthwork metrics in real time using chained `useEffect` hooks:

- Pond size, length, width
- Inside/outside levee slope
- Top of levee, slope across pond, freeboard, water depth

**Outputs computed automatically:**

- Center, inside, and outside levee earthwork volume (cubic yards)
- Total earthwork volume and estimated construction cost
- Wetted area and net inside length
- Wetted area as a percentage of gross acreage

---

## Project Structure

```
appCWI-main/
  src/
    App.jsx         ← All components: Map, SoilData, CalcROI, Nav, Home
    index.css       ← Styles
    assets/         ← Images (Fresno Ag, FS logo)
  server.cjs        ← Express backend, USDA SDA API pipeline (provided by instructor)
  server_OLD.js     ← Earlier version of the server (reference only)
  index.html        ← Entry point
  vite.config.js    ← Vite config
  package.json
```

---

## Running Locally

### Prerequisites

- Node.js 18+
- npm

### Install dependencies

```bash
npm install
```

### Start the backend server

```bash
node server.cjs
```

Server runs on `http://localhost:5000`

### Start the frontend

```bash
npm run dev
```

Frontend runs on `http://localhost:5173`

Open `http://localhost:5173` in your browser.

---

## Notes

- `server.cjs` was provided by the instructor per CWI's data access requirements. It handles authentication and XML parsing for the USDA SDA API.
- The map is centered on the Fresno/CWI area by default (`36.764061, -119.951692`)
- The app was built as a semester-long independent project to present to the California Water Institute at Fresno State as a prototype tool

---

## Author

Nestor Garcia-Lujano — [GitHub](https://github.com/nestorisok) | [LinkedIn](https://www.linkedin.com/in/nestor-g-976032160/)
