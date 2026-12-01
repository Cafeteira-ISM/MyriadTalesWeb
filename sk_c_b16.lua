local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("SkillDatabase_buf")
if not holder then holder = Instance.new("Folder") holder.Name = "SkillDatabase_buf" holder.Parent = modules end
local val = Instance.new("StringValue")
val.Name = "0016"
val.Value = "SHADOW CLONE\", [\"shortName\"] = \"CLON\", [\"className\"] = \"rogue\", [\"damageType\"] = \"CHAOS\", [\"typeColor\"] = \"#c084fc\", [\"targetShape\"] = \"summon_minion\", [\"manaCost\"] = 45, [\"cooldown\"] = 25, [\"castPoint\"] = 0.2, [\"multiplier\"] = 75, [\"range\"] = 64, [\"radius\"] = 32, [\"duration\"] = 10, [\"statusEffect\"] = \"MIRROR SHADOW CLONE (10.0S)\", [\"renderAbovePlayer\"] = false, [\"isRogueClone\"] = true, [\"spriteSheetPath\"] = \"/textures/hero/rogue_Idle.png\", [\"frameCount\"] = 6, [\"fps\"] = 10, [\"descLines\"] = { \"Manifests an ethereal shadow duplicate\", \"mimicking rogue strikes for 75.0% chaos\", \"damage for 10.00 seconds.\" }, [\"flavorLines\"] = { \"\\\"Two shadows fall upon the moonlight,\", \"yet only one casts a silhouette.\\\"\" } },\n    },\n  },\n}\n\nreturn SkillDatabase\n"
val.Parent = holder
