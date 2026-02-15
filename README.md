# Mongoose Network Monitor

A real-time network monitoring application that tracks ISP performance and website availability.

![Mongoose Icon](frontend/public/mongoose-icon.png)

## Features

- **ISP Performance Monitoring**: Automated speedtests measuring download/upload speeds, latency, and packet loss
- **Website Availability Tracking**: Monitor multiple websites with response time tracking
- **Network Path Visualization**: Traceroute functionality with color-coded hop analysis
- **Outage Detection**: Automatic detection and logging of network outages
- **Real-time Dashboard**: Modern web interface displaying current network status and historical data
- **Scheduled Jobs**: Automated monitoring every 5 minutes (connectivity) and hourly (full speedtests)

## Screenshots

![Mongoose Screenshot](frontend/public/mongoose-screenshot.png)

## Tech Stack

**Backend:**
- FastAPI (Python web framework)
- SQLModel (ORM with SQLite database)
- APScheduler (job scheduling)
- speedtest-cli (bandwidth testing)
- ping3 (latency testing)

**Frontend:**
- React with Vite
- Modern responsive UI

## Prerequisites

- Python 3.10+
- Node.js 16+
- npm

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd mongoose
```

### 2. Set Up Python Virtual Environment

```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 3. Install Backend Dependencies

```bash
pip install -r backend/requirements.txt
```

### 4. Install Frontend Dependencies

```bash
cd frontend
npm install
cd ..
```

## Running the Application

### Quick Start (Both Services)

Use the provided start script to run both backend and frontend:

```bash
bash start.sh
```

This will:
- Start the backend API on `http://localhost:8000`
- Start the frontend dev server on `http://localhost:5173` (or next available port)

### Running Services Separately

#### Backend Only

```bash
source venv/bin/activate
uvicorn backend.main:app --reload --port 8000
```

The backend will be available at `http://localhost:8000`

#### Frontend Only

```bash
cd frontend
npm run dev
```

The frontend will be available at `http://localhost:5173`

## Accessing Diagnostic Logs

Logs are stored in multiple locations:

### Application Logs

- **Main log file**: `logs/mongoose.log`
  - Contains scheduler events, monitoring job execution, and errors
  - View recent logs: `tail -f logs/mongoose.log`

- **Backend log**: `backend.log`
  - Contains uvicorn server logs and HTTP requests
  - View recent logs: `tail -f backend.log`

### Log Locations

```bash
# View last 50 lines of main application log
tail -50 logs/mongoose.log

# Follow logs in real-time
tail -f logs/mongoose.log

# Search for errors
grep -i error logs/mongoose.log

# View backend server logs
tail -f backend.log
```

## Using the API

The backend API provides RESTful endpoints for accessing monitoring data.

### Base URL

```
http://localhost:8000
```

### API Endpoints

#### Health Check

```bash
GET /
```

**Example:**
```bash
curl http://localhost:8000/
```

**Response:**
```json
{
  "message": "Mongoose Backend API is running. Access the frontend at http://localhost:5173"
}
```

---

#### Get Dashboard Statistics

```bash
GET /api/dashboard-stats
```

Returns the latest ISP metrics and website statuses.

**Example:**
```bash
curl http://localhost:8000/api/dashboard-stats
```

**Response:**
```json
{
  "isp_latest": {
    "id": 28,
    "timestamp": "2026-02-14T23:16:36.457000",
    "latency": 9.27,
    "download_speed": 243.01,
    "upload_speed": 14.28,
    "packet_loss": null,
    "is_outage": false
  },
  "websites": [
    {
      "website": {
        "id": 1,
        "url": "https://www.cnn.com/",
        "name": "CNN"
      },
      "latest_status": {
        "id": 145,
        "timestamp": "2026-02-14T23:21:36.738000",
        "website_id": 1,
        "status_code": null,
        "latency": 21.92,
        "is_up": true
      }
    }
  ]
}
```

---

#### Get ISP Metrics

```bash
GET /api/isp-metrics?limit=<number>
```

Returns historical ISP performance metrics.

**Parameters:**
- `limit` (optional): Number of records to return (default: 100)

**Example:**
```bash
curl http://localhost:8000/api/isp-metrics?limit=10
```

