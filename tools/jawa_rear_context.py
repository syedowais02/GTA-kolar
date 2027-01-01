"""Add an explicitly provisional rear built envelope beside Jawa.
Run from root: python tools/jawa_rear_context.py [--output /tmp/preview.json]
Default writes ONLY public/landmarks/market-corridor.json; use --output to dry-run.
No proprietary pixels/geometry extracted. Requires Shapely to verify clearances.
"""
import argparse, json
from pathlib import Path
from shapely.geometry import Polygon, LineString
parser=argparse.ArgumentParser(description=__doc__)
path=Path('public/landmarks/market-corridor.json')
parser.add_argument('--output',type=Path,default=path)
args=parser.parse_args()
d=json.loads(path.read_text())
if d.get('jawaRearContext'): raise SystemExit('Jawa rear context already applied')
roads,_,_,outer=json.loads(Path('public/kolar.json').read_text())
jawa=next(f for f in d['fronts'] if f.get('signature')=='jawa')
front=next(b for b in d['buildings'] if b[0]==jawa['building'])
assert front[2][0][2]==[459.94,-918.76] and front[2][0][1]==[468.57,-918.47], 'Existing front envelope changed; check rear contact'
# Use the existing candidate's rear endpoints and a conservative,
# straight envelope inset from mapped lanes; its dimensions, wall heights
# and two roof profiles are purely provisional. No proprietary map tracing.
# Retail ownership and precise boundary are unknown, so keep both sections
# distinct from the named dealership and the separate hall across the lane.
sections=[
  ('provisional:jawa-back-context-a',4.05,[[459.94,-918.76],[468.57,-918.47],[468.60,-921.8],[475.60,-922.1],[475.90,-934.60],[460.40,-935.10]],0.52),
  ('provisional:jawa-back-context-b',4.25,[[460.40,-935.10],[475.90,-934.60],[476.2,-951.0],[460.70,-951.5]],0.82),
]
existing=[]
for p in ['pilot/buildings.json','mission1/street.json','mission1/street-detail-roofs.json','landmarks/antaragange-context.json','landmarks/amarapete-context.json','landmarks/gangamma-temple.json','landmarks/bilal-layout.json']:
 x=json.loads(Path('public',p).read_text());bs=x if isinstance(x,list) else x.get('buildings',x.get('context',[]))
 existing.extend(bs)
existing+=d['buildings']
blocking=[(id,Polygon(rs[0])) for id,h,rs in existing if len(rs[0])>=3 and min(p[0] for p in rs[0])<480 and max(p[0] for p in rs[0])>450 and min(p[1] for p in rs[0])<-915 and max(p[1] for p in rs[0])>-955]
blocking.extend((f'outer:{i}',Polygon(r)) for i,(r,h) in enumerate(outer) if i not in d['replaceOuter'] and min(p[0] for p in r)<480 and max(p[0] for p in r)>450 and min(p[1] for p in r)<-915 and max(p[1] for p in r)>-955)
min_clear=float('inf')
for id,h,r,rise in sections:
 g=Polygon(r); assert g.is_valid and g.area>100
 clear=min(g.distance(LineString(road[1]))-road[2]/2 for road in roads)
 min_clear=min(min_clear,clear)
 assert clear>1.5,(id,clear)
 for other,q in blocking:
  assert g.intersection(q).area<.025,(id,other,g.intersection(q).area)
 cemetery=Polygon(d['burialGround']['ring'],d['burialGround'].get('holes',[]))
 assert cemetery.intersection(g).area<.025, 'Rear building conflicts with burial ground'
 d['buildings'].append([id,h,[r]])
 d['sources'][id]={'source':'Original provisional scene geometry; resident-confirmed rear depth and qualitative roof observation; bounded by existing ODbL candidate front and mapped roads','license':'Project original interpretive geometry (not a sourced building footprint)','height_status':'illustrative','height_source':'Visual approximation; no measurement','status':'Rear built context only; no inferred dealership ownership or hall identity','observed':'Blue-grey rear built envelope absent in licensed archive'}
 blocking.append((id,g))
d['jawaRearContext']={'frontBuilding':jawa['building'],'status':'Provisional rear built context, NOT surveyed or assigned tenant','depthBehindSourceM':32.8,'minimumRoadClearanceM':round(min_clear,2),'sections':[{'id':id,'riseM':rise,'finish':'light-blue grey corrugated sheet'} for id,h,r,rise in sections],'sourceReview':'Accepted and review-only licensed Overture/Google Open Buildings archive contains no footprint directly north of Jawa for this rear area. Resident confirms deeper rear; aerial qualitative observation corroborates built context. Dimensions and roof segmentation interpretive. Separate hall and public lanes unchanged.'}
args.output.write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n')
print('Added two independent rear context roofs; footprint extent ~32.8m behind existing body, minimum lane clearance',round(min_clear,2),'m; written',args.output)
