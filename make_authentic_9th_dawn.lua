local outDir = "c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/"

local frameW = 32
local frameH = 48
local totalFrames = 4

local spr = Sprite(frameW, frameH)
local layer = spr.layers[1]
layer.name = "Warrior_9thDawn_Authentic"

-- Paleta exata extraída do Berrshin (9th Dawn)
local c_outline        = Color{ r = 24, g = 26, b = 32, a = 255 }
local c_helmet_light   = Color{ r = 165, g = 172, b = 182, a = 255 }
local c_helmet_mid     = Color{ r = 120, g = 128, b = 140, a = 255 }
local c_helmet_dark    = Color{ r = 70, g = 78, b = 90, a = 255 }
local c_helmet_shadow  = Color{ r = 42, g = 48, b = 58, a = 255 }
local c_visor_black    = Color{ r = 18, g = 20, b = 25, a = 255 }
local c_tunic_rust     = Color{ r = 165, g = 110, b = 105, a = 255 }
local c_tunic_mid      = Color{ r = 130, g = 80, b = 75, a = 255 }
local c_tunic_dark     = Color{ r = 90, g = 50, b = 48, a = 255 }
local c_belt_leather   = Color{ r = 55, g = 38, b = 32, a = 255 }
local c_buckle_gold    = Color{ r = 195, g = 160, b = 60, a = 255 }
local c_pants_gray     = Color{ r = 90, g = 92, b = 98, a = 255 }
local c_pants_dark     = Color{ r = 62, g = 64, b = 70, a = 255 }
local c_boots_dark     = Color{ r = 36, g = 30, b = 26, a = 255 }
local c_boots_sole     = Color{ r = 18, g = 14, b = 12, a = 255 }
local c_blade_steel    = Color{ r = 200, g = 208, b = 220, a = 255 }
local c_blade_dark     = Color{ r = 115, g = 125, b = 138, a = 255 }
local c_guard_bronze   = Color{ r = 140, g = 110, b = 55, a = 255 }
local c_floor_shadow   = Color{ r = 15, g = 18, b = 24, a = 85 }

