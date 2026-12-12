import bpy, math, sys, argparse, traceback
from pathlib import Path
from mathutils import Vector
P=Path(__file__).resolve().parent
p=argparse.ArgumentParser(); p.add_argument('--floor', choices=['-1','1','2','all'],default='all'); p.add_argument('--quality',choices=['preview','final'],default='preview'); p.add_argument('--prepare-only',action='store_true'); p.add_argument('--metal',action='store_true'); p.add_argument('--all',action='store_true',help='Render all cameras even in preview'); p.add_argument('--model-dir',type=Path,default=P.parent.parent/'web'/'models'/'v25'); p.add_argument('--legacy',action='store_true',help='Use original GLB with old Blender-only geometry upgrades'); a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
def log(*s): print(*s,flush=True)
def bounds(o):
    pts=[o.matrix_world@Vector(c) for c in o.bound_box]; return [Vector([fn(v[i] for v in pts) for i in range(3)]) for fn in (min,max)]
def mat(name,color,rough=.65):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes.get('Principled BSDF'); n.inputs['Base Color'].default_value=(*color,1); n.inputs['Roughness'].default_value=rough; return m

def box(name,x0,x1,y0,y1,z0,z1,m,r=.0):
    # Plan y increases down the source drawing; Blender y is negative.
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,-(y0+y1)/2,(z0+z1)/2)); o=bpy.context.object; o.name=name; o.dimensions=(x1-x0,y1-y0,z1-z0); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
    if r:
        b=o.modifiers.new('Rounded upholstery','BEVEL'); b.width=r; b.segments=5; b.use_clamp_overlap=True
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o

def aim(o,target): o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def area(scene,name,loc,target,power,w,h):
    d=bpy.data.lights.new(name,'AREA'); d.energy=power; d.shape='RECTANGLE'; d.size=w; d.size_y=h; o=bpy.data.objects.new(name,d); scene.collection.objects.link(o); o.location=loc; aim(o,target); return o

