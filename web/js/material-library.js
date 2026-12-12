export const materials = [
  {
    "id": "wood",
    "asset": "Wood049",
    "label": "Дерево · исходное",
    "family": "wood"
  },
  {
    "id": "floor",
    "asset": "WoodFloor049",
    "label": "Паркет · исходный",
    "family": "wood"
  },
  {
    "id": "fabric",
    "asset": "Fabric030",
    "label": "Ткань · исходная",
    "family": "fabric"
  },
  {
    "id": "tile",
    "asset": "Tiles001",
    "label": "Плитка · исходная",
    "family": "tile"
  },
  {
    "id": "stone",
    "asset": "Marble012",
    "label": "Мрамор · исходный",
    "family": "stone"
  },
  {
    "id": "plaster",
    "asset": "Plaster001",
    "label": "Штукатурка · исходная",
    "family": "plaster"
  },
  {
    "id": "wood-dark",
    "asset": "Wood051",
    "label": "Тёмное дерево · эспрессо",
    "family": "wood"
  },
  {
    "id": "wood-warm",
    "asset": "Wood066",
    "label": "Тёплое дерево",
    "family": "wood"
  },
  {
    "id": "wood-walnut",
    "asset": "Wood067",
    "label": "Тёмное дерево · ореховый тон",
    "family": "wood"
  },
  {
    "id": "floor-light",
    "asset": "WoodFloor067A",
    "label": "Светлый паркет",
    "family": "wood"
  },
  {
    "id": "floor-classic",
    "asset": "WoodFloor010",
    "label": "Паркет · классический",
    "family": "wood"
  },
  {
    "id": "floor-modern",
    "asset": "WoodFloor070",
    "label": "Паркет · современный",
    "family": "wood"
  },
  {
    "id": "fabric-white",
    "asset": "Fabric001",
    "label": "Светлая ткань",
    "family": "fabric"
  },
  {
    "id": "fabric-woven",
    "asset": "Fabric032",
    "label": "Ткань · плетение",
    "family": "fabric"
  },
  {
    "id": "fabric-soft",
    "asset": "Fabric036",
    "label": "Ткань · фактурная",
    "family": "fabric"
  },
  {
    "id": "leather-brown",
    "asset": "Leather010",
    "label": "Кожа · коричневая",
    "family": "fabric"
  },
  {
    "id": "leather-dark",
    "asset": "Leather021",
    "label": "Кожа · тёмная",
    "family": "fabric"
  },
  {
    "id": "travertine-light",
    "asset": "Travertine001",
    "label": "Травертин · светлый",
    "family": "stone"
  },
  {
    "id": "travertine-cream",
    "asset": "Travertine009",
    "label": "Травертин · кремовый",
    "family": "stone"
  },
  {
    "id": "travertine-gray",
    "asset": "Travertine007",
    "label": "Травертин · серый",
    "family": "stone"
  },
  {
    "id": "tile-02",
    "asset": "Tiles002",
    "label": "Плитка · вариант 02",
    "family": "tile"
  },
  {
    "id": "tile-04",
    "asset": "Tiles004",
    "label": "Плитка · вариант 04",
    "family": "tile"
  },
  {
    "id": "tile-74",
    "asset": "Tiles074",
    "label": "Плитка · вариант 74",
    "family": "tile"
  },
  {
    "id": "plaster-fine",
    "asset": "Plaster002",
    "label": "Штукатурка · вариант 02",
    "family": "plaster"
  },
  {
    "id": "plaster-textured",
    "asset": "Plaster004",
    "label": "Штукатурка · вариант 04",
    "family": "plaster"
  }
];
export const materialIds=materials.map(m=>m.id);
export const materialFamily=id=>materials.find(m=>m.id===id)?.family||id;
