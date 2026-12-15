#!/usr/bin/env python3
"""
Generador del MODELO PROVISIONAL del tractocamión (Cascadia + caja seca).

IMPORTANTE: este modelo es provisional. Se construye a partir de las cuatro vistas
planas de la imagen de referencia "Cascadia blanco con semirremolque en cuatro
vistas.png" (Google Drive). La carrocería de la cabina se obtiene como "casco
visual" (intersección redondeada del perfil lateral y de secciones transversales
medidas en la vista frontal). Debe sustituirse por un modelo GLB profesional
cuando esté disponible (ver public/modelos/LEEME.md).

Coordenadas de trabajo:
  xm = metros desde la defensa delantera hacia atrás
  y  = metros sobre el piso
  z  = metros laterales (+z = lado derecho del vehículo)
Coordenadas finales glTF: X hacia el frente, Y arriba, Z a la derecha.

Uso:
  python3 generar_cascadia.py salida.glb
Requiere: numpy, scipy, scikit-image, trimesh, shapely, manifold3d, fast-simplification
"""
import sys
import numpy as np
import trimesh
from trimesh.visual.material import PBRMaterial
from scipy import ndimage
from skimage import measure
from shapely.geometry import Polygon, Point
import shapely
import fast_simplification

# ---------------------------------------------------------------------------
# Medidas tomadas de la imagen de referencia (vista lateral: 40 px = 1 m,
# piso en py = 309.5, defensa delantera en px = 23).
# ---------------------------------------------------------------------------
PX_M = 40.0
GROUND_PY = 309.5
FRONT_PX = 23.0


def side_px_to_m(px, py):
    return (px - FRONT_PX) / PX_M, (GROUND_PY - py) / PX_M


# Contorno lateral de la cabina (px de la vista lateral), sentido horario.
SIDE_TOP_PX = [
    (24, 297), (23, 288), (23, 266), (24, 259), (27, 251), (31, 245), (36, 240),
    (45, 236.5), (55, 233.5), (65, 231), (75, 228.5), (85, 225.5),
    (90, 216), (95, 207), (99.5, 199), (101, 194.5), (104, 189), (108, 183.5),
    (114, 177.5), (120, 172.5), (127, 167.5), (135, 162.5), (145, 158.5),
    (155, 155.5), (165, 153.3), (175, 151.8), (185, 150.8), (195, 150.2),
    (205, 150.0), (210, 150.3), (216, 151.5), (220, 153.5), (222, 157),
    (222, 262), (226, 264), (226, 300),
]
FRONT_WHEEL_PX = (75.0, 289.5)
ARCH_R_PX = 27.0

# Ejes (xm) y radio de llanta
AXLES_TRACTOR = {"steer": 1.30, "drive1": 5.88, "drive2": 7.10}
AXLES_TRAILER = {"t1": 15.68, "t2": 16.85}
WHEEL_R = 0.51

# Caja seca (semirremolque)
TRAILER_X0, TRAILER_X1 = 5.43, 18.13
TRAILER_Y0, TRAILER_Y1 = 1.19, 4.08
TRAILER_HW = 1.295
KINGPIN_XM = 6.34

RIG_CENTER_XM = (0.0 + TRAILER_X1) / 2.0


def side_polygon_m():
    pts = [side_px_to_m(*p) for p in SIDE_TOP_PX]
    # parte inferior: falda lateral hasta el arco de la llanta delantera
    cx, cy = FRONT_WHEEL_PX
    pts.append(side_px_to_m(103, 300))
    # arco (px, eje y hacia abajo) desde la derecha, pasando por arriba, a la izquierda
    a0 = -np.arcsin((300 - cy) / ARCH_R_PX)
    for a in np.linspace(a0, np.pi - a0, 40):
        px = cx + ARCH_R_PX * np.cos(a)
        py = cy - ARCH_R_PX * np.sin(a)
        pts.append(side_px_to_m(px, py))
    pts.append(side_px_to_m(50, 297))
    return Polygon(pts).buffer(0)


# ---------------------------------------------------------------------------
# Secciones transversales (semiancho) en función de xm, y
# ---------------------------------------------------------------------------
CAB_HW_TABLE = np.array([
    (0.00, 1.08), (3.02, 1.08), (3.27, 1.04), (3.58, 0.99), (3.80, 0.93),
    (3.95, 0.84), (4.05, 0.70), (4.25, 0.30)])
FENDER_HW = 1.25


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def cab_hw(y):
    return np.interp(y, CAB_HW_TABLE[:, 0], CAB_HW_TABLE[:, 1])


def half_width(xm, y):
    """Semiancho de la carrocería en (xm, y)."""
    cab = cab_hw(y)
    # Planta de la defensa / salpicaderas: esquinas redondeadas al frente
    R = 0.42
    xc = np.clip(xm, 0.0, R)
    fender_plan = FENDER_HW - R + np.sqrt(np.maximum(R * R - (R - xc) ** 2, 0.0))
    # Cofre: se estrecha hacia la nariz por encima del hombro de la salpicadera
    hood_top_hw = 0.70 + 0.34 * smoothstep(0.1, 1.6, xm)
    shoulder_y = 1.42 + 0.25 * smoothstep(0.3, 1.6, xm)
    t = smoothstep(shoulder_y - 0.22, shoulder_y + 0.55, y)
    front = fender_plan * (1 - t) + hood_top_hw * t
    # Transición de la salpicadera trasera (detrás de la llanta) a la cabina
    k = smoothstep(1.95, 2.20, xm)
    front_to_cab = front * (1 - k) + cab * k
    # Zona del parabrisas y cabina superior: ancho de cabina
    upper = smoothstep(2.0, 2.25, y)
    w = front_to_cab * (1 - upper) + np.minimum(cab, np.maximum(front_to_cab, cab * smoothstep(1.2, 1.7, xm))) * upper
    return w


def edge_radius(y):
    return np.interp(y, [0.0, 0.5, 1.6, 2.6, 3.2, 4.1], [0.06, 0.10, 0.16, 0.12, 0.28, 0.34])


def op_intersection_round(a, b, r):
    ua = np.maximum(r + a, 0.0)
    ub = np.maximum(r + b, 0.0)
    return np.minimum(-r, np.maximum(a, b)) + np.sqrt(ua * ua + ub * ub)


def side_sdf_field(poly, xs, ys, fine=0.005):
    """SDF 2D (metros) del perfil lateral muestreada en una malla xs × ys."""
    minx, miny, maxx, maxy = -0.3, -0.3, 5.6, 4.5
    gx = np.arange(minx, maxx, fine)
    gy = np.arange(miny, maxy, fine)
    GX, GY = np.meshgrid(gx, gy, indexing="ij")
    inside = shapely.contains_xy(poly, GX, GY)
    # suavizado ligero de esquinas
    inside = ndimage.gaussian_filter(inside.astype(np.float32), 3.0) > 0.5
    d_out = ndimage.distance_transform_edt(~inside) * fine
    d_in = ndimage.distance_transform_edt(inside) * fine
    sdf = d_out - d_in
    X, Y = np.meshgrid(xs, ys, indexing="ij")
    ix = (X - minx) / fine
    iy = (Y - miny) / fine
    return ndimage.map_coordinates(sdf, [ix, iy], order=1, mode="nearest")


