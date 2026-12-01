local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("PassiveTreeData_buf")
if not holder then holder = Instance.new("Folder") holder.Name = "PassiveTreeData_buf" holder.Parent = modules end
local val = Instance.new("StringValue") val.Name = "00040" val.Value = "" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00041" val.Value = "return PassiveTreeData" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00042" val.Value = "" val.Parent = holder
