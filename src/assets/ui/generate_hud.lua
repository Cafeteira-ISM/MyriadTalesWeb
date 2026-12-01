-- Script Lua para gerar a HUD Action Bar 16-bit Dark Fantasy no Aseprite
local width = 384
local height = 64

local spr = Sprite(width, height, ColorMode.RGB)
spr.filename = "c:\\Users\\igorm\\OneDrive\\Documents\\GitHub\\MyriadTalesWeb\\src\\assets\\ui\\hud_action_bar.aseprite"

local img = spr.cels[1].image

-- Funcoes auxiliares de cor
local function rgba(r, g, b, a)
    a = a or 255
    return Color{r=r, g=g, b=b, a=a}
end

local function put(x, y, c)
    if x >= 0 and x < width and y >= 0 and y < height then
        img:drawPixel(x, y, c)
    end
end

local function drawRect(x0, y0, w, h, c)
    for y = y0, y0 + h - 1 do
        for x = x0, x0 + w - 1 do
            put(x, y, c)
        end
    end
end

-- Paleta Dark Fantasy
local C_TRANS = rgba(0,0,0,0)

-- Ferro e Pedra
local C_BLACK = rgba(10, 8, 12)
local C_OUTLINE_IRON = rgba(22, 20, 26)
local C_IRON_DARKEST = rgba(30, 28, 36)
local C_IRON_DARK = rgba(44, 42, 54)
local C_IRON_MID = rgba(62, 60, 74)
local C_IRON_LIGHT = rgba(86, 84, 102)
local C_IRON_HIGHLIGHT = rgba(120, 118, 140)

local C_SLOT_BG = rgba(16, 14, 20)
local C_SLOT_INNER_SHADOW = rgba(10, 9, 14)
local C_SLOT_BORDER_DARK = rgba(28, 25, 34)
local C_SLOT_BORDER_MID = rgba(55, 52, 66)
local C_SLOT_BORDER_LIGHT = rgba(90, 86, 108)

-- Dourado / Bronze / Ouro Nobre Envelhecido
local C_GOLD_DARKEST = rgba(48, 28, 10)
local C_GOLD_DARK = rgba(92, 58, 20)
local C_GOLD_MID = rgba(158, 108, 38)
local C_GOLD_LIGHT = rgba(214, 162, 62)
local C_GOLD_BRIGHT = rgba(250, 218, 112)
local C_GOLD_SPECULAR = rgba(255, 248, 200)

-- Orbe de Vida (Vermelho Carmesim / Vinho Profundo / Escarlate / Destaques)
local C_LIFE_OUTLINE = rgba(28, 6, 12)
local C_LIFE_DARKEST = rgba(52, 10, 18)
local C_LIFE_DARK = rgba(96, 16, 26)
local C_LIFE_MID = rgba(154, 26, 36)
local C_LIFE_LIGHT = rgba(206, 42, 48)
local C_LIFE_BRIGHT = rgba(244, 78, 70)
local C_LIFE_SPEC = rgba(255, 170, 160)
local C_LIFE_WHITE = rgba(255, 235, 235)

-- Orbe de Mana (Azul Safira / Cobalto / Ciano Mistico / Destaques)
local C_MANA_OUTLINE = rgba(8, 12, 32)
local C_MANA_DARKEST = rgba(14, 22, 58)
local C_MANA_DARK = rgba(20, 42, 104)
local C_MANA_MID = rgba(28, 74, 160)
local C_MANA_LIGHT = rgba(42, 122, 218)
local C_MANA_BRIGHT = rgba(72, 178, 248)
local C_MANA_SPEC = rgba(162, 224, 255)
local C_MANA_WHITE = rgba(235, 250, 255)

-- Pedra Escura / Esculturas (Gárgula e Anjo Encapuzado)
local C_STONE_DARKEST = rgba(18, 17, 24)
local C_STONE_DARK = rgba(32, 30, 42)
local C_STONE_MID = rgba(50, 48, 64)
local C_STONE_LIGHT = rgba(74, 72, 92)
local C_STONE_BRIGHT = rgba(106, 104, 128)

---------------------------------------------------------
-- 1. BASE CENTRAL EM FERRO FORJADO E PEDRA CHANFRADA
---------------------------------------------------------
local barLeft = 58
local barRight = 325
local barTop = 18
local barBottom = 60

-- Placa de fundo da barra
for y = barTop, barBottom do
    for x = barLeft, barRight do
        put(x, y, C_IRON_DARKEST)
    end
end

-- Bordas chanfradas decorativas da barra central
for x = barLeft, barRight do
    put(x, barTop, C_OUTLINE_IRON)
    put(x, barTop + 1, C_IRON_LIGHT)
    put(x, barTop + 2, C_IRON_MID)
    put(x, barBottom - 1, C_IRON_DARK)
    put(x, barBottom, C_OUTLINE_IRON)
