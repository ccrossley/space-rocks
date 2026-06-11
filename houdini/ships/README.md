# Ships — Merchant Default

Sprint 0 placeholder merchant hull for visible travel.

## Source

| File | Purpose |
|------|---------|
| `merchant_default.hip` | Houdini scene (box hull + nacelles + bridge) |
| `build_merchant_default.py` | Headless rebuild script (invoke via MCP) |

## Export

| Manifest ID | Path |
|-------------|------|
| `ship.merchant.default` | `assets/ships/merchant_default.gltf` |

Minimal procedural mesh (32 vertices). Replace with full OPUS/Houdini ship generation in later sprints.

## Rebuild (headless MCP)

```text
1. user-houdini → execute_houdini_code
2. Run houdini/ships/build_merchant_default.py contents
3. Outputs:
   - assets/ships/merchant_default.gltf
   - assets/ships/merchant_default_data.bin
4. Save hip: houdini/ships/merchant_default.hip
```

Houdini version used: **21.0.671**.
