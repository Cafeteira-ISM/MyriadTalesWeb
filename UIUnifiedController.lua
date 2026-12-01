local player = game.Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")
local mainGui = playerGui:WaitForChild("MainGui")
local uis = game:GetService("UserInputService")
local rs = game:GetService("ReplicatedStorage")
local PassiveTreeData = require(rs.Source.Modules.PassiveTreeData)
local DestinyTreeData = require(rs.Source.Modules.DestinyTreeData)
local SkillDatabase = require(rs.Source.Modules.SkillDatabase)

local modals = {
    inv = mainGui:WaitForChild("InventoryModal"),
    tree = mainGui:WaitForChild("PassiveTreeModal"),
    asc = mainGui:WaitForChild("AscendancyModal"),
    spells = mainGui:WaitForChild("SpellbookModal"),
    settings = mainGui:WaitForChild("SettingsModal"),
}
local tooltip = mainGui:WaitForChild("GlobalTooltip")

local function showTooltip(title, desc, pos)
    tooltip.Visible = true
    tooltip.Position = UDim2.new(0, pos.X + 16, 0, pos.Y + 16)
    local tTitle = tooltip:FindFirstChild("TooltipTitle")
    local tDesc = tooltip:FindFirstChild("TooltipDesc")
    if tTitle then tTitle.Text = title end
    if tDesc then tDesc.Text = desc end
end

local function hideTooltip()
    tooltip.Visible = false
end

local function updateModalState()
    local anyOpen = false
    for _, m in pairs(modals) do
        if m.Visible then anyOpen = true break end
    end
    _G.isAnyModalOpen = anyOpen
end

local function toggleModal(name)
    local target = modals[name]
    if not target then return end
    local willOpen = not target.Visible
    for k, m in pairs(modals) do m.Visible = false end
    target.Visible = willOpen
    hideTooltip()
    updateModalState()
end
_G.ToggleModal = toggleModal

-- Hub buttons
local hub = mainGui:WaitForChild("UtilityHub")
local btnP = hub:WaitForChild("Slot_P"):FindFirstChildOfClass("TextButton")
local btnK = hub:WaitForChild("Slot_K"):FindFirstChildOfClass("TextButton")
local btnB = hub:WaitForChild("Slot_B"):FindFirstChildOfClass("TextButton")
local btnI = hub:WaitForChild("Slot_I"):FindFirstChildOfClass("TextButton")
if btnP then btnP.MouseButton1Click:Connect(function() toggleModal("tree") end) end
if btnK then btnK.MouseButton1Click:Connect(function() toggleModal("asc") end) end
if btnB then btnB.MouseButton1Click:Connect(function() toggleModal("spells") end) end
if btnI then btnI.MouseButton1Click:Connect(function() toggleModal("inv") end) end

-- TopBar settings
local topBar = mainGui:WaitForChild("TopBar")
local settingsBtn = topBar:FindFirstChild("SettingsBtn")
if settingsBtn then settingsBtn.MouseButton1Click:Connect(function() toggleModal("settings") end) end

-- Modal close buttons
for name, m in pairs(modals) do
    local closeBtn = m:FindFirstChild("CloseBtn") or m:FindFirstChild("Header", true) and m:FindFirstChild("Header", true):FindFirstChild("CloseBtn")
    if closeBtn and closeBtn:IsA("TextButton") then
        closeBtn.MouseButton1Click:Connect(function()
            m.Visible = false
            hideTooltip()
            updateModalState()
        end)
    end
end

-- Keybinds
uis.InputBegan:Connect(function(input, gpe)
    if gpe then return end
    if input.KeyCode == Enum.KeyCode.P then toggleModal("tree")
    elseif input.KeyCode == Enum.KeyCode.K then toggleModal("asc")
    elseif input.KeyCode == Enum.KeyCode.B then toggleModal("spells")
    elseif input.KeyCode == Enum.KeyCode.I then toggleModal("inv")
    elseif input.KeyCode == Enum.KeyCode.Escape then
        for _, m in pairs(modals) do m.Visible = false end
        hideTooltip()
        updateModalState()
    end
end)

