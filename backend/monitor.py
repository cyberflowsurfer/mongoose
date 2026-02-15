import speedtest
import ping3
import requests
import logging
from datetime import datetime
from sqlmodel import Session, select
from sqlalchemy import func
from .database import engine
# ... imports ...
from .models import ISPMetric, WebsiteStatus, MonitoredWebsite, OutageEvent

logger = logging.getLogger(__name__)

def get_db_session():
    with Session(engine) as session:
        yield session

def run_full_speedtest():
    logger.info("Starting ISP Speedtest...")
    try:
        st = speedtest.Speedtest()
        st.get_best_server()
        download = st.download() / 1_000_000 # Mbps
        upload = st.upload() / 1_000_000 # Mbps
        results_dict = st.results.dict()
        ping = results_dict['ping']
        
        # Packet loss calculation
        lost = 0
        total_pings = 5
        for _ in range(total_pings):
            try:
                if ping3.ping('8.8.8.8', timeout=1) is None:
                    lost += 1
            except Exception:
                lost += 1
        packet_loss = (lost / total_pings) * 100
        
        metric = ISPMetric(
            download_speed=download,
            upload_speed=upload,
            latency=ping,
            packet_loss=packet_loss
        )
        
        with Session(engine) as session:
            session.add(metric)
            session.commit()
            
        logger.info(f"ISP Speedtest completed: D:{download:.2f} U:{upload:.2f} L:{ping:.2f} Loss:{packet_loss}%")
        
    except Exception as e:
        logger.error(f"Error running ISP speedtest: {e}")

def check_isp_connectivity() -> bool:
    """
    Checks connectivity to 8.8.8.8.
    Returns True if Up, False if Down.
    Logs outage metric if Down.
    Manages OutageEvent records.
    """
    is_up = True
    latency = None
    try:
        latency_sec = ping3.ping('8.8.8.8', timeout=2)
        if latency_sec is None:
            is_up = False
        else:
            latency = latency_sec * 1000
    except Exception as e:
        logger.error(f"Error checking connectivity: {e}")
        is_up = False
        
    with Session(engine) as session:
        # Check for open outage event
        open_outage = session.exec(select(OutageEvent).where(OutageEvent.end_time == None)).first()
        
        if not is_up:
            session.add(ISPMetric(is_outage=True))
            if not open_outage:
                # Start new outage event
                new_outage = OutageEvent(start_time=datetime.utcnow())
                session.add(new_outage)
                logger.warning("ISP Outage Started. Event recorded.")
            else:
                # Outage ongoing, nothing to do
                pass
            session.commit()
            logger.warning("ISP Connectivity Check Failed.")
        else:
            session.add(ISPMetric(latency=latency))
            if open_outage:
                # Close outage event
                open_outage.end_time = datetime.utcnow()
                open_outage.duration_seconds = int((open_outage.end_time - open_outage.start_time).total_seconds())
                session.add(open_outage)
                logger.info(f"ISP Outage Ended. Duration: {open_outage.duration_seconds}s")
            session.commit()
            
    return is_up

def check_single_website(website_id: int):
    with Session(engine) as session:
        website = session.get(MonitoredWebsite, website_id)
        if not website:
            return
            
        logger.info(f"Checking website: {website.url}")
        
        # Domain extraction for ping
        domain = website.url.split("//")[-1].split("/")[0].split(":")[0]
        
        latency = None
        try:
            latency_sec = ping3.ping(domain, timeout=2)
            if latency_sec is not None:
                latency = latency_sec * 1000 # ms
        except Exception as e:
            logger.warning(f"Ping failed for {domain}: {e}")
            
        status_code = None
        is_up = False
        try:
            response = requests.get(website.url, timeout=5)
            status_code = response.status_code
            is_up = response.ok
        except Exception as e:
            logger.warning(f"HTTP check failed for {website.url}: {e}")
            is_up = False
            
        status = WebsiteStatus(
            website_id=website.id,
            latency=latency,
            status_code=status_code,
            is_up=is_up
        )
        session.add(status)
        session.commit()
        logger.info(f"Website {website.url} status: Up={is_up}, Latency={latency}")


def check_all_websites():
    with Session(engine) as session:
        websites = session.exec(select(MonitoredWebsite)).all()
        for site in websites:
            check_single_website(site.id)

def run_traceroute(domain: str) -> dict:
    """
    Execute traceroute to domain and return hop data.
    Returns dict with hops list and metadata.
    """
    import subprocess
    import re
    
    try:
        # Run traceroute with max 20 hops, 2 second timeout per hop
        result = subprocess.run(
            ['traceroute', '-m', '20', '-w', '2', domain],
            capture_output=True,
            text=True,
            timeout=60  # Overall timeout
        )
        
        hops = []
        lines = result.stdout.split('\n')
        
        for line in lines[1:]:  # Skip first line (header)
            if not line.strip():
                continue
                
            # Parse traceroute output
            # Format: " 1  router.local (192.168.1.1)  1.234 ms  1.123 ms  1.456 ms"
            match = re.match(r'\s*(\d+)\s+(.+)', line)
            if match:
                hop_num = int(match.group(1))
                hop_data = match.group(2).strip()
                
                # Check for timeout (asterisks)
                if '*' in hop_data:
                    hops.append({
                        'hop': hop_num,
                        'ip': None,
                        'hostname': '* * *',
                        'latency': None
                    })
                    continue
                
                # Extract hostname/IP and latency
                # Try to match: "hostname (ip) latency ms"
                ip_match = re.search(r'\(([0-9.]+)\)', hop_data)
                latency_match = re.search(r'(\d+\.?\d*)\s*ms', hop_data)
                
                ip = ip_match.group(1) if ip_match else None
                latency = float(latency_match.group(1)) if latency_match else None
                
                # Extract hostname (text before IP)
                hostname = None
                if ip_match:
                    hostname = hop_data[:ip_match.start()].strip()
                    if not hostname:
                        hostname = ip
                else:
                    # No IP found, use first word as hostname
                    hostname = hop_data.split()[0] if hop_data else None
                
                hops.append({
                    'hop': hop_num,
                    'ip': ip,
                    'hostname': hostname,
                    'latency': latency
                })
        
        return {
            'domain': domain,
            'hops': hops,
            'total_hops': len(hops),
            'completed': True
        }
        
    except subprocess.TimeoutExpired:
        logger.error(f"Traceroute to {domain} timed out")
        return {
            'domain': domain,
            'hops': [],
            'total_hops': 0,
            'completed': False,
            'error': 'Timeout'
        }
    except Exception as e:
        logger.error(f"Error running traceroute to {domain}: {e}")
        return {
            'domain': domain,
            'hops': [],
            'total_hops': 0,
            'completed': False,
            'error': str(e)
        }
