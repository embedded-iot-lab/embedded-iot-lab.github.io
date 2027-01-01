"""The roads between the towns of Iraq, in squares of 0.2 degree, from OpenStreetMap (ODbL 1.0, (c) OpenStreetMap contributors).
python3 build_main.py country.osm.pbf outdir      same record form as the town maps (build_maps.py)"""
import json,math,os,re,sys,osmium
KINDS='motorway trunk primary secondary tertiary unclassified residential living_street motorway_link trunk_link primary_link secondary_link tertiary_link service pedestrian road track'.split()
KEEP=set(KINDS[:6]+KINDS[8:13]);S=.2;src,out=sys.argv[1:];T={}
at=lambda x,y:(math.floor(x/S+1e-9),math.floor(y/S+1e-9))
def tile(k):return T.setdefault(k,{'w':[],'n':[],'p':[]})
num=lambda v:max(0,min(8,int(v))) if re.fullmatch(r'\d+',v or '') else 0
nm=lambda a:(a.get('name:ar') or a.get('name') or '',a.get('name:en',''))
def place(a):
    if a.get('amenity')=='hospital' or a.get('healthcare')=='hospital':return 'h'
    if a.get('amenity')=='fuel':return 'f'
    if a.get('railway')=='level_crossing':return 'x'
    return ''
class H(osmium.SimpleHandler):
    def node(s,n):
        a=n.tags;x,y=n.location.lon,n.location.lat;k=place(a);h=a.get('highway','');c=a.get('traffic_calming','')
        if k:tile(at(x,y))['p'].append([k,round(x,5),round(y,5),0,*nm(a)])
        if h not in('traffic_signals','stop','speed_camera'):h=''
        if h or c:
            m=re.match(r'\d+',a.get('maxspeed',''));tile(at(x,y))['n'].append([n.id,round(x,6),round(y,6),h,c,int(m[0]) if m else 0])
    def way(s,w):
        a=w.tags;k=a.get('highway')
        if k not in KEEP:
            q=place(a)
            if q in('h','f'):
                P=[(n.location.lon,n.location.lat) for n in w.nodes if n.location.valid()]
                if P:
                    x=sum(p[0] for p in P)/len(P);y=sum(p[1] for p in P)/len(P);tile(at(x,y))['p'].append([q,round(x,5),round(y,5),30,*nm(a)])
            return
        P=[(q.ref,q.location.lon,q.location.lat) for q in w.nodes if q.location.valid()]
        if len(P)<2:return
        o=a.get('oneway','');o=2 if a.get('junction') in('roundabout','circular') else 1 if o in('yes','1','true') or k=='motorway' else -1 if o=='-1' else 0
        D=[];u=v=0
        for _,x,y in P:
            x=round(x*1e6);y=round(y*1e6);D+=[x-u,y-v];u,v=x,y
        ms=a.get('maxspeed','');rec=[w.id,KINDS.index(k),o,a.get('name:ar') or a.get('name') or a.get('ref') or '',a.get('name:en',''),num(a.get('lanes')),int(ms) if ms.isdigit() else 0,[p[0] for p in P],D,a.get('turn:lanes','')]
        # every square that a piece of the road goes through, also between two far points
        K=set()
        for (_,x,y),(_,x2,y2) in zip(P,P[1:]):
            n=max(1,math.ceil(max(abs(x2-x),abs(y2-y))/.02))
            for i in range(n+1):K.add(at(x+(x2-x)*i/n,y+(y2-y)*i/n))
        for q in K:tile(q)['w'].append(rec)
H().apply_file(src,locations=True,idx='flex_mem');os.makedirs(out,exist_ok=True)
day=osmium.io.Reader(src).header().get('osmosis_replication_timestamp','')[:10];I={};km=0
for (x,y),t in sorted(T.items()):
    if not t['w']:continue
    s=json.dumps({'day':day,**t},ensure_ascii=False,separators=(',',':'));open(f'{out}/{x}_{y}.json','w',encoding='utf-8').write(s);I[f'{x}_{y}']=len(t['w'])
json.dump({'source':'(c) OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright','day':day,'step':S,'t':I},open(f'{out}/index.json','w'),ensure_ascii=False,separators=(',',':'))
print(day,len(I),'squares',sum(I.values()),'roads',sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out))//1024,'KB')
