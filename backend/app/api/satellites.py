from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import httpx
from sgp4.api import Satrec, jday
from datetime import datetime
import math

router = APIRouter()

class SatelliteResponse(BaseModel):
    id: str
    name: str
    latitude: float
    longitude: float
    altitude: float  # km
    velocity: Optional[float] = None  # km/s
    
# Cache for TLE data
_tle_cache = None
_tle_cache_time = None
CACHE_DURATION = 2 * 60 * 60  # 2 hours in seconds

async def fetch_tle_data():
    """Fetch TLE data from CelesTrak"""
    global _tle_cache, _tle_cache_time
    
    # Check cache
    if _tle_cache and _tle_cache_time:
        if (datetime.now() - _tle_cache_time).total_seconds() < CACHE_DURATION:
            return _tle_cache
    
    urls = [
        "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle",
        # Fallback: Space-Track (requires auth, but CelesTrak mirrors it)
    ]
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        for url in urls:
            try:
                response = await client.get(url)
                response.raise_for_status()
                data = response.text
                
                # Parse TLE
                satellites = parse_tle(data)
                _tle_cache = satellites
                _tle_cache_time = datetime.now()
                return satellites
            except Exception as e:
                print(f"Error fetching from {url}: {e}")
                continue
    
    raise HTTPException(status_code=503, detail="Unable to fetch TLE data")

def parse_tle(tle_data: str) -> list:
    """Parse TLE data and calculate satellite positions"""
    lines = tle_data.strip().split('\n')
    satellites = []
    
    # Current time for position calculation
    now = datetime.utcnow()
    jd, fr = jday(now.year, now.month, now.day, now.hour, now.minute, now.second)
    
    for i in range(0, len(lines) - 2, 3):
        name = lines[i].strip()
        line1 = lines[i + 1].strip() if i + 1 < len(lines) else ""
        line2 = lines[i + 2].strip() if i + 2 < len(lines) else ""
        
        if not name or not line1.startswith('1 ') or not line2.startswith('2 '):
            continue
        
        try:
            # Create satellite object from TLE
            satellite = Satrec.twoline2satrec(line1, line2)
            
            # Get position
            error, position, velocity = satellite.sgp4(jd, fr)
            
            if error != 0:
                continue
            
            # Convert ECI to geodetic (simplified)
            x, y, z = position
            r = math.sqrt(x*x + y*y + z*z)
            
            # Latitude and longitude (simplified, ignoring Earth rotation)
            lat = math.degrees(math.asin(z / r))
            lon = math.degrees(math.atan2(y, x))
            
            # Altitude (km above Earth surface)
            earth_radius = 6371.0
            altitude = r - earth_radius
            
            # Velocity magnitude
            vx, vy, vz = velocity
            vel = math.sqrt(vx*vx + vy*vy + vz*vz)
            
            # Extract NORAD ID from line 1
            sat_id = line1[2:7].strip()
            
            satellites.append({
                "id": sat_id,
                "name": name,
                "latitude": lat,
                "longitude": lon,
                "altitude": altitude,
                "velocity": vel
            })
        except Exception as e:
            print(f"Error parsing satellite {name}: {e}")
            continue
    
    return satellites[:500]  # Limit for performance

@router.get("")
async def get_satellites():
    """Get all active satellites with current positions"""
    satellites = await fetch_tle_data()
    return satellites

@router.get("/{satellite_id}")
async def get_satellite(satellite_id: str):
    """Get a specific satellite by NORAD ID"""
    satellites = await fetch_tle_data()
    
    for sat in satellites:
        if sat["id"] == satellite_id:
            return sat
    
    raise HTTPException(status_code=404, detail="Satellite not found")

@router.get("/passes/{satellite_id}")
async def get_satellite_passes(satellite_id: str, lat: float, lon: float):
    """Get upcoming passes for a satellite from a ground location"""
    # TODO: Implement pass prediction
    return {
        "satellite_id": satellite_id,
        "observer": {"latitude": lat, "longitude": lon},
        "passes": []
    }
