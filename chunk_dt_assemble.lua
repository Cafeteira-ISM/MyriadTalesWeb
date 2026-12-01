local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("DestinyTreeData_chunks")
local count = 11
local chunks = {}
for i = 0, count - 1 do
  local c = holder:FindFirstChild("chunk_" .. i)
  table.insert(chunks, c.Value)
end
local fullB64 = table.concat(chunks, "")
local decoded = buffer.tostring(buffer.frombase64(fullB64))
local mod = modules:FindFirstChild("DestinyTreeData")
if not mod then
  mod = Instance.new("ModuleScript")
  mod.Name = "DestinyTreeData"
  mod.Parent = modules
end
mod.Source = decoded
holder:Destroy()
local ok, res = pcall(require, mod)
print("Successfully assembled DestinyTreeData -- require success:", ok, "size:", #decoded)
