local outDir = "c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/"

local frameW = 24
local frameH = 28
local totalFrames = 4

local spr = Sprite(frameW, frameH)
local layer = spr.layers[1]
layer.name = "Knight_9thDawn"

local c_outline = Color{ r = 15, g = 18, b = 25, a = 255 }
local c_armor_base = Color{ r = 110, g = 120, b = 135, a = 255 }
local c_armor_light = Color{ r = 165, g = 175, b = 195, a = 255 }
local c_armor_shadow = Color{ r = 70, g = 78, b = 92, a = 255 }
local c_gold = Color{ r = 230, g = 180, b = 45, a = 255 }
local c_visor = Color{ r = 20, g = 20, b = 28, a = 255 }
local c_visor_glow = Color{ r = 90, g = 200, b = 255, a = 255 }
local c_leather = Color{ r = 95, g = 60, b = 40, a = 255 }
local c_cape = Color{ r = 170, g = 35, b = 45, a = 255 }
local c_cape_dark = Color{ r = 110, g = 20, b = 30, a = 255 }
local c_steel_blade = Color{ r = 210, g = 220, b = 235, a = 255 }
local c_steel_dark = Color{ r = 130, g = 140, b = 155, a = 255 }
local c_shadow_floor = Color{ r = 10, g = 12, b = 18, a = 90 }

for f = 1, totalFrames do
  if f > 1 then
    spr:newEmptyFrame(f)
  end
  spr.frames[f].duration = 0.12
  local img = Image(frameW, frameH)
  
  local hopY = (f == 2 or f == 4) and -1 or 0
  local footLeftY = (f == 2) and -1 or 0
  local footRightY = (f == 4) and -1 or 0
  local swordTilt = (f == 2) and -1 or ((f == 4) and 1 or 0)
  
  -- Sombra elíptica no chão
  for sx = 7, 17 do
    img:drawPixel(sx, 26, c_shadow_floor)
  end
  for sx = 8, 16 do
    img:drawPixel(sx, 25, c_shadow_floor)
    img:drawPixel(sx, 27, c_shadow_floor)
  end
  
  -- Capa vermelha (atrás)
  for cy = 13 + hopY, 23 + hopY do
    for cx = 7, 17 do
      img:drawPixel(cx, cy, (cx == 7 or cx == 17 or cy == 23 + hopY) and c_cape_dark or c_cape)
    end
  end

  -- Pés / Botas de ferro
  -- Pé esquerdo
  for by = 22 + footLeftY, 24 + footLeftY do
    for bx = 8, 11 do
      img:drawPixel(bx, by, c_armor_base)
    end
  end
  img:drawPixel(8, 25 + footLeftY, c_outline)
  img:drawPixel(9, 25 + footLeftY, c_outline)
  img:drawPixel(10, 25 + footLeftY, c_outline)
  img:drawPixel(11, 25 + footLeftY, c_outline)

  -- Pé direito
  for by = 22 + footRightY, 24 + footRightY do
    for bx = 13, 16 do
      img:drawPixel(bx, by, c_armor_base)
    end
  end
  img:drawPixel(13, 25 + footRightY, c_outline)
  img:drawPixel(14, 25 + footRightY, c_outline)
  img:drawPixel(15, 25 + footRightY, c_outline)
  img:drawPixel(16, 25 + footRightY, c_outline)

  -- Tronco / Peitoral de Aço
  for py = 12 + hopY, 20 + hopY do
    for px = 8, 16 do
      local col = c_armor_base
      if px <= 10 then col = c_armor_light end
      if px >= 15 then col = c_armor_shadow end
      if py == 19 + hopY or py == 20 + hopY then col = c_leather end
      img:drawPixel(px, py, col)
    end
  end
  -- Fivela dourada do cinto
  img:drawPixel(12, 19 + hopY, c_gold)
  img:drawPixel(12, 20 + hopY, c_gold)

  -- Cabeça / Elmo Fechado
  for hy = 3 + hopY, 11 + hopY do
    for hx = 7, 17 do
      local hcol = c_armor_base
      if hx <= 10 then hcol = c_armor_light end
      if hx >= 15 then hcol = c_armor_shadow end
      img:drawPixel(hx, hy, hcol)
    end
  end
  -- Detalhe dourado no topo do elmo
  img:drawPixel(11, 2 + hopY, c_gold)
  img:drawPixel(12, 2 + hopY, c_gold)
  img:drawPixel(13, 2 + hopY, c_gold)

  -- Fenda do visor escuro
  for vx = 9, 15 do
    img:drawPixel(vx, 7 + hopY, c_visor)
  end
  -- Brilho azul nos olhos dentro do elmo
  img:drawPixel(10, 7 + hopY, c_visor_glow)
  img:drawPixel(14, 7 + hopY, c_visor_glow)

  -- Ombreiras metálicas
  for ox = 6, 8 do
    img:drawPixel(ox, 12 + hopY, c_armor_light)
  end
  for ox = 16, 18 do
    img:drawPixel(ox, 12 + hopY, c_armor_shadow)
  end

  -- Escudo de ferro no braço esquerdo (posição 5, 14)
  for sy = 13 + hopY, 21 + hopY do
    for sx = 3, 7 do
      local scol = (sx == 3 or sx == 7 or sy == 13 + hopY or sy == 21 + hopY) and c_outline or c_armor_base
      if sx == 5 and sy >= 15 + hopY and sy <= 19 + hopY then scol = c_gold end
      img:drawPixel(sx, sy, scol)
    end
  end

  -- Espada larga na mão direita (posição 18 a 21)
  local swY = 6 + hopY + swordTilt
  -- Lâmina
  for ly = swY, swY + 9 do
    img:drawPixel(20, ly, c_steel_blade)
    img:drawPixel(21, ly, c_steel_dark)
  end
  -- Ponta da lâmina
  img:drawPixel(20, swY - 1, c_steel_blade)
  -- Guarda dourada
  for gx = 18, 23 do
    img:drawPixel(gx, swY + 10, c_gold)
  end
  -- Empunhadura e pomo
  img:drawPixel(20, swY + 11, c_leather)
  img:drawPixel(20, swY + 12, c_gold)

  -- Contornos externos escuros limpos (1px)
  -- Contorno cabeça
  for cx = 7, 17 do
    img:drawPixel(cx, 3 + hopY - 1, c_outline)
  end
  for cy = 3 + hopY, 11 + hopY do
    img:drawPixel(6, cy, c_outline)
    img:drawPixel(18, cy, c_outline)
  end

  spr:newCel(layer, f, img, Point(0, 0))
end

local tag = spr:newTag(1, totalFrames)
tag.name = "Walk"
tag.color = Color{ r = 100, g = 200, b = 100 }

spr:saveAs(outDir .. "knight_9th_dawn.aseprite")
spr:saveCopyAs(outDir .. "knight_9th_dawn.png")
print("Successfully generated knight_9th_dawn")