end
for y = barTop, barBottom do
    put(barLeft, y, C_OUTLINE_IRON)
    put(barLeft + 1, y, C_IRON_MID)
    put(barRight - 1, y, C_IRON_DARK)
    put(barRight, y, C_OUTLINE_IRON)
end

-- Filete superior em relevo gótico metálico
for x = barLeft + 4, barRight - 4 do
    if x % 8 < 4 then
        put(x, barTop + 3, C_GOLD_DARK)
        put(x, barTop + 4, C_GOLD_MID)
    else
        put(x, barTop + 3, C_IRON_DARK)
        put(x, barTop + 4, C_IRON_MID)
    end
end

---------------------------------------------------------
-- 2. SLOTS DE HABILIDADE (8 SLOTS COM MOLDURA RICA)
---------------------------------------------------------
-- Grupos:
-- Slots 1, 2: Pocoes (Q: Vida, E: Mana) [x: 64, 90]
-- Slots 3, 4, 5, 6: Habilidades Principais (1, 2, 3, 4) [x: 122, 148, 174, 200]
-- Slots 7, 8: Auras / Mouse (LMB, RMB) [x: 232, 258] (ajustado para caber perfeitamente no centro)

local slotPositions = {
    { x = 66,  y = 24, w = 22, h = 22, label = "Q", type = "pot_hp" },
    { x = 92,  y = 24, w = 22, h = 22, label = "E", type = "pot_mp" },
    { x = 126, y = 22, w = 26, h = 26, label = "1", type = "skill" },
    { x = 156, y = 22, w = 26, h = 26, label = "2", type = "skill" },
    { x = 186, y = 22, w = 26, h = 26, label = "3", type = "skill" },
    { x = 216, y = 22, w = 26, h = 26, label = "4", type = "skill" },
    { x = 250, y = 24, w = 22, h = 22, label = "M1", type = "mouse" },
    { x = 276, y = 24, w = 22, h = 22, label = "M2", type = "mouse" },
}

-- Divisores góticos ornamentais de ferro/ouro entre grupos
local function drawDivider(x, y1, y2)
    for y = y1, y2 do
        put(x - 1, y, C_OUTLINE_IRON)
        put(x, y, (y % 4 == 0) and C_GOLD_LIGHT or C_IRON_LIGHT)
        put(x + 1, y, C_IRON_DARKEST)
    end
    -- Losango ornamental no centro
    local midY = math.floor((y1 + y2) / 2)
    put(x, midY - 2, C_GOLD_BRIGHT)
    put(x - 1, midY - 1, C_GOLD_MID)
    put(x, midY - 1, C_GOLD_SPECULAR)
    put(x + 1, midY - 1, C_GOLD_MID)
    put(x - 2, midY, C_GOLD_DARK)
    put(x - 1, midY, C_GOLD_LIGHT)
    put(x, midY, C_GOLD_SPECULAR)
    put(x + 1, midY, C_GOLD_LIGHT)
    put(x + 2, midY, C_GOLD_DARK)
    put(x - 1, midY + 1, C_GOLD_MID)
    put(x, midY + 1, C_GOLD_SPECULAR)
    put(x + 1, midY + 1, C_GOLD_MID)
    put(x, midY + 2, C_GOLD_BRIGHT)
end

drawDivider(119, 21, 50)
drawDivider(245, 21, 50)

