local bowSrc = "C:/Users/igorm/.gemini/antigravity/brain/3f7ee516-32f9-4d16-9c98-a03748c807f8/medieval_bow_9th_dawn_1795394320606.jpg"
local staffSrc = "C:/Users/igorm/.gemini/antigravity/brain/3f7ee516-32f9-4d16-9c98-a03748c807f8/magic_staff_9th_dawn_1795394344427.jpg"

local outBow = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/items/item_bow_wood.png"
local outStaff = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/items/item_staff_arcane.png"

local canvasW = 29
local canvasH = 48

local function processWeapon(srcPath, outPath, targetHeight, alignX, alignY)
  local spr = Sprite{ fromFile = srcPath }
  if not spr then return end
  local img = spr.cels[1].image
  local w = img.width
  local h = img.height
  
  -- Find bbox
  local minX, maxX = w, 0
  local minY, maxY = h, 0
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      local c = img:getPixel(x, y)
      local r = app.pixelColor.rgbaR(c)
      local g = app.pixelColor.rgbaG(c)
      local b = app.pixelColor.rgbaB(c)
      if r < 240 or g < 240 or b < 240 then
        if x < minX then minX = x end
        if x > maxX then maxX = x end
        if y < minY then minY = y end
        if y > maxY then maxY = y end
      end
    end
  end
  
  local cropW = maxX - minX + 1
  local cropH = maxY - minY + 1
  local cropImg = Image(cropW, cropH)
  cropImg:drawImage(img, Point(-minX, -minY))
  
  -- Make white background transparent
  for y = 0, cropH - 1 do
    for x = 0, cropW - 1 do
      local c = cropImg:getPixel(x, y)
      local r = app.pixelColor.rgbaR(c)
      local g = app.pixelColor.rgbaG(c)
      local b = app.pixelColor.rgbaB(c)
      if r >= 238 and g >= 238 and b >= 238 then
        cropImg:drawPixel(x, y, app.pixelColor.rgba(0, 0, 0, 0))
      end
    end
  end
  
  -- Scale weapon to target height
  local scaledW = math.max(4, math.floor(cropW * (targetHeight / cropH)))
  cropImg:resize(scaledW, targetHeight)
  
  -- Place into standard 29x48 canvas at the right hand position
  local targetSpr = Sprite(canvasW, canvasH)
  local targetImg = targetSpr.cels[1].image
  targetImg:drawImage(cropImg, Point(alignX, alignY))
  
  targetSpr:saveCopyAs(outPath)
  print("Processed: " .. outPath .. " -> size " .. scaledW .. "x" .. targetHeight)
end

-- Process Bow (height ~34px, aligned with right hand x=18..24, y=10..44)
processWeapon(bowSrc, outBow, 34, 16, 10)

-- Process Staff (height ~36px, aligned with right hand x=18..23, y=8..44)
processWeapon(staffSrc, outStaff, 36, 18, 7)
