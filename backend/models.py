from datetime import datetime
from typing import Optional, List
from sqlmodel import Field, SQLModel, Relationship

class ISPMetric(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    latency: Optional[float] = None # ms
    download_speed: Optional[float] = None # Mbps
    upload_speed: Optional[float] = None # Mbps
    packet_loss: Optional[float] = None # %
    is_outage: bool = Field(default=False)

class MonitoredWebsite(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    url: str
    icon: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    statuses: List["WebsiteStatus"] = Relationship(back_populates="website")

class WebsiteStatus(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    website_id: int = Field(default=None, foreign_key="monitoredwebsite.id")
    status_code: Optional[int] = None
    latency: Optional[float] = None # ms
    is_up: bool = False
    
    website: Optional[MonitoredWebsite] = Relationship(back_populates="statuses")

class OutageEvent(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    start_time: datetime = Field(default_factory=datetime.utcnow)
    end_time: Optional[datetime] = None
    duration_seconds: Optional[int] = None

class AppConfig(SQLModel, table=True):
    key: str = Field(primary_key=True)
    value: str
