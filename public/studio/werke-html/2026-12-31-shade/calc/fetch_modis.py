"""SHADE, the second eye, step 1 of 3: one reading per 16 days of the view- and sun-corrected reflectance (MCD43A4 v6.1), ten tiles over the Amazon, from the open archive's 4 km overviews.
Run it in an empty folder; it makes modis/ there (about 6,000 small files): python3 fetch_modis.py MCD43A4 Nadir_Reflectance_Band1,Nadir_Reflectance_Band2,Nadir_Reflectance_Band3,Nadir_Reflectance_Band5,Nadir_Reflectance_Band6,BRDF_Albedo_Band_Mandatory_Quality_Band2 [threads]
Needs numpy, requests and rasterio. No account and no key."""
import numpy as np, requests, rasterio, time, sys, os, datetime as dt, re, threading
from concurrent.futures import ThreadPoolExecutor
OUT="modis"; os.makedirs(OUT,exist_ok=True); TILES=[(10,8),(10,9),(10,10),(11,8),(11,9),(11,10),(12,8),(12,9),(12,10),(13,9)]
PROD=sys.argv[1]; LAY=sys.argv[2].split(","); W=int(sys.argv[3]) if len(sys.argv)>3 else 16
BASE="https://modiseuwest.blob.core.windows.net/modis-061-cogs"
lock=threading.Lock(); tok=[None,0]
def sas():
    with lock:
        if time.time()-tok[1]>1200:
            for k in range(6):
                try:
                    tok[0]=requests.get("https://planetarycomputer.microsoft.com/api/sas/v1/sign",params={"href":BASE+"/MOD13A1/11/09/2023289/MOD13A1.A2023289.h11v09.061.2023305235700_500m_16_days_EVI.tif"},timeout=60).json()["href"].split("?",1)[1]; tok[1]=time.time(); break
                except Exception as e: time.sleep(3)
        return tok[0]
def days():
    out=[]
    for y in range(2000,2027):
        for d in range(1,366,16):
            mid=d+8 if PROD.startswith("MCD43") else d
            day=dt.date(y,1,1)+dt.timedelta(days=mid-1)
            if dt.date(2000,2,18)<=day<=dt.date(2026,12,28): out.append((y,d,day))
    return out
S=requests.Session(); S.mount("https://",requests.adapters.HTTPAdapter(pool_connections=32,pool_maxsize=32))
def listing(h,v,day):
    p=f"{PROD}/{h:02d}/{v:02d}/{day.year}{day.timetuple().tm_yday:03d}/"
    for k in range(5):
        try:
            r=S.get(f"{BASE}?restype=container&comp=list&prefix={p}&{sas()}",timeout=60)
            if r.status_code==200: return re.findall(r"<Name>([^<]+)</Name>",r.text)
        except Exception: pass
        time.sleep(1+k)
    return None
def one(job):
    (y,d,day),(h,v)=job
    f=f"{OUT}/{PROD}_{y}{d:03d}_h{h:02d}v{v:02d}.npz"
    if os.path.exists(f): return "had"
    names=listing(h,v,day)
    if names is None: return "listfail"
    if not names: return "none"
    got={}
    for l in LAY:
        n=[x for x in names if x.endswith("_"+l+".tif")]
        if not n: return "nolayer"
        n=sorted(n)[-1]
        for k in range(5):
            try:
                with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",GDAL_HTTP_MERGE_CONSECUTIVE_RANGES="YES",GDAL_HTTP_MAX_RETRY="3",GDAL_HTTP_RETRY_DELAY="1",VSI_CACHE="FALSE",GDAL_NUM_THREADS="1"):
                    with rasterio.open(f"{BASE}/{n}?{sas()}",overview_level=2) as s: got[l]=s.read(1)
                break
            except Exception as e:
                err=str(e)[:90]; time.sleep(1+k)
        else: return "readfail "+err
    np.savez_compressed(f+".tmp.npz",**got); os.replace(f+".tmp.npz",f); return "ok"
jobs=[(d,t) for d in days() for t in TILES]
from collections import Counter
c=Counter(); t0=time.time()
with ThreadPoolExecutor(W) as ex:
    for i,r in enumerate(ex.map(one,jobs)):
        c[r]+=1
        if i%200==0: print(i,len(jobs),dict(c),round(time.time()-t0),flush=True)
print("done",dict(c),round(time.time()-t0))
