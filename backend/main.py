from fastapi import FastAPI, Depends, HTTPException
from contextlib import asynccontextmanager
from sqlmodel import Session, select
from typing import List, Optional, Dict, Any
from datetime import datetime
import logging

# Import from local modules
# When running with uvicorn backend.main:app, these imports should be relative or absolute from root
from .database import create_db_and_tables, get_session
from .models import ISPMetric, MonitoredWebsite, WebsiteStatus, OutageEvent
from .scheduler import start_scheduler, shutdown_scheduler, scheduler
from .monitor import run_full_speedtest, check_single_website

# Setup logging
import os
os.makedirs("logs", exist_ok=True)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler("logs/mongoose.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    start_scheduler()
    yield
    shutdown_scheduler()

app = FastAPI(lifespan=lifespan)

# CORS
from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Mongoose Backend API is running. Access the frontend at http://localhost:5173"}

@app.get("/api/outages", response_model=List[OutageEvent])
def get_outages(limit: int = 50, session: Session = Depends(get_session)):
    outages = session.exec(select(OutageEvent).order_by(OutageEvent.start_time.desc()).limit(limit)).all()
    return outages

@app.get("/api/isp-metrics", response_model=List[ISPMetric])
def get_isp_metrics(limit: int = 100, session: Session = Depends(get_session)):
    metrics = session.exec(select(ISPMetric).order_by(ISPMetric.timestamp.desc()).limit(limit)).all()
    return metrics

@app.post("/api/isp-metrics/run")
def trigger_isp_test():
    # Trigger in background
    scheduler.add_job(run_full_speedtest, id=f"manual_speedtest_{datetime.now().timestamp()}")
    return {"message": "Speedtest triggered"}

@app.get("/api/websites", response_model=List[MonitoredWebsite])
def get_websites(session: Session = Depends(get_session)):
    websites = session.exec(select(MonitoredWebsite)).all()
    return websites

@app.post("/api/websites", response_model=MonitoredWebsite)
def add_website(website: MonitoredWebsite, session: Session = Depends(get_session)):
    session.add(website)
    session.commit()
    session.refresh(website)
    # Trigger an immediate check
    scheduler.add_job(check_single_website, args=[website.id], id=f"check_site_{website.id}_{datetime.now().timestamp()}")
    return website

@app.delete("/api/websites/{website_id}")
def delete_website(website_id: int, session: Session = Depends(get_session)):
    website = session.get(MonitoredWebsite, website_id)
    if not website:
        raise HTTPException(status_code=404, detail="Website not found")
    
    # Delete related status history first to avoid foreign key constraint errors
    from sqlmodel import delete
    session.exec(delete(WebsiteStatus).where(WebsiteStatus.website_id == website_id))
    
    # Now delete the website
    session.delete(website)
    session.commit()
    return {"ok": True}

@app.get("/api/websites/{website_id}/history", response_model=List[WebsiteStatus])
def get_website_history(website_id: int, limit: int = 100, session: Session = Depends(get_session)):
    history = session.exec(select(WebsiteStatus).where(WebsiteStatus.website_id == website_id).order_by(WebsiteStatus.timestamp.desc()).limit(limit)).all()
    return history

@app.get("/api/dashboard-stats")
def get_dashboard_stats(session: Session = Depends(get_session)):
    # Get latest ISP metric (for status/latency)
    latest_isp = session.exec(select(ISPMetric).order_by(ISPMetric.timestamp.desc()).limit(1)).first()
    
    # Get latest ISP metric that has speed data (for download/upload)
    latest_speed = session.exec(select(ISPMetric).where(ISPMetric.download_speed != None).order_by(ISPMetric.timestamp.desc()).limit(1)).first()
    
    # Merge speed data if latest_isp doesn't have it
    if latest_isp and latest_speed:
        if latest_isp.download_speed is None:
            latest_isp.download_speed = latest_speed.download_speed
        if latest_isp.upload_speed is None:
            latest_isp.upload_speed = latest_speed.upload_speed
    
    # Get latest status for each website
    websites = session.exec(select(MonitoredWebsite)).all()
    website_stats = []
    for site in websites:
        last_status = session.exec(select(WebsiteStatus).where(WebsiteStatus.website_id == site.id).order_by(WebsiteStatus.timestamp.desc()).limit(1)).first()
        website_stats.append({
            "website": site,
            "latest_status": last_status
        })
        
    return {
        "isp_latest": latest_isp,
        "speedtest_timestamp": latest_speed.timestamp.isoformat() + 'Z' if latest_speed else None,
        "websites": website_stats
    }

@app.get("/api/websites/{website_id}/traceroute")
def get_traceroute(website_id: int, session: Session = Depends(get_session)):
    website = session.get(MonitoredWebsite, website_id)
    if not website:
        raise HTTPException(status_code=404, detail="Website not found")
    
    # Extract domain from URL
    domain = website.url.split("//")[-1].split("/")[0].split(":")[0]
    
    # Run traceroute
    from .monitor import run_traceroute
    result = run_traceroute(domain)
    return result

@app.get("/api/metrics/start-date")
def get_collection_start_date(session: Session = Depends(get_session)):
    """Get the earliest metric timestamp to show when data collection started."""
    earliest_isp = session.exec(
        select(ISPMetric).order_by(ISPMetric.timestamp.asc()).limit(1)
    ).first()
    
    if earliest_isp:
        return {"start_date": earliest_isp.timestamp.isoformat() + 'Z'}
    return {"start_date": None}

@app.delete("/api/metrics/clear")
def clear_all_metrics(session: Session = Depends(get_session)):
    """Delete all metrics (ISP, website status, outages) but preserve websites and settings."""
    from sqlmodel import delete
    
    # Delete ISP metrics
    session.exec(delete(ISPMetric))
    
    # Delete website status history
    session.exec(delete(WebsiteStatus))
    
    # Delete outage events
    session.exec(delete(OutageEvent))
    
    session.commit()
    
    return {"message": "All metrics cleared successfully"}
