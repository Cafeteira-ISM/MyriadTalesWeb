local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("DestinyTreeData_buf")
if not holder then holder = Instance.new("Folder") holder.Name = "DestinyTreeData_buf" holder.Parent = modules end
local val = Instance.new("StringValue") val.Name = "00144" val.Value = "      { [\"id\"] = \"blood_apex_siphon\", [\"name\"] = \"Apex Siphon\", [\"desc\"] = \"+250 Max Life, +80 Base Armor, and +30 Flat Physical Damage.\", [\"stats\"] = { [\"max_life\"] = 250, [\"baseArmor\"] = 80, [\"damage\"] = 30 }, [\"col\"] = 1, [\"row\"] = 3, [\"requires\"] = { \"blood_transfusion\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00145" val.Value = "    }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00146" val.Value = "  }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00147" val.Value = "}" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00148" val.Value = "" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00149" val.Value = "return DestinyTreeData" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00150" val.Value = "" val.Parent = holder