-- Desenho dos slots
for _, slot in ipairs(slotPositions) do
    local sx, sy, sw, sh = slot.x, slot.y, slot.w, slot.h

    -- Borda externa chanfrada com cantos góticos
    -- Fundo do slot
    for y = sy, sy + sh - 1 do
        for x = sx, sx + sw - 1 do
            put(x, y, C_SLOT_BG)
        end
    end

    -- Moldura chanfrada externa (3 tons + cantos)
    for x = sx - 2, sx + sw + 1 do
        put(x, sy - 2, C_OUTLINE_IRON)
        put(x, sy - 1, C_IRON_LIGHT)
        put(x, sy + sh, C_IRON_DARKEST)
        put(x, sy + sh + 1, C_OUTLINE_IRON)
    end
    for y = sy - 2, sy + sh + 1 do
        put(sx - 2, y, C_OUTLINE_IRON)
        put(sx - 1, y, C_IRON_LIGHT)
        put(sx + sw, y, C_IRON_DARKEST)
        put(sx + sw + 1, y, C_OUTLINE_IRON)
    end

    -- Cantos ornamentais em ouro/ferro
    put(sx - 2, sy - 2, C_GOLD_MID)
    put(sx - 1, sy - 2, C_GOLD_LIGHT)
    put(sx - 2, sy - 1, C_GOLD_LIGHT)
    put(sx - 1, sy - 1, C_GOLD_SPECULAR)

    put(sx + sw + 1, sy - 2, C_GOLD_MID)
    put(sx + sw, sy - 2, C_GOLD_LIGHT)
    put(sx + sw + 1, sy - 1, C_GOLD_LIGHT)
    put(sx + sw, sy - 1, C_GOLD_SPECULAR)

    put(sx - 2, sy + sh + 1, C_GOLD_DARK)
    put(sx - 1, sy + sh, C_GOLD_MID)
    put(sx + sw + 1, sy + sh + 1, C_GOLD_DARK)
    put(sx + sw, sy + sh, C_GOLD_MID)

    -- Sombra interna do slot para profundidade ARPG
    for x = sx, sx + sw - 1 do
        put(x, sy, C_SLOT_INNER_SHADOW)
        put(x, sy + 1, rgba(13, 11, 16))
    end
    for y = sy, sy + sh - 1 do
        put(sx, y, C_SLOT_INNER_SHADOW)
        put(sx + 1, y, rgba(13, 11, 16))
    end

    -- Se for skill principal, adicionar leve gema / detalhe no topo da moldura
    if slot.type == "skill" then
        put(sx + math.floor(sw/2), sy - 2, C_GOLD_SPECULAR)
        put(sx + math.floor(sw/2) - 1, sy - 2, C_GOLD_BRIGHT)
        put(sx + math.floor(sw/2) + 1, sy - 2, C_GOLD_BRIGHT)
    end

    -- Se for poção, desenhar ícone rústico de frasco
    if slot.type == "pot_hp" then
        -- Frasco vermelho estilizado 16-bit
        local cx = sx + math.floor(sw/2)
        local cy = sy + math.floor(sh/2) + 1
        -- Vidro / gargalo
        put(cx - 1, cy - 6, C_STONE_LIGHT)
        put(cx, cy - 6, C_STONE_BRIGHT)
        put(cx + 1, cy - 6, C_STONE_LIGHT)
        put(cx, cy - 5, C_IRON_LIGHT)
        -- Corpo do frasco
        for dy = -4, 4 do
            local rw = (dy >= -2 and dy <= 2) and 4 or 3
            if dy == 4 then rw = 2 end
            for dx = -rw, rw do
                put(cx + dx, cy + dy, C_LIFE_DARKEST)
            end
        end
        -- Líquido vermelho rubi
        for dy = -1, 3 do
            local rw = (dy >= -1 and dy <= 2) and 3 or 2
            for dx = -rw, rw do
                local c = C_LIFE_MID
                if dx < 0 and dy <= 1 then c = C_LIFE_BRIGHT
                elseif dx == 0 and dy == 0 then c = C_LIFE_LIGHT
                elseif dx > 1 or dy == 3 then c = C_LIFE_DARK
                end
                put(cx + dx, cy + dy, c)
            end
        end
        -- Brilho especular no vidro
        put(cx - 2, cy - 2, C_LIFE_SPEC)
        put(cx - 2, cy - 1, C_LIFE_WHITE)
        put(cx - 1, cy - 2, C_LIFE_WHITE)

    elseif slot.type == "pot_mp" then
        -- Frasco azul estirado estilizado
        local cx = sx + math.floor(sw/2)
        local cy = sy + math.floor(sh/2) + 1
        put(cx - 1, cy - 6, C_STONE_LIGHT)
        put(cx, cy - 6, C_STONE_BRIGHT)
        put(cx + 1, cy - 6, C_STONE_LIGHT)
        put(cx, cy - 5, C_IRON_LIGHT)
        for dy = -4, 4 do
            local rw = (dy >= -2 and dy <= 2) and 4 or 3
            if dy == 4 then rw = 2 end
            for dx = -rw, rw do
                put(cx + dx, cy + dy, C_MANA_DARKEST)
            end
        end
        for dy = -1, 3 do
            local rw = (dy >= -1 and dy <= 2) and 3 or 2
            for dx = -rw, rw do
                local c = C_MANA_MID
                if dx < 0 and dy <= 1 then c = C_MANA_BRIGHT
                elseif dx == 0 and dy == 0 then c = C_MANA_LIGHT
                elseif dx > 1 or dy == 3 then c = C_MANA_DARK
                end
                put(cx + dx, cy + dy, c)
            end
        end
        put(cx - 2, cy - 2, C_MANA_SPEC)
        put(cx - 2, cy - 1, C_MANA_WHITE)
        put(cx - 1, cy - 2, C_MANA_WHITE)
    end
end

---------------------------------------------------------
-- 3. BARRA INFERIOR DE EXPERIÊNCIA (XP) / PROGRESSO DOURADA
---------------------------------------------------------
local xpY = 53
local xpLeft = barLeft + 8
local xpRight = barRight - 8
local xpH = 4

-- Canaleta da barra de XP (recesso escuro de ferro)
for y = xpY - 1, xpY + xpH do
    for x = xpLeft - 2, xpRight + 2 do
        put(x, y, C_OUTLINE_IRON)
    end
end

for x = xpLeft - 1, xpRight + 1 do
    put(x, xpY - 1, C_IRON_DARKEST)
    put(x, xpY + xpH, C_IRON_DARK)
