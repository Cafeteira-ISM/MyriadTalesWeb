local heroDir = "public/textures/hero/"
local outDir = "public/textures/hero/aseprite_projects/"

local classes = {
  {
    name = "mage_master.aseprite",
    anims = {
      { file = "mage_Idle.png", tag = "Idle", dur = 0.12 },
      { file = "mage_Walk.png", tag = "Walk", dur = 0.09 },
      { file = "mage_Attack01.png", tag = "Attack01", dur = 0.08 },
      { file = "mage_Hurt.png", tag = "Hurt", dur = 0.10 },
      { file = "mage_DEATH.png", tag = "Death", dur = 0.12 }
    }
  },
  {
    name = "rogue_master.aseprite",
    anims = {
      { file = "rogue_Idle.png", tag = "Idle", dur = 0.12 },
      { file = "rogue_Walk.png", tag = "Walk", dur = 0.09 },
      { file = "rogue_Attack01.png", tag = "Attack01", dur = 0.08 },
      { file = "rogue_Hurt.png", tag = "Hurt", dur = 0.10 },
      { file = "rogue_Death.png", tag = "Death", dur = 0.12 }
    }
  },
  {
    name = "hunter_master.aseprite",
    anims = {
      { file = "hunter_Idle.png", tag = "Idle", dur = 0.12 },
      { file = "hunter_Walk.png", tag = "Walk", dur = 0.09 },
      { file = "hunter_Attack01.png", tag = "Attack01", dur = 0.08 },
      { file = "hunter_Hurt.png", tag = "Hurt", dur = 0.10 },
      { file = "hunter_Death.png", tag = "Death", dur = 0.12 }
    }
  },
  {
    name = "soldier_master.aseprite",
    anims = {
      { file = "Soldier_Idle.png", tag = "Idle", dur = 0.12 },
      { file = "Soldier_Walk.png", tag = "Walk", dur = 0.09 },
      { file = "Soldier_Attack01.png", tag = "Attack01", dur = 0.08 },
      { file = "Soldier_Hurt.png", tag = "Hurt", dur = 0.10 },
      { file = "Soldier_Death.png", tag = "Death", dur = 0.12 }
    }
  }
}

for _, cls in ipairs(classes) do
  local firstFile = heroDir .. cls.anims[1].file
  local baseSpr = Sprite{ fromFile = firstFile }
  if baseSpr then
    local frameH = baseSpr.height
    local frameW = frameH
    local master = Sprite(frameW, frameH)
    local layer = master.layers[1]
    layer.name = cls.name:gsub("_master.aseprite", "")

    local currentFrame = 1

    for _, anim in ipairs(cls.anims) do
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
        tag.color = Color{ r = 100, g = 150, b = 240 }
      end
    end

    master:saveAs(outDir .. cls.name)
    print("Saved: " .. outDir .. cls.name)
  end
end
