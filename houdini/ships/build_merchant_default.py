"""
Headless rebuild script for ship.merchant.default.
Execute via user-houdini MCP: execute_houdini_code (paste or exec this file).
"""
import hou
import os

REPO = os.environ.get(
    "SPACE_ROCKS_ROOT",
    "/home/angwe/Documents/goodgriefgames/space-rocks",
)
HIP_PATH = os.path.join(REPO, "houdini", "ships", "merchant_default.hip")
GLTF_PATH = os.path.join(REPO, "assets", "ships", "merchant_default.gltf")

SHIP_PY = """
import hou

node = hou.pwd()
geo = node.geometry()

def add_box(cx, cy, cz, sx, sy, sz):
    corners = [
        (-0.5, -0.5, -0.5), (0.5, -0.5, -0.5), (0.5, 0.5, -0.5), (-0.5, 0.5, -0.5),
        (-0.5, -0.5, 0.5), (0.5, -0.5, 0.5), (0.5, 0.5, 0.5), (-0.5, 0.5, 0.5),
    ]
    pts = []
    for x, y, z in corners:
        p = geo.createPoint()
        p.setPosition(hou.Vector3(cx + x * sx, cy + y * sy, cz + z * sz))
        pts.append(p)
    faces = [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (0, 3, 7, 4)]
    for f in faces:
        poly = geo.createPolygon()
        for i in f:
            poly.addVertex(pts[i])

add_box(0, 0, 4, 12, 4, 28)
add_box(-8, -1, -4, 3, 3, 8)
add_box(8, -1, -4, 3, 3, 8)
add_box(0, 2.5, 10, 5, 2, 4)
"""


def build():
    os.makedirs(os.path.dirname(GLTF_PATH), exist_ok=True)
    os.makedirs(os.path.dirname(HIP_PATH), exist_ok=True)

    hou.hipFile.clear(suppress_save_prompt=True)
    obj = hou.node("/obj")
    for child in obj.children():
        child.destroy()

    geo = obj.createNode("geo", "merchant_ship")
    py = geo.createNode("python", "build_ship")
    py.parm("python").set(SHIP_PY)
    null_out = geo.createNode("null", "OUT")
    null_out.setInput(0, py)
    null_out.setDisplayFlag(True)
    null_out.setRenderFlag(True)
    geo.layoutChildren()

    out = hou.node("/out")
    for child in out.children():
        child.destroy()
    rop = out.createNode("gltf", "export_ship")
    rop.parm("file").set(GLTF_PATH)
    rop.parm("usesoppath").set(1)
    rop.parm("soppath").set("/obj/merchant_ship/OUT")
    rop.parm("exportmaterials").set(0)
    rop.parm("exportcameras").set(0)
    rop.parm("exportlights").set(0)
    rop.render()

    hou.hipFile.save(file_name=HIP_PATH)
    return GLTF_PATH


if __name__ == "__main__":
    print("Exported:", build())
