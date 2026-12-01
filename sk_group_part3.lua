local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("SkillDatabase_buf")
if not holder then holder = Instance.new("Folder") holder.Name = "SkillDatabase_buf" holder.Parent = modules end
local val = Instance.new("StringValue") val.Name = "00036" val.Value = "      { [\"id\"] = \"fan_of_knives\", [\"name\"] = \"FAN OF KNIVES\", [\"shortName\"] = \"FAN\", [\"className\"] = \"rogue\", [\"damageType\"] = \"PHYSICAL\", [\"typeColor\"] = \"#f1f5f9\", [\"targetShape\"] = \"pbaoe_self\", [\"manaCost\"] = 16, [\"cooldown\"] = 4, [\"castPoint\"] = 0.15, [\"multiplier\"] = 135, [\"range\"] = 0, [\"radius\"] = 64, [\"dotDuration\"] = 3, [\"dotDamagePercent\"] = 20, [\"slowPercent\"] = 20, [\"slowDuration\"] = 2, [\"statusEffect\"] = \"360° KNIFE BURST (64PX)\", [\"renderAbovePlayer\"] = true, [\"spriteSheetPath\"] = \"/assets/skills/rogue/fan_of_knives.png\", [\"frameCount\"] = 6, [\"fps\"] = 12, [\"descLines\"] = { \"Spins in a circle spraying throwing blades\", \"in all directions dealing 135.0% physical\", \"damage to all foes within 64px.\" }, [\"flavorLines\"] = { \"\\\"A sudden silver burst extinguishing\", \"every torch and life in the room.\\\"\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00037" val.Value = "      { [\"id\"] = \"smoke_screen\", [\"name\"] = \"SMOKE SCREEN\", [\"shortName\"] = \"SMOK\", [\"className\"] = \"rogue\", [\"damageType\"] = \"CHAOS\", [\"typeColor\"] = \"#c084fc\", [\"targetShape\"] = \"pbaoe_self\", [\"manaCost\"] = 22, [\"cooldown\"] = 15, [\"castPoint\"] = 0.1, [\"multiplier\"] = 0, [\"range\"] = 0, [\"radius\"] = 64, [\"duration\"] = 3.5, [\"statusEffect\"] = \"100% EVASION / BLIND (3.5S)\", [\"renderAbovePlayer\"] = true, [\"spriteSheetPath\"] = \"/assets/skills/rogue/smoke_screen.png\", [\"frameCount\"] = 6, [\"fps\"] = 12, [\"descLines\"] = { \"Disperses an obscuring cloud granting\", \"100.0% dodge chance and blinding foes\", \"in a 64px radius for 3.50 seconds.\" }, [\"flavorLines\"] = { \"\\\"Where there was flesh and bone, now\", \"only shadows linger.\\\"\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00038" val.Value = "      { [\"id\"] = \"adrenaline\", [\"name\"] = \"ADRENALINE\", [\"shortName\"] = \"ADRN\", [\"className\"] = \"rogue\", [\"damageType\"] = \"PHYSICAL\", [\"typeColor\"] = \"#f1f5f9\", [\"targetShape\"] = \"self_buff\", [\"manaCost\"] = 15, [\"cooldown\"] = 16, [\"castPoint\"] = 0.05, [\"multiplier\"] = 40, [\"range\"] = 0, [\"radius\"] = 0, [\"duration\"] = 5, [\"statusEffect\"] = \"+40% ATK/MV / RECOVER 30MP\", [\"renderAbovePlayer\"] = true, [\"spriteSheetPath\"] = \"/assets/skills/rogue/adrenaline.png\", [\"frameCount\"] = 6, [\"fps\"] = 12, [\"descLines\"] = { \"Adrenal surge instantly restoring 30 MP\", \"and accelerating movement and attack\", \"speed by +40.0% for 5.00 seconds.\" }, [\"flavorLines\"] = { \"\\\"The pulse accelerates until heartbeats\", \"merge into a single hum.\\\"\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00039" val.Value = "      { [\"id\"] = \"blade_flurry\", [\"name\"] = \"BLADE FLURRY\", [\"shortName\"] = \"FLUR\", [\"className\"] = \"rogue\", [\"damageType\"] = \"PHYSICAL\", [\"typeColor\"] = \"#f1f5f9\", [\"targetShape\"] = \"cone_directional\", [\"manaCost\"] = 32, [\"cooldown\"] = 7.5, [\"castPoint\"] = 0.15, [\"multiplier\"] = 360, [\"range\"] = 48, [\"radius\"] = 48, [\"coneAngle\"] = 1.0471975511965976, [\"knockbackDistance\"] = 16, [\"statusEffect\"] = \"6 RAPID PIERCING STABS\", [\"renderAbovePlayer\"] = false, [\"spriteSheetPath\"] = \"/assets/skills/rogue/blade_flurry.png\", [\"frameCount\"] = 6, [\"fps\"] = 12, [\"descLines\"] = { \"Frenetic series of high-speed thrusts,\", \"striking 6 consecutive times for 60.0%\", \"physical damage on each hit.\" }, [\"flavorLines\"] = { \"\\\"A flashing silver hurricane carving\", \"plate and leather into ribbons.\\\"\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00040" val.Value = "      { [\"id\"] = \"shadow_clone\", [\"name\"] = \"SHADOW CLONE\", [\"shortName\"] = \"CLON\", [\"className\"] = \"rogue\", [\"damageType\"] = \"CHAOS\", [\"typeColor\"] = \"#c084fc\", [\"targetShape\"] = \"summon_minion\", [\"manaCost\"] = 45, [\"cooldown\"] = 25, [\"castPoint\"] = 0.2, [\"multiplier\"] = 75, [\"range\"] = 64, [\"radius\"] = 32, [\"duration\"] = 10, [\"statusEffect\"] = \"MIRROR SHADOW CLONE (10.0S)\", [\"renderAbovePlayer\"] = false, [\"isRogueClone\"] = true, [\"spriteSheetPath\"] = \"/textures/hero/rogue_Idle.png\", [\"frameCount\"] = 6, [\"fps\"] = 10, [\"descLines\"] = { \"Manifests an ethereal shadow duplicate\", \"mimicking rogue strikes for 75.0% chaos\", \"damage for 10.00 seconds.\" }, [\"flavorLines\"] = { \"\\\"Two shadows fall upon the moonlight,\", \"yet only one casts a silhouette.\\\"\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00041" val.Value = "    }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00042" val.Value = "  }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00043" val.Value = "}" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00044" val.Value = "" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00045" val.Value = "return SkillDatabase" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00046" val.Value = "" val.Parent = holder

local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("SkillDatabase_buf")
local items = holder:GetChildren()
table.sort(items, function(a, b) return a.Name < b.Name end)
local lines = {}
for _, it in ipairs(items) do table.insert(lines, it.Value) end
local mod = modules:FindFirstChild("SkillDatabase")
if mod then mod:Destroy() end
mod = Instance.new("ModuleScript")
mod.Name = "SkillDatabase"
mod.Source = table.concat(lines, "\n")
mod.Parent = modules
holder:Destroy()
local ok, res = pcall(require, mod)
print("Assembled SkillDatabase -- require success:", ok, "size:", #mod.Source)

