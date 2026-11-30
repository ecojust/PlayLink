"""Build editable compact-grip variants from the adjacent M12-R12.blend.

    blender -b -P build.py -- S01 [S02 ...]

In each profile, side is the outward offset at the twelve SIDE_Y stations.
Tail advances the grip toward the shoulders at absolute X = 50, 70 and 92.
Back and crown entries are [abs_x, y, x_radius, y_radius, z_offset] smooth
ellipses in the source grip's coordinates. Optional cavity_lift entries use
the same format in the new grip's coordinates to add stock to its inner floor.
Left may override side, tail, back and crown for the directional-button side.
All position and displacement values are in millimeters.
"""
import json
from pathlib import Path
import re
import sys

import bmesh
import bpy
import numpy as np

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT.parent / 'M12-R12.blend'
SIDE_Y = (-72, -64, -56, -48, -40, -32, -24, -16, 0, 16, 32, 48)
# R12 split-line spline, before the two shoulder switch and USB cutouts.
RIGHT = [(0,53),(28,53),(47,53),(57,53),(66,53),(73.4,52.1),(79.3,49.7),
         (84.3,45.2),(87.4,38.6),(88.5,31),(89,21),(89,12),(88,2),(86,-8),
         (84.3,-17.5),(81.2,-24.5),(80,-30),(81.5,-35),(85.4,-41),
         (89.6,-48.7),(91.8,-55.5),(91.4,-61.7),(88.4,-67.1),(82.9,-70.8),
         (76.2,-71.5),(69.7,-69.9),(64,-65.9),(58.1,-59.2),(52,-52.6),
         (46.3,-49.4),(41.5,-50.7),(36.8,-56.3),(31.1,-60.5),(25.3,-62.1),
         (19,-62.1),(12.5,-60),(6.2,-57.2),(0,-56.3)]


