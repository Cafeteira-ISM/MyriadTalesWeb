local heroDir = "public/textures/hero/"
local outDir = "public/textures/hero/aseprite_projects/"

local anims = {
  { file = "warrior_Idle.png", tag = "Idle", dur = 0.12 },
  { file = "warrior_Walk.png", tag = "Walk", dur = 0.09 },
  { file = "warrior_Attack01.png", tag = "Attack01", dur = 0.08 },
  { file = "warrior_Block.png", tag = "Block", dur = 0.10 },
  { file = "warrior_Hurt.png", tag = "Hurt", dur = 0.10 },
  { file = "warrior_Death.png", tag = "Death", dur = 0.12 }
}

local baseSpr = Sprite{ fromFile = heroDir .. "warrior_Idle.png" }
if not baseSpr then
  print("Failed to open warrior_Idle.png")
  return
end

local frameH = baseSpr.height
local frameW = frameH
print("Detected frame dimensions: " .. tostring(frameW) .. "x" .. tostring(frameH))

local master = Sprite(frameW, frameH)
local layer = master.layers[1]
layer.name = "Warrior"

local currentFrame = 1

for _, anim in ipairs(anims) do
  local spr = Sprite{ fromFile = heroDir .. anim.file }
  if spr then
    local fSize = spr.height
    local count = math.max(1, math.floor(spr.width / fSize))
    local startFrame = currentFrame

    for i = 0, count - 1 do
      if currentFrame > #master.frames then
        master:newEmptyFrame(currentFrame)
      end
      
      local subImg = Image(fSize, fSize)
      subImg:drawSprite(spr, 1, Point(-i * fSize, 0))
      
      if fSize ~= frameW then
        subImg:resize(frameW, frameH)
      end
      
      master:newCel(layer, currentFrame, subImg, Point(0, 0))
      master.frames[currentFrame].duration = anim.dur
      currentFrame = currentFrame + 1
    end
    
    local endFrame = currentFrame - 1
    local tag = master:newTag(startFrame, endFrame)
    tag.name = anim.tag
    tag.color = Color{ r = 220, g = 60, b = 60 }
    print("Added tag: " .. anim.tag .. " frames " .. tostring(startFrame) .. " to " .. tostring(endFrame))
  end
end

master:saveAs(outDir .. "warrior_master.aseprite")
print("Saved master file: " .. outDir .. "warrior_master.aseprite")
