from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import httpx
from datetime import datetime
import math
import asyncio

app = FastAPI(title="GlobalWatch API", version="0.1.0")

# CORS - allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Cache
_satellites: List[dict] = []
_aircraft: List[dict] = []
_vessels: List[dict] = []
_news: List[dict] = []
_last_fetch: Optional[datetime] = None

@app.get("/")
async def root():
    return {
        "message": "GlobalWatch API", 
        "version": "0.1.0",
        "endpoints": ["/health", "/api/satellites", "/api/aircraft", "/api/vessels", "/api/news"]
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy", 
        "satellites": len(_satellites),
        "aircraft": len(_aircraft),
        "vessels": len(_vessels),
        "news": len(_news)
    }

# ============ SATELLITES ============

@app.get("/api/satellites")
async def get_satellites():
    """Get all satellites"""
    global _satellites, _last_fetch
    
    if not _satellites:
        await fetch_satellites()
    
    return _satellites

@app.get("/api/satellites/{sat_id}")
async def get_satellite(sat_id: str):
    for sat in _satellites:
        if sat["id"] == sat_id:
            return sat
    return {"error": "not found", "id": sat_id}

async def fetch_satellites():
    """Fetch TLE data from CelesTrak"""
    global _satellites, _last_fetch
    
    groups = ["stations", "weather", "gps-ops", "starlink"]
    all_sats = []
    
    async with httpx.AsyncClient(timeout=60.0) as client:
        for group in groups:
            try:
                url = f"https://celestrak.org/NORAD/elements/gp.php?GROUP={group}&FORMAT=tle"
                resp = await client.get(url, follow_redirects=True)
                if resp.status_code == 200:
                    sats = parse_tle(resp.text)
                    all_sats.extend(sats)
                    print(f"[SAT] Loaded {len(sats)} from {group}")
            except Exception as e:
                print(f"[SAT] Error fetching {group}: {e}")
    
    # Dedupe by ID
    seen = set()
    unique = []
    for s in all_sats:
        if s["id"] not in seen:
            seen.add(s["id"])
            unique.append(s)
    
    _satellites = unique
    _last_fetch = datetime.utcnow()
    print(f"[SAT] Total: {len(_satellites)} satellites")

def parse_tle(tle_data: str) -> List[dict]:
    """Parse TLE format into satellite objects"""
    lines = tle_data.strip().split('\n')
    sats = []
    
    for i in range(0, len(lines) - 2, 3):
        try:
            name = lines[i].strip()
            line1 = lines[i + 1].strip()
            line2 = lines[i + 2].strip()
            
            if not line1.startswith('1 ') or not line2.startswith('2 '):
                continue
            
            sat_id = line1[2:7].strip()
            
            # Parse orbital elements from line 2
            inc = float(line2[8:16])
            raan = float(line2[17:25])
            ecc = float('0.' + line2[26:33])
            argp = float(line2[34:42])
            mean_anom = float(line2[43:51])
            mean_motion = float(line2[52:63])
            
            # Semi-major axis
            mu = 398600.4418
            n = mean_motion * 2 * math.pi / 86400
            a = (mu / (n * n)) ** (1/3) if n > 0 else 7000
            alt = a - 6371
            vel = math.sqrt(mu / a) if a > 0 else 7.0
            
            # Approximate lat/lon
            phase = math.radians(mean_anom)
            lat = inc * math.sin(phase)
            lon = (raan + argp + mean_anom) % 360 - 180
            
            sats.append({
                "id": sat_id,
                "name": name[:50],
                "latitude": round(lat, 4),
                "longitude": round(lon, 4),
                "altitude": round(alt, 1),
                "velocity": round(vel, 3),
                "type": "satellite"
            })
        except:
            continue
    
    return sats

# ============ AIRCRAFT (OpenSky) ============

@app.get("/api/aircraft")
async def get_aircraft():
    """Get aircraft from OpenSky Network"""
    global _aircraft
    
    if not _aircraft:
        await fetch_aircraft()
    
    return _aircraft

async def fetch_aircraft():
    """Fetch aircraft from OpenSky Network (free, no auth)"""
    global _aircraft
    
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            # OpenSky live aircraft API
            url = "https://opensky-network.org/api/states/all"
            resp = await client.get(url)
            
            if resp.status_code == 200:
                data = resp.json()
                states = data.get("states", [])[:500]  # Limit to 500
                
                _aircraft = []
                for state in states:
                    try:
                        # OpenSky state format: [icao24, callsign, origin_country, time_position, last_contact,
                        #                         lon, lat, baro_altitude, on_ground, velocity, true_track, 
                        #                         vertical_rate, sensors, geo_altitude, squawk, spi, position_source]
                        if state[5] and state[6]:  # has lat/lon
                            _aircraft.append({
                                "id": state[0],  # icao24
                                "callsign": (state[1] or "").strip(),
                                "country": state[2] or "Unknown",
                                "latitude": state[6],
                                "longitude": state[5],
                                "altitude": state[7] or state[13] or 0,
                                "velocity": state[9] or 0,
                                "heading": state[10] or 0,
                                "on_ground": state[8] or False,
                                "type": "aircraft"
                            })
                    except:
                        continue
                
                print(f"[AIR] Loaded {len(_aircraft)} aircraft")
    except Exception as e:
        print(f"[AIR] Error: {e}")
        _aircraft = []

# ============ VESSELS (AIS) ============

@app.get("/api/vessels")
async def get_vessels():
    """Get vessels - placeholder for AIS data"""
    # AIS requires paid API or hardware receiver
    # For now, return empty - will integrate with MarineTraffic or similar
    global _vessels
    return _vessels

# ============ NEWS ============

@app.get("/api/news")
async def get_news():
    """Get news feeds"""
    global _news
    return _news

# ============ STARTUP ============

@app.on_event("startup")
async def startup():
    """Load all data on startup"""
    print("=" * 50)
    print("GlobalWatch API Starting...")
    print("=" * 50)
    
    # Fetch in parallel
    await asyncio.gather(
        fetch_satellites(),
        fetch_aircraft()
    )
    
    print(f"[STARTUP] Satellites: {len(_satellites)}, Aircraft: {len(_aircraft)}")
