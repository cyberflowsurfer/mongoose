from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
from .monitor import run_full_speedtest, check_all_websites, check_isp_connectivity
from .config import settings
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

scheduler = BackgroundScheduler()

def connectivity_job_wrapper():
    is_up = check_isp_connectivity()
    
    # Dynamic scheduling logic
    try:
        job = scheduler.get_job("isp_connectivity")
        if not job:
            return

        current_interval_seconds = job.trigger.interval.total_seconds()
        
        if not is_up:
            # Outage detected
            if current_interval_seconds != 30:
                scheduler.reschedule_job("isp_connectivity", trigger=IntervalTrigger(seconds=30))
                logger.warning("ISP Down. Switched to 30s polling.")
        else:
            # Status Normal
            normal_interval_seconds = settings.ISP_PING_INTERVAL_MINUTES * 60
            if current_interval_seconds != normal_interval_seconds:
                scheduler.reschedule_job("isp_connectivity", trigger=IntervalTrigger(minutes=settings.ISP_PING_INTERVAL_MINUTES))
                logger.info("ISP Restored. Switched to normal polling.")
                
    except Exception as e:
        logger.error(f"Error in connectivity scheduling: {e}")

def start_scheduler():
    # ISP Speedtest Job (Keep separate for heavy lifting)
    scheduler.add_job(
        run_full_speedtest,
        trigger=IntervalTrigger(minutes=settings.ISP_CHECK_INTERVAL_MINUTES),
        id="isp_speedtest",
        replace_existing=True,
        next_run_time=datetime.now()
    )
    
    # ISP Connectivity Job (Dynamic Interval)
    scheduler.add_job(
        connectivity_job_wrapper,
        trigger=IntervalTrigger(minutes=settings.ISP_PING_INTERVAL_MINUTES),
        id="isp_connectivity",
        replace_existing=True,
        next_run_time=datetime.now()
    )
    
    # Website Check Job
    scheduler.add_job(
        check_all_websites,
        trigger=IntervalTrigger(minutes=settings.WEBSITE_CHECK_INTERVAL_MINUTES),
        id="website_check",
        replace_existing=True,
        next_run_time=datetime.now()
    )
    
    scheduler.start()
    logger.info("Scheduler started.")

def shutdown_scheduler():
    scheduler.shutdown()