def build_cab_hull(voxel=0.02):
    """Casco cerrado de alta resolución (normales hacia afuera)."""
    poly = side_polygon_m()
    xs = np.arange(-0.15, 5.35, voxel)
    ys = np.arange(-0.1, 4.25, voxel)
    zs = np.arange(-1.45, 1.45 + 1e-9, voxel)
    sdf_side = side_sdf_field(poly, xs, ys)                      # (nx, ny)
    X, Y = np.meshgrid(xs, ys, indexing="ij")
    hw = half_width(X, Y)                                         # (nx, ny)
    r = edge_radius(Y)
    vol = np.empty((len(xs), len(ys), len(zs)), dtype=np.float32)
    for k, z in enumerate(zs):
        sdf_w = np.abs(z) - hw
        vol[:, :, k] = op_intersection_round(sdf_side, sdf_w, r)
    verts, faces, _, _ = measure.marching_cubes(vol, level=0.0, spacing=(voxel, voxel, voxel))
    verts[:, 0] += xs[0]
    verts[:, 1] += ys[0]
    verts[:, 2] += zs[0]
    mesh = trimesh.Trimesh(verts, faces, process=True)
    if mesh.volume < 0:
        mesh.invert()
    trimesh.smoothing.filter_taubin(mesh, lamb=0.5, nu=-0.53, iterations=18)
    # Superficie interior (cabina) como conjunto de nivel del mismo campo: sin autointersecciones
    vin, fin, _, _ = measure.marching_cubes(vol, level=-0.13, spacing=(voxel, voxel, voxel))
    vin += np.array([xs[0], ys[0], zs[0]])
    inner = trimesh.Trimesh(vin, fin, process=True)
    if inner.volume < 0:
        inner.invert()
    keep = inner.triangles_center[:, 1] > 1.25
    inner.update_faces(keep)
    inner.remove_unreferenced_vertices()
    mesh.metadata["inner"] = inner
    return mesh, poly


def decimate(mesh, reduction):
    v, f = fast_simplification.simplify(mesh.vertices, mesh.faces, target_reduction=reduction)
    return trimesh.Trimesh(v, f, process=True)


def conformal_patch(target, poly, axis, side=1, offset=0.004, res=0.015, max_x=None, min_facing=None):
    """
    Superficie que sigue la carrocería dentro de un polígono 2D.
    axis 'z': polígono en (xm, y), proyectado desde el costado (side=+1 derecha, -1 izquierda).
    axis 'x': polígono en (z, y), proyectado desde el frente.
    """
    from scipy.spatial import Delaunay
    if poly.is_empty:
        return None
    minx, miny, maxx, maxy = poly.bounds
    gx = np.arange(minx, maxx + res, res)
    gy = np.arange(miny, maxy + res, res)
    G = np.stack(np.meshgrid(gx, gy), -1).reshape(-1, 2)
    inner = poly.buffer(-res * 0.35)
    pts = G[shapely.contains_xy(inner, G[:, 0], G[:, 1])] if not inner.is_empty else np.zeros((0, 2))
    geoms = getattr(poly, "geoms", [poly])
    bnd = []
    for gpoly in geoms:
        for ring in [gpoly.exterior] + list(gpoly.interiors):
            n = max(12, int(ring.length / (res * 0.5)))
            bnd += [ring.interpolate(t, normalized=True).coords[0] for t in np.linspace(0, 1, n, endpoint=False)]
    pts = np.vstack([pts, np.array(bnd)])
    tri = Delaunay(pts)
    cent = pts[tri.simplices].mean(1)
    faces = tri.simplices[shapely.contains_xy(poly.buffer(1e-5), cent[:, 0], cent[:, 1])]
    n = len(pts)
    if axis == "z":
        origins = np.c_[pts[:, 0], pts[:, 1], np.full(n, 3.0 * side)]
        d = np.array([0.0, 0.0, -side])
    else:
        origins = np.c_[np.full(n, -2.0), pts[:, 1], pts[:, 0]]
        d = np.array([1.0, 0.0, 0.0])
    locs, idx_ray, idx_tri = target.ray.intersects_location(origins, np.tile(d, (n, 1)), multiple_hits=False)
    if min_facing is not None:
        facing = target.face_normals[idx_tri] @ (-d)
        sel = facing >= min_facing
        locs, idx_ray = locs[sel], idx_ray[sel]
    hit = np.full((n, 3), np.nan)
    hit[idx_ray] = locs
    hit -= d * offset
    ok = ~np.isnan(hit[:, 0])
    if max_x is not None:
        ok &= np.nan_to_num(hit[:, 0], nan=1e9) < max_x
    faces = faces[ok[faces].all(1)]
    if len(faces) == 0:
        return None
    hit[~ok] = 0
    m = trimesh.Trimesh(hit, faces, process=False)
    # descarta triángulos que saltan entre superficies distintas
    e = m.vertices[m.faces]
    edge = np.max(np.linalg.norm(e - np.roll(e, 1, axis=1), axis=2), axis=1)
    m.update_faces(edge < res * 4.5)
    m.remove_unreferenced_vertices()
    if len(m.faces) == 0:
        return None
    if np.mean(m.face_normals @ (-d)) < 0:
        m.invert()
    return m


def side_patches(target, poly, offset=0.004, res=0.015):
    parts = [conformal_patch(target, poly, "z", s, offset, res) for s in (1, -1)]
    parts = [p for p in parts if p is not None]
    return trimesh.util.concatenate(parts) if parts else None


def mirror_z(poly_zy):
    from shapely.affinity import scale
    return poly_zy.union(scale(poly_zy, xfact=-1.0, yfact=1.0, origin=(0, 0)))


# ---------------------------------------------------------------------------
# Clasificación de caras de la carrocería por material
# ---------------------------------------------------------------------------
def poly_side(pts_px):
    return Polygon([side_px_to_m(*p) for p in pts_px])