end

-- Preenchimento dourado da barra de XP (aprox 68% cheia para visual dinâmico)
local xpFillWidth = math.floor((xpRight - xpLeft) * 0.72)
for x = xpLeft, xpRight do
    if x <= xpLeft + xpFillWidth then
        put(x, xpY, C_GOLD_BRIGHT)
        put(x, xpY + 1, C_GOLD_SPECULAR)
        put(x, xpY + 2, C_GOLD_LIGHT)
        put(x, xpY + 3, C_GOLD_DARK)
        -- Brilho / pulso dourado em intervalos
        if x % 16 == 0 then
            put(x, xpY + 1, rgba(255, 255, 240))
        end
    else
        -- Parte vazia da canaleta
        put(x, xpY, rgba(14, 12, 18))
        put(x, xpY + 1, rgba(20, 18, 24))
        put(x, xpY + 2, rgba(24, 22, 30))
        put(x, xpY + 3, rgba(16, 14, 20))
    end
end

-- Marcadores métricos góticos na barra de XP (10 divisões)
local numSegments = 10
for i = 1, numSegments - 1 do
    local mx = math.floor(xpLeft + (xpRight - xpLeft) * (i / numSegments))
    put(mx, xpY - 1, C_GOLD_MID)
    put(mx, xpY, C_OUTLINE_IRON)
    put(mx, xpY + 1, C_OUTLINE_IRON)
    put(mx, xpY + 2, C_OUTLINE_IRON)
    put(mx, xpY + 3, C_OUTLINE_IRON)
    put(mx, xpY + 4, C_GOLD_MID)
end


---------------------------------------------------------
-- 4. ORBES ESFÉRICOS (VIDA E MANA) COM BRILHO 3D
---------------------------------------------------------
local lifeOrb = { cx = 33, cy = 34, r = 24 }
local manaOrb = { cx = 351, cy = 34, r = 24 }

local function drawOrb(cx, cy, r, colors)
    -- Base do orbe: círculo perfeito preenchido com shading esférico
    for y = cy - r - 2, cy + r + 2 do
        for x = cx - r - 2, cx + r + 2 do
            local dx = x - cx
            local dy = y - cy
            local dist = math.sqrt(dx*dx + dy*dy)

            if dist <= r then
                -- Efeito esférico 3D: luz vem do topo-esquerdo (-0.35, -0.45)
                local nx = dx / r
                local ny = dy / r
                local nz2 = 1.0 - (nx*nx + ny*ny)
                local nz = (nz2 > 0) and math.sqrt(nz2) or 0

                -- Vetor de luz primária
                local lx, ly, lz = -0.4, -0.45, 0.79
                local dot = nx*lx + ny*ly + nz*lz
                if dot < 0 then dot = 0 end

                -- Fresnel / Glow nas bordas internas
                local edgeFactor = 1.0 - nz

                -- Cor calculada por faixas de intensidade (pixel art limpo sem dither ruidoso)
                local c = colors.darkest
                if dot > 0.82 then
                    c = colors.spec
                elseif dot > 0.65 then
                    c = colors.bright
                elseif dot > 0.45 then
                    c = colors.light
                elseif dot > 0.25 then
                    c = colors.mid
                elseif dot > 0.10 then
                    c = colors.dark
                else
                    c = colors.darkest
                end

                -- Brilho interno na parte inferior (refletido pelo fluido mágico)
                if ny > 0.3 and nz > 0.2 and dist < r - 2 then
                    if dot < 0.35 then
                        c = colors.mid
                    end
                end

                -- Reflexo de borda suave (rim light)
                if dist >= r - 1.5 and dist <= r then
                    c = colors.mid
                end

                put(x, y, c)
            elseif dist <= r + 1.2 then
                -- Contorno escuro anti-vazamento do orbe
                put(x, y, colors.outline)
            end
        end
    end

    -- Reflexo especular nítido no canto superior esquerdo (brilho de vidro curvo)
    local hx = cx - math.floor(r * 0.42)
    local hy = cy - math.floor(r * 0.45)
    -- Grande brilho principal
    put(hx, hy, colors.white)
    put(hx + 1, hy, colors.white)
    put(hx, hy + 1, colors.white)
    put(hx - 1, hy, colors.spec)
    put(hx + 2, hy, colors.spec)
    put(hx, hy - 1, colors.spec)
    put(hx, hy + 2, colors.spec)
    put(hx + 1, hy + 1, colors.spec)
    put(hx + 2, hy + 1, colors.bright)
    put(hx + 1, hy + 2, colors.bright)

    -- Segundo reflexo secundário menor
    put(hx + 5, hy - 2, colors.spec)
    put(hx + 6, hy - 2, colors.white)
    put(hx + 7, hy - 2, colors.spec)
end

