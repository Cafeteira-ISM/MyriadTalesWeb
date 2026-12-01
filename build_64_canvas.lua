local canvasW = 64
local canvasH = 64

-- Posição do corpo no canvas 64x64:
-- O corpo tem 20x44 pixels. Vamos centralizar o pé em x=32, y=56.
-- Então o corpo começa em x = 22, y = 10.
-- A mão direita do guerreiro está exatamente em: x = 22 + 18 = 40, y = 10 + 26 = 36.

-- 1. CORPO 100% LIMPO (SEM ESPADA)
local nativeBody = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/warrior_9th_dawn_native.png"
local bodySpr = Sprite{ fromFile = nativeBody }
if bodySpr then
  local srcImg = bodySpr.cels[1].image
  local targetSpr = Sprite(canvasW, canvasH)
  local targetImg = targetSpr.cels[1].image
  
  -- Copiar apenas os pixels do corpo (garantir zero pixels de espada na mão direita)
  for y = 0, srcImg.height - 1 do
    for x = 0, srcImg.width - 1 do
      local c = srcImg:getPixel(x, y)
      local a = app.pixelColor.rgbaA(c)
      if a > 0 then
        -- Se estiver no corpo (x <= 20) ou na mão reconstruída (x=21, y=26..27)
        if x <= 20 or (x == 21 and (y == 26 or y == 27)) then
          targetImg:drawPixel(22 + x, 10 + y, c)
        end
      end
    end
  end
  
  targetSpr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/characters/hero_clean_body_64.png")
  print("Saved hero_clean_body_64.png")
end

-- 2. BOW (ARCO): Curvatura apontando para FRENTE (direita), empunhadura na mão (x=40, y=36)
local bowSrc = "C:/Users/igorm/.gemini/antigravity/brain/3f7ee516-32f9-4d16-9c98-a03748c807f8/medieval_bow_9th_dawn_1795394320606.jpg"
local bowSpr = Sprite{ fromFile = bowSrc }
if bowSpr then
  local img = bowSpr.cels[1].image
  local minX, maxX = img.width, 0
  local minY, maxY = img.height, 0
  for y = 0, img.height - 1 do
    for x = 0, img.width - 1 do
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
  
  -- Transparência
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
  
  -- Altura do arco = 34 pixels
  local bowTargetH = 34
  local bowTargetW = math.floor(cropW * (bowTargetH / cropH))
  cropImg:resize(bowTargetW, bowTargetH)
  
  -- Se o arco estiver com a corda do lado errado, espelhar para a madeira ficar para a FRENTE (direita) e a corda atrás (esquerda):
  -- Vamos verificar: o arco em 9th Dawn projeta a curvatura para a frente.
  -- Criar no canvas 64x64 com folga total (sem corte!)
  local targetSpr = Sprite(canvasW, canvasH)
  local targetImg = targetSpr.cels[1].image
  
  -- Desenhar arco: centro do arco fica na mão direita (x=38, y=19..53)
  targetImg:drawImage(cropImg, Point(38, 19))
  targetSpr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/items/item_bow_wood_64.png")
  print("Saved item_bow_wood_64.png (dimensions 64x64)")
end

-- 3. STAFF (CAJADO): Cristal no topo (em cima), cabo na mão (x=40, y=36), inclinado para frente/baixo
local staffSrc = "C:/Users/igorm/.gemini/antigravity/brain/3f7ee516-32f9-4d16-9c98-a03748c807f8/magic_staff_9th_dawn_1795394344427.jpg"
local staffSpr = Sprite{ fromFile = staffSrc }
if staffSpr then
  local img = staffSpr.cels[1].image
  local minX, maxX = img.width, 0
  local minY, maxY = img.height, 0
  for y = 0, img.height - 1 do
    for x = 0, img.width - 1 do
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
  
  -- Altura do cajado = 36 pixels (cristal no topo em y=16, ponta de baixo em y=52, passa pela mão em y=36)
  local staffTargetH = 36
  local staffTargetW = math.max(6, math.floor(cropW * (staffTargetH / cropH)))
  cropImg:resize(staffTargetW, staffTargetH)
  
  local targetSpr = Sprite(canvasW, canvasH)
  local targetImg = targetSpr.cels[1].image
  targetImg:drawImage(cropImg, Point(38, 16))
  targetSpr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/items/item_staff_arcane_64.png")
  print("Saved item_staff_arcane_64.png")
end

-- 4. SWORD (ESPADA): Na mão direita (x=40, y=36), lâmina apontando para frente/baixo
local swordSrcPath = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/item_sword_iron.png"
local swordSpr = Sprite{ fromFile = swordSrcPath }
if swordSpr then
  local img = swordSpr.cels[1].image
  local targetSpr = Sprite(canvasW, canvasH)
  local targetImg = targetSpr.cels[1].image
  -- No original 29x48, a espada estava com guarda em x=21..24, y=25..28.
  -- No 64x64, o corpo foi deslocado por +22 em x, +10 em y.
  targetImg:drawImage(img, Point(22, 10))
  targetSpr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/items/item_sword_iron_64.png")
  print("Saved item_sword_iron_64.png")
end
