from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional, List
import httpx
from datetime import datetime
import math
import asyncio

router = APIRouter()

class SatelliteResponse(BaseModel):
    id: str
    name: str
    latitude: float
    longitude: float
    altitude: float
    velocity: Optional[float] = None

# Global state
_satellite_cache: List[dict] = []
_cache_time: Optional[datetime] = None
_is_fetching = False
CACHE_DURATION = 7200  # 2 hours

# Satellite groups to fetch (in order of priority)
TLE_GROUPS = [
    "stations",      # Space stations (~20)
    "starlink",      # Starlink satellites
    "gps-ops",       # GPS operational
    "weather",       # Weather satellites
    "noaa",          # NOAA satellites
]

async def fetch_tle_group(client: httpx.AsyncClient, group: str) -> str:
    """Fetch a single TLE group"""
    url = f"https://celestrak.org/NORAD/elements/gp.php?GROUP={group}&FORMAT=tle"
    response = await client.get(url, follow_redirects=True, timeout=30.0)
    response.raise_for_status()
    return response.text

def parse_tle_data(tle_data: str) -> List[dict]:
    """Parse TLE format into satellite objects"""
    lines = tle_data.strip().split('\n')
    satellites = []
    
    for i in range(0, len(lines) - 2, 3):
        name = lines[i].strip() if i < len(lines) else ""
        line1 = lines[i + 1].strip() if i + 1 < len(lines) else ""
        line2 = lines[i + 2].strip() if i + 2 < len(lines) else ""
        
        if not name or not line1.startswith('1 ') or not line2.startswith('2 '):
            continue
        
        try:
            sat_id = line1[2:7].strip()
            
            # Parse orbital elements
            inclination = float(line2[8:16].strip())
            raan = float(line2[17:25].strip())
            eccentricity = float('0.' + line2[26:33].strip())
            arg_perigee = float(line2[34:42].strip())
            mean_anomaly = float(line2[43:51].strip())
            mean_motion = float(line2[52:63].strip())
            
            # Calculate orbital parameters
            mu = 398600.4418  # Earth GM in km³/s²
            n = mean_motion * 2 * math.pi / 86400
            a = (mu / (n * n)) ** (1/3) if n > 0 else 7000
            altitude = a - 6371.0
            velocity = math.sqrt(mu / a) if a > 0 else 7.0
            
            # Position approximation
            phase = math.radians(mean_anomaly)
            lat = inclination * math.sin(phase)
            lon = (raan + arg_perigee + mean_anomaly) % 360 - 180
            
            satellites.append({
                "id": sat_id,
                "name": name[:50],  # Limit name length
                "latitude": round(lat, 4),
                "longitude": round(lon, 4),
                "altitude": round(altitude, 1),
                "velocity": round(velocity, 3)
            })
        except Exception:
            continue
    
    return satellites

async def refresh_cache():
    """Fetch all satellite groups and update cache"""
    global _satellite_cache, _cache_time, _is_fetching
    
    if _is_fetching:
        return
    
    _is_fetching = True
    
    try:
        all_satellites = []
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            # Fetch multiple groups concurrently
            tasks = [fetch_tle_group(client, group) for group in TLE_GROUPS]
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            for result in results:
                if isinstance(result, str):
                    sats = parse_tle_data(result)
                    all_satellites.extend(sats)
        
        # Remove duplicates by ID
        seen = set()
        unique = []
        for sat in all_satellites:
            if sat['id'] not in seen:
                seen.add(sat['id'])
                unique.append(sat)
        
        _satellite_cache = unique
        _cache_time = datetime.utcnow()
        
        print(f"Loaded {len(_satellite_cache)} satellites")
        
    except Exception as e:
        print(f"Error refreshing satellite cache: {e}")
    finally:
        _is_fetching = False

@router.on_event("startup")
async def startup_fetch():
    """Pre-fetch satellites on startup"""
    await refresh_cache()

@router.get("")
async def get_satellites():
    """Get all cached satellites"""
    global _cache_time
    
    # Check if cache needs refresh
    if not _satellite_cache or (_cache_time and 
        (datetime.utcnow() - _cache_time).total_seconds() > CACHE_DURATION):
        asyncio.create_task(refresh_cache())
    
    return JSONResponse(content=_satellite_cache)

@router.get("/{satellite_id}")
async def get_satellite(satellite_id: str):
    """Get specific satellite by NORAD ID"""
    for sat in _satellite_cache:
        if sat["id"] == satellite_id:
            return sat
    
    raise HTTPException(status_code=404, detail="Satellite not found")

@router.post("/refresh")
async def force_refresh():
    """Force refresh satellite data"""
    await refresh_cache()
    return {"status": "refreshed", "count": len(_satellite_cache)}
