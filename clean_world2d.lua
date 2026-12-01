local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local mouse = player:GetMouse()
local playerGui = player:WaitForChild("PlayerGui")
local mainGui = playerGui:WaitForChild("MainGui")

local Assets = require(ReplicatedStorage.Source.Modules.AssetCatalog)

-- SISTEMAS MODULARES DA FASE 7
local Systems = script.Parent:WaitForChild("Systems")
local IsometricGrid = require(Systems:WaitForChild("IsometricGrid"))
local EnvironmentLighting = require(Systems:WaitForChild("EnvironmentLighting"))
local CombatFeedback = require(Systems:WaitForChild("CombatFeedback"))
local ProjectilePhysics = require(Systems:WaitForChild("ProjectilePhysics"))
local PaperdollSystem = require(Systems:WaitForChild("PaperdollSystem"))

local worldCanvas = mainGui:WaitForChild("WorldCanvas2D")
local worldContainer = worldCanvas:WaitForChild("WorldContainer")
local floorsLayer = worldContainer:WaitForChild("FloorsLayer")
local entitiesLayer = worldContainer:WaitForChild("EntitiesLayer")

local GRID_MIN = -12
local GRID_MAX = 12

-- 1. MATRIZ DE COLISÃO EM GRADE
local blockedCells = {}
local function setBlocked(gx, gy, blocked)
    blockedCells[gx .. "_" .. gy] = blocked
end
local function isBlocked(gx, gy)
    if gx < GRID_MIN or gx > GRID_MAX or gy < GRID_MIN or gy > GRID_MAX then
        return true
    end
    return blockedCells[gx .. "_" .. gy] == true
end

-- Gera malha de chão
floorsLayer:ClearAllChildren()
for gy = GRID_MIN, GRID_MAX do
    for gx = GRID_MIN, GRID_MAX do
        local sx, sy = IsometricGrid.gridToScreen(gx, gy)
        local tile = Instance.new("ImageLabel")
        tile.Name = "Tile_" .. gx .. "_" .. gy
        tile.Size = UDim2.new(0, IsometricGrid.TILE_WIDTH, 0, IsometricGrid.TILE_HEIGHT)
        tile.Position = UDim2.new(0, sx - IsometricGrid.HALF_WIDTH, 0, sy - IsometricGrid.HALF_HEIGHT)
        tile.BackgroundTransparency = 1
        tile.Image = Assets.Floors.iso_wire_128x64
        tile.ResampleMode = Enum.ResamplerMode.Pixelated
        tile.ZIndex = 1
        tile.Parent = floorsLayer
    end
end

-- Limpa entidades anteriores
entitiesLayer:ClearAllChildren()

-- Pilares de Pedra
local obstacles = {
    { gx = -3, gy = -2 },
    { gx = 3, gy = -2 },
    { gx = -3, gy = 3 },
    { gx = 3, gy = 3 },
    { gx = 0, gy = -4 },
}

for i, obs in ipairs(obstacles) do
    setBlocked(obs.gx, obs.gy, true)
    local sx, sy = IsometricGrid.gridToScreen(obs.gx, obs.gy)
    
    local pillar = Instance.new("ImageLabel")
    pillar.Name = "Pillar_" .. i
    pillar.Size = UDim2.new(0, 128, 0, 128)
    pillar.Position = UDim2.new(0, sx, 0, sy)
    pillar.AnchorPoint = Vector2.new(0.5, 0.75)
    pillar.BackgroundTransparency = 1
    pillar.Image = Assets.Props.prop_pillar_stone
    pillar.ResampleMode = Enum.ResamplerMode.Pixelated
    pillar.ZIndex = math.floor(sy + 1000)
    pillar.Parent = entitiesLayer
end

-- 2. DADOS DO MONSTRO
local skeletonData = {
    gx = 2,
    gy = -1,
    maxHp = 100,
    hp = 100,
    isAlive = true,
    name = "Skeleton Warrior",
}

