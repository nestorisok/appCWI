# CWI Soil Arability Web App

A prototype full-stack web application built for the **California Water Institute (CWI) at Fresno State** that helps farmers and land managers evaluate the soil of a selected field and estimate the cost of building a pond on it.

![CWI web app home page](docs/hero.png)

---

## What It Does

1. **Draw a field boundary** on an interactive map using polygon drawing tools
2. **Look up the soil type** for that area from the USDA Soil Data Access service
3. **Estimate pond and levee costs** with a live ROI calculator: earthwork volume, construction cost, and how much of the land will hold water

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, JavaScript |
| Map | Leaflet.js, leaflet-draw |
| Backend | Node.js, Express |
| Soil API | USDA Soil Data Access (SDA) — `sdmdataaccess.sc.egov.usda.gov` |
| Data parsing | xml2js (XML to JSON conversion) |

---

## How It Works

### Map and Polygon Drawing

The app uses **Leaflet.js** with the **leaflet-draw** plugin to render an interactive map of the Fresno area. Users draw a custom polygon over any field. When the polygon is created, edited, or deleted, the app captures its GeoJSON coordinates and shows a field summary: area in acres, perimeter, center point, and corner coordinates. Clicking **Get Soil Data** sends the boundary to the backend and returns the field's primary soil type.

![Drawing a field and looking up its soil type](docs/map.png)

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

A reactive calculator built in React that takes **9 engineering inputs** and updates its results as the user types, using chained `useEffect` hooks:

- Pond size, length, width
- Inside/outside levee slope
- Top of levee, slope across pond, freeboard, water depth

**Outputs computed automatically:**

- Center, inside, and outside levee earthwork volume (cubic yards)
- Total earthwork volume and estimated construction cost
- Wetted area and net inside length
- Wetted area as a percentage of gross acreage

The calculator guards against impossible inputs: if the levees would take up more space than the pond itself, the wetted area shows 0 instead of a misleading value.

**Example:** a 10-acre pond (660 × 660 ft) with 3:1 slopes, a 12 ft levee top, 2 ft of freeboard, and 6 ft of water needs about **28,160 yd³** of earthwork (about **$337,920**) and leaves **7.6 acres** (76%) as water surface.

![ROI calculator with a 10-acre pond example](docs/roi_calculator.png)

---

## Project Structure

```
appCWI/
  src/
    App.jsx         ← All components: Map, SoilData, CalcROI, Nav, Home
    index.css       ← Styles
    assets/         ← Images (Fresno Ag, FS logo)
  docs/             ← Screenshots used in this README
  server.cjs        ← Express backend, USDA SDA API pipeline (provided by instructor)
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

Frontend runs on `http://localhost:5173`. Open it in your browser.

---

## Notes

- This is a **prototype** built at Fresno State to demonstrate the concept to the California Water Institute.
- `server.cjs` was provided by the instructor per CWI's data access requirements. It handles the USDA SDA API requests and XML parsing.
- The map is centered on the Fresno/CWI area by default (`36.764061, -119.951692`).

---

## Author

Nestor Garcia-Lujano — [GitHub](https://github.com/nestorisok) | [LinkedIn](https://www.linkedin.com/in/nestor-g-976032160/)