def run(f):
    log('IMPORT',f); bpy.ops.wm.read_factory_settings(use_empty=True); model_dir=P.parent.parent/'web'/'models' if a.legacy else a.model_dir; model_path=model_dir/('floor-'+('minus1' if f=='-1' else f)+'.glb'); assert model_path.is_file(), f'Missing {model_path}; generate/download V25 canonical GLBs or use --legacy'; bpy.ops.import_scene.gltf(filepath=str(model_path)); s=bpy.context.scene; s.unit_settings.system='METRIC'; bpy.context.view_layer.update()
    pre={'-1':'B1','1':'F1','2':'F2'}[f]; H={'-1':3.15,'1':2.8,'2':2.78}[f]; out=P/'output'/f; out.mkdir(parents=True,exist_ok=True)
    original=list(s.objects); log('Imported',len(original),'objects')
    # Replace only the verified first-floor sofa group. Exact outer envelope from V12 and plan.
    if a.legacy and f=='1':
        old=[o for o in original if o.name.startswith(('F1_sofa_81_','F1_sofa_83_','F1_back_82_','F1_back_84_'))]; assert len(old)==9, f'Unexpected sofa objects: {len(old)}'
        fabric=old[0].data.materials[0] if len(old[0].data.materials) else mat('Olive upholstery',(.18,.22,.12),.85)
        for o in old: bpy.data.objects.remove(o,do_unlink=True)
        x=.532; y=4.063; W=3; D=1.7; B=y+D; front=B-1.07; chaise=1.077
        def part(n,l,r,t,b,z0,z1,rad=.04): return box('V14 sofa '+n,x+l,x+r,t,b,z0,z1,fabric,rad)
        part('base',0,W,front,B,.055,.29); part('chaise base',0,chaise,y,front,.055,.29)
        part('chaise cushion',.14,chaise-.025,y+.025,B-.22,.29,.48,.055)
        for i in range(2):
            l=chaise+i*(W-chaise-.15)/2; r=chaise+(i+1)*(W-chaise-.15)/2; part('seat '+str(i),l+.015,r-.015,front+.03,B-.22,.29,.48,.05)
        part('left arm',0,.14,front,B,.29,.64); part('right arm',W-.15,W,front,B,.29,.64)
        part('continuous back',0,W,B-.20,B,.27,.86,.045)
        for i in range(3):
            l=.16+i*(W-.32)/3; r=.16+(i+1)*(W-.32)/3; part('back cushion '+str(i),l+.012,r-.012,B-.31,B-.13,.47,.83,.055)
        log('Sofa replaced: 3000 x 1700 mm; left chaise; no transverse back in seat')
    log('MATERIALS',f)
    for o in list(s.objects):
        if not a.legacy or o.type!='MESH' or o.name.startswith('V14'): continue
        if any(k in o.name.lower() for k in ('cabinet','tabletop','sofa','chair','bed_base','frame','casing')) and not o.modifiers:
            b=o.modifiers.new('Small edge bevel','BEVEL'); b.width=.002; b.segments=3; b.use_clamp_overlap=True
    for m in bpy.data.materials:
        if not m.node_tree: continue
        for n in m.node_tree.nodes:
            if n.type!='BSDF_PRINCIPLED': continue
            r=n.inputs.get('Roughness')
            if r and not r.is_linked:
                for k,v in [('oak',.48),('stone',.38),('linen',.85),('olive',.83),('plaster',.85),('greige',.55)]:
                    if k in m.name.lower(): r.default_value=v; break
    # Provisional ceiling panels on floors lacking them, preserve stair void. Floor 2 footprint has left recess.
    ceiling=mat('V14 matte ceiling',(.82,.80,.76),.86); frame=mat('V14 dark frame',(.075,.065,.055),.35)
    if a.legacy and f=='-1':
        for i,(x0,x1,y0,y1) in enumerate([(0,1.65,3.2,6.865),(1.65,7.39,0,6.865)]): box(f'V14 ceiling {i}',x0,x1,y0,y1,H,H+.04,ceiling)
    if a.legacy and f=='2':
        for i,(x0,x1,y0,y1) in enumerate([(-1.196,0,2.2,6.47),(0,4.27,2.3,6.47),(4.27,10.92,0,6.47)]): box(f'V14 ceiling {i}',x0,x1,y0,y1,H,H+.04,ceiling)
    # Window frames on basement and upper floor, using actual imported opening bounds.
    wins=[o for o in s.objects if o.type=='MESH' and o.name.startswith(pre+'_window_') and o.name.split('_')[-1].isdigit()]
    for o in wins:
        lo,hi=bounds(o); x=(lo.x+hi.x)/2; t,b=-hi.y,-lo.y; z0,z1=lo.z,hi.z
        if a.legacy and f!='1':
            for yy in (t,b-.04): box('V14 frame jamb',x-.028,x+.028,yy,yy+.04,z0,z1,frame)
            for zz in (z0,z1-.04): box('V14 frame rail',x-.028,x+.028,t,b,zz,zz+.04,frame)
    log('LIGHTING',f); s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=128 if a.quality=='final' else 24; s.cycles.use_denoising=True; s.cycles.max_bounces=12; s.cycles.transmission_bounces=8
    if a.metal:
        try:
            prefs=bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type='METAL'; prefs.get_devices(); gpu=[d for d in prefs.devices if d.type=='METAL'];
            if gpu:
                for d in prefs.devices: d.use=d.type=='METAL'
                s.cycles.device='GPU'
        except Exception as e: log('Metal fallback',e)
    log('DEVICE',s.cycles.device); s.render.resolution_x=3840 if a.quality=='final' else 1280; s.render.resolution_y=2160 if a.quality=='final' else 720; s.render.resolution_percentage=100; s.render.image_settings.file_format='PNG'
    try: s.view_settings.view_transform='AgX'
    except Exception: pass
    w=bpy.data.worlds.new('V14 sky'); s.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes.get('Background'); sky=nt.nodes.new('ShaderNodeTexSky'); options=sky.bl_rna.properties['sky_type'].enum_items.keys(); sky.sky_type=next(k for k in ('MULTIPLE_SCATTERING','NISHITA','SINGLE_SCATTERING','HOSEK_WILKIE') if k in options); sky.sun_elevation=math.radians(35); sky.sun_rotation=math.radians(125); nt.links.new(sky.outputs['Color'],bg.inputs['Color']); log('SKY',sky.sky_type)
    fixtures=[(o,o.data.energy) for o in s.objects if o.type=='LIGHT']; daylight=[]
    for o in wins:
        lo,hi=bounds(o); c=(lo+hi)/2; span=hi-lo; sign=1 if c.x<4 else -1; loc=c+Vector((sign*.12,0,0)); d=area(s,'V14 window fill '+o.name,loc,loc+Vector((sign*2,0,-.3)),100*span.y*span.z,max(.1,span.y*.85),max(.1,span.z*.85)); daylight.append(d)
    # Interior cameras use existing plan coordinates; first view per floor is the preview.
    views={'1':[('living',(3.8,-3.8,1.6),(1.8,-5.2,1.05)),('kitchen',(7.0,-4.0,1.6),(9.3,-1.5,1.15)),('dining',(6.9,-3.3,1.6),(5.0,-5.0,1.1)),('reverse',(2.4,-4.0,1.6),(8.8,-2.0,1.15))],'-1':[('lounge',(3.4,-3.4,1.6),(5.8,-5.7,1.05)),('island',(5.0,-4.3,1.6),(3.0,-4.5,1.1)),('kitchen',(2.0,-4.0,1.6),(3.0,-6.1,1.15))],'2':[('main-bedroom',(2.5,-3.2,1.6),(1.1,-5.2,1.0)),('study',(7.6,-1.3,1.6),(9.6,-.7,1.1)),('small-bedroom',(9.7,-4.6,1.6),(7.5,-5.7,1.0))]}[f]
    cams=[]
    for name,loc,target in views:
        d=bpy.data.cameras.new(name); d.lens=22; d.clip_start=.04; o=bpy.data.objects.new(name,d); s.collection.objects.link(o); o.location=loc; aim(o,target); cams.append(o)
    for day in (True,False):
        label='day' if day else 'evening'; bg.inputs['Strength'].default_value=.28 if day else .003
        for o in daylight: o.hide_render=not day
        for o,e in fixtures: o.data.energy=e*(.15 if day else 1.0)
        s.view_settings.exposure=0 if day else .5; s.camera=cams[0]; log('SAVE',f,label); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=str(out/f'{label}.blend'))
        if not a.prepare_only:
            for c in (cams if a.all or a.quality=='final' else cams[:1]):
                s.camera=c; path=out/f'{label}-{c.name}-{a.quality}.png'; s.render.filepath=str(path); log('RENDER START',path); bpy.ops.render.render(write_still=True); assert path.is_file(),path; log('RENDER DONE',path)
    log('FLOOR DONE',f)
for f in (['1','-1','2'] if a.floor=='all' else [a.floor]): run(f)
log('ALL DONE')