drawOrb(lifeOrb.cx, lifeOrb.cy, lifeOrb.r, {
    outline = C_LIFE_OUTLINE,
    darkest = C_LIFE_DARKEST,
    dark = C_LIFE_DARK,
    mid = C_LIFE_MID,
    light = C_LIFE_LIGHT,
    bright = C_LIFE_BRIGHT,
    spec = C_LIFE_SPEC,
    white = C_LIFE_WHITE
})

drawOrb(manaOrb.cx, manaOrb.cy, manaOrb.r, {
    outline = C_MANA_OUTLINE,
    darkest = C_MANA_DARKEST,
    dark = C_MANA_DARK,
    mid = C_MANA_MID,
    light = C_MANA_LIGHT,
    bright = C_MANA_BRIGHT,
    spec = C_MANA_SPEC,
    white = C_MANA_WHITE
})

---------------------------------------------------------
-- 5. ESCULTURA EM PEDRA: GÁRGULA / DEMÔNIO (ORBE ESQUERDO)
---------------------------------------------------------
-- A escultura envolve a base, lado esquerdo e topo do orbe de vida
-- Chifre esquerdo superior, garras abraçando o orbe, pedestal em pedra com cinzelamento

-- Pedestal de sustentação (abaixo do orbe)
for y = 48, 63 do
    local halfW = math.floor((y - 48) * 1.4) + 12
    for x = lifeOrb.cx - halfW, lifeOrb.cx + halfW do
        if x < barLeft + 8 then
            local c = C_STONE_DARK
            if y == 48 or y == 56 or y == 63 then c = C_STONE_LIGHT end
            if x == lifeOrb.cx - halfW or x == lifeOrb.cx + halfW then c = C_STONE_DARKEST end
            if y >= 50 and y <= 54 and math.abs(x - lifeOrb.cx) < 8 then c = C_STONE_MID end
            put(x, y, c)
        end
    end
end
-- Detalhe dourado no anel de engate do pedestal
for x = lifeOrb.cx - 16, lifeOrb.cx + 16 do
    put(x, 50, C_GOLD_DARK)
    put(x, 51, C_GOLD_MID)
    put(x, 52, C_GOLD_DARKEST)
end

