"""Measure one saved grip variant. blender -b M12-S01.blend -P measure.py -- /path/to/metrics.json"""
import bpy
import bmesh
import hashlib
import json
import math
import sys
import traceback
from pathlib import Path
from functools import lru_cache
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np

path=Path(bpy.data.filepath)
variant=path.stem.removeprefix('M12-')
dest=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else path.with_name(f'{path.stem}-measurements.json')
dest.parent.mkdir(parents=True,exist_ok=True)
scene=next(s for s in bpy.data.scenes if s.name.startswith('01'))
bpy.context.window.scene=scene
# The file may open on the exploded scene. Refresh original and evaluated
# world transforms for all parts when switching to the assembled scene.
for obj in scene.objects:
    obj.update_tag(refresh={'OBJECT'})
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
def group(prefix):
    return next(c for c in scene.collection.children if c.name.startswith(prefix))
def one(iterable,description):
    items=list(iterable)
    assert len(items)==1,(description,[o.name for o in items])
    return items[0]
top=one((o for o in group('03 ').objects if o.name.startswith('Top shell |')),'upper')
base=one((o for o in group('07 ').objects if o.name.startswith('Back shell |')),'lower')
pads=sorted([o for o in group('03 ').objects if 'palm skin' in o.name.lower()],key=lambda o:o.name)
assert len(pads)==2
@lru_cache(None)
def point_array(o):
    ev=o.evaluated_get(dg)
    mesh=ev.to_mesh()
    a=np.empty(len(mesh.vertices)*3,dtype=np.float32)
    mesh.vertices.foreach_get('co',a)
    ev.to_mesh_clear()
    m=np.array(o.matrix_world)
    return a.reshape(-1,3)@m[:3,:3].T+m[:3,3]
@lru_cache(None)
def triangles(o):
    ev=o.evaluated_get(dg)
    mesh=ev.to_mesh()
    mesh.calc_loop_triangles()
    ids=np.array([t.vertices[:] for t in mesh.loop_triangles],dtype=np.int32)
    ev.to_mesh_clear()
    return ids
@lru_cache(None)
def world_tree(o):
    return BVHTree.FromPolygons(point_array(o).tolist(),triangles(o).tolist(),all_triangles=True)
def bounds(o):
    a=point_array(o)
    return a.min(axis=0),a.max(axis=0)
def envelope(parts):
    bb=[bounds(o) for o in parts]
    lo=np.min([b[0] for b in bb],axis=0); hi=np.max([b[1] for b in bb],axis=0)
    return lo,hi
def positive_hit(o,start,dir,d=350):
    return world_tree(o).ray_cast(Vector(start),Vector(dir),d)[0]
def z_at(o,x,y,from_below=False):
    pos=positive_hit(o,(x,y,-130 if from_below else 130),(0,0,1 if from_below else -1))
    assert pos is not None,(o.name,'no vertical hit',x,y)
    return pos.z
def ortho_section(o,coordinate,value):
    """Unordered section points on true triangle edges in world coordinates."""
    p=point_array(o);f=triangles(o)
    points=[]
    for i,j in ((0,1),(1,2),(2,0)):
        a,b=p[f[:,i]],p[f[:,j]]
        hit=(a[:,coordinate]>value)!=(b[:,coordinate]>value)
        a,b=a[hit],b[hit]
        u=(value-a[:,coordinate])/(b[:,coordinate]-a[:,coordinate])
        points.append(a+(b-a)*u[:,None])
    return np.vstack(points)
def shell_x_projection(y):
    """Actual exterior X intervals on the Y plane, including both housing halves."""
    intervals=[]
    for o in (top,base):
        p=point_array(o)
        tris=p[triangles(o)]
        tris=tris[(tris[:,:,1].min(axis=1)<=y)&(tris[:,:,1].max(axis=1)>=y)]
        lo=np.full(len(tris),np.inf);hi=-lo.copy()
        for i,j in ((0,1),(1,2),(2,0)):
            a,b=tris[:,i],tris[:,j]
            use=(a[:,1]>y)!=(b[:,1]>y)
            ax,bx=a[use,0],b[use,0]; ay,by=a[use,1],b[use,1]
            x=ax+(bx-ax)*(y-ay)/(by-ay)
            lo[use]=np.minimum(lo[use],x);hi[use]=np.maximum(hi[use],x)
        intervals.extend((a,b) for a,b in zip(lo,hi) if b>=a)
    spans=[]
    for a,b in sorted(intervals):
        if spans and a<=spans[-1][1]+.005:spans[-1][1]=max(spans[-1][1],b)
        else:spans.append([a,b])
    return spans