local skelContainer = Instance.new("Frame")
skelContainer.Name = "Mob_Skeleton"
skelContainer.Size = UDim2.new(0, 128, 0, 128)
skelContainer.BackgroundTransparency = 1
skelContainer.AnchorPoint = Vector2.new(0.5, 0.88)
skelContainer.Parent = entitiesLayer

-- Sombra do Esqueleto
local skelShadowGroup = Instance.new("Frame")
skelShadowGroup.Name = "ShadowGroup"
skelShadowGroup.Size = UDim2.new(1, 0, 1, 0)
skelShadowGroup.Position = UDim2.new(0.5, 0, 0.5, 0)
skelShadowGroup.AnchorPoint = Vector2.new(0.5, 0.5)
skelShadowGroup.BackgroundTransparency = 1
skelShadowGroup.ZIndex = 0
skelShadowGroup.Parent = skelContainer

local skelContactShadow = Instance.new("ImageLabel")
skelContactShadow.Name = "ContactShadow"
skelContactShadow.Size = UDim2.new(0, 56, 0, 26)
skelContactShadow.Position = UDim2.new(0.5, 0, 0.88, 0)
skelContactShadow.AnchorPoint = Vector2.new(0.5, 0.5)
skelContactShadow.BackgroundTransparency = 1
skelContactShadow.Image = Assets.Shadows.iso_contact_shadow
skelContactShadow.ImageColor3 = Color3.fromRGB(0, 0, 0)
skelContactShadow.ImageTransparency = 0.35
skelContactShadow.ZIndex = 0
skelContactShadow.Parent = skelShadowGroup

local skelShadowPivot = Instance.new("Frame")
skelShadowPivot.Name = "ShadowPivot"
skelShadowPivot.Size = UDim2.new(0, 0, 0, 0)
skelShadowPivot.Position = UDim2.new(0.5, 0, 0.88, 0)
skelShadowPivot.AnchorPoint = Vector2.new(0.5, 0.5)
skelShadowPivot.BackgroundTransparency = 1
skelShadowPivot.ZIndex = 0
skelShadowPivot.Parent = skelShadowGroup

local skelSunShadow = Instance.new("ImageLabel")
skelSunShadow.Name = "SunShadow"
skelSunShadow.Size = UDim2.new(0, 128, 0, 128 * EnvironmentLighting.Settings.Length)
skelSunShadow.Position = UDim2.new(0, 0, 0, 0)
skelSunShadow.AnchorPoint = Vector2.new(0.5, 0.88)
skelSunShadow.BackgroundTransparency = 1
skelSunShadow.Image = Assets.Monsters.skeleton_warrior
skelSunShadow.ResampleMode = Enum.ResamplerMode.Pixelated
skelSunShadow.ImageRectOffset = Vector2.new(64, 0)
skelSunShadow.ImageRectSize = Vector2.new(-64, 64)
skelSunShadow.ImageColor3 = Color3.fromRGB(2, 4, 8)
skelSunShadow.ImageTransparency = 0.58
skelSunShadow.ZIndex = 0
skelSunShadow.Parent = skelShadowPivot

local skelSprite = Instance.new("ImageLabel")
skelSprite.Name = "Sprite"
skelSprite.Size = UDim2.new(1, 0, 1, 0)
skelSprite.Position = UDim2.new(0.5, 0, 0.5, 0)
skelSprite.AnchorPoint = Vector2.new(0.5, 0.5)
skelSprite.BackgroundTransparency = 1
skelSprite.Image = Assets.Monsters.skeleton_warrior
skelSprite.ResampleMode = Enum.ResamplerMode.Pixelated
skelSprite.ImageRectOffset = Vector2.new(64, 0)
skelSprite.ImageRectSize = Vector2.new(-64, 64)
skelSprite.ZIndex = 2
skelSprite.Parent = skelContainer

