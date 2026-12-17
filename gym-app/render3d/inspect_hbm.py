import bpy
for o in bpy.data.objects:
    me = o.data if o.type=='MESH' else None
    print(f"{o.name:40s} {o.type:9s} verts={len(me.vertices) if me else '-':>7} mods={[ (m.type, getattr(m,'levels',None), getattr(m,'total_levels',None)) for m in o.modifiers]} sk={len(me.shape_keys.key_blocks) if me and me.shape_keys else 0} parent={o.parent.name if o.parent else ''} dims={tuple(round(x,2) for x in o.dimensions)}")
print('images', [i.name for i in bpy.data.images])