DOOR_WIN = poly_side([(99, 200), (120.5, 200), (120.5, 228), (92, 229), (94.5, 214)])
SLEEPER_WIN = Polygon([(3.90, 2.06), (4.22, 2.06), (4.22, 2.68), (3.90, 2.68)]).buffer(0.03).buffer(-0.03)
UPPER_WIN = poly_side([(168, 175), (175, 169), (185, 166.5), (191, 168), (192.5, 176), (190, 183), (180, 183.5), (172, 180)])
HOOD_VENT = poly_side([(62, 237), (82, 235.5), (83, 240), (63, 242)])
DOOR_HANDLE = poly_side([(140, 252), (146, 252), (146, 260), (140, 260)])
HEADLIGHT_ZY = Polygon([(1.13, 1.47), (1.04, 1.44), (0.843, 1.332), (0.736, 1.157), (1.12, 1.172), (1.15, 1.29)])
FOG_ZY = Polygon([(0.81, 0.31), (1.0, 0.31), (1.0, 0.43), (0.81, 0.43)])
GRILLE_ZY = Polygon([(-0.70, 1.89), (0.70, 1.89), (0.575, 0.70), (-0.575, 0.70)])


WINDSHIELD_ZY = Polygon([(-0.98, 2.15), (0.98, 2.15), (0.98, 2.79), (-0.98, 2.79)]).buffer(-0.1).buffer(0.1, quad_segs=8)
SIDE_WINDOWS = [DOOR_WIN, SLEEPER_WIN, UPPER_WIN]
LOWER_VALANCE_ZY = Polygon([(-1.26, 0.10), (1.26, 0.10), (1.26, 0.355), (-1.26, 0.355)])
EXTENDER_XY = Polygon([(4.775, 1.0), (5.12, 1.0), (5.12, 4.2), (4.775, 4.2)])
DOOR_SEAMS_PX = [
    [(100.5, 197), (157, 197), (157, 262.5), (104, 262.5), (101.5, 240), (100.5, 197)],
    [(104, 263.5), (225, 263.5)],
    [(183, 240), (210, 240), (210, 258), (183, 258), (183, 240)],
]


def window_hole_faces(mesh):
    """Caras del casco fino que se recortan para colocar cristales."""
    c = mesh.triangles_center
    n = mesh.face_normals
    xm, y, z = c[:, 0], c[:, 1], c[:, 2]
    side = np.abs(n[:, 2]) > 0.45
    hole = np.zeros(len(c), bool)
    for P in SIDE_WINDOWS:
        hole |= side & shapely.contains_xy(P, xm, y)
    hole |= (-n[:, 0] > 0.12) & (xm > 1.2) & (xm < 2.35) & shapely.contains_xy(WINDSHIELD_ZY, z, y)
    return hole


# ---------------------------------------------------------------------------
# Primitivas de calidad
# ---------------------------------------------------------------------------
def rounded_box(size, radius, count=(16, 16)):
    sx, sy, sz = [s / 2.0 for s in size]
    r = min(radius, sx, sy, sz) * 0.999
    sph = trimesh.creation.uv_sphere(radius=r, count=list(count))
    v = sph.vertices.copy()
    sgn = np.where(v >= 0, 1.0, -1.0)
    v += sgn * np.array([sx - r, sy - r, sz - r])
    m = trimesh.Trimesh(v, sph.faces, process=True)
    m.merge_vertices()
    return m


def tube(path, radius, sections=14):
    path = np.asarray(path, dtype=float)
    ang = np.linspace(0, 2 * np.pi, sections, endpoint=False)
    circ = Polygon(np.c_[np.cos(ang), np.sin(ang)] * radius)
    return trimesh.creation.sweep_polygon(circ, path)


def rounded_rect_profile(w, h, r, seg=4):
    r = min(r, w / 2, h / 2)
    return Polygon([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]).buffer(-r).buffer(r, quad_segs=seg)


def sweep_profile(path, profile):
    return trimesh.creation.sweep_polygon(profile, np.asarray(path, dtype=float))


def cylinder_between(p0, p1, radius, sections=24):
    return trimesh.creation.cylinder(radius=radius, segment=[p0, p1], sections=sections)


def revolve_profile(rz, sections=64):
    """rz: lista (radio, z). Revoluciona alrededor del eje Z."""
    return trimesh.creation.revolve(np.asarray(rz, dtype=float), sections=sections)


# ---------------------------------------------------------------------------
# Llantas y rines
# ---------------------------------------------------------------------------
def make_tire(r_out=WHEEL_R, width=0.28, r_rim=0.29, sections=72):
    hw = width / 2
    prof = [(r_rim, -hw + 0.02), (r_rim + 0.03, -hw - 0.005), (r_rim + 0.10, -hw - 0.012),
            (r_out - 0.06, -hw - 0.010), (r_out - 0.025, -hw + 0.005), (r_out - 0.006, -hw + 0.025)]
    # banda de rodamiento con 4 ranuras circunferenciales
    tread = []
    zs = np.linspace(-hw + 0.035, hw - 0.035, 9)
    for i, zz in enumerate(zs):
        rr = r_out if i % 2 == 0 else r_out - 0.012
        tread.append((rr, zz))
    prof += tread
    prof += [(r_out - 0.006, hw - 0.025), (r_out - 0.025, hw - 0.005), (r_out - 0.06, hw + 0.010),
             (r_rim + 0.10, hw + 0.012), (r_rim + 0.03, hw + 0.005), (r_rim, hw - 0.02)]
    prof.append(prof[0])
    m = revolve_profile(prof, sections=sections)
    m.merge_vertices()
    return m


def make_rim(r=0.288, width=0.26, face_out=True, sections=72):
    """Rin de aluminio pulido tipo disco con 10 orificios de mano."""
    import manifold3d as mf
    hw = width / 2
    s = 1 if face_out else -1
    # barril + ceja (perfil cerrado, grosor ~1 cm)
    barrel = [(r, -hw), (r + 0.018, -hw - 0.004), (r + 0.02, -hw + 0.012), (r - 0.008, -hw + 0.03),
              (r - 0.02, -0.02), (r - 0.02, hw - 0.03), (r + 0.002, hw - 0.012), (r + 0.006, hw),
              (r - 0.012, hw), (r - 0.03, hw - 0.03), (r - 0.032, -0.02), (r - 0.02, -hw + 0.03), (r - 0.006, -hw + 0.008), (r, -hw)]
    barrel_m = revolve_profile(barrel, sections)
    # disco central
    zd = s * (hw - 0.045)
    disc = [(0.0, zd - 0.012), (r - 0.025, zd - 0.012), (r - 0.025, zd + 0.012), (0.17, zd + 0.016),
            (0.115, zd + 0.02), (0.0, zd + 0.02)]
    disc.append(disc[0])
    disc_m = revolve_profile(disc, sections)
    # orificios de mano (óvalos) mediante resta booleana
    holes = []
    for i in range(10):
        a = 2 * np.pi * (i + 0.5) / 10
        c = np.array([np.cos(a), np.sin(a)]) * 0.205
        h = trimesh.creation.cylinder(radius=0.03, height=0.2, sections=24)
        h.apply_scale([1.0, 1.55, 1.0])
        rot = trimesh.transformations.rotation_matrix(a - np.pi / 2, [0, 0, 1])
        h.apply_transform(rot)
        h.apply_translation([c[0], c[1], zd])
        holes.append(h)
    hole_m = trimesh.util.concatenate(holes)
    try:
        disc_m = trimesh.boolean.difference([disc_m, hole_m], engine="manifold")
    except Exception as exc:  # pragma: no cover
        print("aviso: resta booleana falló:", exc)
    # tuercas (hexagonales) y tapón central
    nuts = []
    for i in range(10):
        a = 2 * np.pi * i / 10
        p = np.array([np.cos(a), np.sin(a)]) * 0.143
        nut = trimesh.creation.cylinder(radius=0.019, height=0.032, sections=6)
        nut.apply_translation([p[0], p[1], zd + s * 0.03])
        cap = trimesh.creation.icosphere(subdivisions=1, radius=0.013)
        cap.apply_translation([p[0], p[1], zd + s * 0.047])
        nuts += [nut, cap]
    hub = revolve_profile([(0.0, zd + s * 0.02), (0.105, zd + s * 0.02), (0.10, zd + s * 0.06), (0.07, zd + s * 0.095), (0.0, zd + s * 0.105), (0.0, zd + s * 0.02)], 48)
    rim = trimesh.util.concatenate([barrel_m, disc_m])
    chrome = trimesh.util.concatenate(nuts + [hub])
    return rim, chrome


