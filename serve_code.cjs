
const http = require('http');

const files = {
  '/physics': `local RunService = game:GetService("RunService")
local CombatFeedback = require(script.Parent.CombatFeedback)

local ProjectilePhysics = {}

function ProjectilePhysics.launch(config)
    local container = config.container
    local startX = config.startX
    local startY = config.startY
    local targetX = config.targetX
    local targetY = config.targetY
    local weaponType = config.weaponType
    local projectileAsset = config.projectileAsset
    local impactAsset = config.impactAsset
    local entityManager = config.entityManager
    local targetEntity = config.targetEntity
    local onHit = config.onHit

    local proj = Instance.new("ImageLabel")
    proj.Size = UDim2.new(0, 32, 0, 32)
    proj.AnchorPoint = Vector2.new(0.5, 0.5)
    proj.Position = UDim2.new(0, startX, 0, startY)
    proj.BackgroundTransparency = 1
    proj.ResampleMode = Enum.ResamplerMode.Pixelated
    proj.ZIndex = 4000
    proj.Image = projectileAsset
    proj.Parent = container

    local deltaX = targetX - startX
    local deltaY = targetY - startY
    local distAim = math.sqrt(deltaX * deltaX + deltaY * deltaY)
    if distAim < 5 then distAim = 5 end

    local dirX = deltaX / distAim
    local dirY = deltaY / distAim
    local angle = math.deg(math.atan2(dirY, dirX))

    if weaponType == "wooden_bow" then
        proj.Rotation = angle - 26.5
    else
        proj.Rotation = angle
    end

    local currentX = startX
    local currentY = startY
    local speed = 680
    local maxRange = math.max(distAim, 650)
    local traveled = 0
    local isTerminated = false

    local conn
    conn = RunService.RenderStepped:Connect(function(dt)
        if isTerminated then
            conn:Disconnect()
            return
        end

        local stepDist = speed * dt
        currentX = currentX + dirX * stepDist
        currentY = currentY + dirY * stepDist
        traveled = traveled + stepDist
        proj.Position = UDim2.new(0, currentX, 0, currentY)

        local hitEntity = nil
        if entityManager and entityManager.findFirstHit then
            hitEntity = entityManager.findFirstHit(currentX, currentY)
        elseif targetEntity and targetEntity.isAlive and targetEntity.getScreenPos then
            local entX, entY = targetEntity.getScreenPos()
            local entCenterY = entY - 36
            local dist = math.sqrt((currentX - entX)^2 + (currentY - entCenterY)^2)
            if dist <= (targetEntity.hitRadius or 34) then
                hitEntity = targetEntity
            end
        end

        if hitEntity then
            isTerminated = true
            conn:Disconnect()
            proj:Destroy()
            if weaponType == "arcane_staff" and impactAsset then
                CombatFeedback.spawnMagicBurst(container, currentX, currentY, impactAsset)
            end
            if onHit then
                onHit(hitEntity)
            end
            return
        end

        if traveled >= maxRange then
            isTerminated = true
            conn:Disconnect()
            proj:Destroy()
            if weaponType == "arcane_staff" and impactAsset then
                CombatFeedback.spawnMagicBurst(container, currentX, currentY, impactAsset)
            end
        end
    end)
end

return ProjectilePhysics
`
};

const server = http.createServer((req, res) => {
  if (files[req.url]) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(files[req.url]);
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(8099, '127.0.0.1', () => {
  console.log('HTTP bridge listening on 8099');
});