-- Barra de Vida Flutuante
local hpBarBg = Instance.new("Frame")
hpBarBg.Name = "HpBarBg"
hpBarBg.Size = UDim2.new(0, 50, 0, 6)
hpBarBg.Position = UDim2.new(0.5, -25, 0, 10)
hpBarBg.BackgroundColor3 = Color3.fromRGB(20, 20, 24)
hpBarBg.BorderSizePixel = 0
hpBarBg.ZIndex = 5
local hpCorner = Instance.new("UICorner")
hpCorner.CornerRadius = UDim.new(0, 2)
hpCorner.Parent = hpBarBg
hpBarBg.Parent = skelContainer

local hpBarFill = Instance.new("Frame")
hpBarFill.Name = "Fill"
hpBarFill.Size = UDim2.new(1, 0, 1, 0)
hpBarFill.BackgroundColor3 = Color3.fromRGB(220, 40, 40)
hpBarFill.BorderSizePixel = 0
hpBarFill.ZIndex = 6
local fillCorner = Instance.new("UICorner")
fillCorner.CornerRadius = UDim.new(0, 2)
fillCorner.Parent = hpBarFill
hpBarFill.Parent = hpBarBg

local nameTag = Instance.new("TextLabel")
nameTag.Name = "NameTag"
nameTag.Size = UDim2.new(1, 0, 0, 12)
nameTag.Position = UDim2.new(0, 0, 0, -14)
nameTag.BackgroundTransparency = 1
nameTag.Text = skeletonData.name
nameTag.TextColor3 = Color3.fromRGB(255, 205, 55)
nameTag.Font = Enum.Font.GothamBold
nameTag.TextSize = 9
nameTag.ZIndex = 6
nameTag.Parent = hpBarBg

-- Cursor Highlight
local cursorTile = floorsLayer:FindFirstChild("CursorHighlight")
if not cursorTile then
    cursorTile = Instance.new("ImageLabel")
    cursorTile.Name = "CursorHighlight"
    cursorTile.Size = UDim2.new(0, IsometricGrid.TILE_WIDTH, 0, IsometricGrid.TILE_HEIGHT)
    cursorTile.BackgroundTransparency = 1
    cursorTile.Image = Assets.Floors.iso_cursor_128x64
    cursorTile.ResampleMode = Enum.ResamplerMode.Pixelated
    cursorTile.ZIndex = 3000
    cursorTile.Visible = false
    cursorTile.Parent = floorsLayer
end

-- Jogador & Paperdoll
local playerState = {
    gx = 0,
    gy = 0,
    targetGx = 0,
    targetGy = 0,
    speed = 4.5,
    isMoving = false,
    facingLeft = false,
    animTimer = 0,
    attackCooldown = 0,
}

local playerContainer = Instance.new("Frame")
playerContainer.Name = "PlayerContainer"
playerContainer.Size = UDim2.new(0, 128, 0, 128)
playerContainer.BackgroundTransparency = 1
playerContainer.AnchorPoint = Vector2.new(0.5, 0.88)
playerContainer.Parent = entitiesLayer

local playerShadowGroup = Instance.new("Frame")
playerShadowGroup.Name = "ShadowGroup"
playerShadowGroup.Size = UDim2.new(1, 0, 1, 0)
playerShadowGroup.Position = UDim2.new(0.5, 0, 0.5, 0)
playerShadowGroup.AnchorPoint = Vector2.new(0.5, 0.5)
playerShadowGroup.BackgroundTransparency = 1
playerShadowGroup.ZIndex = 0
playerShadowGroup.Parent = playerContainer

