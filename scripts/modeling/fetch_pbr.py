import pathlib, tempfile, urllib.request, zipfile, shutil
ROOT = pathlib.Path(__file__).resolve().parents[2] / "web" / "textures" / "pbr"
ASSETS = {"wood":"Wood049","floor":"WoodFloor049","fabric":"Fabric030","tile":"Tiles001","stone":"Marble012","plaster":"Plaster001"}
def download(url, dest):
    req = urllib.request.Request(url, headers={"User-Agent":"TownhouseDesign/1.0"})
    with urllib.request.urlopen(req, timeout=90) as response, open(dest,"wb") as out:
        shutil.copyfileobj(response,out)
def main():
    ROOT.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        tmp=pathlib.Path(td)
        for kind, asset in ASSETS.items():
            archive=tmp/(asset+".zip")
            download("https://ambientcg.com/get?file="+asset+"_1K-JPG.zip",archive)
            with zipfile.ZipFile(archive) as z:
                for suffix,target in [("Color","color"),("NormalGL","normal"),("Roughness","roughness")]:
                    matches=[n for n in z.namelist() if n.endswith("_"+suffix+".jpg")]
                    if len(matches)!=1: raise RuntimeError(f"{asset}: missing {suffix}")
                    path=ROOT/kind/(target+".jpg")
                    path.parent.mkdir(parents=True,exist_ok=True)
                    path.write_bytes(z.read(matches[0]))
        download("https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/poly_haven_studio_1k.hdr", ROOT/"day.hdr")
if __name__=="__main__": main()