def smooth(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def interpolate(x, stations, values):
    """Shape-preserving cubic at the longitudinal and transverse stations."""
    x = np.clip(x, stations[0], stations[-1])
    u, v = np.asarray(stations, dtype=float), np.asarray(values, dtype=float)
    slope = np.diff(v)/np.diff(u)
    tangent = np.zeros_like(v)
    same = slope[:-1]*slope[1:] > 0
    tangent[1:-1][same] = 2.0/(1/slope[:-1][same] + 1/slope[1:][same])
    j = np.clip(np.searchsorted(u, x, side='right')-1, 0, len(v)-2)
    h = u[j+1]-u[j]
    t = (x-u[j])/h
    return (1-t*t*(3-2*t))*v[j] + t*t*(3-2*t)*v[j+1] + h*t*(1-t)*((1-t)*tangent[j]-t*tangent[j+1])


def baseline():
    controls = np.array(RIGHT + [(-x,y) for x,y in reversed(RIGHT[1:-1])])
    pts = []
    for i in range(len(controls)):
        a,b,c,d = (controls[(i+j)%len(controls)] for j in (-1,0,1,2))
        for j in range(8):
            t = j/8
            pts.append(.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(pts)


def anchor(x,y):
    """Outermost rigid X datum at a given Y, including the two case towers."""
    deck = 29*smooth((y+31)/20)
    palm_bolt = 24*smooth((y+53)/10)*(1-smooth((y+33)/10))
    shoulder_bolt = 6*smooth((y-16)/9)*(1-smooth((y-35)/10))
    return 43 + np.maximum(deck, palm_bolt) + shoulder_bolt


def planar(xy, params):
    result = xy.copy()
    for sign in (-1,1):
        pick = xy[:,0]*sign > 0
        x, y = xy[pick,0]*sign, xy[pick,1]
        settings = params | (params.get('left', {}) if sign<0 else {})
        side = interpolate(y, SIDE_Y, settings['side'])
        transverse = smooth((x-anchor(x,y))/(21-8*smooth((y+25)/40)))
        result[pick,0] += sign*side*transverse*(1-smooth((y-40)/8))
        shorten = interpolate(x, (50,70,92), settings['tail'])
        result[pick,1] += shorten*smooth((-42-y)/29.5)*smooth((x-43)/21)
    return result


def field(x,y,ellipses):
    result = np.zeros_like(x)
    for cx,cy,rx,ry,dz in ellipses:
        r2 = ((x-cx)/rx)**2 + ((y-cy)/ry)**2
        result += dz*np.maximum(0, 1-r2)**2
    return result


class GripForm:
    def __init__(self, params):
        self.params = params
        self.outline = baseline()
        a = self.outline
        edge = np.linalg.norm(np.roll(a,-1,axis=0)-a,axis=1)
        self.quad = .5*(edge + np.roll(edge,1))
        arclen = np.r_[0,np.cumsum(edge[:-1])]
        distances = np.abs(arclen[:,None]-arclen[None,:])
        distances = np.minimum(distances,edge.sum()-distances)
        # Average tangent displacement along arc length to keep the shell
        # radius smooth through transitions between profile stations.
        weight = np.exp(-.5*(distances/4.3)**2)*self.quad
        self.disp = weight@(planar(a,params)-a)/weight.sum(axis=1)[:,None]
        b = a+self.disp
        t = np.roll(a,-1,axis=0)-np.roll(a,1,axis=0)
        tn = np.roll(b,-1,axis=0)-np.roll(b,1,axis=0)
        n = np.linalg.norm(t,axis=1)*np.linalg.norm(tn,axis=1)
        self.cs = np.sum(t*tn,axis=1)/n-1
        self.sn = (t[:,0]*tn[:,1]-t[:,1]*tn[:,0])/n

    def warp(self,xy):
        result = planar(xy,self.params)
        x,y = np.abs(xy[:,0]),xy[:,1]
        free = smooth((np.hypot(x-63,y+37.5)-5.0)/5.5) * smooth((np.hypot(x-73.5,y-30)-5.0)/5.5)
        free *= smooth((x-38)/6) * (1-smooth((y-39)/9))
        # Blend nearby contour translations and rotations. A continuous field
        # carries both walls and their locating lip through a concave waist.
        inds = np.nonzero(free>.000001)[0]
        for chunk in np.array_split(inds, max(1,(len(inds)+399)//400)):
            if not len(chunk):continue
            delta = xy[chunk,None,:]-self.outline
            dsq = np.sum(delta*delta,axis=2)
            dsq_min = dsq.min(axis=1)
            f = free[chunk]*(1-smooth((np.sqrt(dsq_min)-6.)/8.))
            w = np.exp(-.5*(dsq-dsq_min[:,None])/6.0**2)*self.quad
            w /= w.sum(axis=1)[:,None]
            shift = w@self.disp
            dx,dy = delta[:,:,0],delta[:,:,1]
            shift[:,0] += np.sum(w*(dx*self.cs-dy*self.sn),axis=1)
            shift[:,1] += np.sum(w*(dx*self.sn+dy*self.cs),axis=1)
            result[chunk] += f[:,None]*(xy[chunk]+shift-result[chunk])
        result[:,1] += (xy[:,1]-result[:,1])*smooth((xy[:,1]+24)/5.5)
        return result

    def deform(self, points):
        result = points.copy()
        result[:,:2] = self.warp(points[:,:2])
        x,y,z = np.abs(points[:,0]),points[:,1],points[:,2]
        free = smooth((np.hypot(x-63,y+37.5)-5.2)/7.) * smooth((np.hypot(x-73.5,y-30)-5.2)/7.)
        for sign in (-1,1):
            keep = sign*points[:,0]>0
            settings = self.params | (self.params.get('left', {}) if sign<0 else {})
            skin = smooth((x[keep]-42)/10)*free[keep]
            upper = smooth((z[keep]-5.7)/2.6)
            lower = smooth((-4.8-z[keep])/8.)
            result[keep,2] += skin*(field(x[keep],y[keep],settings['crown'])*upper
                                   + field(x[keep],y[keep],settings['back'])*lower)
        return result


def triangulate_boss_lands(mesh):
    """Retain each valid floor diagonal around the screw roots before adding stock."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.faces.ensure_lookup_table()
    bm.verts.ensure_lookup_table()
    lands = {f.index:f for f in bm.faces if len(f.verts)>3 and all(v.co.z < -12 for v in f.verts)
             and any((abs(v.co.x)-63.)**2+(v.co.y+37.5)**2 < 4.5**2 for v in f.verts)}
    mesh.calc_loop_triangles()
    triangles = {}
    for tri in mesh.loop_triangles:
        if tri.polygon_index in lands:
            triangles.setdefault(tri.polygon_index, []).append(tuple(bm.verts[i] for i in tri.vertices))
    for i,polys in triangles.items():
        original = lands[i]
        smooth_face, material = original.smooth, original.material_index
        bm.faces.remove(original)
        for poly in polys:
            face = bm.faces.new(poly)
            face.smooth = smooth_face
            face.material_index = material
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def reinforce_floor(mesh, points, pads):
    """Add internal grip-floor stock without displacing the outer palm face."""
    normal = np.empty(len(mesh.vertices)*3,dtype=np.float32)
    mesh.vertices.foreach_get('normal',normal)
    normals_z = normal.reshape(-1,3)[:,2]
    x,y,z = np.abs(points[:,0]),points[:,1],points[:,2]
    # The cavity floor's outward normals point up. The exterior, locating
    # lip, screw bore and counterbore stay on their existing datums.
    inside = smooth((normals_z-.03)/.46)*smooth((-9.6-z)/2.4)
    keep_screw = smooth((np.hypot(x-63.,y+37.5)-4.8)/1.8)
    points[:,2] += inside*keep_screw*field(x,y,pads)


def sampled(mesh):
    coords = np.empty(len(mesh.vertices)*3,dtype=np.float32)
    mesh.vertices.foreach_get('co',coords)
    return coords.reshape(-1,3).astype(float)


def update(mesh,coords):
    mesh.vertices.foreach_set('co',coords.astype(np.float32).ravel())
    mesh.update()


def palm_stations(mesh):
    """Support curved grip sections between the central flat deck and tail."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for y in (-19.17,-22.17,-25.17,-28.17,-31.17,-34.17,-37.17,-40.17):
        faces = [f for f in bm.faces if all(abs(v.co.x)>42.9 for v in f.verts)
                 and min(v.co.y for v in f.verts)<y<max(v.co.y for v in f.verts)]
        edges = {e for f in faces for e in f.edges}
        verts = {v for e in edges for v in e.verts}
        bmesh.ops.bisect_plane(bm,geom=list(verts)+list(edges)+faces,dist=.00001,
                               plane_co=(0,y,0),plane_no=(0,1,0))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def span_outline(outer, levels):
    """Sample the left and right edge of a closed palm outline at each Y."""
    a = outer
    b = np.roll(a,-1,axis=0)
    low, high = np.minimum(a[:,1],b[:,1]), np.maximum(a[:,1],b[:,1])
    spans = np.empty((len(levels),2))
    for i,y in enumerate(levels):
        pick = (low<=y) & (y<=high) & ((high-low)>1e-10)
        if not np.any(pick):
            x = a[np.argmin(abs(a[:,1]-y)),0]
            spans[i] = (x,x)
        else:
            frac = (y-a[pick,1])/(b[pick,1]-a[pick,1])
            hits = a[pick,0]+frac*(b[pick,0]-a[pick,0])
            spans[i] = (min(hits),max(hits))
    return spans


def refit_pad(pts, form):
    """Rebuild the ribbed cover from monotone transverse palm sections."""
    half = len(pts)//2
    levels = 66
    spokes = (half-1)//levels
    assert 1+levels*spokes == half
    original = pts[half-spokes:half,:2]
    outer = form.warp(original)
    # Each row between the rounded ends stretches independently across the
    # new grip. Unlike moving inner vertices toward their nearest edge, this
    # keeps the ribbed TPU sheet single-valued over a concave finger waist.
    t = np.linspace(0.,1.,1201)
    tables = []
    for loop in (original,outer):
        y = loop[:,1]
        stations = y.min()+t*(y.max()-y.min())
        tables.append((stations,span_outline(loop,stations)))
    x,y = pts[:half,0],pts[:half,1]
    old_y,old_span = tables[0]
    new_y,new_span = tables[1]
    ynew = np.interp(y,old_y,new_y)
    left = np.interp(y,old_y,old_span[:,0])
    right = np.interp(y,old_y,old_span[:,1])
    across = np.divide(x-left,right-left,out=np.full_like(x,.5),where=right-left>1e-8)
    left = np.interp(ynew,new_y,new_span[:,0])
    right = np.interp(ynew,new_y,new_span[:,1])
    new_x = left+across*(right-left)
    surface = np.column_stack((new_x,ynew))
    result = pts.copy()
    result[:,:2] = np.vstack((surface,surface))
    return result


def label(assembly, profile):
    mark = assembly.objects['Series mark']
    old = mark.data
    curve = bpy.data.curves.new('Grip model designation','FONT')
    curve.body = 'M12   /   '+profile['id']
    curve.size,curve.space_character,curve.align_x,curve.align_y = 6.1,1.06,'RIGHT','CENTER'
    curve.materials.append(old.materials[0])
    letter = bpy.data.objects.new('Series lettering',curve)
    mark.users_collection[0].objects.link(letter)
    bpy.context.view_layer.update()
    mark.data = bpy.data.meshes.new_from_object(letter.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(letter,do_unlink=True)
    bpy.data.curves.remove(curve)
    bpy.data.meshes.remove(old)


def build(code):
    if not re.fullmatch(r'S\d{2}',code):
        raise ValueError(f'Expected a grip ID such as S01, got {code!r}')
    if code == 'S11':
        # S11 uses the saved S01 assembly, then changes its underside and hardware.
        from runpy import run_path
        run_path(str(ROOT/'S11'/'build_support.py'))['build'](label)
        return
    dest = ROOT/code
    profile = json.loads((dest/'profile.json').read_text(encoding='utf-8'))
    if profile['id']!=code:
        raise ValueError(f'Grip ID does not match its folder: {code}')
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    scene = next(s for s in bpy.data.scenes if s.name.startswith('01'))
    bpy.context.window.scene = scene
    top = next(o for o in scene.objects if o.name.startswith('Top shell |'))
    base = next(o for o in scene.objects if o.name.startswith('Back shell |'))
    pads = [o for o in scene.objects if 'Contoured ribbed palm skin' in o.name]
    assert len(pads)==2
    form = GripForm(profile['params'])
    # Retain each TPU relief height above its supporting hard shell. Ray casting
    # again after the deformation also keeps the pad underside on the new surface.
    attachments = []
    for pad in pads:
        pts = sampled(pad.data)
        heights = np.array([z-top.ray_cast((x,y,26),(0,0,-1),distance=28)[1].z for x,y,z in pts])
        attachments.append((pad,pts,heights))
    for shell in (top,base):
        palm_stations(shell.data)
        stock = profile['params'].get('cavity_lift') if shell==base else None
        points = form.deform(sampled(shell.data))
        if stock:
            # Preserve the triangulation of the unreinforced, already-shaped
            # lands. Their concave boundaries follow the two circular towers.
            reinforced = points.copy()
            reinforce_floor(shell.data,reinforced,stock)
            update(shell.data,points)
            triangulate_boss_lands(shell.data)
            points = reinforced
        update(shell.data,points)
    bpy.context.view_layer.update()
    for pad,pts,heights in attachments:
        new = refit_pad(pts,form)
        for i,(x,y,_) in enumerate(new):
            ok,surface,*_ = top.ray_cast((x,y,28),(0,0,-1),distance=35)
            if not ok:
                raise ValueError(f'{code}: unsupported palm skin at {x:.2f}, {y:.2f}')
            new[i,2] = surface.z + heights[i]
        update(pad.data,new)
    label(scene,profile)
    bpy.context.view_layer.update()
    scene['Grip design'] = code+' · '+profile['name']
    scene['Shell width / length (mm)'] = [round(base.dimensions.x,2),round(base.dimensions.y,2)]
    for s in bpy.data.scenes:
        s.name += ' · '+code
    notes = next(t for t in bpy.data.texts if '阅读我' in t.name)
    description = notes.as_string().replace('M12-R12','M12-'+code).replace('（默认打开）','')
    description = description.replace('两侧圆角握把向外展开，内缘收腰，掌垫位于握持面。','')
    notes.name = '阅读我 · M12-'+code
    notes.clear()
    notes.write('\n'.join((scene['Grip design'],profile['purpose'],profile['geometry'],
                          profile['tradeoff'],'默认打开 01 整机；07 可查看正投影。','',description)))
    bpy.context.preferences.filepaths.save_version = 0
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view = area.spaces.active.region_3d
                if view:
                    view.view_rotation = scene.camera.rotation_euler.to_quaternion()
                    view.view_perspective = 'CAMERA'
                    view.view_camera_zoom = 3
    path = dest/('M12-'+code+'.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    print(f'{code} housing width / length: {base.dimensions.x:.2f} / {base.dimensions.y:.2f} mm',flush=True)


if __name__=='__main__':
    ids = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    if not ids:
        raise SystemExit('Supply at least one profile ID after --')
    for design_id in ids:
        build(design_id)