local playerContactShadow = Instance.new("ImageLabel")
playerContactShadow.Name = "ContactShadow"
playerContactShadow.Size = UDim2.new(0, 56, 0, 26)
playerContactShadow.Position = UDim2.new(0.5, 0, 0.88, 0)
playerContactShadow.AnchorPoint = Vector2.new(0.5, 0.5)
playerContactShadow.BackgroundTransparency = 1
playerContactShadow.Image = Assets.Shadows.iso_contact_shadow
playerContactShadow.ImageColor3 = Color3.fromRGB(0, 0, 0)
playerContactShadow.ImageTransparency = 0.35
playerContactShadow.ZIndex = 0
playerContactShadow.Parent = playerShadowGroup

local shadowPivot = Instance.new("Frame")
shadowPivot.Name = "ShadowPivot"
shadowPivot.Size = UDim2.new(0, 0, 0, 0)
shadowPivot.Position = UDim2.new(0.5, 0, 0.88, 0)
shadowPivot.AnchorPoint = Vector2.new(0.5, 0.5)
shadowPivot.BackgroundTransparency = 1
shadowPivot.ZIndex = 0
shadowPivot.Parent = playerShadowGroup

local shadowFlip = Instance.new("Frame")
shadowFlip.Name = "ShadowFlip"
shadowFlip.Size = UDim2.new(0, 128, 0, 128 * EnvironmentLighting.Settings.Length)
shadowFlip.Position = UDim2.new(0, 0, 0, 0)
shadowFlip.AnchorPoint = Vector2.new(0.5, 0.88)
shadowFlip.BackgroundTransparency = 1
shadowFlip.ZIndex = 0
shadowFlip.Parent = shadowPivot

local shadowWeapon = PaperdollSystem.setupLayer(shadowFlip, "ShadowWeapon", 0, Assets.Hero9thDawn.sword)
shadowWeapon.ImageColor3 = Color3.fromRGB(2, 4, 8)
shadowWeapon.ImageTransparency = 0.58

local shadowBottom = PaperdollSystem.setupLayer(shadowFlip, "ShadowBottom", 0, Assets.Hero9thDawn.body_bottom)
shadowBottom.ImageColor3 = Color3.fromRGB(2, 4, 8)
shadowBottom.ImageTransparency = 0.58

local shadowTop = PaperdollSystem.setupLayer(shadowFlip, "ShadowTop", 0, Assets.Hero9thDawn.body_top)
shadowTop.ImageColor3 = Color3.fromRGB(2, 4, 8)
shadowTop.ImageTransparency = 0.58

local flipContainer = Instance.new("Frame")
flipContainer.Name = "FlipContainer"
flipContainer.Size = UDim2.new(1, 0, 1, 0)
flipContainer.Position = UDim2.new(0.5, 0, 0.5, 0)
flipContainer.AnchorPoint = Vector2.new(0.5, 0.5)
flipContainer.BackgroundTransparency = 1
flipContainer.ZIndex = 2
flipContainer.Parent = playerContainer

local playerWeapon = PaperdollSystem.setupLayer(flipContainer, "PlayerWeapon", 2, Assets.Hero9thDawn.sword)
local playerBottom = PaperdollSystem.setupLayer(flipContainer, "PlayerBottom", 3, Assets.Hero9thDawn.body_bottom)
local playerTop = PaperdollSystem.setupLayer(flipContainer, "PlayerTop", 4, Assets.Hero9thDawn.body_top)

local paperdollLayers = { playerWeapon, playerBottom, playerTop, shadowWeapon, shadowBottom, shadowTop }

local function updateSpriteOrientation(facingLeft)
    PaperdollSystem.updateOrientation(facingLeft, paperdollLayers)
end

_G.updateSpriteOrientation = updateSpriteOrientation
_G.playerFacingLeft = function() return playerState.facingLeft end
updateSpriteOrientation(false)