-- Chifre curvado e asa de gárgula contornando o orbe à esquerda (x: 2 a 24, y: 4 a 45)
local gargoylePixels = {
    -- Chifre superior esquerdo arqueado
    {x=14, y=4, c=C_STONE_BRIGHT}, {x=15, y=4, c=C_STONE_BRIGHT},
    {x=13, y=5, c=C_STONE_LIGHT}, {x=14, y=5, c=C_STONE_BRIGHT}, {x=15, y=5, c=C_STONE_LIGHT},
    {x=12, y=6, c=C_STONE_DARKEST}, {x=13, y=6, c=C_STONE_LIGHT}, {x=14, y=6, c=C_STONE_BRIGHT}, {x=15, y=6, c=C_STONE_DARK},
    {x=11, y=7, c=C_STONE_DARKEST}, {x=12, y=7, c=C_STONE_LIGHT}, {x=13, y=7, c=C_STONE_LIGHT}, {x=14, y=7, c=C_STONE_DARK},
    {x=10, y=8, c=C_STONE_DARKEST}, {x=11, y=8, c=C_STONE_LIGHT}, {x=12, y=8, c=C_STONE_MID}, {x=13, y=8, c=C_STONE_DARK},
    {x=9,  y=9, c=C_STONE_DARKEST}, {x=10, y=9, c=C_STONE_LIGHT}, {x=11, y=9, c=C_STONE_MID}, {x=12, y=9, c=C_STONE_DARK},
    {x=8,  y=10, c=C_STONE_DARKEST}, {x=9,  y=10, c=C_STONE_LIGHT}, {x=10, y=10, c=C_STONE_MID},
    {x=7,  y=11, c=C_STONE_DARKEST}, {x=8,  y=11, c=C_STONE_LIGHT}, {x=9,  y=11, c=C_STONE_MID},
    {x=7,  y=12, c=C_STONE_DARKEST}, {x=8,  y=12, c=C_STONE_LIGHT}, {x=9,  y=12, c=C_STONE_MID},

    -- Cabeça e focinho da gárgula
    {x=5,  y=13, c=C_STONE_DARKEST}, {x=6,  y=13, c=C_STONE_LIGHT}, {x=7,  y=13, c=C_STONE_BRIGHT}, {x=8,  y=13, c=C_STONE_MID},
    {x=4,  y=14, c=C_STONE_DARKEST}, {x=5,  y=14, c=C_STONE_LIGHT}, {x=6,  y=14, c=C_STONE_BRIGHT}, {x=7,  y=14, c=C_STONE_MID},
    {x=3,  y=15, c=C_STONE_DARKEST}, {x=4,  y=15, c=C_STONE_LIGHT}, {x=5,  y=15, c=C_STONE_MID}, {x=6,  y=15, c=C_STONE_DARK},
    -- Olho vermelho carmesim demoníaco da gárgula
    {x=6,  y=16, c=C_LIFE_BRIGHT}, {x=7,  y=16, c=C_LIFE_WHITE}, {x=8,  y=16, c=C_LIFE_DARKEST},
    {x=4,  y=16, c=C_STONE_DARKEST}, {x=5,  y=16, c=C_STONE_MID},
    {x=3,  y=17, c=C_STONE_DARKEST}, {x=4,  y=17, c=C_STONE_LIGHT}, {x=5,  y=17, c=C_STONE_BRIGHT}, {x=6,  y=17, c=C_STONE_MID}, {x=7, y=17, c=C_STONE_DARK},
    -- Mandíbula / presa
    {x=4,  y=18, c=C_STONE_DARKEST}, {x=5,  y=18, c=C_STONE_MID}, {x=6,  y=18, c=C_STONE_BRIGHT}, {x=7,  y=18, c=C_STONE_LIGHT},
    {x=5,  y=19, c=C_STONE_DARKEST}, {x=6,  y=19, c=C_STONE_WHITE or C_STONE_BRIGHT}, {x=7,  y=19, c=C_STONE_DARK},

    -- Asa membranosa arqueada envolvendo o lado esquerdo
    {x=2,  y=20, c=C_STONE_DARKEST}, {x=3,  y=20, c=C_STONE_LIGHT}, {x=4,  y=20, c=C_STONE_MID}, {x=5,  y=20, c=C_STONE_DARK},
    {x=2,  y=21, c=C_STONE_DARKEST}, {x=3,  y=21, c=C_STONE_LIGHT}, {x=4,  y=21, c=C_STONE_MID},
    {x=1,  y=22, c=C_STONE_DARKEST}, {x=2,  y=22, c=C_STONE_LIGHT}, {x=3,  y=22, c=C_STONE_MID},
    {x=1,  y=23, c=C_STONE_DARKEST}, {x=2,  y=23, c=C_STONE_BRIGHT}, {x=3,  y=23, c=C_STONE_MID},
    {x=1,  y=24, c=C_STONE_DARKEST}, {x=2,  y=24, c=C_STONE_LIGHT}, {x=3,  y=24, c=C_STONE_MID},
    {x=1,  y=25, c=C_STONE_DARKEST}, {x=2,  y=25, c=C_STONE_LIGHT}, {x=3,  y=25, c=C_STONE_MID}, {x=4,  y=25, c=C_STONE_DARK},
    {x=2,  y=26, c=C_STONE_DARKEST}, {x=3,  y=26, c=C_STONE_MID}, {x=4,  y=26, c=C_STONE_DARK},
    {x=2,  y=27, c=C_STONE_DARKEST}, {x=3,  y=27, c=C_STONE_LIGHT}, {x=4,  y=27, c=C_STONE_MID},
    {x=3,  y=28, c=C_STONE_DARKEST}, {x=4,  y=28, c=C_STONE_LIGHT}, {x=5,  y=28, c=C_STONE_MID},

    -- Garras de pedra abraçando o orbe frontalmente
    {x=12, y=38, c=C_STONE_DARKEST}, {x=13, y=38, c=C_STONE_MID}, {x=14, y=38, c=C_STONE_LIGHT}, {x=15, y=38, c=C_STONE_BRIGHT},
    {x=13, y=39, c=C_STONE_DARKEST}, {x=14, y=39, c=C_STONE_LIGHT}, {x=15, y=39, c=C_STONE_BRIGHT}, {x=16, y=39, c=C_STONE_DARKEST},
    {x=14, y=40, c=C_STONE_DARKEST}, {x=15, y=40, c=C_STONE_LIGHT}, {x=16, y=40, c=C_STONE_MID},

    {x=18, y=44, c=C_STONE_DARKEST}, {x=19, y=44, c=C_STONE_LIGHT}, {x=20, y=44, c=C_STONE_BRIGHT}, {x=21, y=44, c=C_STONE_DARKEST},
    {x=19, y=45, c=C_STONE_DARKEST}, {x=20, y=45, c=C_STONE_LIGHT}, {x=21, y=45, c=C_STONE_MID},
    {x=24, y=48, c=C_STONE_DARKEST}, {x=25, y=48, c=C_STONE_LIGHT}, {x=26, y=48, c=C_STONE_BRIGHT}, {x=27, y=48, c=C_STONE_DARKEST},
}

for _, p in ipairs(gargoylePixels) do
    put(p.x, p.y, p.c)
end

---------------------------------------------------------
-- 6. ESCULTURA EM PEDRA: ANJO ENCAPUZADO (ORBE DIREITO)
---------------------------------------------------------
-- A escultura envolve a base, lado direito e topo do orbe de mana
-- Capuz sombrio, asas angelicais de pedra estilizadas e mãos segurando o suporte

