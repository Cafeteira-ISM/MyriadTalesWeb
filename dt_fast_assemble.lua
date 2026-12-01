local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("DestinyTreeData_chunks")
local items = holder:GetChildren()
table.sort(items, function(a, b) return a.Name < b.Name end)
local parts = {}
for _, it in ipairs(items) do table.insert(parts, it.Value) end
local fullCode = table.concat(parts, "")
local mod = modules:FindFirstChild("DestinyTreeData")
if mod then mod:Destroy() end
mod = Instance.new("ModuleScript")
mod.Name = "DestinyTreeData"
mod.Source = fullCode
mod.Parent = modules
holder:Destroy()
local ok, res = pcall(require, mod)
print("Assembled DestinyTreeData -- require success:", ok, "size:", #mod.Source)
