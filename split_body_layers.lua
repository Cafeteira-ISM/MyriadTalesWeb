local w = 64
local h = 64

local bodySrc = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/characters/hero_clean_body_64.png"
local bodySpr = Sprite{ fromFile = bodySrc }
if not bodySpr then return end
local srcImg = bodySpr.cels[1].image

-- 1. Parte Superior (Top): Tronco, Cabeça, Braços (y < 32)
local topSpr = Sprite(w, h)
local topImg = topSpr.cels[1].image

-- 2. Parte Inferior (Bottom): Cintura, Pernas, Botas (y >= 32)
local btmSpr = Sprite(w, h)
local btmImg = btmSpr.cels[1].image

for y = 0, h - 1 do
  for x = 0, w - 1 do
    local c = srcImg:getPixel(x, y)
    local a = app.pixelColor.rgbaA(c)
    if a > 0 then
      if y < 32 then
        topImg:drawPixel(x, y, c)
      else
        btmImg:drawPixel(x, y, c)
      end
    end
  end
end

topSpr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/characters/hero_body_top_64.png")
btmSpr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/characters/hero_body_bottom_64.png")
print("Saved hero_body_top_64.png and hero_body_bottom_64.png")