---

#### Get Outages

```bash
GET /api/outages?limit=<number>
```

Returns detected network outages.

**Parameters:**
- `limit` (optional): Number of records to return (default: 50)

**Example:**
```bash
curl http://localhost:8000/api/outages?limit=5
```

---

#### Get Monitored Websites

```bash
GET /api/websites
```

Returns all monitored websites.

**Example:**
```bash
curl http://localhost:8000/api/websites
```

---

#### Add Website to Monitor

```bash
POST /api/websites
Content-Type: application/json
```

**Request Body:**
```json
{
  "url": "https://example.com",
  "name": "Example Site"
}
```

**Example:**
```bash
curl -X POST http://localhost:8000/api/websites \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com", "name": "Example Site"}'
```

---

#### Delete Monitored Website

```bash
DELETE /api/websites/{website_id}
```

**Example:**
```bash
curl -X DELETE http://localhost:8000/api/websites/1
```

---

#### Get Website History

```bash
GET /api/websites/{website_id}/history?limit=<number>
```

Returns status history for a specific website.

**Parameters:**
- `limit` (optional): Number of records to return (default: 100)

**Example:**
```bash
curl http://localhost:8000/api/websites/1/history?limit=20
```

---

#### Trigger Manual Speedtest

```bash
POST /api/isp-metrics/run
```

Triggers an immediate speedtest (normally runs hourly).

**Example:**
```bash
curl -X POST http://localhost:8000/api/isp-metrics/run
```

---

#### Get Website Traceroute

```bash
GET /api/websites/{website_id}/traceroute
```

Executes a traceroute to the specified website and returns network path information.

**Example:**
```bash
curl http://localhost:8000/api/websites/1/traceroute
```

**Response:**
```json
{
  "domain": "www.cnn.com",
  "hops": [
    {
      "hop": 1,
      "ip": "192.168.1.1",
      "hostname": "router.local",
      "latency": 1.2
    },
    {
      "hop": 2,
      "ip": "10.0.0.1",
      "hostname": "isp-gateway",
      "latency": 15.3
    }
  ],
  "total_hops": 12,
  "completed": true
}
```

**Notes:**
- Traceroute may take up to 60 seconds to complete
- Hops with `"latency": null` and `"hostname": "* * *"` indicate timeouts (common and usually not a problem)
- Requires `traceroute` command to be available on the system

## Database

The application uses SQLite for data storage:

- **Location**: `backend/database.db`
- **Tables**: 
  - `ispmetric` - ISP performance data
  - `monitoredwebsite` - Websites being monitored
  - `websitestatus` - Website status history
  - `outageevent` - Detected outages

## Monitoring Schedule

- **ISP Connectivity Check**: Every 5 minutes (latency only)
- **Website Monitoring**: Every 5 minutes
- **Full Speedtest**: Every 60 minutes (download/upload speeds)

## Troubleshooting

### Backend won't start

1. Ensure virtual environment is activated:
   ```bash
   source venv/bin/activate
   ```

2. Check if port 8000 is already in use:
   ```bash
   lsof -i :8000
   ```

3. Check logs for errors:
   ```bash
   tail -50 logs/mongoose.log
   ```

### Frontend won't start

1. Ensure dependencies are installed:
   ```bash
   cd frontend && npm install
   ```

2. Check if port 5173 is in use (Vite will auto-select another port)

### No data showing in dashboard

1. Verify backend is running and accessible:
   ```bash
   curl http://localhost:8000/api/dashboard-stats
   ```

2. Check if scheduled jobs are running:
   ```bash
   tail -f logs/mongoose.log | grep "Running job"
   ```

3. Manually trigger a speedtest:
   ```bash
   curl -X POST http://localhost:8000/api/isp-metrics/run
   ```

### After renaming directory

If you rename the project directory, you must recreate the Python virtual environment:

```bash
rm -rf venv
python3 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt
```

## Development

### Backend Development

The backend uses FastAPI with auto-reload enabled. Changes to Python files will automatically restart the server.

### Frontend Development

The frontend uses Vite with HMR (Hot Module Replacement). Changes to React components will update instantly in the browser.

## License

[Add your license here]

## Contributing

[Add contribution guidelines here]
