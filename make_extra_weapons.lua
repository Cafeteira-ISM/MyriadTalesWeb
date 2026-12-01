local w = 29
local h = 48

-- 1. Machado de Batalha (Battle Axe)
local axeSpr = Sprite(w, h)
local axeImg = Image(w, h)
local c_wood = Color{ r = 90, g = 60, b = 35, a = 255 }
local c_wood_dark = Color{ r = 55, g = 35, b = 20, a = 255 }
local c_metal = Color{ r = 180, g = 190, b = 205, a = 255 }
local c_metal_dark = Color{ r = 100, g = 110, b = 125, a = 255 }
local c_edge = Color{ r = 240, g = 245, b = 255, a = 255 }

-- Cabo do machado na mão (x=21..22, y=10..38)
for y = 12, 36 do
  axeImg:drawPixel(21, y, c_wood)
  axeImg:drawPixel(22, y, c_wood_dark)
end
-- Lâmina curvada do machado no topo (x=16..26, y=10..22)
for y = 11, 20 do
  for x = 23, 26 do
    local isEdge = (x == 26) or (y == 11 and x >= 24) or (y == 20 and x >= 24)
    axeImg:drawPixel(x, y, isEdge and c_edge or c_metal)
  end
  axeImg:drawPixel(20, y, c_metal_dark)
end
axeSpr.cels[1].image = axeImg
axeSpr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/items/item_axe_iron.png")

-- 2. Cajado Mágico (Arcane Staff com cristal emissivo)
local staffSpr = Sprite(w, h)
local staffImg = Image(w, h)
local c_crystal = Color{ r = 90, g = 210, b = 255, a = 255 }
local c_crystal_core = Color{ r = 220, g = 250, b = 255, a = 255 }
local c_gold = Color{ r = 210, g = 165, b = 40, a = 255 }

-- Haste longa do cajado
for y = 8, 38 do
  staffImg:drawPixel(21, y, c_wood_dark)
  staffImg:drawPixel(22, y, c_wood)
end
-- Engaste de ouro no topo
for x = 19, 24 do
  staffImg:drawPixel(x, 8, c_gold)
  staffImg:drawPixel(x, 9, c_gold)
end
-- Cristal no topo
for y = 3, 7 do
  for x = 20, 23 do
    staffImg:drawPixel(x, y, (x == 21 or x == 22) and y >= 4 and y <= 6 and c_crystal_core or c_crystal)
  end
end
staffSpr.cels[1].image = staffImg
staffSpr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/items/item_staff_arcane.png")

print("Created axe and staff successfully")
