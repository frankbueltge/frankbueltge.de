"""SHADE, the second eye, step 2 of 3: the ten tiles onto the Field's 6,399 places. Per place and reading: the middle value of its clear 4 km samples, for several indices (the first is the one used, near-infrared light sent back by leaves).
Run it in the folder that holds modis/; it writes places.npy and places_keys.txt there: python3 reduce.py <the Field's folder>"""
import numpy as np, glob, os, sys, datetime as dt, warnings
from concurrent.futures import ProcessPoolExecutor
warnings.filterwarnings("ignore")
F=sys.argv[1].rstrip("/")+"/data119/"
z=np.load(F+"forest.npz"); LAT,LON=z["lat"],z["lon"]; R=6371007.181; PX=463.312716527778
cellid=-np.ones((len(LAT),len(LON)),int); cellid[z["row"],z["col"]]=np.arange(len(z["row"]))
TILES=[(10,8),(10,9),(10,10),(11,8),(11,9),(11,10),(12,8),(12,9),(12,10),(13,9)]
def ids(h,v):
    j,i=np.meshgrid(np.arange(300),np.arange(300))
    x=(h*2400+8*(j+.5))*PX-20015109.354; y=10007554.677-(v*2400+8*(i+.5))*PX
    la=np.degrees(y/R); lo=np.degrees(x/(R*np.cos(np.radians(la))))
    r=np.round((la-LAT[0])/.25).astype(int); c=np.round((lo-LON[0])/.25).astype(int)
    ok=(r>=0)&(r<len(LAT))&(c>=0)&(c<len(LON)); out=-np.ones(r.shape,int); out[ok]=cellid[r[ok],c[ok]]; return out
ID={t:ids(*t) for t in TILES}
KEYS=sorted({os.path.basename(f).split("_")[1] for f in glob.glob("modis/MCD43A4_*_h*.npz")})
def one(k):
    n=len(z["row"]); acc=[]
    for t in TILES:
        f=f"modis/MCD43A4_{k}_h{t[0]:02d}v{t[1]:02d}.npz"
        if not os.path.exists(f): continue
        d=np.load(f); b={i:d[f"Nadir_Reflectance_Band{i}"].astype(float) for i in (1,2,3,5,6)}; q=d["BRDF_Albedo_Band_Mandatory_Quality_Band2"]
        m=(ID[t]>=0); good=m&(q<=1)
        for i in b: good&=(b[i]<32000)&(b[i]>0)
        acc.append(np.stack([ID[t][good].astype(float)]+[b[i][good]/1e4 for i in (1,2,3,5,6)]+[q[good].astype(float)]))
    A=np.concatenate(acc,1); c=A[0].astype(int); r,nir,bl,s5,s6=A[1:6]
    clear=(bl<.045)
    A=A[:,clear]; c=c[clear]; r,nir,bl,s5,s6=A[1:6]
    ix=[nir*(nir-r)/(nir+r), 2.5*(nir-r)/(nir+2.4*r+1), (nir-s6)/(nir+s6), (nir-s5)/(nir+s5), nir, r, bl, s6]
    o=np.argsort(c,kind="stable"); c=c[o]; u,st=np.unique(c,return_index=True); en=np.r_[st[1:],len(c)]
    out=np.full((len(ix)+1,n),np.nan,np.float32); out[-1]=0
    for m,x in enumerate(ix):
        x=x[o]
        for uu,a,e in zip(u,st,en):
            if e-a>=5: out[m,uu]=np.median(x[a:e])
    for uu,a,e in zip(u,st,en): out[-1,uu]=e-a
    return out
if __name__=="__main__":
    with ProcessPoolExecutor(6) as ex: O=np.stack(list(ex.map(one,KEYS,chunksize=8)))
    np.save("places.npy",O); open("places_keys.txt","w").write("\n".join(KEYS)); print(O.shape, len(KEYS), KEYS[0],KEYS[-1])