-- SISTEMA DE COMBATE
local function performBasicAttack(targetWorldX, targetWorldY)
    if playerState.attackCooldown > 0 then return end
    local eqKey = _G.equippedWeaponKey or "iron_sword"
    if eqKey == "none" then return end

    playerState.attackCooldown = 0.45

    local pScreenX, pScreenY = IsometricGrid.gridToScreen(playerState.gx, playerState.gy)
    if targetWorldX < pScreenX and not playerState.facingLeft then
        playerState.facingLeft = true
        updateSpriteOrientation(true)
    elseif targetWorldX > pScreenX and playerState.facingLeft then
        playerState.facingLeft = false
        updateSpriteOrientation(false)
    end

    local swingTween = TweenService:Create(playerWeapon, TweenInfo.new(0.12, Enum.EasingStyle.Back, Enum.EasingDirection.Out), {
        Position = UDim2.new(0.5, playerState.facingLeft and -8 or 8, 0.5, -4)
    })
    local returnTween = TweenService:Create(playerWeapon, TweenInfo.new(0.18), {
        Position = UDim2.new(0.5, 0, 0.5, 0)
    })
    swingTween:Play()
    swingTween.Completed:Connect(function() returnTween:Play() end)

    local function applyDamageToSkeleton()
        if not skeletonData.isAlive then return end
        local isCrit = math.random(1, 100) <= 25
        local dmg = math.random(18, 34) * (isCrit and 2 or 1)
        skeletonData.hp = math.max(0, skeletonData.hp - dmg)

        local skelScreenX, skelScreenY = IsometricGrid.gridToScreen(skeletonData.gx, skeletonData.gy)
        CombatFeedback.spawnDamageNumber(worldContainer, skelScreenX, skelScreenY, dmg, isCrit)

        local hpPct = skeletonData.hp / skeletonData.maxHp
        TweenService:Create(hpBarFill, TweenInfo.new(0.2), { Size = UDim2.new(hpPct, 0, 1, 0) }):Play()

        skelSprite.ImageColor3 = Color3.fromRGB(255, 60, 60)
        task.delay(0.12, function()
            if skeletonData.isAlive then
                skelSprite.ImageColor3 = Color3.fromRGB(255, 255, 255)
            end
        end)

        if skeletonData.hp <= 0 then
            skeletonData.isAlive = false
            hpBarBg.Visible = false
            TweenService:Create(skelSprite, TweenInfo.new(0.4), { ImageTransparency = 1, Position = UDim2.new(0.5, 0, 0.5, 16) }):Play()
            TweenService:Create(skelContactShadow, TweenInfo.new(0.4), { ImageTransparency = 1 }):Play()
            TweenService:Create(skelSunShadow, TweenInfo.new(0.4), { ImageTransparency = 1 }):Play()
            task.delay(0.5, function()
                skelContainer.Visible = false
                task.delay(4, function()
                    skeletonData.hp = skeletonData.maxHp
                    skeletonData.isAlive = true
                    hpBarFill.Size = UDim2.new(1, 0, 1, 0)
                    hpBarBg.Visible = true
                    skelSprite.ImageTransparency = 0
                    skelSprite.Position = UDim2.new(0.5, 0, 0.5, 0)
                    skelSprite.ImageColor3 = Color3.fromRGB(255, 255, 255)
                    skelContactShadow.ImageTransparency = 0.35
                    skelSunShadow.ImageTransparency = 0.58
                    skelContainer.Visible = true
                end)
            end)
        end
    end

    local distToSkel = math.sqrt((playerState.gx - skeletonData.gx)^2 + (playerState.gy - skeletonData.gy)^2)

    if eqKey == "wooden_bow" or eqKey == "arcane_staff" then
        local targetEntity = {
            isAlive = skeletonData.isAlive,
            hitRadius = 34,
            getScreenPos = function()
                return IsometricGrid.gridToScreen(skeletonData.gx, skeletonData.gy)
            end
        }

        ProjectilePhysics.launch({
            container = worldContainer,
            startX = pScreenX,
            startY = pScreenY - 40,
            targetX = targetWorldX,
            targetY = targetWorldY,
            weaponType = eqKey,
            projectileAsset = (eqKey == "wooden_bow") and Assets.Projectiles.arrow_wood or Assets.Projectiles.magic_orb,
            impactAsset = (eqKey == "arcane_staff") and Assets.Projectiles.magic_impact or nil,
            targetEntity = targetEntity,
            onHit = applyDamageToSkeleton
        })
    else
        if skeletonData.isAlive and distToSkel <= 1.8 then
            applyDamageToSkeleton()
        end
    end
