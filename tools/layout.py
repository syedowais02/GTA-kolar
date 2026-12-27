"""Place generic scenery once, using a local spatial index for clearance."""
from collections import defaultdict
from math import floor,hypot,atan2
def build(roads,places,features,buildings):
    cells=defaultdict(list)
    def reserve(x,z,r):
        for i in range(floor((x-r)/16),floor((x+r)/16)+1):
            for j in range(floor((z-r)/16),floor((z+r)/16)+1):
                cells[i,j].append((x,z,r))
    def blocked(x,z):
        return any((x-u)**2+(z-v)**2<r*r for u,v,r in cells[floor(x/16),floor(z/16)])
    def inside(x,z,poly):
        return sum((b>z)!=(d>z) and x<a+(c-a)*(z-b)/(d-b) for (a,b),(c,d) in zip(poly,poly[1:]))%2
    def border(pts,r):
        for (x,z),(u,v) in zip(pts,pts[1:]):
            n=int(hypot(u-x,v-z)/2)+1
            for i in range(n+1):reserve(x+(u-x)*i/n,z+(v-z)*i/n,r)
    def area(pts):
        xx,zz=zip(*pts)
        border(pts,6)
        for i in range(floor(min(xx)/16),floor(max(xx)/16)+1):
            for j in range(floor(min(zz)/16),floor(max(zz)/16)+1):
                if inside(i*16+8,j*16+8,pts):reserve(i*16+8,j*16+8,12)
    for pts,h in buildings:area(pts)
    for kind,pts,_ in features:
        if kind=='water':area(pts)
        elif kind=='stream':border(pts,8)
        else:reserve(*pts[0],6)
    for _,_,name,x,z in places:
        if name:reserve(x,z,10)
    for _,pts,w,*_ in roads:border(pts,w/2+4.6)
    result=[]
    for kind,pts,w,*_ in roads:
        if kind.startswith(('motorway','trunk')):continue
        for (a,b),(c,d) in zip(pts,pts[1:]):
            length=hypot(c-a,d-b)
            if length<5:continue
            dx,dz=(c-a)/length,(d-b)/length
            for t in range(5,int(length)+1,10):
                for side in [-1,1]:
                    x=round(a+dx*t+side*dz*(w/2+5),1)
                    z=round(b+dz*t-side*dx*(w/2+5),1)
                    if not (-3950<x<5240 and -4750<z<4120):continue
                    if hypot(x,z)>2350 and (int(x*10)+int(z*10))%4:continue
                    if blocked(x,z):continue
                    reserve(x,z,9.8)
                    result.append([x,z,round(atan2(-side*dz,side*dx),4)])
    return result
