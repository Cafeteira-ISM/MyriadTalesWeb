-- Gerador de Pixel Art de Alta Fidelidade 16-bit GBA / Chrono Trigger / PMD: Warrior Pro
local frameWidth = 32
local frameHeight = 40
local frameCount = 6

local spr = Sprite(frameWidth, frameHeight, ColorMode.RGB)
spr.filename = "c:\\Users\\igorm\\OneDrive\\Documents\\GitHub\\MyriadTalesWeb\\src\\assets\\characters\\warrior_pro.aseprite"

local function rgba(r, g, b, a)
    a = a or 255
    return Color{r=r, g=g, b=b, a=a}
end

-- ==========================================
-- PALETA MASTER COM HUE-SHIFTING PROFISSIONAL
-- ==========================================
-- Contornos Coloridos Vivos (Zero preto chapado!)
local C_OUT_ARMOR   = rgba(18, 20, 32)
local C_OUT_CLOTH   = rgba(42, 8, 18)
local C_OUT_HAIR    = rgba(38, 16, 12)
local C_OUT_SKIN    = rgba(84, 38, 28)
local C_OUT_LEATHER = rgba(32, 18, 14)

-- Pele (sombra vinho/pêssego escuro -> médio suave -> destaque luz quente)
local C_SKIN_SHADOW = rgba(168, 92, 74)
local C_SKIN_MID    = rgba(224, 152, 122)
local C_SKIN_LIGHT  = rgba(250, 198, 170)
local C_SKIN_SPEC   = rgba(255, 230, 214)

-- Cabelo Castanho-Avermelhado com Mechas e Volume
local C_HAIR_DARKEST= rgba(48, 18, 16)
local C_HAIR_DARK   = rgba(82, 32, 26)
local C_HAIR_MID    = rgba(138, 54, 40)
local C_HAIR_LIGHT  = rgba(192, 86, 58)
local C_HAIR_SPEC   = rgba(234, 138, 98)

-- Olhos Vivos
local C_EYE_PUPIL   = rgba(24, 18, 30)
local C_EYE_IRIS    = rgba(46, 78, 124)
local C_EYE_SPEC    = rgba(255, 255, 255)

-- Armadura de Placas de Aço (Azul profundo -> Aço médio -> Prata clara -> Especular branco)
local C_STEEL_DARKEST= rgba(26, 30, 46)
local C_STEEL_DARK   = rgba(44, 54, 78)
local C_STEEL_MID    = rgba(74, 94, 126)
local C_STEEL_LIGHT  = rgba(128, 154, 188)
local C_STEEL_BRIGHT = rgba(186, 210, 236)
local C_STEEL_SPEC   = rgba(248, 252, 255)

-- Capa de Batalha Carmesim (Vinho profundo -> Carmesim rubi -> Vermelho vivo -> Destaque alaranjado)
local C_CAPE_DARKEST = rgba(56, 8, 22)
local C_CAPE_DARK    = rgba(104, 14, 34)
local C_CAPE_MID     = rgba(162, 24, 46)
local C_CAPE_LIGHT   = rgba(218, 48, 68)
local C_CAPE_SPEC    = rgba(246, 102, 92)

-- Ouro Nobre e Rebites (Sombra âmbar -> Ouro rico -> Amarelo canário -> Especular)
local C_GOLD_DARK    = rgba(92, 54, 16)
local C_GOLD_MID     = rgba(176, 120, 32)
local C_GOLD_LIGHT   = rgba(242, 192, 60)
local C_GOLD_SPEC    = rgba(255, 248, 180)

-- Couro de Qualidade / Luvas / Botas
local C_LEATHER_DARKEST= rgba(36, 20, 16)
local C_LEATHER_DARK   = rgba(68, 38, 26)
local C_LEATHER_MID    = rgba(112, 66, 44)
local C_LEATHER_LIGHT  = rgba(164, 106, 70)

-- Lâmina de Aço Temperado e Reflexos
local C_BLADE_DARK   = rgba(48, 58, 76)
local C_BLADE_MID    = rgba(98, 120, 150)
local C_BLADE_LIGHT  = rgba(170, 196, 228)
local C_BLADE_SPEC   = rgba(255, 255, 255)

-- Sombra Projetada no Chão (Elíptica translúcida)
local C_SHADOW_FLOOR = rgba(20, 16, 28, 90)

