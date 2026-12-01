local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("SkillDatabase_buf")
if not holder then holder = Instance.new("Folder") holder.Name = "SkillDatabase_buf" holder.Parent = modules end
local val = Instance.new("StringValue")
val.Name = "0007"
val.Value = "nifests an ethereal shadow duplicate\", \"mimicking rogue strikes for 75.0% chaos\", \"damage for 10.00 seconds.\" }, [\"flavorLines\"] = { \"\\\"Two shadows fall upon the moonlight,\", \"yet only one casts a silhouette.\\\"\" } },\n    },\n  },\n}\n\nreturn SkillDatabase\n"
val.Parent = holder