for f = 1, totalFrames do
  if f > 1 then
    spr:newEmptyFrame(f)
  end
  spr.frames[f].duration = 0.14
  local img = Image(frameW, frameH)
  
  -- Ciclo de passos 9th Dawn: oscilação vertical sutil e alternância das pernas
  local bobY = (f == 2 or f == 4) and -1 or 0
  local legLeftOffset  = (f == 2) and -1 or 0
  local legRightOffset = (f == 4) and -1 or 0
  local weaponBob = (f == 2) and -1 or ((f == 4) and 1 or 0)
  
  -- 1. Sombra elíptica no chão (centro x=16, y=44)
  for sy = 43, 46 do
    for sx = 8, 24 do
      local dx = (sx - 16) / 7.5
      local dy = (sy - 44.5) / 2.0
      if dx*dx + dy*dy <= 1.0 then
        img:drawPixel(sx, sy, c_floor_shadow)
      end
    end
  end

  -- 2. Pernas e Botas
  -- Perna Esquerda
  for py = 31 + legLeftOffset, 39 + legLeftOffset do
    for px = 11, 14 do
      img:drawPixel(px, py, px <= 12 and c_pants_gray or c_pants_dark)
    end
  end
  for by = 40 + legLeftOffset, 43 + legLeftOffset do
    for bx = 11, 14 do
      img:drawPixel(bx, by, c_boots_dark)
    end
  end
  for bx = 10, 14 do
    img:drawPixel(bx, 44 + legLeftOffset, c_boots_sole)
  end

  -- Perna Direita
  for py = 31 + legRightOffset, 39 + legRightOffset do
    for px = 17, 20 do
      img:drawPixel(px, py, px <= 18 and c_pants_gray or c_pants_dark)
    end
  end
  for by = 40 + legRightOffset, 43 + legRightOffset do
    for bx = 17, 20 do
      img:drawPixel(bx, by, c_boots_dark)
    end
  end
  for bx = 17, 21 do
    img:drawPixel(bx, 44 + legRightOffset, c_boots_sole)
  end

  -- 3. Cinto de Couro e Fivela (y=29..31)
  for by = 29 + bobY, 31 + bobY do
    for bx = 11, 20 do
      img:drawPixel(bx, by, c_belt_leather)
    end
  end
  img:drawPixel(15, 30 + bobY, c_buckle_gold)
  img:drawPixel(16, 30 + bobY, c_buckle_gold)

  -- 4. Tronco / Couraça Rústica Avermelhada (y=18..28)
  for ty = 18 + bobY, 28 + bobY do
    for tx = 11, 20 do
      local col = c_tunic_mid
      if tx <= 13 then col = c_tunic_rust end
      if tx >= 18 then col = c_tunic_dark end
      img:drawPixel(tx, ty, col)
    end
  end

  -- 5. Ombreiras e Braços
  -- Braço/Ombro Direito (com a espada)
  for ay = 19 + bobY, 25 + bobY do
    for ax = 21, 24 do
      img:drawPixel(ax, ay, ax <= 22 and c_helmet_light or c_helmet_dark)
    end
  end
  -- Mão direita segurando arma
  for my = 26 + bobY, 28 + bobY do
    for mx = 22, 24 do
      img:drawPixel(mx, my, c_tunic_rust)
    end
  end

  -- Braço/Ombro Esquerdo (livre/guarda)
  for ay = 19 + bobY, 25 + bobY do
    for ax = 7, 10 do
      img:drawPixel(ax, ay, ax <= 8 and c_helmet_light or c_helmet_dark)
    end
  end
  -- Mão esquerda
  for my = 26 + bobY, 28 + bobY do
    for mx = 7, 9 do
      img:drawPixel(mx, my, c_tunic_rust)
    end
  end

  -- 6. Elmo Fechado Estilo 9th Dawn (y=5..17, x=10..21)
  -- Cúpula arredondada com sombreamento de metal
  for hy = 5 + bobY, 17 + bobY do
    for hx = 10, 21 do
      local distCenter = math.abs(hx - 15.5)
      local distTop = hy - (5 + bobY)
      if not (distTop == 0 and (hx <= 11 or hx >= 20)) then
        local col = c_helmet_mid
        if hx <= 13 then col = c_helmet_light end
        if hx >= 18 then col = c_helmet_dark end
        if hx >= 20 then col = c_helmet_shadow end
        img:drawPixel(hx, hy, col)
      end
    end
  end
  -- Fenda frontal em "T" do visor (assinatura 9th Dawn Berrshin)
  for vy = 11 + bobY, 13 + bobY do
    for vx = 12, 19 do
      img:drawPixel(vx, vy, c_visor_black)
    end
  end
  for vy = 13 + bobY, 16 + bobY do
    img:drawPixel(15, vy, c_visor_black)
    img:drawPixel(16, vy, c_visor_black)
  end

  -- 7. Espada Curva / Scimitar de Aço na mão direita (exata da referência do Berrshin)
  -- Empunhadura
  local swY = 25 + bobY + weaponBob
  img:drawPixel(24, swY + 3, c_guard_bronze)
  img:drawPixel(25, swY + 3, c_guard_bronze)
  img:drawPixel(26, swY + 3, c_guard_bronze)
  -- Lâmina curvando para cima e para fora (x=24..28, y=14..27)
  for b = 0, 11 do
    local bx = 25 + math.floor(b / 3)
    local by = swY + 2 - b
    img:drawPixel(bx, by, c_blade_steel)
    img:drawPixel(bx + 1, by, c_blade_dark)
  end
  -- Ponta da lâmina
  img:drawPixel(28, swY - 10, c_blade_steel)

  -- 8. Contorno Externo Preto Fechado (Zero pixels vazando, contorno 100% contínuo)
  -- Passada de contorno nos limites externos
  -- Cabeça contorno
  for hx = 12, 19 do
    img:drawPixel(hx, 4 + bobY, c_outline)
  end
  for hy = 5 + bobY, 17 + bobY do
    img:drawPixel(9, hy, c_outline)
    img:drawPixel(22, hy, c_outline)
  end
  -- Ombros/corpo contorno
  for ay = 18 + bobY, 28 + bobY do
    img:drawPixel(6, ay, c_outline)
    img:drawPixel(25, ay, c_outline)
  end
  -- Pernas contorno
  for ly = 29 + bobY, 44 + bobY do
    img:drawPixel(10, ly, c_outline)
    img:drawPixel(15, ly, c_outline)
    img:drawPixel(16, ly, c_outline)
    img:drawPixel(21, ly, c_outline)
  end

  spr:newCel(layer, f, img, Point(0, 0))
end

local tag = spr:newTag(1, totalFrames)
tag.name = "Walk"
tag.color = Color{ r = 180, g = 80, b = 60 }

spr:saveAs(outDir .. "warrior_9th_dawn_authentic.aseprite")
print("Saved warrior_9th_dawn_authentic.aseprite successfully")