-- Preparar frames
local layer = spr.layers[1]
for i = 2, frameCount do
    local f = spr:newEmptyFrame()
    spr:newCel(layer, f)
end

-- Configurar tags de animação
for i = 1, 4 do
    spr.frames[i].duration = 0.13
end
for i = 5, 6 do
    spr.frames[i].duration = 0.15
end

local tagIdle = spr:newTag(1, 4)
tagIdle.name = "idle"

local tagCombat = spr:newTag(5, 6)
tagCombat.name = "combat_ready"

-- Funções de pintura
local function put(img, x, y, c)
    if x >= 0 and x < frameWidth and y >= 0 and y < frameHeight then
        img:drawPixel(x, y, c)
    end
end

-- =============================================================================
-- FRAME GENERATOR MASTER (IDLE 1..4 com respiração / caimento da capa)
-- =============================================================================
local function drawWarriorFrame(frameIdx, dy, capeShift, swordAngle, isCombat)
    local img = spr.cels[frameIdx].image

    -- 1. Sombra elíptica no chão (x: 8..23, y: 36..38)
    for y = 36, 38 do
        local rx = (y == 37) and 7 or 6
        for x = 15 - rx, 15 + rx do
            put(img, x, y, C_SHADOW_FLOOR)
        end
    end

    -- 2. Capa de Batalha ao Fundo (com dobras ricas, curvas e hue-shifting)
    local capeX = 7 + capeShift
    for y = 18 + dy, 36 do
        local widthLeft = math.floor((y - 18) * 0.28) + 3
        for dx = 0, widthLeft do
            local x = capeX - dx
            local c = C_CAPE_DARK
            if dx == widthLeft then c = C_OUT_CLOTH
            elseif dx == 0 then c = C_CAPE_MID
            elseif dx == 1 then c = C_CAPE_LIGHT
            elseif dx >= widthLeft - 1 then c = C_CAPE_DARKEST
            end
            -- Destaque de dobra esvoaçante
            if y % 5 == 0 and dx == 1 then c = C_CAPE_SPEC end
            put(img, x, y, c)
        end
    end

    -- 3. Pernas / Grevas de Aço e Botas de Couro
    if not isCombat then
        -- Postura Neutra Fina
        -- Perna Esquerda (recuada)
        for y = 26, 35 do
            put(img, 10, y, C_OUT_LEATHER)
            put(img, 11, y, (y <= 29) and C_STEEL_MID or C_LEATHER_MID)
            put(img, 12, y, (y <= 29) and C_STEEL_DARK or C_LEATHER_DARK)
        end
        -- Destaque joelheira esquerda
        put(img, 11, 28, C_STEEL_LIGHT)
        put(img, 11, 35, C_LEATHER_DARKEST)

        -- Perna Direita (frente com destaque de luz)
        for y = 26, 36 do
            put(img, 15, y, (y <= 29) and C_STEEL_BRIGHT or C_LEATHER_LIGHT)
            put(img, 16, y, (y <= 29) and C_STEEL_LIGHT or C_LEATHER_MID)
            put(img, 17, y, (y <= 29) and C_STEEL_DARK or C_LEATHER_DARK)
            put(img, 18, y, C_OUT_ARMOR)
        end
        -- Destaque joelheira direita com rebite
        put(img, 15, 27, C_STEEL_SPEC)
        put(img, 16, 27, C_STEEL_BRIGHT)
        put(img, 16, 28, C_GOLD_LIGHT)
        put(img, 15, 36, C_LEATHER_DARKEST)
        put(img, 16, 36, C_LEATHER_DARKEST)
        put(img, 17, 36, C_LEATHER_DARKEST)
    else
        -- Postura de Combate (Base mais aberta e flexionada)
        for y = 27, 36 do
            put(img, 8, y, C_OUT_LEATHER)
            put(img, 9, y, (y <= 30) and C_STEEL_LIGHT or C_LEATHER_MID)
            put(img, 10, y, (y <= 30) and C_STEEL_DARK or C_LEATHER_DARK)
        end
        for y = 27, 36 do
            put(img, 17, y, (y <= 30) and C_STEEL_BRIGHT or C_LEATHER_LIGHT)
            put(img, 18, y, (y <= 30) and C_STEEL_LIGHT or C_LEATHER_MID)
            put(img, 19, y, (y <= 30) and C_STEEL_DARK or C_LEATHER_DARK)
            put(img, 20, y, C_OUT_ARMOR)
        end
        put(img, 9, 29, C_GOLD_LIGHT)
        put(img, 18, 29, C_GOLD_LIGHT)
    end

    -- 4. Cinto de Couro e Fivela de Ouro
    local beltY = 24 + dy
    for x = 10, 18 do
        put(img, x, beltY, C_LEATHER_DARK)
        put(img, x, beltY + 1, C_LEATHER_MID)
    end
    -- Fivela trabalhada
    put(img, 13, beltY, C_GOLD_LIGHT)
    put(img, 14, beltY, C_GOLD_SPEC)
    put(img, 15, beltY, C_GOLD_LIGHT)
    put(img, 13, beltY + 1, C_GOLD_DARK)
    put(img, 14, beltY + 1, C_GOLD_MID)
    put(img, 15, beltY + 1, C_GOLD_DARK)

    -- 5. Peitoral de Placas de Aço (Curvatura tridimensional e reflexo especular)
    for y = 17 + dy, 23 + dy do
        for x = 10, 18 do
            local c = C_STEEL_MID
            if x == 10 then c = C_OUT_ARMOR
            elseif x <= 12 then c = C_STEEL_DARK
            elseif x == 13 or x == 14 then
                c = (y <= 19 + dy) and C_STEEL_BRIGHT or C_STEEL_LIGHT
            elseif x == 15 then
                c = (y <= 19 + dy) and C_STEEL_SPEC or C_STEEL_BRIGHT
            elseif x >= 17 then c = C_STEEL_MID
            end
            put(img, x, y, c)
        end
    end
    -- Rebite de ouro no peitoral central
    put(img, 14, 18 + dy, C_GOLD_SPEC)
    put(img, 14, 19 + dy, C_GOLD_LIGHT)

    -- 6. Ombreiras Esculpidas com Rebites Dourados
    -- Ombreira Esquerda (lado da capa)
    local spL_Y = 15 + dy
    put(img, 8, spL_Y, C_STEEL_LIGHT)
    put(img, 9, spL_Y, C_STEEL_BRIGHT)
    put(img, 7, spL_Y + 1, C_OUT_ARMOR)
    put(img, 8, spL_Y + 1, C_STEEL_BRIGHT)
    put(img, 9, spL_Y + 1, C_STEEL_SPEC)
    put(img, 10, spL_Y + 1, C_GOLD_LIGHT) -- rebite ouro
    put(img, 7, spL_Y + 2, C_OUT_ARMOR)
    put(img, 8, spL_Y + 2, C_STEEL_MID)
    put(img, 9, spL_Y + 2, C_STEEL_DARK)

    -- Ombreira Direita (lado da frente / espada)
    local spR_Y = 16 + dy
    put(img, 18, spR_Y, C_STEEL_LIGHT)
    put(img, 19, spR_Y, C_STEEL_BRIGHT)
    put(img, 20, spR_Y, C_STEEL_SPEC)
    put(img, 21, spR_Y, C_OUT_ARMOR)
    put(img, 18, spR_Y + 1, C_STEEL_MID)
    put(img, 19, spR_Y + 1, C_GOLD_SPEC) -- rebite ouro
    put(img, 20, spR_Y + 1, C_STEEL_LIGHT)
    put(img, 21, spR_Y + 1, C_OUT_ARMOR)
    put(img, 18, spR_Y + 2, C_STEEL_DARK)
    put(img, 19, spR_Y + 2, C_STEEL_MID)
    put(img, 20, spR_Y + 2, C_OUT_ARMOR)

    -- 7. Gola de Peles / Túnica Vermelha no Pescoço
    for x = 11, 16 do
        put(img, x, 15 + dy, C_CAPE_MID)
        put(img, x, 16 + dy, (x == 13 or x == 14) and C_CAPE_LIGHT or C_CAPE_DARK)
    end

    -- 8. Cabeça e Rosto Estilo GBA Nobre (~2.5 cabeças proporção)
    local headY = 5 + dy
    -- Base do rosto (Pele)
    for y = headY + 4, headY + 10 do
        for x = 11, 18 do
            local c = C_SKIN_MID
            if x <= 12 then c = C_SKIN_SHADOW
            elseif x >= 16 and y <= headY + 7 then c = C_SKIN_LIGHT
            end
            put(img, x, y, c)
        end
    end
    -- Queixo esculpido suave
    put(img, 10, headY + 9, C_OUT_SKIN)
    put(img, 11, headY + 10, C_OUT_SKIN)
    put(img, 12, headY + 11, C_SKIN_SHADOW)
    put(img, 13, headY + 11, C_SKIN_MID)
    put(img, 14, headY + 11, C_SKIN_MID)
    put(img, 15, headY + 11, C_OUT_SKIN)

    -- Olhos Expressivos GBA com Íris Azul e Brilho 1px Especular
    -- Olho Esquerdo
    put(img, 12, headY + 7, C_EYE_PUPIL)
    put(img, 13, headY + 7, C_EYE_IRIS)
    put(img, 12, headY + 8, C_EYE_PUPIL)
    put(img, 13, headY + 8, C_EYE_SPEC)
    -- Olho Direito
    put(img, 16, headY + 7, C_EYE_PUPIL)
    put(img, 17, headY + 7, C_EYE_IRIS)
    put(img, 16, headY + 8, C_EYE_PUPIL)
    put(img, 17, headY + 8, C_EYE_SPEC)
    -- Sobrancelhas resolutas
    put(img, 12, headY + 6, C_HAIR_DARKEST)
    put(img, 13, headY + 6, C_HAIR_DARK)
    put(img, 16, headY + 6, C_HAIR_DARK)
    put(img, 17, headY + 6, C_HAIR_DARKEST)

    -- 9. Bandana Vermelha de Batalha com Nó Esvoaçante
    local bandY = headY + 4
    for x = 10, 19 do
        put(img, x, bandY - 1, C_CAPE_DARK)
        put(img, x, bandY, (x > 14) and C_CAPE_LIGHT or C_CAPE_MID)
    end
    -- Fita da bandana balançando atrás
    local ribbonShift = capeShift
    put(img, 8 + ribbonShift, bandY, C_CAPE_LIGHT)
    put(img, 7 + ribbonShift, bandY + 1, C_CAPE_MID)
    put(img, 6 + ribbonShift, bandY + 2, C_CAPE_DARK)

    -- 10. Cabelo Castanho-Avermelhado Volumoso com Mechas Definidas
    -- Topo do cabelo
    for x = 12, 17 do
        put(img, x, headY, C_HAIR_MID)
        put(img, x, headY + 1, (x <= 15) and C_HAIR_LIGHT or C_HAIR_MID)
        put(img, x, headY + 2, (x == 14 or x == 15) and C_HAIR_SPEC or C_HAIR_LIGHT)
    end
    put(img, 11, headY + 1, C_OUT_HAIR)
    put(img, 18, headY + 1, C_OUT_HAIR)
    put(img, 13, headY - 1, C_HAIR_MID)
    put(img, 14, headY - 1, C_HAIR_LIGHT)
    put(img, 15, headY - 1, C_HAIR_LIGHT)

    -- Mechas laterais e frontal caindo sobre o rosto
    put(img, 9, headY + 3, C_HAIR_DARK)
    put(img, 10, headY + 3, C_HAIR_MID)
    put(img, 9, headY + 4, C_OUT_HAIR)
    put(img, 10, headY + 4, C_HAIR_DARK)

    put(img, 14, headY + 3, C_HAIR_LIGHT)
    put(img, 14, headY + 4, C_HAIR_SPEC)
    put(img, 14, headY + 5, C_HAIR_MID)

    put(img, 18, headY + 3, C_HAIR_MID)
    put(img, 19, headY + 3, C_HAIR_LIGHT)
    put(img, 20, headY + 4, C_OUT_HAIR)
    put(img, 19, headY + 4, C_HAIR_DARK)

    -- 11. Braço e Espada Larga de Alta Definição
    if not isCombat then
        -- Pose Neutra com Espada em Guarda Alta Pronta
        -- Braço direito com luva de couro
        put(img, 19, 19 + dy, C_LEATHER_MID)
        put(img, 20, 19 + dy, C_LEATHER_LIGHT)
        put(img, 20, 20 + dy, C_LEATHER_DARK)

        -- Punho e Pomo esculpido de ouro
        local swordX = 22
        local swordBaseY = 20 + dy
        put(img, swordX, swordBaseY + 1, C_GOLD_DARK)
        put(img, swordX, swordBaseY + 2, C_GOLD_LIGHT) -- Pomo esférico
        put(img, swordX, swordBaseY + 3, C_GOLD_DARK)

        -- Cabo de couro trançado
        put(img, swordX, swordBaseY, C_LEATHER_DARK)
        put(img, swordX, swordBaseY - 1, C_LEATHER_MID)

        -- Guarda de Ouro Alada
        local guardY = swordBaseY - 2
        put(img, swordX - 2, guardY, C_GOLD_DARK)
        put(img, swordX - 1, guardY, C_GOLD_MID)
        put(img, swordX,     guardY, C_GOLD_SPEC)
        put(img, swordX + 1, guardY, C_GOLD_LIGHT)
        put(img, swordX + 2, guardY, C_GOLD_MID)
        put(img, swordX + 3, guardY, C_GOLD_DARK)

        -- Lâmina Larga Polida com Fio de Luz Especular
        for y = 3 + dy, guardY - 1 do
            put(img, swordX - 1, y, C_BLADE_DARK)
            put(img, swordX,     y, C_BLADE_MID)
            put(img, swordX + 1, y, C_BLADE_LIGHT)
            put(img, swordX + 2, y, C_BLADE_SPEC)
        end
        -- Ponta Afiada da Espada
        put(img, swordX,     2 + dy, C_BLADE_LIGHT)
        put(img, swordX + 1, 2 + dy, C_BLADE_SPEC)
        put(img, swordX + 1, 1 + dy, C_BLADE_SPEC)

    else
        -- Postura de Combate (Frame 5 e 6: Espada empunhada com ambas as mãos à frente)
        local hx = 20
        local hy = 18 + dy
        put(img, hx, hy, C_LEATHER_LIGHT)
        put(img, hx + 1, hy, C_LEATHER_MID)
        put(img, hx, hy + 1, C_LEATHER_DARK)

        -- Guarda de Ouro inclinada
        put(img, hx + 1, hy - 1, C_GOLD_LIGHT)
        put(img, hx + 2, hy - 1, C_GOLD_SPEC)
        put(img, hx + 3, hy - 1, C_GOLD_LIGHT)

        -- Lâmina projetada diagonalmente cortando o espaço
        local bladePts = {
            {hx + 3, hy - 2},
            {hx + 4, hy - 3},
            {hx + 5, hy - 4},
            {hx + 6, hy - 5},
            {hx + 7, hy - 6},
            {hx + 8, hy - 7},
            {hx + 9, hy - 8},
            {hx + 10, hy - 9},
        }
        for _, pt in ipairs(bladePts) do
            put(img, pt[1], pt[2], C_BLADE_DARK)
            put(img, pt[1] + 1, pt[2], C_BLADE_LIGHT)
            put(img, pt[1] + 1, pt[2] - 1, C_BLADE_SPEC)
        end
        -- Ponto de luz no ápice da espada
        put(img, hx + 11, hy - 10, C_BLADE_SPEC)
        put(img, hx + 12, hy - 10, C_BLADE_SPEC)

        -- Brilho de energia na lâmina pronta para golpear
        put(img, hx + 7, hy - 8, rgba(210, 240, 255, 220))
        put(img, hx + 8, hy - 9, rgba(255, 255, 255, 255))
    end
end

-- Gerar os 6 frames com animações fluidas
-- Frame 1: Idle Base (dy = 0, capa normal)
drawWarriorFrame(1, 0, 0, 0, false)

-- Frame 2: Idle Subida de Respiração (dy = -1, tronco sobe, capa leve)
drawWarriorFrame(2, -1, 0, 0, false)

-- Frame 3: Idle Pico da Respiração + Brisa (dy = -1, capa ondula 1px)
drawWarriorFrame(3, -1, -1, 0, false)

-- Frame 4: Idle Descida Suave (dy = 0, capa retornando)
drawWarriorFrame(4, 0, 0, 0, false)

-- Frame 5: Pose de Combate 1 (Base aberta firme, lâmina erguida em guarda)
drawWarriorFrame(5, 0, 0, 1, true)

-- Frame 6: Pose de Combate 2 (Micro-pulso de tensão e reflexo cintilante na lâmina)
drawWarriorFrame(6, 1, -1, 1, true)

-- Salvar nativo .aseprite
spr:saveAs("c:\\Users\\igorm\\OneDrive\\Documents\\GitHub\\MyriadTalesWeb\\src\\assets\\characters\\warrior_pro.aseprite")
print("Warrior Pro .aseprite gerado com sucesso!")