# ---------------------------------------------------------------------------
# Escena
# ---------------------------------------------------------------------------
MATS = {
    "Paint_White": PBRMaterial(name="Paint_White", baseColorFactor=[0.93, 0.94, 0.95, 1.0], metallicFactor=0.05, roughnessFactor=0.3),
    "Trailer_Panel": PBRMaterial(name="Trailer_Panel", baseColorFactor=[0.90, 0.91, 0.92, 1.0], metallicFactor=0.15, roughnessFactor=0.42),
    "Glass_Tint": PBRMaterial(name="Glass_Tint", baseColorFactor=[0.05, 0.07, 0.09, 0.55], metallicFactor=0.0, roughnessFactor=0.04, alphaMode="BLEND"),
    "Chrome": PBRMaterial(name="Chrome", baseColorFactor=[0.92, 0.93, 0.95, 1.0], metallicFactor=1.0, roughnessFactor=0.07),
    "Aluminum_Polished": PBRMaterial(name="Aluminum_Polished", baseColorFactor=[0.91, 0.92, 0.93, 1.0], metallicFactor=1.0, roughnessFactor=0.16),
    "Aluminum_Brushed": PBRMaterial(name="Aluminum_Brushed", baseColorFactor=[0.78, 0.80, 0.82, 1.0], metallicFactor=1.0, roughnessFactor=0.38),
    "Rubber": PBRMaterial(name="Rubber", baseColorFactor=[0.035, 0.037, 0.04, 1.0], metallicFactor=0.0, roughnessFactor=0.9),
    "Plastic_Black": PBRMaterial(name="Plastic_Black", baseColorFactor=[0.035, 0.038, 0.045, 1.0], metallicFactor=0.0, roughnessFactor=0.5),
    "Grille_Mesh": PBRMaterial(name="Grille_Mesh", baseColorFactor=[0.025, 0.027, 0.03, 1.0], metallicFactor=0.4, roughnessFactor=0.55),
    "Headlight": PBRMaterial(name="Headlight", baseColorFactor=[0.85, 0.88, 0.92, 1.0], metallicFactor=0.9, roughnessFactor=0.08),
    "Lamp_Amber": PBRMaterial(name="Lamp_Amber", baseColorFactor=[1.0, 0.55, 0.08, 1.0], emissiveFactor=[0.9, 0.42, 0.04], metallicFactor=0.0, roughnessFactor=0.25),
    "Lamp_Red": PBRMaterial(name="Lamp_Red", baseColorFactor=[0.75, 0.04, 0.05, 1.0], emissiveFactor=[0.55, 0.02, 0.02], metallicFactor=0.0, roughnessFactor=0.25),
    "Chassis_Dark": PBRMaterial(name="Chassis_Dark", baseColorFactor=[0.07, 0.075, 0.085, 1.0], metallicFactor=0.5, roughnessFactor=0.55),
    "Steel_Gray": PBRMaterial(name="Steel_Gray", baseColorFactor=[0.32, 0.34, 0.37, 1.0], metallicFactor=0.8, roughnessFactor=0.45),
    "Tape_Red": PBRMaterial(name="Tape_Red", baseColorFactor=[0.8, 0.06, 0.07, 1.0], metallicFactor=0.0, roughnessFactor=0.3),
    "Tape_White": PBRMaterial(name="Tape_White", baseColorFactor=[0.95, 0.95, 0.95, 1.0], metallicFactor=0.0, roughnessFactor=0.3),
    "Interior": PBRMaterial(name="Interior", baseColorFactor=[0.07, 0.075, 0.08, 1.0], metallicFactor=0.0, roughnessFactor=0.85),
    "Hose_Red": PBRMaterial(name="Hose_Red", baseColorFactor=[0.7, 0.08, 0.06, 1.0], roughnessFactor=0.5),
    "Hose_Blue": PBRMaterial(name="Hose_Blue", baseColorFactor=[0.08, 0.2, 0.65, 1.0], roughnessFactor=0.5),
}


class Builder:
    def __init__(self):
        self.scene = trimesh.Scene()
        self.parts = {}

    def add(self, name, mesh, mat, matrix=None, geom_name=None):
        mesh = mesh.copy() if geom_name is None else mesh
        mesh.visual = trimesh.visual.TextureVisuals(material=MATS[mat])
        gname = geom_name or name
        self.scene.add_geometry(mesh, node_name=name, geom_name=gname, transform=matrix)

    def to_final(self):
        """Convierte (xm desde el frente, y, z) a X al frente centrado."""
        T = np.eye(4)
        T[0, 0] = -1.0
        T[2, 2] = -1.0  # rotación de 180° sobre Y: mantiene ortonormalidad
        T[0, 3] = RIG_CENTER_XM
        return T


def surface_point_front(mesh, y, z, x_start=-1.0):
    """Primer punto de la carrocería visto desde el frente en (y, z)."""
    loc, _, _ = mesh.ray.intersects_location([[x_start, y, z]], [[1.0, 0, 0]], multiple_hits=False)
    if len(loc) == 0:
        return None
    return loc[0]


