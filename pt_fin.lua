local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("PassiveTreeData_buf")
local items = holder:GetChildren()
table.sort(items, function(a, b) return a.Name < b.Name end)
local lines = {}
for _, it in ipairs(items) do table.insert(lines, it.Value) end
local mod = modules:FindFirstChild("PassiveTreeData")
if mod then mod:Destroy() end
mod = Instance.new("ModuleScript")
mod.Name = "PassiveTreeData"
mod.Source = table.concat(lines, "\n")
mod.Parent = modules
holder:Destroy()
local ok, res = pcall(require, mod)
print("Assembled PassiveTreeData -- require success:", ok, "size:", #mod.Source)
