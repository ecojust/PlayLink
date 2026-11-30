"""Lower the shoulder lid and machine its inclined PCB preload bearing."""
import bmesh
import numpy as np
from mathutils import Vector


def prepare_roof(top, pose):
    from shell import section, smooth

    xmin, xmax = -32.12, 32.11
    ymin, ymax = 31.77, 47.94
    xcuts = sorted(set(np.arange(-41.13, 45., 2.8)).union((xmin, xmax)))
    ycuts = sorted(set(np.arange(30.23, 51.0, 1.17)).union((ymin, ymax)))
    section(top.data, [(0, xcuts), (1, ycuts)],
            lambda f: max(v.co.z for v in f.verts)>7.2 and max(v.co.y for v in f.verts)>29.9
            and min(v.co.y for v in f.verts)<51.5 and min(v.co.x for v in f.verts)<49
            and max(v.co.x for v in f.verts)>-44)
    bm = bmesh.new()
    bm.from_mesh(top.data)
    # Remove just the old ceiling, including the deep header relief and the
    # rib at its forward edge. The roof exterior and parting line stay intact.
    pocket = []
    for f in bm.faces:
        p = f.calc_center_median()
        if xmin < p.x < xmax and ymin < p.y < ymax and p.z < 12.1:
            pocket.append(f)
    bmesh.ops.delete(bm, geom=pocket, context='FACES')
    rim = {v for e in bm.edges if e.is_boundary for v in e.verts}
    assert rim and all(min(abs(v.co.x-xmin), abs(v.co.x-xmax),
                           abs(v.co.y-ymin), abs(v.co.y-ymax)) < .001 for v in rim)

    verts = list(bm.verts)
    x,y,z = np.array([v.co[:] for v in verts]).T
    roof_drop = (1.1 * (1-smooth((abs(x-3.07)-25.4)/11.0)) * smooth((y-30.15)/3.1)
                 * (1-smooth((y-46.0)/4.6)) * smooth((z-6.6)/3.2))
    for v, drop in zip(verts, roof_drop):
        v.co.z -= drop

    # The two preload pads bear on this common plane parallel to the top edge.
    # Blend back to the deeper roof on either side of the narrow PCB seat.
    pad = pose @ Vector((0, 36.15, 11.71))
    normal = pose.to_3x3() @ Vector((0, 1, 0))
    xs = np.linspace(xmin + 2.8, xmax - 2.8, 37)
    ys = np.unique(np.r_[np.linspace(ymin + .38, ymax - .8, 34), 32.75, 34.45, 34.72])
    grid = []
    for y in ys:
        height = np.clip(pad.z + (y-pad.y)*normal.z/normal.y, 9.82, 10.64)
        height -= .76*smooth((y-34.72)/3.3)
        grid.append([bm.verts.new((x,y,height)) for x in xs])
    for a,b in zip(grid, grid[1:]):
        for i in range(len(xs)-1):
            bm.faces.new((a[i],b[i],b[i+1],a[i+1]))

    for axis,value,row in ((0,xmin,[r[0] for r in grid]), (0,xmax,[r[-1] for r in grid]),
                           (1,ymin,grid[0]), (1,ymax,grid[-1])):
        # Follow the original rim edges in sequence, including vertical facets
        # of the old rib. Several rim vertices share one plan coordinate.
        side = {v for v in rim if abs(v.co[axis]-value)<.0005}
        begin = min(side,key=lambda v:v.co[1-axis])
        outer = [begin]
        while len(outer)<len(side):
            links=[e.other_vert(outer[-1]) for e in outer[-1].link_edges if e.is_boundary
                   and e.other_vert(outer[-1]) in side and e.other_vert(outer[-1]) not in outer]
            assert len(links)==1, (axis,value,len(links),outer[-1].co[:])
            outer.extend(links)
        i = j = 0
        while i+1<len(outer) or j+1<len(row):
            if j+1 == len(row) or (i+1<len(outer) and outer[i+1].co[1-axis]<row[j+1].co[1-axis]):
                bm.faces.new((outer[i],outer[i+1],row[j]))
                i+=1
            else:
                bm.faces.new((outer[i],row[j+1],row[j]))
                j+=1
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges)
    bm.to_mesh(top.data)
    bm.free()
    top.data.update()
