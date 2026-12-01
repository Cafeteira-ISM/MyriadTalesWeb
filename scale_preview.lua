local spr = Sprite{ fromFile = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/warrior_9th_dawn_native.png" }
local img = spr.cels[1].image
local scale = 6
local scaled = Image(img.width * scale, img.height * scale)
for y = 0, img.height - 1 do
  for x = 0, img.width - 1 do
    local c = img:getPixel(x, y)
    for dy = 0, scale - 1 do
      for dx = 0, scale - 1 do
        scaled:drawPixel(x * scale + dx, y * scale + dy, c)
      end
    end
  end
end
local outSpr = Sprite(img.width * scale, img.height * scale)
outSpr.cels[1].image = scaled
outSpr:saveCopyAs("C:/Users/igorm/.gemini/antigravity/brain/3f7ee516-32f9-4d16-9c98-a03748c807f8/warrior_9th_dawn_6x_crisp.png")
print("Crisp 6x preview exported")