-- 1. Setup Inventory Modal (Materials toggle + Bag view toggle)
local invModal = modals.inv
local invPanel = invModal:FindFirstChild("InventoryPanel")
if invPanel then
    local gridContainer = invPanel:FindFirstChild("GridContainer")
    local matContainer = invPanel:FindFirstChild("MaterialsContainer")
    local matBtn = invPanel:FindFirstChild("MaterialsBtn", true)
    local bagTab1 = invPanel:FindFirstChild("BagTab1", true)
    
    if matBtn and gridContainer and matContainer then
        matBtn.MouseButton1Click:Connect(function()
            gridContainer.Visible = false
            matContainer.Visible = true
        end)
    end
    if bagTab1 and gridContainer and matContainer then
        bagTab1.MouseButton1Click:Connect(function()
            gridContainer.Visible = true
            matContainer.Visible = false
        end)
    end
end

-- 2. Setup Passive Tree Modal (Tooltips on nodes + Allocate logic)
local treeModal = modals.tree
local starfield = treeModal:FindFirstChild("StarfieldScroll", true)
if starfield then
    local nodesFolder = starfield:FindFirstChild("NodesFolder")
    if nodesFolder then
        for _, nodeBtn in ipairs(nodesFolder:GetChildren()) do
            if nodeBtn:IsA("ImageButton") then
                local nodeId = tonumber(nodeBtn.Name:match("%d+"))
                local nodeData = nodeId and PassiveTreeData.nodes[nodeId]
                if nodeData then
                    nodeBtn.MouseEnter:Connect(function(x, y)
                        showTooltip(nodeData.name .. " (" .. string.upper(nodeData.type) .. ")", nodeData.description, Vector2.new(x, y))
                    end)
                    nodeBtn.MouseLeave:Connect(hideTooltip)
                end
            end
        end
    end
end

-- 3. Setup Ascendancy Modal (Tooltips on perks)
local ascModal = modals.asc
local colsContainer = ascModal:FindFirstChild("ColumnsContainer", true)
if colsContainer then
    for pathName, perks in pairs(DestinyTreeData.trees) do
        for _, perk in ipairs(perks) do
            local perkBox = colsContainer:FindFirstChild("Perk_" .. perk.id, true)
            if perkBox and (perkBox:IsA("GuiButton") or perkBox:FindFirstChildOfClass("GuiButton")) then
                local btn = perkBox:IsA("GuiButton") and perkBox or perkBox:FindFirstChildOfClass("GuiButton")
                btn.MouseEnter:Connect(function(x, y)
                    showTooltip(perk.name .. " [Tier " .. (perk.row + 1) .. "]", perk.desc, Vector2.new(x, y))
                end)
                btn.MouseLeave:Connect(hideTooltip)
            end
        end
    end
end

-- 4. Setup Spellbook Modal (Tooltips on skills)
local spellsModal = modals.spells
local spellsGrid = spellsModal:FindFirstChild("SkillsContainer", true) or spellsModal:FindFirstChild("LeftColumn", true)
if spellsGrid then
    for clsName, skills in pairs(SkillDatabase.classes) do
        for _, sk in ipairs(skills) do
            local skBox = spellsGrid:FindFirstChild("Skill_" .. sk.id, true) or spellsModal:FindFirstChild("Skill_" .. sk.id, true)
            if skBox and (skBox:IsA("GuiButton") or skBox:FindFirstChildOfClass("GuiButton")) then
                local btn = skBox:IsA("GuiButton") and skBox or skBox:FindFirstChildOfClass("GuiButton")
                local desc = table.concat(sk.descLines, "\n") .. "\n\nCooldown: " .. sk.cooldown .. "s | Dmg: " .. sk.multiplier .. "% " .. sk.damageType
                btn.MouseEnter:Connect(function(x, y)
                    showTooltip(sk.name .. " [" .. sk.damageType .. "]", desc, Vector2.new(x, y))
                end)
                btn.MouseLeave:Connect(hideTooltip)
            end
        end
    end
end

print("UIUnifiedController fully initialized!")
