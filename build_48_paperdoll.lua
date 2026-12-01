local canvasW = 48
local canvasH = 48

-- 1. Base Body (expand from 29x48 to 48x48, placing body at x = 10, y = 0)
local bodySrcPath = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/warrior_9th_dawn_native.png"
local bodySpr = Sprite{ fromFile = bodySrcPath }
if bodySpr then
  local srcImg = bodySpr.cels[1].image
  local targetSpr = Sprite(canvasW, canvasH)
  local targetImg = targetSpr.cels[1].image
  
  -- Colocar corpo centralizado na tela: x=10, y=0
  targetImg:drawImage(srcImg, Point(10, 0))
  
  targetSpr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/characters/hero_base_body_48.png")
  print("Saved hero_base_body_48.png")
end

-- Função genérica para processar armas com rotação/inclinação para frente e baixo
local function processWeapon(srcPath, outPath, targetHeight, alignX, alignY, angleDeg)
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
  
  -- Remover fundo branco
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
  
  -- Redimensionar
  local scaledW = math.max(6, math.floor(cropW * (targetHeight / cropH)))
  cropImg:resize(scaledW, targetHeight)
  
  -- Desenhar no canvas 48x48
  local targetSpr = Sprite(canvasW, canvasH)
  local targetImg = targetSpr.cels[1].image
  targetImg:drawImage(cropImg, Point(alignX, alignY))
  
  targetSpr:saveCopyAs(outPath)
  print("Processed: " .. outPath .. " size: " .. scaledW .. "x" .. targetHeight)
end

-- 2. Bow: Arco completo (sem cortes!) inclinado para frente/baixo
local bowSrc = "C:/Users/igorm/.gemini/antigravity/brain/3f7ee516-32f9-4d16-9c98-a03748c807f8/medieval_bow_9th_dawn_1795394320606.jpg"
local outBow = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/items/item_bow_wood_48.png"
-- Mão direita está em x = 10 + 19 = 29, y = 26. O arco centraliza a empunhadura em x=28, y=14..40
processWeapon(bowSrc, outBow, 28, 26, 14, 0)

-- 3. Staff: Cajado inclinado para a frente/baixo
local staffSrc = "C:/Users/igorm/.gemini/antigravity/brain/3f7ee516-32f9-4d16-9c98-a03748c807f8/magic_staff_9th_dawn_1795394344427.jpg"
local outStaff = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/items/item_staff_arcane_48.png"
processWeapon(staffSrc, outStaff, 32, 28, 12, 0)

-- 4. Sword: Espada curva inclinada para frente/baixo
local swordSrcPath = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/item_sword_iron.png"
local swordSpr = Sprite{ fromFile = swordSrcPath }
if swordSpr then
  local srcImg = swordSpr.cels[1].image
  local targetSpr = Sprite(canvasW, canvasH)
  local targetImg = targetSpr.cels[1].image
  -- offset x=10
  targetImg:drawImage(srcImg, Point(10, 0))
  targetSpr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/items/item_sword_iron_48.png")
  print("Saved item_sword_iron_48.png")
end
