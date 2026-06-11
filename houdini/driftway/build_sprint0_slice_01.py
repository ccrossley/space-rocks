"""
Headless rebuild script for driftway.sprint0_slice_01 assets.
Execute via user-houdini MCP: execute_houdini_code (paste or exec this file).
"""
import hou
import os
import json
import math
import random

REPO = os.environ.get(
    "SPACE_ROCKS_ROOT",
    "/home/angwe/Documents/goodgriefgames/space-rocks",
)
HIP_PATH = os.path.join(REPO, "houdini", "driftway", "sprint0_slice_01.hip")
EXPORT_DIR = os.path.join(REPO, "assets", "driftways", "sprint0_slice_01")
GLTF_PATH = os.path.join(EXPORT_DIR, "combined_path.gltf")

SEED = 42
NUM_NODES = 24


def generate_nodes(seed=SEED, num_nodes=NUM_NODES):
    random.seed(seed)
    nodes = []
    for i in range(num_nodes):
        t = i / float(num_nodes)
        angle = t * math.pi * 4.5 + random.uniform(-0.3, 0.3)
        radius = 80 + 40 * math.sin(t * math.pi * 2)
        x = 200 + radius * math.cos(angle) + random.uniform(-15, 15)
        z = 200 + radius * math.sin(angle) + random.uniform(-15, 15)
        y = 20 + 30 * math.sin(t * math.pi * 3) + random.uniform(-5, 5)
        nodes.append((x, y, z))
    return nodes


def generate_edges(num_nodes=NUM_NODES):
    edges = [[i, i + 1] for i in range(num_nodes - 1)]
    edges.append([num_nodes - 1, 0])
    edges += [[3, 8], [7, 14], [11, 18], [5, 16], [0, 12], [9, 20]]
    return edges


def build():
    os.makedirs(EXPORT_DIR, exist_ok=True)
    nodes = generate_nodes()
    edges = generate_edges()

    build_py = (
        "import hou\n"
        "node = hou.pwd()\n"
        "geo = node.geometry()\n"
        f"nodes = {nodes!r}\n"
        "src_pts = []\n"
        "for p in nodes:\n"
        "    pt = geo.createPoint()\n"
        "    pt.setPosition(hou.Vector3(p[0], p[1], p[2]))\n"
        "    src_pts.append(pt)\n"
        "spine = geo.createPolygon(is_closed=True)\n"
        "for pt in src_pts:\n"
        "    spine.addVertex(pt)"
    )

    guide_mesh_py = (
        "import hou\n"
        "node = hou.pwd()\n"
        "geo = node.geometry()\n"
        f"nodes = {nodes!r}\n"
        "pts = []\n"
        "for p in nodes:\n"
        "    pt = geo.createPoint()\n"
        "    pt.setPosition(hou.Vector3(p[0], p[1], p[2]))\n"
        "    pts.append(pt)\n"
        "for pt in pts:\n"
        "    poly = geo.createPolygon()\n"
        "    poly.addVertex(pt)\n"
        "    poly.addVertex(pt)\n"
        "    poly.addVertex(pt)"
    )

    hou.hipFile.clear(suppress_save_prompt=True)
    obj = hou.node("/obj")
    for child in obj.children():
        child.destroy()

    track_geo = obj.createNode("geo", "track_visual")
    track_py = track_geo.createNode("python", "build")
    track_py.parm("python").set(build_py)
    track_pw = track_geo.createNode("polywire", "track_mesh")
    track_pw.setInput(0, track_py)
    track_pw.parm("radius").set(8.0)
    track_pw.parm("segs").set(8)
    track_out = track_geo.createNode("null", "OUT")
    track_out.setInput(0, track_pw)
    track_out.setRenderFlag(True)

    guide_geo = obj.createNode("geo", "guidepost_path")
    gp = guide_geo.createNode("python", "guideposts")
    gp.parm("python").set(guide_mesh_py)
    guide_out = guide_geo.createNode("null", "OUT")
    guide_out.setInput(0, gp)
    guide_out.setRenderFlag(True)

    track_geo.layoutChildren()
    guide_geo.layoutChildren()

    graph_path = os.path.join(EXPORT_DIR, "level_path_data.json")
    with open(graph_path, "w", encoding="utf-8") as f:
        json.dump({"edges": edges}, f, indent=2)

    out = hou.node("/out")
    for child in out.children():
        child.destroy()
    rop = out.createNode("gltf", "export_path")
    rop.parm("file").set(GLTF_PATH)
    rop.parm("usesoppath").set(0)
    rop.parm("objpath").set("/obj")
    rop.parm("objects").set("track_visual guidepost_path")
    rop.parm("exportmaterials").set(0)
    rop.parm("exportcameras").set(0)
    rop.parm("exportlights").set(0)
    rop.render()

    hou.hipFile.save(file_name=HIP_PATH)
    return GLTF_PATH, graph_path


if __name__ == "__main__":
    path_gltf, path_graph = build()
    print("Exported:", path_gltf, path_graph)
