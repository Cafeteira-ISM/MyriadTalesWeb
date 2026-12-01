local imgPath = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/warrior_9th_dawn_native.png"
local outBody = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/hero_base_naked_swordless.png"
local outWeapon = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/item_sword_iron.png"
local outAseprite = "C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/assets/9th_dawn/hero_paperdoll_setup.aseprite"

local spr = Sprite{ fromFile = imgPath }
if not spr then
  print("Failed to open native sprite")
  return
end

local img = spr.cels[1].image
local w = img.width
local h = img.height

-- Separar em 2 imagens: Corpo Base (sem arma) e Arma separada (Sword)
local bodyImg = Image(w, h)
local weaponImg = Image(w, h)

-- Na imagem nativa (29x48), a espada fica à direita (x >= 18, y <= 35)
for y = 0, h - 1 do
  for x = 0, w - 1 do
    local c = img:getPixel(x, y)
    local a = app.pixelColor.rgbaA(c)
    local r = app.pixelColor.rgbaR(c)
    local g = app.pixelColor.rgbaG(c)
    local b = app.pixelColor.rgbaB(c)
    
    if a > 0 then
      -- Detectar se o pixel pertence à espada (lâmina metálica, cabo e guarda na lateral direita)
      local isWeapon = (x >= 21 and y <= 34) or (x >= 18 and y <= 16 and (r > 150 or b > 140))
      if isWeapon then
        weaponImg:drawPixel(x, y, c)
      else
        bodyImg:drawPixel(x, y, c)
      end
    end
  end
end

-- Reconstituir a mão direita na imagem do corpo base para ficar perfeito sem buraco
local handCol = bodyImg:getPixel(17, 26)
if app.pixelColor.rgbaA(handCol) > 0 then
  bodyImg:drawPixel(18, 26, handCol)
  bodyImg:drawPixel(19, 26, handCol)
  bodyImg:drawPixel(18, 27, handCol)
end

-- Criar Aseprite em Camadas (Layer 1 = Body, Layer 2 = Weapon)
local masterSpr = Sprite(w, h)
local bodyLayer = masterSpr.layers[1]
bodyLayer.name = "Body"
masterSpr.cels[1].image = bodyImg

local weaponLayer = masterSpr:newLayer()
weaponLayer.name = "Weapon_MainHand"
masterSpr:newCel(weaponLayer, 1, weaponImg, Point(0, 0))

masterSpr:saveAs(outAseprite)
masterSpr:saveCopyAs(outBody)

-- Salvar sprite isolado da espada
local swordSpr = Sprite(w, h)
swordSpr.cels[1].image = weaponImg
swordSpr:saveCopyAs(outWeapon)

print("Paperdoll separated successfully: " .. w .. "x" .. h)
