local imgPath = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/warrior_9th_dawn_native.png"
local spr = Sprite{ fromFile = imgPath }
if not spr then
  print("Failed to open warrior_9th_dawn_native.png")
  return
end

local img = spr.cels[1].image
local w = img.width
local h = img.height

-- Apagar rigorosamente a espada (x >= 21 e y <= 35) e qualquer pixel remanescente de lâmina/cabo
for y = 0, h - 1 do
  for x = 0, w - 1 do
    local c = img:getPixel(x, y)
    local a = app.pixelColor.rgbaA(c)
    local r = app.pixelColor.rgbaR(c)
    local g = app.pixelColor.rgbaG(c)
    local b = app.pixelColor.rgbaB(c)
    
    if a > 0 then
      -- Área da espada na mão direita
      if x >= 21 and y <= 34 then
        img:drawPixel(x, y, app.pixelColor.rgba(0, 0, 0, 0))
      end
      if x >= 18 and y <= 16 and (r > 150 or b > 140) then
        img:drawPixel(x, y, app.pixelColor.rgba(0, 0, 0, 0))
      end
    end
  end
end

-- Reconstruir a mão direita na ponta do braço para ficar com acabamento natural fechado
local handCol = img:getPixel(17, 26)
if app.pixelColor.rgbaA(handCol) > 0 then
  img:drawPixel(18, 26, handCol)
  img:drawPixel(19, 26, handCol)
  img:drawPixel(18, 27, handCol)
  img:drawPixel(19, 27, handCol)
  -- contorno escuro sutil da mão
  local darkCol = app.pixelColor.rgba(24, 26, 32, 255)
  img:drawPixel(20, 26, darkCol)
  img:drawPixel(20, 27, darkCol)
  img:drawPixel(18, 28, darkCol)
  img:drawPixel(19, 28, darkCol)
end

spr:saveAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/warrior_9th_dawn_native.png")
spr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/characters/hero_base_body.png")
print("Cleaned warrior_9th_dawn_native.png successfully without sword")
