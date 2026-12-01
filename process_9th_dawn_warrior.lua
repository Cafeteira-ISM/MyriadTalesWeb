local imgPath = "C:/Users/igorm/.gemini/antigravity/brain/3f7ee516-32f9-4d16-9c98-a03748c807f8/medieval_warrior_9th_dawn_single_sword_1795392787196.jpg"
local outNative = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/warrior_9th_dawn_native.png"
local outAseprite = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/warrior_9th_dawn_model.aseprite"
local outPreview = "C:/Users/igorm/.gemini/antigravity/brain/3f7ee516-32f9-4d16-9c98-a03748c807f8/warrior_9th_dawn_preview_6x.png"

local spr = Sprite{ fromFile = imgPath }
if not spr then
  print("Failed to open source image")
  return
end

local img = spr.cels[1].image
local w = img.width
local h = img.height

-- Find bounding box (non-white)
local minX, maxX = w, 0
local minY, maxY = h, 0

for y = 0, h - 1 do
  for x = 0, w - 1 do
    local c = img:getPixel(x, y)
    local r = app.pixelColor.rgbaR(c)
    local g = app.pixelColor.rgbaG(c)
    local b = app.pixelColor.rgbaB(c)
    if r < 242 or g < 242 or b < 242 then
      if x < minX then minX = x end
      if x > maxX then maxX = x end
      if y < minY then minY = y end
      if y > maxY then maxY = y end
    end
  end
end

local cropW = maxX - minX + 1
local cropH = maxY - minY + 1
print("Cropped: " .. cropW .. "x" .. cropH)

local targetH = 48
local targetW = math.floor(cropW * (targetH / cropH))

local croppedImg = Image(cropW, cropH)
croppedImg:drawImage(img, Point(-minX, -minY))

-- Make white background transparent
for y = 0, cropH - 1 do
  for x = 0, cropW - 1 do
    local c = croppedImg:getPixel(x, y)
    local r = app.pixelColor.rgbaR(c)
    local g = app.pixelColor.rgbaG(c)
    local b = app.pixelColor.rgbaB(c)
    if r >= 238 and g >= 238 and b >= 238 then
      croppedImg:drawPixel(x, y, app.pixelColor.rgba(0, 0, 0, 0))
    end
  end
end

-- Resize to 9th Dawn scale
croppedImg:resize(targetW, targetH)

-- Save as new native sprite
local nativeSpr = Sprite(targetW, targetH)
nativeSpr.cels[1].image = croppedImg
nativeSpr:saveAs(outAseprite)
nativeSpr:saveCopyAs(outNative)

-- Create 6x pixel preview for inspect
local previewImg = Image(targetW * 6, targetH * 6)
previewImg:drawImage(croppedImg, Point(0, 0))
previewImg:resize(targetW * 6, targetH * 6) -- nearest neighbor
local previewSpr = Sprite(targetW * 6, targetH * 6)
previewSpr.cels[1].image = previewImg
previewSpr:saveCopyAs(outPreview)

print("Generated 9th Dawn native warrior: " .. targetW .. "x" .. targetH)