def build():
    B = Builder()
    print("· Casco de la cabina…")
    hull, side_poly = build_cab_hull()
    print("   casco fino:", len(hull.faces), "caras, volumen", round(hull.volume, 2))
    # Carrocería con aberturas para los cristales
    body = hull.copy()
    body.update_faces(~window_hole_faces(body))
    body.remove_unreferenced_vertices()
    body = decimate(body, 0.5)
    B.add("Cab_paint", body, "Paint_White")

    print("· Cristales, empaques y detalles conformes…")
    glass, gaskets = [], []
    for P in SIDE_WINDOWS:
        glass.append(side_patches(hull, P.buffer(-0.006), offset=0.003, res=0.02))
        gaskets.append(side_patches(hull, P.buffer(0.032).difference(P.buffer(-0.014)), offset=0.005, res=0.008))
    glass.append(conformal_patch(hull, WINDSHIELD_ZY.buffer(-0.006), "x", offset=0.003, res=0.025))
    gaskets.append(conformal_patch(hull, WINDSHIELD_ZY.buffer(0.035).difference(WINDSHIELD_ZY.buffer(-0.016)), "x", offset=0.005, res=0.01))
    B.add("Cab_glass", trimesh.util.concatenate([g for g in glass if g is not None]), "Glass_Tint")
    blacks = [g for g in gaskets if g is not None]
    blacks.append(conformal_patch(hull, LOWER_VALANCE_ZY, "x", offset=0.004, res=0.02, max_x=0.5, min_facing=0.3))
    blacks.append(side_patches(hull, DOOR_HANDLE, offset=0.005, res=0.006))
    blacks.append(side_patches(hull, EXTENDER_XY, offset=0.004, res=0.02))
    from shapely.geometry import LineString
    for seam in DOOR_SEAMS_PX:
        line = LineString([side_px_to_m(*p) for p in seam]).buffer(0.0045, cap_style="flat", join_style="round")
        blacks.append(side_patches(hull, line, offset=0.0035, res=0.004))
    B.add("Cab_black", trimesh.util.concatenate([b for b in blacks if b is not None]), "Plastic_Black")
    B.add("Cab_grille", conformal_patch(hull, GRILLE_ZY, "x", offset=0.004, res=0.02, min_facing=0.3), "Grille_Mesh")
    lights = [conformal_patch(hull, mirror_z(HEADLIGHT_ZY), "x", offset=0.006, res=0.01, max_x=1.2, min_facing=0.35),
              conformal_patch(hull, mirror_z(FOG_ZY), "x", offset=0.005, res=0.01, max_x=0.6, min_facing=0.3)]
    B.add("Cab_headlight", trimesh.util.concatenate([l for l in lights if l is not None]), "Headlight")
    # proyectores de los faros (dos por lado) con aro negro
    lens_chrome, lens_black = [], []
    for zz in (0.81, 1.0):
        for s_ in (-1, 1):
            p = surface_point_front(hull, 1.27, s_ * zz)
            if p is None:
                continue
            ring = trimesh.creation.cylinder(radius=0.055, height=0.012, sections=32)
            ring.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [0, 1, 0]))
            ring.apply_translation([p[0] - 0.004, 1.27, s_ * zz]); lens_black.append(ring)
            lens = trimesh.creation.icosphere(subdivisions=2, radius=0.042)
            lens.apply_scale([0.45, 1, 1]); lens.apply_translation([p[0] - 0.012, 1.27, s_ * zz]); lens_chrome.append(lens)
    if lens_chrome:
        B.add("Cab_headlight_lens", trimesh.util.concatenate(lens_chrome), "Chrome")
        B.add("Cab_headlight_ring", trimesh.util.concatenate(lens_black), "Plastic_Black")

    # Guardafango interior (forro negro del arco de la llanta delantera)
    cxm, cym = side_px_to_m(*FRONT_WHEEL_PX)
    r_arch = ARCH_R_PX / PX_M - 0.05
    ang = np.linspace(-0.25, np.pi + 0.25, 40)
    liner_prof = [(r_arch * np.cos(a), r_arch * np.sin(a)) for a in ang] + [((r_arch - 0.03) * np.cos(a), (r_arch - 0.03) * np.sin(a)) for a in ang[::-1]]
    liner = trimesh.creation.extrude_polygon(Polygon(liner_prof), height=2.0)
    liner.apply_translation([cxm, cym, -1.0])
    B.add("Cab_wheelwell", liner, "Plastic_Black")

    # Interior oscuro con tablero, asientos y volante (se aprecia a través del cristal)
    inner = decimate(hull.metadata["inner"], 0.85)
    cab_inside = [inner]
    dash = rounded_box([0.42, 0.24, 1.9], 0.06, (12, 12)); dash.apply_translation([1.98, 1.86, 0]); cab_inside.append(dash)
    for zz in (-0.5, 0.5):
        seat = rounded_box([0.5, 0.55, 0.52], 0.08, (12, 12)); seat.apply_translation([2.75, 1.62, zz]); cab_inside.append(seat)
        back = rounded_box([0.14, 0.75, 0.5], 0.06, (12, 12)); back.apply_translation([3.0, 2.15, zz]); cab_inside.append(back)
    wheel_s = trimesh.creation.torus(major_radius=0.22, minor_radius=0.018, major_sections=40, minor_sections=10)
    wheel_s.apply_transform(trimesh.transformations.rotation_matrix(0.5, [0, 0, 1]) @ trimesh.transformations.rotation_matrix(np.pi / 2, [0, 1, 0]))
    wheel_s.apply_translation([2.25, 2.05, -0.5]); cab_inside.append(wheel_s)
    B.add("Cab_interior", trimesh.util.concatenate(cab_inside), "Interior")

    # ----- Parrilla cromada -----
    print("· Parrilla, faros, espejos…")
    grille_parts = []
    bar_prof = rounded_rect_profile(0.018, 0.034, 0.008)
    def grille_hw(y):
        return np.interp(y, [0.70, 1.89], [0.575, 0.70])
    def front_x(y, z):
        p = surface_point_front(hull, y, z)
        return None if p is None else p[0]
    for yb in [1.75, 1.575, 1.40, 1.23, 1.06]:
        hwb = grille_hw(yb) - 0.04
        path = []
        for zz in np.linspace(-hwb, hwb, 15):
            xf = front_x(yb, zz)
            if xf is not None:
                path.append([xf - 0.02, yb, zz])
        if len(path) > 3:
            grille_parts.append(sweep_profile(path, bar_prof))
    # marco
    frame = []
    loop = [(-0.70, 1.89), (0.70, 1.89), (0.575, 0.70), (-0.575, 0.70), (-0.70, 1.89)]
    for (z0, y0), (z1, y1) in zip(loop[:-1], loop[1:]):
        for t in np.linspace(0, 1, 10, endpoint=False):
            zz, yy = z0 + (z1 - z0) * t, y0 + (y1 - y0) * t
            xf = front_x(yy, zz * 0.98)
            if xf is not None:
                frame.append([xf - 0.025, yy, zz])
    frame.append(frame[0])
    grille_parts.append(sweep_profile(frame, rounded_rect_profile(0.045, 0.03, 0.01)))
    B.add("Cab_grille_chrome", trimesh.util.concatenate(grille_parts), "Chrome")

    # ----- Luces de techo (5 ámbar) -----
    lamps = []
    for zz in [-0.70, -0.17, 0.0, 0.17, 0.70]:
        p = surface_point_front(hull, 3.02, zz)
        if p is not None:
            lb = rounded_box([0.05, 0.075, 0.04], 0.015, (10, 10))
            lb.apply_translation([p[0] + 0.005, 3.02, zz])
            lamps.append(lb)
    if lamps:
        B.add("Cab_roof_lamps", trimesh.util.concatenate(lamps), "Lamp_Amber")

    # ----- Espejos -----
    mirror_chrome, mirror_black, mirror_glass = [], [], []
    for s in (-1, 1):
        head = rounded_box([0.09, 0.50, 0.22], 0.035, (14, 14))
        head.apply_translation([1.70, 2.47, s * 1.33])
        mirror_chrome.append(head)
        gl = rounded_box([0.01, 0.44, 0.17], 0.02, (8, 8))
        gl.apply_translation([1.70 + 0.045, 2.47, s * 1.33])
        mirror_glass.append(gl)
        arm = tube([[1.70, 2.22, s * 1.33], [1.70, 2.12, s * 1.31], [1.78, 2.06, s * 1.22], [1.90, 2.02, s * 1.10], [1.98, 2.02, s * 1.04]], 0.018)
        brace = tube([[1.70, 2.72, s * 1.33], [1.74, 2.76, s * 1.25], [1.84, 2.78, s * 1.08]], 0.012)
        mirror_black += [arm, brace]
        # espejo de cofre
        p = surface_point_front(hull, 1.70, s * 0.98)
        if p is not None:
            hm = rounded_box([0.10, 0.17, 0.11], 0.04, (12, 12))
            hm.apply_translation([p[0] + 0.25, 1.86, s * 1.06])
            mirror_black.append(hm)
            mirror_black.append(tube([[p[0] + 0.25, 1.77, s * 1.04], [p[0] + 0.28, 1.68, s * 0.98]], 0.012))
    B.add("Cab_mirrors_chrome", trimesh.util.concatenate(mirror_chrome), "Chrome")
    B.add("Cab_mirrors_glass", trimesh.util.concatenate(mirror_glass), "Headlight")
    B.add("Cab_mirrors_black", trimesh.util.concatenate(mirror_black), "Plastic_Black")

    # ----- Chasis del tractor -----
    print("· Chasis y quinta rueda…")
    chassis = []
    for s in (-1, 1):
        rail = rounded_box([3.3, 0.27, 0.09], 0.01, (6, 6))
        rail.apply_translation([6.20, 0.95, s * 0.43])
        chassis.append(rail)
    for xa in AXLES_TRACTOR.values():
        chassis.append(cylinder_between([xa, WHEEL_R, -0.95], [xa, WHEEL_R, 0.95], 0.075, 20))
    # diferenciales
    for xa in (AXLES_TRACTOR["drive1"], AXLES_TRACTOR["drive2"]):
        d = trimesh.creation.icosphere(subdivisions=2, radius=0.2)
        d.apply_scale([1.1, 1.0, 0.9])
        d.apply_translation([xa, WHEEL_R, 0])
        chassis.append(d)
    # travesaño trasero y luces
    tail = rounded_box([0.10, 0.16, 1.9], 0.02, (6, 6))
    tail.apply_translation([7.86, 0.86, 0])
    chassis.append(tail)
    # cubierta de pasillo (detrás del dormitorio)
    deck = rounded_box([0.75, 0.035, 0.98], 0.01, (6, 6))
    deck.apply_translation([5.25, 1.10, 0])
    chassis.append(deck)
    B.add("Tractor_chassis", trimesh.util.concatenate(chassis), "Chassis_Dark")
    fw = trimesh.creation.cylinder(radius=0.47, height=0.06, sections=48)
    fw.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
    fw.apply_translation([KINGPIN_XM, 1.14, 0])
    B.add("Tractor_fifth_wheel", fw, "Steel_Gray")
    # loderas
    flaps = []
    for xa in (AXLES_TRACTOR["drive2"] + 0.68, ):
        for s in (-1, 1):
            fl = rounded_box([0.015, 0.75, 0.62], 0.01, (4, 4))
            fl.apply_translation([xa, 0.55, s * 0.95])
            flaps.append(fl)
    B.add("Tractor_mudflaps", trimesh.util.concatenate(flaps), "Rubber")
    # mangueras de aire (roja y azul) entre cabina y remolque
    for name, mat, zoff in (("Tractor_hose_red", "Hose_Red", 0.12), ("Tractor_hose_blue", "Hose_Blue", -0.12)):
        t = np.linspace(0, 1, 120)
        path = np.c_[4.85 + 0.55 * t + 0.0 * t, 1.95 - 0.25 * t + 0.03 * np.sin(t * 40),
                     zoff + 0.05 * np.cos(t * 40)]
        B.add(name, tube(path, 0.012, 10), mat)
    lamps_r = []
    for s in (-1, 1):
        lr = rounded_box([0.03, 0.08, 0.16], 0.015, (8, 8))
        lr.apply_translation([7.92, 0.86, s * 0.78])
        lamps_r.append(lr)
    B.add("Tractor_tail_lamps", trimesh.util.concatenate(lamps_r), "Lamp_Red")

    # ----- Llantas -----
    print("· Llantas y rines…")
    tire = make_tire()
    rim_out, nuts_out = make_rim(face_out=True)
    rim_in, _ = make_rim(face_out=False)
    tire_geom = tire.copy(); tire_geom.visual = trimesh.visual.TextureVisuals(material=MATS["Rubber"])
    rim_geom = rim_out.copy(); rim_geom.visual = trimesh.visual.TextureVisuals(material=MATS["Aluminum_Polished"])
    nut_geom = nuts_out.copy(); nut_geom.visual = trimesh.visual.TextureVisuals(material=MATS["Chrome"])
    rimin_geom = rim_in.copy(); rimin_geom.visual = trimesh.visual.TextureVisuals(material=MATS["Aluminum_Brushed"])
    wheel_instances = []

    def wheel(name, xm, zc, outer_sign):
        # Llanta: eje Z ya es lateral. El rin mira hacia afuera (outer_sign).
        M = trimesh.transformations.translation_matrix([xm, WHEEL_R, zc])
        if outer_sign < 0:
            M = M @ trimesh.transformations.rotation_matrix(np.pi, [0, 1, 0])
        wheel_instances.append((name, M))

    for key, xa in {**AXLES_TRACTOR, **AXLES_TRAILER}.items():
        if key == "steer":
            for s in (-1, 1):
                wheel(f"Wheel_{key}_{'R' if s > 0 else 'L'}", xa, s * 1.08, s)
        else:
            for s in (-1, 1):
                wheel(f"Wheel_{key}_{'R' if s > 0 else 'L'}_out", xa, s * 1.10, s)
                wheel(f"Wheel_{key}_{'R' if s > 0 else 'L'}_in", xa, s * 0.78, -s)
    for name, M in wheel_instances:
        B.scene.add_geometry(tire_geom, geom_name="geo_tire", node_name=name + "_tire", transform=M)
        if name.endswith("_in"):
            B.scene.add_geometry(rimin_geom, geom_name="geo_rim_inner", node_name=name + "_rim", transform=M)
        else:
            B.scene.add_geometry(rim_geom, geom_name="geo_rim", node_name=name + "_rim", transform=M)
            B.scene.add_geometry(nut_geom, geom_name="geo_hub", node_name=name + "_hub", transform=M)

    # ----- Semirremolque (caja seca) -----
    print("· Caja seca…")
    L = TRAILER_X1 - TRAILER_X0
    H = TRAILER_Y1 - TRAILER_Y0
    cx = (TRAILER_X0 + TRAILER_X1) / 2
    cy = (TRAILER_Y0 + TRAILER_Y1) / 2
    box = rounded_box([L - 0.04, H - 0.04, 2 * TRAILER_HW - 0.03], 0.035, (20, 20))
    box.apply_translation([cx, cy, 0])
    B.add("Trailer_box", box, "Trailer_Panel")
    alu = []
    # rieles superior e inferior + postes de esquina
    for s in (-1, 1):
        top = rounded_box([L, 0.08, 0.03], 0.008, (6, 6)); top.apply_translation([cx, TRAILER_Y1 - 0.04, s * TRAILER_HW]); alu.append(top)
        bot = rounded_box([L, 0.15, 0.035], 0.008, (6, 6)); bot.apply_translation([cx, TRAILER_Y0 + 0.075, s * TRAILER_HW]); alu.append(bot)
        for xx in (TRAILER_X0 + 0.04, TRAILER_X1 - 0.07):
            post = rounded_box([0.08 if xx > cx else 0.05, H, 0.05], 0.01, (6, 6)); post.apply_translation([xx, cy, s * (TRAILER_HW - 0.005)]); alu.append(post)
    # costuras verticales (remaches) cada 1.22 m
    n_seams = int(L / 1.22)
    for i in range(1, n_seams + 1):
        xx = TRAILER_X0 + i * L / (n_seams + 1)
        for s in (-1, 1):
            seam = rounded_box([0.035, H - 0.24, 0.012], 0.004, (4, 4)); seam.apply_translation([xx, cy, s * (TRAILER_HW - 0.008)]); alu.append(seam)
    # marco trasero
    rf = []
    hdr = rounded_box([0.10, 0.18, 2 * TRAILER_HW], 0.01, (6, 6)); hdr.apply_translation([TRAILER_X1 - 0.03, TRAILER_Y1 - 0.09, 0]); rf.append(hdr)
    sill = rounded_box([0.12, 0.16, 2 * TRAILER_HW], 0.01, (6, 6)); sill.apply_translation([TRAILER_X1 - 0.03, TRAILER_Y0 + 0.08, 0]); rf.append(sill)
    for s in (-1, 1):
        rp = rounded_box([0.10, H, 0.13], 0.01, (6, 6)); rp.apply_translation([TRAILER_X1 - 0.03, cy, s * (TRAILER_HW - 0.065)]); rf.append(rp)
    alu += rf
    # nariz frontal: marco perimetral
    for (sx_, sy_, px_, py_) in [(0.06, 0.08, TRAILER_X0, TRAILER_Y1 - 0.04), (0.06, 0.12, TRAILER_X0, TRAILER_Y0 + 0.06)]:
        fb = rounded_box([sx_, sy_, 2 * TRAILER_HW], 0.01, (6, 6)); fb.apply_translation([px_, py_, 0]); alu.append(fb)
    B.add("Trailer_aluminum", trimesh.util.concatenate(alu), "Aluminum_Brushed")

    # puertas traseras: barras de cierre, bisagras y manijas
    hw_parts, hinge_parts = [], []
    door_x = TRAILER_X1 + 0.03
    for zz in (-0.62, -0.08, 0.08, 0.62):
        hw_parts.append(cylinder_between([door_x, TRAILER_Y0 + 0.10, zz], [door_x, TRAILER_Y1 - 0.12, zz], 0.017, 14))
        for yy in (TRAILER_Y0 + 0.14, TRAILER_Y1 - 0.16):
            cam = rounded_box([0.05, 0.08, 0.06], 0.01, (6, 6)); cam.apply_translation([door_x, yy, zz]); hinge_parts.append(cam)
    for zz, dz in ((-0.62, 0.28), (0.08, 0.28)):
        hdl = tube([[door_x + 0.04, 1.62, zz], [door_x + 0.07, 1.62, zz + 0.05], [door_x + 0.07, 1.62, zz + dz]], 0.014, 10)
        hw_parts.append(hdl)
    for s in (-1, 1):
        for yy in np.linspace(TRAILER_Y0 + 0.45, TRAILER_Y1 - 0.45, 4):
            hg = rounded_box([0.05, 0.07, 0.30], 0.01, (6, 6)); hg.apply_translation([door_x - 0.005, yy, s * (TRAILER_HW - 0.22)]); hinge_parts.append(hg)
    B.add("Trailer_door_hardware", trimesh.util.concatenate(hw_parts), "Chrome")
    B.add("Trailer_hinges", trimesh.util.concatenate(hinge_parts), "Steel_Gray")
    seam_door = rounded_box([0.02, H - 0.36, 0.025], 0.005, (4, 4)); seam_door.apply_translation([TRAILER_X1 + 0.005, cy, 0])
    B.add("Trailer_door_seam", seam_door, "Plastic_Black")

    # luces del remolque
    red, amber = [], []
    for zz in (-TRAILER_HW + 0.12, -0.10, 0.0, 0.10, TRAILER_HW - 0.12):
        l = rounded_box([0.03, 0.05, 0.08], 0.012, (8, 8)); l.apply_translation([TRAILER_X1 + 0.02, TRAILER_Y1 - 0.06, zz]); red.append(l)
    for s in (-1, 1):
        l = rounded_box([0.03, 0.12, 0.05], 0.012, (8, 8)); l.apply_translation([TRAILER_X1 - 0.01, 1.85, s * (TRAILER_HW + 0.01)]); red.append(l)
        a = rounded_box([0.03, 0.06, 0.09], 0.012, (8, 8)); a.apply_translation([TRAILER_X0 - 0.01, TRAILER_Y1 - 0.06, s * (TRAILER_HW - 0.12)]); amber.append(a)
        for xx in (TRAILER_X0 + 0.3, cx):
            sa = rounded_box([0.10, 0.04, 0.02], 0.008, (6, 6)); sa.apply_translation([xx, TRAILER_Y0 + 0.08, s * (TRAILER_HW + 0.02)]); amber.append(sa)
        tl = rounded_box([0.04, 0.12, 0.26], 0.02, (8, 8)); tl.apply_translation([TRAILER_X1 + 0.02, 0.92, s * 0.95]); red.append(tl)
    B.add("Trailer_lamps_red", trimesh.util.concatenate(red), "Lamp_Red")
    B.add("Trailer_lamps_amber", trimesh.util.concatenate(amber), "Lamp_Amber")

    # cinta reflejante roja/blanca a lo largo de la parte baja
    tape_r, tape_w = [], []
    seg = 0.30
    n = int(L / (2 * seg))
    for i in range(n):
        x0 = TRAILER_X0 + 0.2 + i * 2 * seg
        if x0 + 2 * seg > TRAILER_X1 - 0.2:
            break
        for s in (-1, 1):
            r_ = rounded_box([seg, 0.05, 0.006], 0.002, (4, 4)); r_.apply_translation([x0 + seg / 2, TRAILER_Y0 + 0.28, s * (TRAILER_HW + 0.002)]); tape_r.append(r_)
            w_ = rounded_box([seg, 0.05, 0.006], 0.002, (4, 4)); w_.apply_translation([x0 + 1.5 * seg, TRAILER_Y0 + 0.28, s * (TRAILER_HW + 0.002)]); tape_w.append(w_)
    # defensa trasera (antiempotramiento)
    guard_parts = []
    gb = rounded_box([0.10, 0.12, 2.36], 0.01, (6, 6)); gb.apply_translation([TRAILER_X1 - 0.06, 0.50, 0]); guard_parts.append(gb)
    for zz in (-0.75, 0.75):
        gp = rounded_box([0.08, 0.70, 0.08], 0.008, (6, 6)); gp.apply_translation([TRAILER_X1 - 0.12, 0.85, zz]); guard_parts.append(gp)
    B.add("Trailer_underride", trimesh.util.concatenate(guard_parts), "Chassis_Dark")
    for k in range(8):
        zz = -1.1 + k * 0.3 + 0.15
        t_ = rounded_box([0.006, 0.05, 0.15], 0.002, (4, 4)); t_.apply_translation([TRAILER_X1 - 0.005, 0.50, zz])
        (tape_r if k % 2 == 0 else tape_w).append(t_)
    B.add("Trailer_tape_red", trimesh.util.concatenate(tape_r), "Tape_Red")
    B.add("Trailer_tape_white", trimesh.util.concatenate(tape_w), "Tape_White")

    # bastidor inferior, tren de aterrizaje y suspensión deslizable
    under = []
    for s in (-1, 1):
        beam = rounded_box([L - 0.6, 0.12, 0.08], 0.01, (6, 6)); beam.apply_translation([cx + 0.2, TRAILER_Y0 - 0.06, s * 0.52]); under.append(beam)
        sl = rounded_box([3.2, 0.22, 0.10], 0.01, (6, 6)); sl.apply_translation([16.25, TRAILER_Y0 - 0.20, s * 0.52]); under.append(sl)
        for xa in AXLES_TRAILER.values():
            hanger = rounded_box([0.25, 0.42, 0.12], 0.02, (6, 6)); hanger.apply_translation([xa - 0.45, 0.85, s * 0.52]); under.append(hanger)
            bag = trimesh.creation.cylinder(radius=0.13, height=0.26, sections=24)
            bag.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0])); bag.apply_translation([xa + 0.35, 0.82, s * 0.52]); under.append(bag)
    for xa in AXLES_TRAILER.values():
        under.append(cylinder_between([xa, WHEEL_R, -0.95], [xa, WHEEL_R, 0.95], 0.065, 20))
    for i in range(int((L - 0.6) / 0.6)):
        cm = rounded_box([0.06, 0.08, 2.3], 0.01, (4, 4)); cm.apply_translation([TRAILER_X0 + 0.5 + i * 0.6, TRAILER_Y0 - 0.04, 0]); under.append(cm)
    kp = trimesh.creation.cylinder(radius=0.045, height=0.08, sections=20)
    kp.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0])); kp.apply_translation([KINGPIN_XM, TRAILER_Y0 - 0.05, 0]); under.append(kp)
    B.add("Trailer_underframe", trimesh.util.concatenate(under), "Chassis_Dark")
    lg = []
    LG_X = 8.85
    for s in (-1, 1):
        outer = rounded_box([0.10, 0.62, 0.10], 0.01, (6, 6)); outer.apply_translation([LG_X, TRAILER_Y0 - 0.31, s * 0.55]); lg.append(outer)
        inner_leg = rounded_box([0.08, 0.55, 0.08], 0.01, (6, 6)); inner_leg.apply_translation([LG_X, 0.42, s * 0.55]); lg.append(inner_leg)
        foot = rounded_box([0.30, 0.04, 0.24], 0.01, (6, 6)); foot.apply_translation([LG_X, 0.16, s * 0.55]); lg.append(foot)
        brace_ = tube([[LG_X, 0.75, s * 0.55], [LG_X - 0.9, TRAILER_Y0 - 0.06, s * 0.52]], 0.025, 10); lg.append(brace_)
    lg.append(cylinder_between([LG_X, 0.9, -0.55], [LG_X, 0.9, 0.55], 0.02, 12))
    crank = tube([[LG_X, 0.95, 0.60], [LG_X, 0.95, 0.80], [LG_X, 0.75, 0.84], [LG_X, 0.75, 0.92]], 0.012, 10); lg.append(crank)
    B.add("Trailer_landing_gear", trimesh.util.concatenate(lg), "Steel_Gray")
    flaps_t = []
    for s in (-1, 1):
        fl = rounded_box([0.015, 0.70, 0.62], 0.01, (4, 4)); fl.apply_translation([AXLES_TRAILER["t2"] + 0.68, 0.55, s * 0.95]); flaps_t.append(fl)
    B.add("Trailer_mudflaps", trimesh.util.concatenate(flaps_t), "Rubber")

    # ----- transformar todo a coordenadas finales -----
    T = B.to_final()
    for node in list(B.scene.graph.nodes_geometry):
        M, g = B.scene.graph[node]
        B.scene.graph.update(frame_to=node, matrix=T @ M, geometry=g)
    return B.scene


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "cascadia-provisional.glb"
    sc = build()
    sc.export(out, include_normals=True)
    tris = sum(len(sc.geometry[g].faces) for _, g in [sc.graph[n] for n in sc.graph.nodes_geometry])
    print("Escrito:", out, "triángulos dibujados:", tris)