-- Pedestal de sustentação (abaixo do orbe)
for y = 48, 63 do
    local halfW = math.floor((y - 48) * 1.4) + 12
    for x = manaOrb.cx - halfW, manaOrb.cx + halfW do
        if x > barRight - 8 and x < width then
            local c = C_STONE_DARK
            if y == 48 or y == 56 or y == 63 then c = C_STONE_LIGHT end
            if x == manaOrb.cx - halfW or x == manaOrb.cx + halfW then c = C_STONE_DARKEST end
            if y >= 50 and y <= 54 and math.abs(x - manaOrb.cx) < 8 then c = C_STONE_MID end
            put(x, y, c)
        end
    end
end
-- Detalhe dourado no pedestal direito
for x = manaOrb.cx - 16, manaOrb.cx + 16 do
    put(x, 50, C_GOLD_DARK)
    put(x, 51, C_GOLD_MID)
    put(x, 52, C_GOLD_DARKEST)
end

-- Capuz e asa angelical no orbe direito (espelhado e esculpido)
local angelPixels = {
    -- Topo do capuz / auréola de pedra
    {x=368, y=4, c=C_STONE_BRIGHT}, {x=369, y=4, c=C_STONE_BRIGHT},
    {x=367, y=5, c=C_STONE_LIGHT}, {x=368, y=5, c=C_STONE_BRIGHT}, {x=369, y=5, c=C_STONE_LIGHT},
    {x=366, y=6, c=C_STONE_MID}, {x=367, y=6, c=C_STONE_LIGHT}, {x=368, y=6, c=C_STONE_BRIGHT}, {x=369, y=6, c=C_STONE_DARKEST},
    {x=365, y=7, c=C_STONE_MID}, {x=366, y=7, c=C_STONE_LIGHT}, {x=367, y=7, c=C_STONE_LIGHT}, {x=368, y=7, c=C_STONE_DARKEST},
    {x=365, y=8, c=C_STONE_DARK}, {x=366, y=8, c=C_STONE_MID}, {x=367, y=8, c=C_STONE_LIGHT}, {x=368, y=8, c=C_STONE_DARKEST},

    -- Rosto sombrio dentro do capuz (vazio escuro com leve brilho místico azul nos olhos)
    {x=370, y=9, c=C_STONE_LIGHT}, {x=371, y=9, c=C_STONE_BRIGHT}, {x=372, y=9, c=C_STONE_DARKEST},
    {x=369, y=10, c=C_STONE_LIGHT}, {x=370, y=10, c=C_STONE_DARKEST}, {x=371, y=10, c=C_STONE_DARKEST}, {x=372, y=10, c=C_STONE_DARKEST},
    {x=368, y=11, c=C_STONE_LIGHT}, {x=369, y=11, c=C_STONE_DARKEST}, {x=370, y=11, c=C_MANA_BRIGHT}, {x=371, y=11, c=C_STONE_DARKEST},
    {x=368, y=12, c=C_STONE_MID}, {x=369, y=12, c=C_STONE_DARKEST}, {x=370, y=12, c=C_STONE_DARKEST}, {x=371, y=12, c=C_STONE_MID},
    {x=369, y=13, c=C_STONE_LIGHT}, {x=370, y=13, c=C_STONE_MID}, {x=371, y=13, c=C_STONE_BRIGHT}, {x=372, y=13, c=C_STONE_LIGHT},

    -- Dobras da túnica / manto sagrado descendo pela lateral
    {x=373, y=14, c=C_STONE_LIGHT}, {x=374, y=14, c=C_STONE_BRIGHT}, {x=375, y=14, c=C_STONE_MID},
    {x=374, y=15, c=C_STONE_LIGHT}, {x=375, y=15, c=C_STONE_BRIGHT}, {x=376, y=15, c=C_STONE_DARK},
    {x=374, y=16, c=C_STONE_MID}, {x=375, y=16, c=C_STONE_LIGHT}, {x=376, y=16, c=C_STONE_BRIGHT}, {x=377, y=16, c=C_STONE_DARKEST},

    -- Asa de anjo emplumada contornando a lateral direita
    {x=377, y=17, c=C_STONE_LIGHT}, {x=378, y=17, c=C_STONE_BRIGHT}, {x=379, y=17, c=C_STONE_DARKEST},
    {x=377, y=18, c=C_STONE_MID}, {x=378, y=18, c=C_STONE_LIGHT}, {x=379, y=18, c=C_STONE_BRIGHT}, {x=380, y=18, c=C_STONE_DARKEST},
    {x=378, y=19, c=C_STONE_LIGHT}, {x=379, y=19, c=C_STONE_BRIGHT}, {x=380, y=19, c=C_STONE_DARKEST},
    {x=378, y=20, c=C_STONE_MID}, {x=379, y=20, c=C_STONE_LIGHT}, {x=380, y=20, c=C_STONE_BRIGHT}, {x=381, y=20, c=C_STONE_DARKEST},
    {x=378, y=21, c=C_STONE_DARK}, {x=379, y=21, c=C_STONE_LIGHT}, {x=380, y=21, c=C_STONE_MID}, {x=381, y=21, c=C_STONE_DARKEST},
    {x=379, y=22, c=C_STONE_MID}, {x=380, y=22, c=C_STONE_LIGHT}, {x=381, y=22, c=C_STONE_BRIGHT}, {x=382, y=22, c=C_STONE_DARKEST},
    {x=379, y=23, c=C_STONE_DARK}, {x=380, y=23, c=C_STONE_MID}, {x=381, y=23, c=C_STONE_LIGHT}, {x=382, y=23, c=C_STONE_DARKEST},
    {x=378, y=24, c=C_STONE_MID}, {x=379, y=24, c=C_STONE_LIGHT}, {x=380, y=24, c=C_STONE_BRIGHT}, {x=381, y=24, c=C_STONE_DARKEST},
    {x=378, y=25, c=C_STONE_LIGHT}, {x=379, y=25, c=C_STONE_MID}, {x=380, y=25, c=C_STONE_DARK},
    {x=377, y=26, c=C_STONE_MID}, {x=378, y=26, c=C_STONE_LIGHT}, {x=379, y=26, c=C_STONE_MID},

    -- Mãos esculpidas em prece/abraço envolvendo a esfera de mana
    {x=368, y=38, c=C_STONE_BRIGHT}, {x=369, y=38, c=C_STONE_LIGHT}, {x=370, y=38, c=C_STONE_MID}, {x=371, y=38, c=C_STONE_DARKEST},
    {x=366, y=39, c=C_STONE_DARKEST}, {x=367, y=39, c=C_STONE_BRIGHT}, {x=368, y=39, c=C_STONE_LIGHT}, {x=369, y=39, c=C_STONE_DARKEST},
    {x=364, y=40, c=C_STONE_DARKEST}, {x=365, y=40, c=C_STONE_BRIGHT}, {x=366, y=40, c=C_STONE_LIGHT},

    {x=362, y=44, c=C_STONE_DARKEST}, {x=363, y=44, c=C_STONE_BRIGHT}, {x=364, y=44, c=C_STONE_LIGHT}, {x=365, y=44, c=C_STONE_DARKEST},
    {x=360, y=45, c=C_STONE_DARKEST}, {x=361, y=45, c=C_STONE_LIGHT}, {x=362, y=45, c=C_STONE_MID},
    {x=355, y=48, c=C_STONE_DARKEST}, {x=356, y=48, c=C_STONE_BRIGHT}, {x=357, y=48, c=C_STONE_LIGHT}, {x=358, y=48, c=C_STONE_DARKEST},
}

