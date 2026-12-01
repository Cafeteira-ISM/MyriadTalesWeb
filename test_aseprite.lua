local spr = Sprite(32, 32)
local img = spr.cels[1].image
for x = 0, 31 do
    for y = 0, 31 do
        if x == 0 or x == 31 or y == 0 or y == 31 then
            img:drawPixel(x, y, Color{ r = 255, g = 200, b = 50, a = 255 })
        end
    end
end
spr:saveAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/test_box.aseprite")
spr:saveCopyAs("C:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/test_box.png")
