"""Original 3D ASCII winter scene generator. Python standard library only."""
from math import sin, cos, pi, sqrt
from random import Random
from pathlib import Path
import json, argparse, http.server, webbrowser

ROOT = Path(__file__).resolve().parent
TAU = 2*pi

FOLIAGE_POINTS = 34000
GARLAND_POINTS = 5400
ORNAMENTS = 32
ORNAMENT_POINTS = 260
GIFT_POINTS = 1400
GIFT_COUNT = 7

TIER_BASES = [0,54,108,164,220,276,332,386,438]
TIER_WIDTHS = [199,184,166,149,130,109,87,63,39]
TIER_HEIGHTS = [72,70,68,66,64,62,62,62,62]
TIER_SAMPLES = [5900,5300,4800,4300,3700,3200,2600,2100,2100]

def tier_radius(layer, t, a):
    """Rounded scallop profile for a single three-dimensional bough."""
    t = max(0,min(.999,t))
    scallop = 1+.135*cos(a*7+layer*.6)+.045*cos(a*13-layer)
    profile = (1-t)**.47 * (1.0 + .06*sin(t*pi))
    return TIER_WIDTHS[layer]*profile*scallop

def radius(y, a=0):
    """Outer envelope of the nine overlapping branch tiers."""
    h = y*500
    values = [tier_radius(i,(h-base)/TIER_HEIGHTS[i],a)
              for i,base in enumerate(TIER_BASES)
              if base-8<=h<=base+TIER_HEIGHTS[i]]
    return max(values,default=5)

def foliage(rng):
    q=[]
    rings=26
    for layer, count in enumerate(TIER_SAMPLES):
        around=(count+rings-1)//rings
        for i in range(count):
            band=i%rings
            t=(band+.35)/rings
            a=(i//rings+.48*(band%2))*TAU/around+layer*.26
            a+=rng.uniform(-.008,.008)
            rad=tier_radius(layer,t,a)*(0.86+.14*rng.random())
            droop=16.0*(1-t)**4*(.5+.5*cos(a*7+layer*.6))
            h=max(0,TIER_BASES[layer]+t*TIER_HEIGHTS[layer]-droop)
            shade=3 if t<.16 else 2 if t<.29 else 1 if t<.54 else 0
            q.append([round(cos(a)*rad,2),round(h,2),round(sin(a)*rad,2),0,shade])
    return q

def garland(rng):
    q=[]
    for i in range(GARLAND_POINTS):
        y=.048+.90*i/(GARLAND_POINTS-1)
        a=y*TAU*5.55+.8
        rad=radius(y,a)*1.02+9+rng.uniform(-1.5,3.5)
        h=y*500+rng.uniform(-8.0,8.0)
        q.append([round(cos(a)*rad,2),round(h,2),round(sin(a)*rad,2),1 if i%5 else 2,rng.randrange(4)])
    return q

def baubles(rng):
    q=[]
    for j in range(ORNAMENTS):
        layer=min(7,j//4)
        a=j*2.39996+layer*.33
        y=max(0.025,(TIER_BASES[layer]+4)/500)
        rad=tier_radius(layer,.035,a)+5
        cx,cy,cz=cos(a)*rad,y*500-2,sin(a)*rad
        size=15.8 if layer<4 else 11.0 if layer<6 else 8.0
        color=[3,3,4,6,3,5,4][j%7]
        for _ in range(ORNAMENT_POINTS):
            h=rng.uniform(-1,1);t=rng.random()*TAU;u=sqrt(1-h*h)
            q.append([round(cx+cos(t)*u*size,2),round(cy+h*size,2),round(cz+sin(t)*u*size,2),color,min(3,max(0,int((h+1)*2)))])
    return q

def presents(rng):
    """Seven independent wrapped cuboids placed around the rotating base."""
    q=[]
    sizes=[(30,43,26,3),(27,30,25,6),(25,39,22,0),(32,33,27,4),(25,48,23,3),(25,35,25,5),(31,30,26,3)]
    for j,(rx,ry,rz,color) in enumerate(sizes):
        a=j*TAU/GIFT_COUNT+.12
        ring=[209,222,210,196,216,230,213][j]
        cx,cz=cos(a)*ring,sin(a)*ring;cy=ry
        yaw=a*.68+.37;ca,sa=cos(yaw),sin(yaw)
        for i in range(GIFT_POINTS):
            axis=rng.randrange(3);side=rng.choice((-1,1))
            x,y,z=rng.uniform(-rx,rx),rng.uniform(-ry,ry),rng.uniform(-rz,rz)
            if i>=GIFT_POINTS-130:
                # Two small ribbon loops are lifted above the package.
                t=rng.random()*TAU;sign=rng.choice((-1,1))
                x=sign*(4+8*cos(t));y=ry+5+4*sin(t);z=rng.uniform(-4,4)
                ribbon=True;shade=3
            else:
                if axis==0:x=side*rx
                if axis==1:y=side*ry
                if axis==2:z=side*rz
                ribbon=(axis==0 and abs(z)<4.7) or (axis==2 and abs(x)<4.7) or (axis==1 and (abs(x)<4.7 or abs(z)<4.7))
                shade=3 if axis==1 else (2 if axis==2 else 1)
            ribbon_color=5 if color==6 else 1
            wx=x*ca-z*sa;wz=x*sa+z*ca
            q.append([round(cx+wx,2),round(cy+y,2),round(cz+wz,2),(ribbon_color if ribbon else color)+7,shade])
    return q

def star(rng):
    # A luminous five-point star is rasterized in the browser using the same grid.
    return []

def lights(rng):
    q=[]
    for i in range(240):
        y=.04+.93*rng.random()
        a=rng.random()*TAU
        rad=radius(y,a)+3
        q.append([round(cos(a)*rad,2),round(y*500,2),round(sin(a)*rad,2),1 if i%4 else 2,rng.randrange(4)])
    return q

def build(seed=25):
    rng=Random(seed)
    q=foliage(rng)
    q+=garland(rng)
    q+=baubles(rng)
    q+=presents(rng)
    q+=star(rng)
    bulbs=lights(rng)
    return q,bulbs

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build-only",action="store_true")
    parser.add_argument("--port",type=int,default=8125)
    parser.add_argument("--no-browser",action="store_true")
    args=parser.parse_args()
    points,bulbs=build()
    path=ROOT/"tree-data.js"
    path.write_text("window.TREE_DATA="+json.dumps({"points":points,"bulbs":bulbs,"groups":{"foliage":FOLIAGE_POINTS,"garland":GARLAND_POINTS,"ornaments":ORNAMENTS,"ornamentPoints":ORNAMENT_POINTS,"giftPoints":GIFT_POINTS,"giftCount":GIFT_COUNT}},separators=(",",":"))+";\n",encoding="utf-8")
    print(f"{len(points):,} points, {len(bulbs)} lights. Merry Christmas.")
    if args.build_only:return
    handler=lambda *a,**k:http.server.SimpleHTTPRequestHandler(*a,directory=str(ROOT),**k)
    server=http.server.ThreadingHTTPServer(("127.0.0.1",args.port),handler)
    url=f"http://127.0.0.1:{args.port}/"
    print(url)
    if not args.no_browser:webbrowser.open(url)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()

if __name__ == "__main__":
    main()
