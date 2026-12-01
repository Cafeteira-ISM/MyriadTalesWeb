local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("DestinyTreeData_chunks")
if not holder then holder = Instance.new("Folder") holder.Name = "DestinyTreeData_chunks" holder.Parent = modules end
local val = Instance.new("StringValue") val.Name = "0021" val.Value = "mor, and +30 Flat Physical Damage.\", [\"stats\"] = { [\"max_life\"] = 250, [\"baseArmor\"] = 80, [\"damage\"] = 30 }, [\"col\"] = 1, [\"row\"] = 3, [\"requires\"] = { \"blood_transfusion\" } },\n    },\n  },\n}\n\nreturn DestinyTreeData\n" val.Parent = holder