end

-- CONTROLES DE MOUSE (ESQUERDO = ANDAR / DIREITO = ATACAR)
local isMouseDown = false
local function getMouseWorldPosition()
    local mouseScreenPos = Vector2.new(mouse.X, mouse.Y)
    local containerAbsPos = worldContainer.AbsolutePosition
    local worldX = mouseScreenPos.X - containerAbsPos.X
    local worldY = mouseScreenPos.Y - containerAbsPos.Y
    return worldX, worldY
end

UserInputService.InputBegan:Connect(function(input, gameProcessed)
    if gameProcessed then return end
    if input.UserInputType == Enum.UserInputType.MouseButton1 then
        isMouseDown = true
        local wx, wy = getMouseWorldPosition()
        local nearestGx, nearestGy = IsometricGrid.screenToNearestTile(wx, wy)
        if not isBlocked(nearestGx, nearestGy) then
            playerState.targetGx = nearestGx
            playerState.targetGy = nearestGy
        end
    elseif input.UserInputType == Enum.UserInputType.MouseButton2 then
        local wx, wy = getMouseWorldPosition()
        performBasicAttack(wx, wy)
    end
end)

UserInputService.InputEnded:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 then
        isMouseDown = false
    end
end)

local function canMoveTo(gx, gy)
    local sampleRadius = 0.28
    local checkOffsets = {
        Vector2.new(0, 0),
        Vector2.new(sampleRadius, 0),
        Vector2.new(-sampleRadius, 0),
        Vector2.new(0, sampleRadius),
        Vector2.new(0, -sampleRadius),
    }
    for _, off in ipairs(checkOffsets) do
        local cellX = math.round(gx + off.X)
        local cellY = math.round(gy + off.Y)
        if isBlocked(cellX, cellY) then
            return false
        end
    end
    return true
end