results={'variant':variant,'source_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'units':'mm','qa':{'status':'pending','checks':{}}}
checks=results['qa']['checks']
def run(label,fn):
    try:
        value=fn()
        checks[label]={'status':'pass','details':value}
    except Exception as exc:
        checks[label]={'status':'fail','error':f'{type(exc).__name__}: {exc}'}
        traceback.print_exc()
    print(variant,label,checks[label]['status'],flush=True)
def dimensions():
    lo,hi=envelope([top,base]);results['housing_mm']=(hi-lo).tolist()
    results['housing_bounds_mm']=[lo.tolist(),hi.tolist()]
    physical={o for c in scene.collection.children if c.name[:2] in ('01','03','04','06','07','08','09') and not c.name.startswith('08b') for o in c.objects if o.type in ('MESH','CURVE','FONT')}
    low,high=envelope(physical);results['overall_mm']=(high-low).tolist()
    results['overall_bounds_mm']=[low.tolist(),high.tolist()]
    palms={}
    for side,pad in zip('LR',pads):
        sign=-1 if side=='L' else 1
        front=bounds(pad)[1][1];back=bounds(pad)[0][1]; assert back<front
        data={'pad_y_range_mm':[float(back),float(front)]}
        clearance=[]
        for name,frac in [('mid',.5),('tail',.8)]:
            y=front+(back-front)*frac
            pts=ortho_section(pad,1,y)
            a,b=pts[:,0].min(),pts[:,0].max()
            x=(a+b)*.5
            shellz=z_at(top,x,y);topz=z_at(pad,x,y);floor=z_at(base,x,y,True)
            assert topz>=shellz and shellz>floor and x*sign>0,(side,name,x,y,shellz,topz,floor)
            spans=shell_x_projection(y)
            local=next((a,b) for a,b in spans if a<=x<=b)
            section_width=spans[-1][1]-spans[0][0]
            data[name]={'y_mm':y,'center_x_mm':x,'pad_width_mm':b-a,'thickness_mm':topz-floor,
                        'bare_thickness_mm':shellz-floor,'pad_x_range_mm':[a,b],'housing_section_width_mm':section_width,
                        'isolated_grip_width_mm':local[1]-local[0] if local[0]*local[1]>0 else None}
        for frac in (.1,.25,.4,.6,.75,.88):
            y=front+(back-front)*frac
            pts=ortho_section(pad,1,y);a,b=pts[:,0].min(),pts[:,0].max()
            for lateral in (.18,.5,.82):
                x=a+(b-a)*lateral
                clearance.append(z_at(pad,x,y,True)-z_at(top,x,y))
        data['sampled_skin_seating_offset_mm']=[min(clearance),max(clearance)]
        assert min(clearance)>-.45 and max(clearance)<.25,(side,'palm contact',clearance)
        m,t=data['mid'],data['tail']
        data['splay_deg']=math.degrees(math.atan2(sign*(t['center_x_mm']-m['center_x_mm']),m['y_mm']-t['y_mm']))
        palms[side]=data
    results['grips']=palms
    return {'overall_excludes':'08b detachable USB cable assembly','pad_seating_samples_per_side':18}
run('dimensions_and_palm_contact',dimensions)

def slice_loops(obj,z):
    points=[obj.matrix_world@v.co for v in obj.data.vertices]
    links={}
    cross={}
    obj.data.calc_loop_triangles()
    for f in obj.data.loop_triangles:
        inter=[]
        tri=f.vertices[:]
        for u,v in zip(tri,tri[1:]+tri[:1]):
            e=tuple(sorted((u,v)))
            p,q=[points[i] for i in e]
            if (p.z-z)*(q.z-z)<0.:
                v=p.lerp(q,(z-p.z)/(q.z-p.z))
                inter.append(e)
                cross[e]=v.xy
        if inter:
            assert len(inter)==2,('ambiguous cross section',f.index)
            a,b=inter
            links.setdefault(a,[]).append(b)
            links.setdefault(b,[]).append(a)
    assert all(len(edges)==2 for edges in links.values())
    unseen=set(links)
    loops=[]
    while unseen:
        start=min(unseen)
        current=start
        last=None
        loop=[]
        while current in unseen:
            unseen.remove(current)
            loop.append(cross[current])
            a,b=links[current]
            last,current=current,(b if a==last else a)
        assert current==start
        loops.append(loop)
    return loops

def area(poly):
    return abs(sum(a.x*b.y-b.x*a.y for a,b in zip(poly,poly[1:]+poly[:1])))/2

def points(o):
    return [o.matrix_world@v.co for v in o.data.vertices]

def bb_center_2d(pts):
    return Vector([(min(p[i] for p in pts)+max(p[i] for p in pts))*.5 for i in (0,1)])


def controls():
    keys=group('01a'); blanks=group('01b')
    kb={o.name.split(' • ')[0]:o for o in keys.objects if o.name.endswith(' • bezel')}
    plugs={o.name:o for o in blanks.objects if o.type=='MESH'}
    assert (len(kb),len(plugs))==(11,8)
    section=slice_loops(top,11.72)
    bores=[loop for loop in section if abs(area(loop)-math.pi*6.15**2)<.5]
    assert len(bores)==19,('section bore count',len(bores))
    sites=[bb_center_2d(lp) for lp in bores]
    assert all(max(abs((p-c).length-6.15) for p in lp)<.018 for c,lp in zip(sites,bores))
    taken=set();xy={}
    for role,part in {**kb,**plugs}.items():
        lo,hi=bounds(part);x,y=(lo[:2]+hi[:2])/2
        match=[i for i,c in enumerate(sites) if math.hypot(x-c.x,y-c.y)<.02]
        assert len(match)==1 and match[0] not in taken,(role,match)
        taken.add(match[0]);center=sites[match[0]];xy[role]=center
        for angle in range(16):
            a=math.tau*angle/16
            assert not positive_hit(top,(x+5.99*math.cos(a),y+5.99*math.sin(a),17),(0,0,-1),24),(role,'bore obstructed')
        if role in kb:
            cap=one((o for o in keys.objects if o.name==role+' • moving cap'),role+' cap')
            lo,hi=bounds(cap)
            assert np.linalg.norm(.5*(lo+hi)[:2]-np.array(list(center)))<.025
    row=[xy[n] for n in ('RIGHT','SELECT','START','MODE','X')]
    pitches=[(b-a).length for a,b in zip(row,row[1:])]
    assert all(abs(d-18.5)<.015 for d in pitches)
    for names in [('UP','RIGHT','DOWN','LEFT'),('Y','B','A','X')]:
        A,B,C,D=[xy[n] for n in names]
        assert (A+C-B-D).length<.015 and abs((A-C).dot(B-D))<.05
        assert abs((A-C).length-26.5)<.015 and abs((B-D).length-26.5)<.015
    ordered=sorted(sites,key=lambda p:-p.y)
    assert [sum(p.y>12. for p in sites),sum(-1.<p.y<12. for p in sites),sum(p.y<-1. for p in sites)]==[6,7,6]
    return {'sites':19,'keys':len(kb),'blanks':len(plugs),'row_counts':[6,7,6],'center_pitches_mm':pitches}
run('M12_bores_and_moving_keys',controls)

def shell_fixtures():
    case=sorted([o for o in scene.objects if o.name.startswith('Case fixing ')],key=lambda o:tuple(o.matrix_world.translation))
    assert len(case)==4,len(case)
    fields=[]
    for bolt in case:
        lo,hi=bounds(bolt);x,y=(lo[:2]+hi[:2])/2
        underside=z_at(base,x+2.9,y,True)
        seat=z_at(base,x+1.8,y,True)
        pilot=z_at(top,x,y,True)
        boss=z_at(top,x+1.9,y,True)
        m=positive_hit(base,(x+1.9,y,boss+.12),(0,0,-1),70)
        h=positive_hit(bolt,(x+1.85,y,seat+.35),(0,0,-1))
        assert m and h,(bolt.name,'shoulder/seat')
        assert abs(seat-h.z)<.035 and .08<boss-m.z<.60,(bolt.name,seat,h.z,boss,m.z)
        assert .25<lo[2]-underside<1.6 and 4.5<hi[2]-boss and hi[2]+.5<pilot,(bolt.name,lo,hi,underside,boss,pilot)
        nominal_length = bolt.get('Nominal underhead length (mm)', 20.)
        assert abs(hi[2]-h.z-nominal_length)<.07
        for i in range(10):
            a=math.tau*i/10
            assert positive_hit(base,(x+1.18*math.cos(a),y+1.18*math.sin(a),underside-1),(0,0,1),m.z-underside+1.10) is None, (bolt.name,'shank blocked',i)
        fields.append({'xy':[x,y],'underhead_length_mm':hi[2]-h.z,'engagement_mm':hi[2]-boss,'blind_tip_clearance_mm':pilot-hi[2]})
    return fields
run('shell_fasteners',shell_fixtures)
def ps2():
    g=group('04b')
    board=one((o for o in g.objects if 'traced article daughterboard' in o.name),'PS2 carrier')
    screws=[o for o in g.objects if 'daughterboard screw' in o.name]
    assert len(screws)==2
    low,high=bounds(board); z=(low[2]+high[2])/2
    loops=sorted(slice_loops(board,z),key=area,reverse=True)[1:]
    holes=[(bb_center_2d(lp),math.sqrt(area(lp)/math.pi)) for lp in loops]
    out=[]
    for bolt in screws:
        lb,hb=bounds(bolt);x,y=(lb[:2]+hb[:2])/2
        c,r=min(holes,key=lambda e:math.hypot(e[0].x-x,e[0].y-y))
        assert math.hypot(c.x-x,c.y-y)<.035 and 1.03<r<1.11,(bolt.name,c,r)
        assert lb[2]<low[2] and hb[2]>high[2]+2
        pilot=z_at(top,x,y,True)
        assert pilot>hb[2]+.1
        for k in range(16):
            a=math.tau*(k+.35)/16;dx,dy=math.cos(a),math.sin(a)
            wall=positive_hit(top,(x,y,high[2]+.72),(dx,dy,0),2.2)
            shank=positive_hit(bolt,(x+dx*r*1.8,y+dy*r*1.8,z),(-dx,-dy,0),r*1.8)
            assert wall and shank and (wall.xy-c).length<(shank.xy-c).length<r-.04,(bolt.name,a)
        out.append({'xy':[x,y],'carrier_bore_mm':r*2,'tip_free_mm':pilot-hb[2]})
    ears=[(c,r) for c,r in holes if .96<r<1.03 and abs(c.x)>(high[0]-low[0])*.33]
    assert len(ears)==2,ears
    for c,r in ears:
        for k in range(24):
            a=math.tau*(k+.21)/24;p=positive_hit(top,(c.x,c.y,z),(math.cos(a),math.sin(a),0),r*1.1)
            assert p and .4<(p.xy-c).length<r-.04,('ear pin',c,k)
    return {'two_screws':out,'two_ear_holes_diameter_mm':[r*2 for c,r in ears]}
run('PS2_daughterboard_fasteners',ps2)
def cylinder(x,y,z0,z1,r):
    n=72
    points=[(x+r*math.cos(math.tau*i/n),y+r*math.sin(math.tau*i/n),z) for z in (z0,z1) for i in range(n)]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return BVHTree.FromPolygons(points,faces)
def hardware():
    sites=[o for o in group('01a').objects if o.name.endswith(' • bezel')]+list(group('01b').objects)
    internals=[o for pref in ('04a','04b','06 ','08 ','08b') for o in group(pref).objects if o.type in ('MESH','CURVE')]
    parts=[(o,world_tree(o)) for o in internals]
    for part in sites:
        lo,hi=bounds(part);x,y=(lo[:2]+hi[:2])/2
        for radius,z0,z1,others in [(6.,-8.60,7.77,parts+[(base,world_tree(base)),(top,world_tree(top))]),
                                    (8.3,-28.,9.80,parts+[(top,world_tree(top))])]:
            tool=cylinder(x,y,z0,z1,radius)
            hits=[o.name for o,tree in others if tree.overlap(tool)]
            assert not hits,(part.name,radius,'collision(s)',hits)
    # The jack is intentionally mated to the PCB, but none of the USB cable,
    # fitted PS2 components or face-switch tails may intersect the lower housing.
    for o in [o for pref in ('01a','04a','04b','08b') for o in group(pref).objects if o.type in ('MESH','CURVE')]:
        assert not world_tree(o).overlap(world_tree(base)),('lower interference',o.name)
    for o in [o for o in group('06 ').objects if o.name.endswith(' • bezel')]:
        x,y,z=o.matrix_world.translation
        # The bezel's object origin is translated during assembly. Read its
        # geometric axis rather than assuming an object-local orientation.
        lo,hi=bounds(o); x=(lo[0]+hi[0])/2;z=(lo[2]+hi[2])/2
        wall_max=bounds(base)[1][1]
        assert not positive_hit(base,(x,wall_max+2,z),(0,-1,0),13.)
        for k in range(24):
            a=math.tau*k/24;xx=x+7.2*math.cos(a);zz=z+7.2*math.sin(a)
            face=positive_hit(base,(xx,wall_max+3,zz),(0,-1,0),13.5)
            inside=positive_hit(base,(xx,wall_max-9,zz),(0,1,0),13.5)
            assert face and inside and abs(face.y-inside.y-2.6)<.04,(o.name,k,'shoulder-seat thickness')
    return {'sockets_clear':len(sites),'tool_od_mm':16.6,'body_test_od_mm':12.0,'shoulder_seats':2}
run('hardware_clearance_and_tool_access',hardware)
def cable_outlet():
    jacket=one((o for o in group('08b').objects if o.type=='CURVE' and 'jacket' in o.name.lower()),'USB jacket')
    assert not any(o.name.startswith('Panel Micro-B') for o in scene.objects)
    # Locate the shoulder wall from the actual shoulder flange mount, above.
    # The straight jacket portion is normal to the rear wall.
    ywall=max(bounds(top)[1][1],bounds(base)[1][1])
    cross=[ortho_section(jacket,1,ywall+d)[:,[0,2]] for d in (-2.1,-1.34,-.51,.09,.63)]
    centers=np.array([.5*(a.max(axis=0)+a.min(axis=0)) for a in cross])
    center=centers.mean(axis=0)
    radius=max(np.linalg.norm(a-center,axis=1).max() for a in cross)
    assert abs(radius-1.5)<.03 and np.max(np.abs(centers-center))<.014
    def projected_edges(o):
        coords=point_array(o)[triangles(o)]
        # 8 mm inside the wall includes both the locating lip and the entire wall.
        low=ywall-8.;high=ywall+3.
        keep=(coords[:,:,1].min(axis=1)<high)&(coords[:,:,1].max(axis=1)>low)
        for ax,c in [(0,center[0]),(2,center[1])]:
            keep&=(coords[:,:,ax].min(axis=1)<c+6)&(coords[:,:,ax].max(axis=1)>c-6)
        def clip(poly,level,sgn):
            clipped=[]
            for p,q in zip(poly,poly[1:]+poly[:1]):
                start=sgn*(p[1]-level)>=0;end=sgn*(q[1]-level)>=0
                if start: clipped.append(p)
                if start!=end: clipped.append(p+(q-p)*(level-p[1])/(q[1]-p[1]))
            return clipped
        edges=[]
        for tri in coords[keep]:
            poly=clip(clip(list(tri),low,1),high,-1)
            for p,q in zip(poly,poly[1:]+poly[:1]):
                a=p[[0,2]]-center;b=q[[0,2]]-center
                if np.linalg.norm(a-b)>1e-7:edges.append((a,b))
        return np.array(edges)
    edges=np.vstack([projected_edges(o) for o in (top,base)])
    a=edges[:,0];v=edges[:,1]-a
    t=np.clip(-np.sum(a*v,axis=1)/np.sum(v*v,axis=1),0,1)
    gauge=np.min(np.linalg.norm(a+v*t[:,None],axis=1))
    assert abs(2*gauge-4.2)<.04,(2*gauge,ywall)
    for k in range(96):
        phase=math.tau*k/96
        for d in (0,gauge-.025):
            x,z=center+d*np.array((math.cos(phase),math.sin(phase)))
            assert all(not positive_hit(o,(x,ywall+3,z),(0,-1,0),11) for o in (top,base)),('cable bore blocked',k)
    for o in (top,base):assert not world_tree(o).overlap(world_tree(jacket)),o.name
    return {'through_gauge_mm':2*gauge,'wire_diameter_mm':2*radius,'radial_clearance_mm':gauge-radius,'axis_xz_mm':center.tolist()}
run('USB_split_outlet',cable_outlet)

def topology():
    grips = [o for o in scene.objects if o.name.startswith('Detachable palm grip ')]
    parts = (top, base, *pads, *grips)
    for o in parts:
        check=bmesh.new()
        check.from_mesh(o.data)
        assert all(e.is_manifold for e in check.edges),(o.name,'nonmanifold')
        assert check.calc_volume(signed=True)>0,(o.name,'inverted solid')
        unseen=set(check.verts); components=0
        while unseen:
            components+=1
            work=[unseen.pop()]
            while work:
                v=work.pop()
                for edge in v.link_edges:
                    w=edge.other_vert(v)
                    if w in unseen: unseen.remove(w);work.append(w)
        check.free()
        assert components==1,(o.name,'disconnected',components)
        mesh=o.data
        mesh.calc_loop_triangles()
        points=[o.matrix_world@v.co for v in mesh.vertices]
        ids=[tuple(tri.vertices) for tri in mesh.loop_triangles]
        triangle=BVHTree.FromPolygons(points,ids,all_triangles=True,epsilon=0.)
        pairs=[(a,b) for a,b in triangle.overlap(triangle) if a<b and not set(ids[a]).intersection(ids[b])]
        # Blender tessellation can span collinear boundary vertices on an
        # n-gon. Treat contact along that original shared topological edge
        # separately from a non-neighbor triangle penetration.
        true=[]
        for a,b in pairs:
            f=mesh.polygons[mesh.loop_triangles[a].polygon_index]
            g=mesh.polygons[mesh.loop_triangles[b].polygon_index]
            common=set(f.vertices).intersection(g.vertices)
            if common:
                # At least one vertex from this original shared rim lies on
                # both triangles; test for a crossing into either face interior.
                from mathutils.geometry import intersect_ray_tri
                tris=[[points[j] for j in vv] for vv in (ids[a],ids[b])]
                touches=[]
                for i in range(2):
                    vv=tris[i]
                    other=tris[1-i]
                    for h,end in zip(vv,vv[1:]+vv[:1]):
                        dl=end-h
                        if dl.length<.000001:continue
                        n=dl.normalized()
                        point=intersect_ray_tri(*other,n,h,True)
                        if point is not None and -1e-4<=(point-h).dot(n)<=dl.length+1e-4:
                            touches.append(point)
                shared=[points[v] for v in common]
                def point_dist(p):
                    # Distance to the shared edge (or a single shared corner).
                    if len(shared)==1:return (p-shared[0]).length
                    return min((p-(u+(w-u)*max(0.,min(1.,(p-u).dot(w-u)/(w-u).length_squared)))).length
                               for u in shared for w in shared if (u-w).length>1e-8)
                if not touches or max(point_dist(p) for p in touches)<.0001:
                    continue
            true.append((a,b))
        if len(pairs)!=len(true): print(o.name,'touches at original shared n-gon rims:',len(pairs)-len(true),flush=True)
        pairs=true
        if pairs:
            print('Candidate pairs',o.name,[(a,b,[tuple(points[v]) for v in ids[a]]) for a,b in pairs[:4]],flush=True)
        print(o.name,len(ids),'triangles;',len(pairs),'non-neighbor intersections',flush=True)
        assert not pairs,(o.name,len(pairs))
        if o.name.startswith('Top shell'): upper=triangle
        if o.name.startswith('Back shell'): lower=triangle
    print('Actual upper-lower shell intersections',len(upper.overlap(lower)),flush=True)
    assert not upper.overlap(lower)

    assert all(not world_tree(p).overlap(lower) for p in pads)
    assert not world_tree(pads[0]).overlap(world_tree(pads[1]))
    return {'watertight_single_solids':len(parts),'self_intersections':0,'shell_crossings':0}

run('shell_and_palm_topology',topology)
def seam():
    """Separation of the actual lip edge from the mating top, along both grips."""
    ylo=min(bounds(pad)[0][1] for pad in pads)
    yhi=max(bounds(pad)[1][1] for pad in pads)
    skin=world_tree(top);lower=world_tree(base); distances=[]
    for level in (3.56,4.42,5.24):
        for side in (-1,1):
            for y in np.linspace(ylo+1.01,yhi-.2,48):
                contact=lower.ray_cast(Vector((side*180,y,level)),Vector((-side,0,0)),155)[0]
                if contact:distances.append(skin.find_nearest(contact)[3])
            for x in np.linspace(49.,91.,60):
                contact=lower.ray_cast(Vector((side*x,-120,level)),Vector((0,1,0)),108)[0]
                if contact and contact.y<yhi:distances.append(skin.find_nearest(contact)[3])
    assert distances and min(distances)>.015,('touching seam around palm',min(distances))
    return {'sample_count':len(distances),'min_lateral_gap_mm':min(distances),'median_lateral_gap_mm':float(np.median(distances)),'max_lateral_gap_mm':max(distances)}
run('sampled_grip_lip_clearance',seam)

def sampled_wall(shell, bottom):
    """Measure inward from exterior palm faces, skipping the rear screw seat."""
    facets = point_array(shell)[triangles(shell)]
    vectors = np.cross(facets[:, 1] - facets[:, 0], facets[:, 2] - facets[:, 0])
    areas2 = np.linalg.norm(vectors, axis=1)
    normals = vectors / (areas2[:, None] + 1e-15)
    sign = -1 if bottom else 1
    exterior = Vector((0, 0, -sign))
    tree = world_tree(shell)

    def in_grip(points):
        x, y, z = points.T
        clear_screw = np.hypot(abs(x) - 63, y + 37.5) > 6
        return (abs(x) > 53) & (y < -22) & clear_screw & ((z < -10) if bottom else (z > 7))

    active = (areas2 > .04) & in_grip(facets.mean(axis=1)) & (sign * normals[:, 2] > .46)
    facets, normals = facets[active], normals[active]
    shortest = float('inf')
    count = 0
    weights = ((1/3, 1/3, 1/3), (.68, .16, .16), (.16, .68, .16), (.16, .16, .68))
    for barycentric in weights:
        points = sum(weight * facets[:, corner] for corner, weight in enumerate(barycentric))
        for index in np.flatnonzero(in_grip(points)):
            p = Vector(points[index])
            visible = tree.ray_cast(Vector((p.x, p.y, sign * 62)), exterior, 125)[0]
            if visible is None or abs(visible.z - p.z) > .035:
                continue
            normal = Vector(normals[index])
            hit, opposite, _, distance = tree.ray_cast(p - .008 * normal, -normal, 16)
            if hit is None or normal.dot(opposite) > -.34 or distance < .02:
                continue
            shortest = min(shortest, distance + .008)
            count += 1
    assert count > 100, (shell.name, count)
    return {'normal_chords': count, 'minimum_sampled_wall_mm': shortest}


run('grip_wall_samples', lambda: {'upper': sampled_wall(top, False), 'lower': sampled_wall(base, True)})

results['qa']['status']='pass' if all(v['status']=='pass' for v in checks.values()) else 'fail'
def rounded(value):
    if isinstance(value,dict):return {k:rounded(v) for k,v in value.items()}
    if isinstance(value,list):return [rounded(v) for v in value]
    if isinstance(value,(np.floating,float)):return round(float(value),4)
    return value
tmp=dest.with_suffix('.tmp')
tmp.write_text(json.dumps(rounded(results),indent=2,ensure_ascii=False)+'\n')
tmp.replace(dest)
print('Measured',path,'→',dest,results['qa']['status'],flush=True)
assert results['qa']['status']=='pass',[k for k,v in checks.items() if v['status']!='pass']
