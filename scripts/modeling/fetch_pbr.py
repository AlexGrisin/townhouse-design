import pathlib, tempfile, urllib.request, zipfile, shutil, json, io, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2] / "web" / "textures" / "pbr"
CATALOG = ROOT.parents[1] / "js" / "material-library.js"
ASSETS = json.loads(CATALOG.read_text().split("export const materials = ",1)[1].split(";\n",1)[0])
def download(url, dest):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent":"TownhouseDesign/1.0"})
            with urllib.request.urlopen(req, timeout=90) as response, open(dest,"wb") as out:
                shutil.copyfileobj(response,out)
            return
        except Exception:
            if attempt == 2: raise
            time.sleep(2**attempt)
def fetch(item):
    kind, asset = item["id"], item["asset"]
    folder = ROOT/kind
    folder.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        archive=pathlib.Path(td)/(asset+".zip")
        download("https://ambientcg.com/get?file="+asset+"_1K-JPG.zip",archive)
        with zipfile.ZipFile(archive) as z:
            for suffix,target in [("Color","color"),("NormalGL","normal"),("Roughness","roughness")]:
                matches=[n for n in z.namelist() if n.endswith("_"+suffix+".jpg")]
                if len(matches)!=1: raise RuntimeError(f"{asset}: missing {suffix}")
                path=folder/(target+".jpg")
                # Base packs remain 1K; extra packs use 512px to bound mobile memory and payload.
                with Image.open(io.BytesIO(z.read(matches[0]))) as im:
                    if kind not in {"wood","floor","fabric","tile","stone","plaster"}:
                        im.thumbnail((512,512), Image.Resampling.LANCZOS)
                    im.convert("RGB").save(path,quality=88)
    print("Prepared",kind,asset,flush=True)
def main():
    ROOT.mkdir(parents=True,exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch,ASSETS))
    download("https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/poly_haven_studio_1k.hdr", ROOT/"day.hdr")
    (ROOT/"manifest.json").write_text(json.dumps(ASSETS,indent=2))
if __name__=="__main__": main()