-- LOOP PRINCIPAL DE RENDERIZAÇÃO E ATUALIZAÇÃO
RunService.RenderStepped:Connect(function(dt)
    if playerState.attackCooldown > 0 then
        playerState.attackCooldown = math.max(0, playerState.attackCooldown - dt)
    end

    local wx, wy = getMouseWorldPosition()
    local hoverGx, hoverGy = IsometricGrid.screenToNearestTile(wx, wy)
    local cursorSx, cursorSy = IsometricGrid.gridToScreen(hoverGx, hoverGy)
    cursorTile.Position = UDim2.new(0, cursorSx - IsometricGrid.HALF_WIDTH, 0, cursorSy - IsometricGrid.HALF_HEIGHT)

    if isBlocked(hoverGx, hoverGy) then
        cursorTile.ImageColor3 = Color3.fromRGB(255, 60, 60)
    else
        cursorTile.ImageColor3 = Color3.fromRGB(255, 205, 55)
    end
    cursorTile.Visible = true

    if isMouseDown and not isBlocked(hoverGx, hoverGy) then
        playerState.targetGx = hoverGx
        playerState.targetGy = hoverGy
    end

    local dX = 0
    local dY = 0
    local isKeyboardMoving = false

    if UserInputService:IsKeyDown(Enum.KeyCode.W) or UserInputService:IsKeyDown(Enum.KeyCode.Up) then
        dX = dX - 1; dY = dY - 1; isKeyboardMoving = true
    end
    if UserInputService:IsKeyDown(Enum.KeyCode.S) or UserInputService:IsKeyDown(Enum.KeyCode.Down) then
        dX = dX + 1; dY = dY + 1; isKeyboardMoving = true
    end
    if UserInputService:IsKeyDown(Enum.KeyCode.A) or UserInputService:IsKeyDown(Enum.KeyCode.Left) then
        dX = dX - 1; dY = dY + 1; isKeyboardMoving = true
    end
    if UserInputService:IsKeyDown(Enum.KeyCode.D) or UserInputService:IsKeyDown(Enum.KeyCode.Right) then
        dX = dX + 1; dY = dY - 1; isKeyboardMoving = true
    end

    if isKeyboardMoving then
        playerState.targetGx = playerState.gx
        playerState.targetGy = playerState.gy
        local len = math.sqrt(dX * dX + dY * dY)
        if len > 0 then
            local stepX = (dX / len) * playerState.speed * dt
            local stepY = (dY / len) * playerState.speed * dt
            if canMoveTo(playerState.gx + stepX, playerState.gy) then playerState.gx = playerState.gx + stepX end
            if canMoveTo(playerState.gx, playerState.gy + stepY) then playerState.gy = playerState.gy + stepY end
            playerState.isMoving = true
            playerState.animTimer = playerState.animTimer + dt * 11
        end
    else
        local diffX = playerState.targetGx - playerState.gx
        local diffY = playerState.targetGy - playerState.gy
        local dist = math.sqrt(diffX * diffX + diffY * diffY)

        if dist > 0.08 then
            local moveDist = math.min(playerState.speed * dt, dist)
            local dirX = diffX / dist
            local dirY = diffY / dist
            local nextGx = playerState.gx + dirX * moveDist
            local nextGy = playerState.gy + dirY * moveDist
            if canMoveTo(nextGx, nextGy) then
                playerState.gx = nextGx
                playerState.gy = nextGy
                playerState.isMoving = true
                playerState.animTimer = playerState.animTimer + dt * 11
                dX = dirX
                dY = dirY
            else
                playerState.isMoving = false
                playerState.animTimer = 0
            end
        else
            playerState.isMoving = false
            playerState.animTimer = 0
        end
    end

    local screenDeltaX = (dX - dY)
    if screenDeltaX < -0.01 and not playerState.facingLeft then
        playerState.facingLeft = true
        updateSpriteOrientation(true)
    elseif screenDeltaX > 0.01 and playerState.facingLeft then
        playerState.facingLeft = false
        updateSpriteOrientation(false)
    end

    local bobY = 0
    local wobbleRotation = 0
    if playerState.isMoving then
        bobY = math.abs(math.sin(playerState.animTimer)) * -4
        wobbleRotation = math.sin(playerState.animTimer) * 3.5
    end

    flipContainer.Position = UDim2.new(0.5, 0, 0.5, bobY)
    flipContainer.Rotation = playerState.facingLeft and -wobbleRotation or wobbleRotation

    -- ATUALIZAÇÃO DO SOL & SOMBRA VIA MÓDULO ENVIRONMENTLIGHTING
    EnvironmentLighting.update(
        dt,
        { shadowPivot },
        { shadowFlip },
        { skelShadowPivot },
        { skelSunShadow },
        playerState.facingLeft and -wobbleRotation*0.5 or wobbleRotation*0.5
    )

    -- ATUALIZAÇÃO DE POSIÇÕES E Y-SORTING
    local pScreenX, pScreenY = IsometricGrid.gridToScreen(playerState.gx, playerState.gy)
    playerContainer.Position = UDim2.new(0, pScreenX, 0, pScreenY)
    playerContainer.ZIndex = math.floor(pScreenY + 1000)

    local skelScreenX, skelScreenY = IsometricGrid.gridToScreen(skeletonData.gx, skeletonData.gy)
    skelContainer.Position = UDim2.new(0, skelScreenX, 0, skelScreenY)
    skelContainer.ZIndex = math.floor(skelScreenY + 1000)

    -- CÂMERA DINÂMICA
    IsometricGrid.updateCamera(worldContainer, worldCanvas, pScreenX, pScreenY)
end)