for _, p in ipairs(angelPixels) do
    put(p.x, p.y, p.c)
end

---------------------------------------------------------
-- 7. RÓTULOS DISCRETOS DE TECLAS (Q, E, 1, 2, 3, 4, M1, M2)
---------------------------------------------------------
-- Desenhar mini tipografia pixel 3x5 clássica de RPG nos cantos inferiores dos slots
local font3x5 = {
    ["Q"] = { "111", "101", "101", "111", "001" },
    ["E"] = { "111", "100", "110", "100", "111" },
    ["1"] = { "010", "110", "010", "010", "111" },
    ["2"] = { "111", "001", "111", "100", "111" },
    ["3"] = { "111", "001", "111", "001", "111" },
    ["4"] = { "101", "101", "111", "001", "001" },
    ["M"] = { "101", "111", "101", "101", "101" },
}

local function drawMiniText(text, startX, startY, color, shadowColor)
    local curX = startX
    for i = 1, #text do
        local char = text:sub(i, i)
        local glyph = font3x5[char]
        if glyph then
            for r = 1, 5 do
                local row = glyph[r]
                for c = 1, 3 do
                    if row:sub(c, c) == "1" then
                        if shadowColor then
                            put(curX + c - 1 + 1, startY + r - 1 + 1, shadowColor)
                        end
                        put(curX + c - 1, startY + r - 1, color)
                    end
                end
            end
            curX = curX + 4
        end
    end
end

for _, slot in ipairs(slotPositions) do
    local tx = slot.x + slot.w - 5
    local ty = slot.y + slot.h - 6
    if slot.label == "M1" or slot.label == "M2" then
        tx = slot.x + slot.w - 8
    end
    drawMiniText(slot.label, tx, ty, C_GOLD_LIGHT, C_BLACK)
end

---------------------------------------------------------
-- 8. SALVAR ARQUIVOS (.aseprite e .png)
---------------------------------------------------------
spr:saveAs("c:\\Users\\igorm\\OneDrive\\Documents\\GitHub\\MyriadTalesWeb\\src\\assets\\ui\\hud_action_bar.aseprite")
spr:saveCopyAs("c:\\Users\\igorm\\OneDrive\\Documents\\GitHub\\MyriadTalesWeb\\src\\assets\\ui\\hud_action_bar.png")

print("HUD Dark Fantasy criada com sucesso!")
