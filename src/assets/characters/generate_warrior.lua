-- Script Lua do Aseprite para criar a classe jogável Warrior 16-bit GBA / PMD
local frameWidth = 24
local frameHeight = 32
local frameCount = 8

-- Criar Sprite
local spr = Sprite(frameWidth, frameHeight, ColorMode.RGB)
spr.filename = "c:\\Users\\igorm\\OneDrive\\Documents\\GitHub\\MyriadTalesWeb\\src\\assets\\characters\\warrior.aseprite"

-- Paleta com Hue-Shifting Dark Fantasy / 16-bit GBA
local function rgba(r, g, b, a)
    a = a or 255
    return Color{r=r, g=g, b=b, a=a}
end

-- Pele (sombra fria/pêssego escuro -> highlight creme suave)
local C_SKIN_OUTLINE = rgba(70, 36, 28)
local C_SKIN_SHADOW  = rgba(184, 110, 86)
local C_SKIN_MID     = rgba(232, 168, 132)
local C_SKIN_LIGHT   = rgba(255, 214, 186)

-- Cabelo castanho avermelhado / bandana
local C_HAIR_DARK    = rgba(48, 22, 22)
local C_HAIR_MID     = rgba(112, 48, 38)
local C_HAIR_LIGHT   = rgba(176, 84, 60)
local C_BANDANA      = rgba(200, 36, 48)
local C_BANDANA_DARK = rgba(110, 18, 28)

-- Olhos / Detalhe rosto
local C_EYE          = rgba(24, 20, 36)
local C_EYE_SPEC     = rgba(240, 240, 255)

-- Armadura de Aço e Placas (sombras azuladas/arroxeadas -> luz pura no topo)
local C_STEEL_OUTLINE= rgba(22, 24, 34)
local C_STEEL_DARK   = rgba(46, 52, 70)
local C_STEEL_MID    = rgba(84, 98, 126)
local C_STEEL_LIGHT  = rgba(144, 166, 198)
local C_STEEL_SPEC   = rgba(224, 238, 255)

-- Capa / Túnica Vermelha Carmesim (sombra vinho escuro -> luz viva)
local C_CLOTH_OUTLINE= rgba(40, 10, 20)
local C_CLOTH_DARK   = rgba(98, 16, 32)
local C_CLOTH_MID    = rgba(168, 28, 44)
local C_CLOTH_LIGHT  = rgba(226, 58, 68)

-- Dourado Nobre / Guarda da Espada e Fivelas
local C_GOLD_DARK    = rgba(78, 48, 16)
local C_GOLD_MID     = rgba(178, 126, 36)
local C_GOLD_LIGHT   = rgba(246, 202, 78)
local C_GOLD_SPEC    = rgba(255, 246, 180)

-- Couro / Luvas / Botas / Punho
local C_LEATHER_DARK = rgba(38, 24, 18)
local C_LEATHER_MID  = rgba(84, 52, 36)
local C_LEATHER_LIGHT= rgba(138, 92, 64)

-- Lâmina de Aço da Espada e Arco de Slash VFX
local C_BLADE_DARK   = rgba(60, 72, 94)
local C_BLADE_MID    = rgba(120, 142, 172)
local C_BLADE_LIGHT  = rgba(190, 214, 242)
local C_BLADE_SPEC   = rgba(255, 255, 255)

local C_SLASH_DARK   = rgba(64, 140, 220, 160)
local C_SLASH_MID    = rgba(130, 210, 255, 210)
local C_SLASH_LIGHT  = rgba(210, 245, 255, 245)
local C_SLASH_SPEC   = rgba(255, 255, 255, 255)

-- Adicionar os 8 frames (já temos o frame 1 inicial)
local layer = spr.layers[1]
for i = 2, frameCount do
    local f = spr:newEmptyFrame()
    spr:newCel(layer, f)
end

-- Configurar tags de animação
-- Idle: frames 1 a 4 (120ms cada)
for i = 1, 4 do
    spr.frames[i].duration = 0.12
end
-- Slash: frames 5 a 8 (80ms cada)
for i = 5, 8 do
    spr.frames[i].duration = 0.08
end

local tagIdle = spr:newTag(1, 4)
tagIdle.name = "idle"

local tagSlash = spr:newTag(5, 8)
tagSlash.name = "slash"

-- Função de desenho de pixel seguro
local function put(img, x, y, c)
    if x >= 0 and x < frameWidth and y >= 0 and y < frameHeight then
        img:drawPixel(x, y, c)
    end
end

-- Helper para desenhar listas de pixels
local function drawPixels(img, pixels)
    for _, p in ipairs(pixels) do
        put(img, p[1], p[2], p[3])
    end
end

--------------------------------------------------------------------------------
-- FRAME 1: IDLE 1 (Posição Base Neutra)
--------------------------------------------------------------------------------
local img1 = spr.cels[1].image
do
    local px = {}
    -- Sombra no chão
    for dx = -4, 4 do
        table.insert(px, {11 + dx, 30, rgba(20, 22, 34, 90)})
    end

    -- Capa atrás (visível atrás da cintura e ombro esquerdo)
    for y = 17, 27 do
        table.insert(px, {6, y, C_CLOTH_OUTLINE})
        table.insert(px, {7, y, (y < 23) and C_CLOTH_MID or C_CLOTH_DARK})
        table.insert(px, {8, y, (y < 21) and C_CLOTH_LIGHT or C_CLOTH_MID})
    end

    -- Pernas / Botas de Couro e Placas
    -- Perna esquerda (recuada)
    table.insert(px, {9, 23, C_STEEL_DARK})
    table.insert(px, {10, 23, C_STEEL_MID})
    table.insert(px, {9, 24, C_LEATHER_DARK})
    table.insert(px, {10, 24, C_LEATHER_MID})
    table.insert(px, {8, 25, C_LEATHER_DARK})
    table.insert(px, {9, 25, C_LEATHER_MID})
    table.insert(px, {10, 25, C_LEATHER_LIGHT})
    table.insert(px, {8, 26, C_LEATHER_DARK})
    table.insert(px, {9, 26, C_LEATHER_LIGHT})
    table.insert(px, {10, 26, C_LEATHER_MID})
    table.insert(px, {8, 27, C_LEATHER_DARK})
    table.insert(px, {9, 27, C_LEATHER_MID})
    table.insert(px, {10, 27, C_LEATHER_DARK})
    -- Perna direita (frente)
    table.insert(px, {12, 23, C_STEEL_MID})
    table.insert(px, {13, 23, C_STEEL_LIGHT})
    table.insert(px, {12, 24, C_LEATHER_MID})
    table.insert(px, {13, 24, C_LEATHER_LIGHT})
    table.insert(px, {12, 25, C_LEATHER_MID})
    table.insert(px, {13, 25, C_LEATHER_LIGHT})
    table.insert(px, {14, 25, C_LEATHER_DARK})
    table.insert(px, {12, 26, C_LEATHER_MID})
    table.insert(px, {13, 26, C_LEATHER_LIGHT})
    table.insert(px, {14, 26, C_LEATHER_DARK})
    table.insert(px, {12, 27, C_LEATHER_DARK})
    table.insert(px, {13, 27, C_LEATHER_MID})
    table.insert(px, {14, 27, C_LEATHER_DARK})

    -- Cintura / Cinto com fivela dourada
    for x = 9, 14 do
        table.insert(px, {x, 21, C_LEATHER_DARK})
        table.insert(px, {x, 22, C_LEATHER_MID})
    end
    table.insert(px, {11, 21, C_GOLD_LIGHT})
    table.insert(px, {12, 21, C_GOLD_SPEC})
    table.insert(px, {11, 22, C_GOLD_DARK})
    table.insert(px, {12, 22, C_GOLD_MID})

    -- Peitoral de Placas de Aço
    for y = 16, 20 do
        for x = 8, 14 do
            local c = C_STEEL_MID
            if x <= 9 then c = C_STEEL_DARK
            elseif x == 10 or x == 11 then c = C_STEEL_LIGHT
            elseif x == 12 and y <= 18 then c = C_STEEL_SPEC
            elseif x >= 13 then c = C_STEEL_MID
            end
            table.insert(px, {x, y, c})
        end
    end
    -- Contorno do peitoral
    table.insert(px, {7, 16, C_STEEL_OUTLINE})
    table.insert(px, {7, 17, C_STEEL_OUTLINE})
    table.insert(px, {7, 18, C_STEEL_OUTLINE})
    table.insert(px, {15, 17, C_STEEL_OUTLINE})
    table.insert(px, {15, 18, C_STEEL_OUTLINE})

    -- Ombreira Esquerda (Placa Curva)
    table.insert(px, {7, 14, C_STEEL_LIGHT})
    table.insert(px, {8, 14, C_STEEL_SPEC})
    table.insert(px, {6, 15, C_STEEL_OUTLINE})
    table.insert(px, {7, 15, C_STEEL_LIGHT})
    table.insert(px, {8, 15, C_STEEL_MID})
    table.insert(px, {6, 16, C_STEEL_DARK})

    -- Ombreira Direita
    table.insert(px, {14, 15, C_STEEL_MID})
    table.insert(px, {15, 15, C_STEEL_LIGHT})
    table.insert(px, {16, 15, C_STEEL_OUTLINE})
    table.insert(px, {14, 16, C_STEEL_DARK})
    table.insert(px, {15, 16, C_STEEL_MID})
    table.insert(px, {16, 16, C_STEEL_OUTLINE})

    -- Cabeça e Rosto
    -- Cabelo trás
    for y = 6, 12 do
        table.insert(px, {7, y, C_HAIR_DARK})
        table.insert(px, {8, y, C_HAIR_MID})
    end
    -- Rosto (pele)
    for y = 8, 13 do
        for x = 9, 14 do
            local c = C_SKIN_MID
            if x <= 10 then c = C_SKIN_SHADOW
            elseif x >= 13 and y <= 10 then c = C_SKIN_LIGHT
            end
            table.insert(px, {x, y, c})
        end
    end
    -- Olhos 16-bit com brilho
    table.insert(px, {11, 10, C_EYE})
    table.insert(px, {11, 11, C_EYE})
    table.insert(px, {14, 10, C_EYE})
    table.insert(px, {14, 11, C_EYE})
    table.insert(px, {11, 10, C_EYE_SPEC})
    table.insert(px, {14, 10, C_EYE_SPEC})

    -- Bandana vermelha de guerreiro na testa
    for x = 8, 15 do
        table.insert(px, {x, 7, C_BANDANA_DARK})
        table.insert(px, {x, 8, (x > 11) and C_BANDANA or C_BANDANA_DARK})
    end
    -- Fita da bandana esvoaçando atrás
    table.insert(px, {6, 8, C_BANDANA})
    table.insert(px, {5, 9, C_BANDANA})
    table.insert(px, {4, 10, C_BANDANA_DARK})

    -- Topo do cabelo / mechas heróicas
    table.insert(px, {9, 5, C_HAIR_MID})
    table.insert(px, {10, 4, C_HAIR_LIGHT})
    table.insert(px, {11, 4, C_HAIR_LIGHT})
    table.insert(px, {12, 4, C_HAIR_LIGHT})
    table.insert(px, {13, 5, C_HAIR_MID})
    table.insert(px, {14, 5, C_HAIR_DARK})
    for x = 9, 14 do
        table.insert(px, {x, 6, (x <= 12) and C_HAIR_LIGHT or C_HAIR_MID})
    end
    -- Mecha frontal caída no rosto
    table.insert(px, {10, 7, C_HAIR_LIGHT})
    table.insert(px, {10, 8, C_HAIR_MID})
    table.insert(px, {13, 8, C_HAIR_MID})

    -- Braço direito segurando a espada (empunhadura pronta)
    table.insert(px, {15, 17, C_STEEL_MID})
    table.insert(px, {16, 18, C_LEATHER_MID})
    table.insert(px, {17, 18, C_LEATHER_LIGHT})
    table.insert(px, {17, 19, C_LEATHER_DARK})

    -- Espada de lâmina larga (repousando em ângulo)
    -- Guarda dourada
    table.insert(px, {16, 17, C_GOLD_DARK})
    table.insert(px, {17, 17, C_GOLD_LIGHT})
    table.insert(px, {18, 17, C_GOLD_SPEC})
    table.insert(px, {19, 17, C_GOLD_MID})
    -- Cabo e pomo
    table.insert(px, {17, 20, C_LEATHER_DARK})
    table.insert(px, {17, 21, C_GOLD_MID})
    -- Lâmina de aço apontando para cima/trás
    for y = 6, 16 do
        local x = 18
        table.insert(px, {x - 1, y, C_BLADE_DARK})
        table.insert(px, {x,     y, C_BLADE_LIGHT})
        table.insert(px, {x + 1, y, C_BLADE_SPEC})
    end
    -- Ponta da lâmina
    table.insert(px, {18, 5, C_BLADE_SPEC})

    drawPixels(img1, px)
end

--------------------------------------------------------------------------------
-- FRAME 2: IDLE 2 (Respiração - Subida sutil de 1px no tronco)
--------------------------------------------------------------------------------
local img2 = spr.cels[2].image
do
    local px = {}
    -- Sombra
    for dx = -4, 4 do
        table.insert(px, {11 + dx, 30, rgba(20, 22, 34, 90)})
    end

    -- Capa
    for y = 16, 27 do
        table.insert(px, {6, y, C_CLOTH_OUTLINE})
        table.insert(px, {7, y, (y < 22) and C_CLOTH_MID or C_CLOTH_DARK})
        table.insert(px, {8, y, (y < 20) and C_CLOTH_LIGHT or C_CLOTH_MID})
    end

    -- Pernas
    table.insert(px, {9, 23, C_STEEL_DARK})
    table.insert(px, {10, 23, C_STEEL_MID})
    table.insert(px, {9, 24, C_LEATHER_DARK})
    table.insert(px, {10, 24, C_LEATHER_MID})
    table.insert(px, {8, 25, C_LEATHER_DARK})
    table.insert(px, {9, 25, C_LEATHER_MID})
    table.insert(px, {10, 25, C_LEATHER_LIGHT})
    table.insert(px, {8, 26, C_LEATHER_DARK})
    table.insert(px, {9, 26, C_LEATHER_LIGHT})
    table.insert(px, {10, 26, C_LEATHER_MID})
    table.insert(px, {8, 27, C_LEATHER_DARK})
    table.insert(px, {9, 27, C_LEATHER_MID})
    table.insert(px, {10, 27, C_LEATHER_DARK})

    table.insert(px, {12, 23, C_STEEL_MID})
    table.insert(px, {13, 23, C_STEEL_LIGHT})
    table.insert(px, {12, 24, C_LEATHER_MID})
    table.insert(px, {13, 24, C_LEATHER_LIGHT})
    table.insert(px, {12, 25, C_LEATHER_MID})
    table.insert(px, {13, 25, C_LEATHER_LIGHT})
    table.insert(px, {14, 25, C_LEATHER_DARK})
    table.insert(px, {12, 26, C_LEATHER_MID})
    table.insert(px, {13, 26, C_LEATHER_LIGHT})
    table.insert(px, {14, 26, C_LEATHER_DARK})
    table.insert(px, {12, 27, C_LEATHER_DARK})
    table.insert(px, {13, 27, C_LEATHER_MID})
    table.insert(px, {14, 27, C_LEATHER_DARK})

    -- Tronco subindo 1 pixel (y-1)
    local dy = -1

    for x = 9, 14 do
        table.insert(px, {x, 21 + dy, C_LEATHER_DARK})
        table.insert(px, {x, 22 + dy, C_LEATHER_MID})
    end
    table.insert(px, {11, 21 + dy, C_GOLD_LIGHT})
    table.insert(px, {12, 21 + dy, C_GOLD_SPEC})
    table.insert(px, {11, 22 + dy, C_GOLD_DARK})
    table.insert(px, {12, 22 + dy, C_GOLD_MID})

    for y = 16, 20 do
        for x = 8, 14 do
            local c = C_STEEL_MID
            if x <= 9 then c = C_STEEL_DARK
            elseif x == 10 or x == 11 then c = C_STEEL_LIGHT
            elseif x == 12 and y <= 18 then c = C_STEEL_SPEC
            elseif x >= 13 then c = C_STEEL_MID
            end
            table.insert(px, {x, y + dy, c})
        end
    end
    table.insert(px, {7, 16 + dy, C_STEEL_OUTLINE})
    table.insert(px, {7, 17 + dy, C_STEEL_OUTLINE})
    table.insert(px, {7, 18 + dy, C_STEEL_OUTLINE})
    table.insert(px, {15, 17 + dy, C_STEEL_OUTLINE})
    table.insert(px, {15, 18 + dy, C_STEEL_OUTLINE})

    table.insert(px, {7, 14 + dy, C_STEEL_LIGHT})
    table.insert(px, {8, 14 + dy, C_STEEL_SPEC})
    table.insert(px, {6, 15 + dy, C_STEEL_OUTLINE})
    table.insert(px, {7, 15 + dy, C_STEEL_LIGHT})
    table.insert(px, {8, 15 + dy, C_STEEL_MID})
    table.insert(px, {6, 16 + dy, C_STEEL_DARK})

    table.insert(px, {14, 15 + dy, C_STEEL_MID})
    table.insert(px, {15, 15 + dy, C_STEEL_LIGHT})
    table.insert(px, {16, 15 + dy, C_STEEL_OUTLINE})
    table.insert(px, {14, 16 + dy, C_STEEL_DARK})
    table.insert(px, {15, 16 + dy, C_STEEL_MID})
    table.insert(px, {16, 16 + dy, C_STEEL_OUTLINE})

    for y = 6, 12 do
        table.insert(px, {7, y + dy, C_HAIR_DARK})
        table.insert(px, {8, y + dy, C_HAIR_MID})
    end
    for y = 8, 13 do
        for x = 9, 14 do
            local c = C_SKIN_MID
            if x <= 10 then c = C_SKIN_SHADOW
            elseif x >= 13 and y <= 10 then c = C_SKIN_LIGHT
            end
            table.insert(px, {x, y + dy, c})
        end
    end
    table.insert(px, {11, 10 + dy, C_EYE})
    table.insert(px, {11, 11 + dy, C_EYE})
    table.insert(px, {14, 10 + dy, C_EYE})
    table.insert(px, {14, 11 + dy, C_EYE})
    table.insert(px, {11, 10 + dy, C_EYE_SPEC})
    table.insert(px, {14, 10 + dy, C_EYE_SPEC})

    for x = 8, 15 do
        table.insert(px, {x, 7 + dy, C_BANDANA_DARK})
        table.insert(px, {x, 8 + dy, (x > 11) and C_BANDANA or C_BANDANA_DARK})
    end
    table.insert(px, {6, 8 + dy, C_BANDANA})
    table.insert(px, {5, 8 + dy, C_BANDANA})
    table.insert(px, {4, 9 + dy, C_BANDANA_DARK})

    table.insert(px, {9, 5 + dy, C_HAIR_MID})
    table.insert(px, {10, 4 + dy, C_HAIR_LIGHT})
    table.insert(px, {11, 4 + dy, C_HAIR_LIGHT})
    table.insert(px, {12, 4 + dy, C_HAIR_LIGHT})
    table.insert(px, {13, 5 + dy, C_HAIR_MID})
    table.insert(px, {14, 5 + dy, C_HAIR_DARK})
    for x = 9, 14 do
        table.insert(px, {x, 6 + dy, (x <= 12) and C_HAIR_LIGHT or C_HAIR_MID})
    end
    table.insert(px, {10, 7 + dy, C_HAIR_LIGHT})
    table.insert(px, {10, 8 + dy, C_HAIR_MID})
    table.insert(px, {13, 8 + dy, C_HAIR_MID})

    table.insert(px, {15, 17 + dy, C_STEEL_MID})
    table.insert(px, {16, 18 + dy, C_LEATHER_MID})
    table.insert(px, {17, 18 + dy, C_LEATHER_LIGHT})
    table.insert(px, {17, 19 + dy, C_LEATHER_DARK})

    table.insert(px, {16, 17 + dy, C_GOLD_DARK})
    table.insert(px, {17, 17 + dy, C_GOLD_LIGHT})
    table.insert(px, {18, 17 + dy, C_GOLD_SPEC})
    table.insert(px, {19, 17 + dy, C_GOLD_MID})
    table.insert(px, {17, 20 + dy, C_LEATHER_DARK})
    table.insert(px, {17, 21 + dy, C_GOLD_MID})

    for y = 6, 16 do
        local x = 18
        table.insert(px, {x - 1, y + dy, C_BLADE_DARK})
        table.insert(px, {x,     y + dy, C_BLADE_LIGHT})
        table.insert(px, {x + 1, y + dy, C_BLADE_SPEC})
    end
    table.insert(px, {18, 5 + dy, C_BLADE_SPEC})

    drawPixels(img2, px)
end

--------------------------------------------------------------------------------
-- FRAME 3: IDLE 3 (Pico da Respiração + Brisa na Capa)
--------------------------------------------------------------------------------
local img3 = spr.cels[3].image
do
    local px = {}
    for dx = -4, 4 do
        table.insert(px, {11 + dx, 30, rgba(20, 22, 34, 90)})
    end

    -- Capa ondulando levemente para a esquerda
    for y = 16, 26 do
        table.insert(px, {5, y, C_CLOTH_OUTLINE})
        table.insert(px, {6, y, (y < 21) and C_CLOTH_MID or C_CLOTH_DARK})
        table.insert(px, {7, y, (y < 19) and C_CLOTH_LIGHT or C_CLOTH_MID})
    end

    -- Pernas
    table.insert(px, {9, 23, C_STEEL_DARK})
    table.insert(px, {10, 23, C_STEEL_MID})
    table.insert(px, {9, 24, C_LEATHER_DARK})
    table.insert(px, {10, 24, C_LEATHER_MID})
    table.insert(px, {8, 25, C_LEATHER_DARK})
    table.insert(px, {9, 25, C_LEATHER_MID})
    table.insert(px, {10, 25, C_LEATHER_LIGHT})
    table.insert(px, {8, 26, C_LEATHER_DARK})
    table.insert(px, {9, 26, C_LEATHER_LIGHT})
    table.insert(px, {10, 26, C_LEATHER_MID})
    table.insert(px, {8, 27, C_LEATHER_DARK})
    table.insert(px, {9, 27, C_LEATHER_MID})
    table.insert(px, {10, 27, C_LEATHER_DARK})

    table.insert(px, {12, 23, C_STEEL_MID})
    table.insert(px, {13, 23, C_STEEL_LIGHT})
    table.insert(px, {12, 24, C_LEATHER_MID})
    table.insert(px, {13, 24, C_LEATHER_LIGHT})
    table.insert(px, {12, 25, C_LEATHER_MID})
    table.insert(px, {13, 25, C_LEATHER_LIGHT})
    table.insert(px, {14, 25, C_LEATHER_DARK})
    table.insert(px, {12, 26, C_LEATHER_MID})
    table.insert(px, {13, 26, C_LEATHER_LIGHT})
    table.insert(px, {14, 26, C_LEATHER_DARK})
    table.insert(px, {12, 27, C_LEATHER_DARK})
    table.insert(px, {13, 27, C_LEATHER_MID})
    table.insert(px, {14, 27, C_LEATHER_DARK})

    local dy = -1

    for x = 9, 14 do
        table.insert(px, {x, 21 + dy, C_LEATHER_DARK})
        table.insert(px, {x, 22 + dy, C_LEATHER_MID})
    end
    table.insert(px, {11, 21 + dy, C_GOLD_LIGHT})
    table.insert(px, {12, 21 + dy, C_GOLD_SPEC})
    table.insert(px, {11, 22 + dy, C_GOLD_DARK})
    table.insert(px, {12, 22 + dy, C_GOLD_MID})

    for y = 16, 20 do
        for x = 8, 14 do
            local c = C_STEEL_MID
            if x <= 9 then c = C_STEEL_DARK
            elseif x == 10 or x == 11 then c = C_STEEL_LIGHT
            elseif x == 12 and y <= 18 then c = C_STEEL_SPEC
            elseif x >= 13 then c = C_STEEL_MID
            end
            table.insert(px, {x, y + dy, c})
        end
    end
    table.insert(px, {7, 16 + dy, C_STEEL_OUTLINE})
    table.insert(px, {7, 17 + dy, C_STEEL_OUTLINE})
    table.insert(px, {7, 18 + dy, C_STEEL_OUTLINE})
    table.insert(px, {15, 17 + dy, C_STEEL_OUTLINE})
    table.insert(px, {15, 18 + dy, C_STEEL_OUTLINE})

    table.insert(px, {7, 14 + dy, C_STEEL_LIGHT})
    table.insert(px, {8, 14 + dy, C_STEEL_SPEC})
    table.insert(px, {6, 15 + dy, C_STEEL_OUTLINE})
    table.insert(px, {7, 15 + dy, C_STEEL_LIGHT})
    table.insert(px, {8, 15 + dy, C_STEEL_MID})
    table.insert(px, {6, 16 + dy, C_STEEL_DARK})

    table.insert(px, {14, 15 + dy, C_STEEL_MID})
    table.insert(px, {15, 15 + dy, C_STEEL_LIGHT})
    table.insert(px, {16, 15 + dy, C_STEEL_OUTLINE})
    table.insert(px, {14, 16 + dy, C_STEEL_DARK})
    table.insert(px, {15, 16 + dy, C_STEEL_MID})
    table.insert(px, {16, 16 + dy, C_STEEL_OUTLINE})

    for y = 6, 12 do
        table.insert(px, {7, y + dy, C_HAIR_DARK})
        table.insert(px, {8, y + dy, C_HAIR_MID})
    end
    for y = 8, 13 do
        for x = 9, 14 do
            local c = C_SKIN_MID
            if x <= 10 then c = C_SKIN_SHADOW
            elseif x >= 13 and y <= 10 then c = C_SKIN_LIGHT
            end
            table.insert(px, {x, y + dy, c})
        end
    end
    table.insert(px, {11, 10 + dy, C_EYE})
    table.insert(px, {11, 11 + dy, C_EYE})
    table.insert(px, {14, 10 + dy, C_EYE})
    table.insert(px, {14, 11 + dy, C_EYE})
    table.insert(px, {11, 10 + dy, C_EYE_SPEC})
    table.insert(px, {14, 10 + dy, C_EYE_SPEC})

    for x = 8, 15 do
        table.insert(px, {x, 7 + dy, C_BANDANA_DARK})
        table.insert(px, {x, 8 + dy, (x > 11) and C_BANDANA or C_BANDANA_DARK})
    end
    table.insert(px, {5, 7 + dy, C_BANDANA})
    table.insert(px, {4, 8 + dy, C_BANDANA})
    table.insert(px, {3, 9 + dy, C_BANDANA_DARK})

    table.insert(px, {9, 5 + dy, C_HAIR_MID})
    table.insert(px, {10, 4 + dy, C_HAIR_LIGHT})
    table.insert(px, {11, 4 + dy, C_HAIR_LIGHT})
    table.insert(px, {12, 4 + dy, C_HAIR_LIGHT})
    table.insert(px, {13, 5 + dy, C_HAIR_MID})
    table.insert(px, {14, 5 + dy, C_HAIR_DARK})
    for x = 9, 14 do
        table.insert(px, {x, 6 + dy, (x <= 12) and C_HAIR_LIGHT or C_HAIR_MID})
    end
    table.insert(px, {10, 7 + dy, C_HAIR_LIGHT})
    table.insert(px, {10, 8 + dy, C_HAIR_MID})
    table.insert(px, {13, 8 + dy, C_HAIR_MID})

    table.insert(px, {15, 17 + dy, C_STEEL_MID})
    table.insert(px, {16, 18 + dy, C_LEATHER_MID})
    table.insert(px, {17, 18 + dy, C_LEATHER_LIGHT})
    table.insert(px, {17, 19 + dy, C_LEATHER_DARK})

    table.insert(px, {16, 17 + dy, C_GOLD_DARK})
    table.insert(px, {17, 17 + dy, C_GOLD_LIGHT})
    table.insert(px, {18, 17 + dy, C_GOLD_SPEC})
    table.insert(px, {19, 17 + dy, C_GOLD_MID})
    table.insert(px, {17, 20 + dy, C_LEATHER_DARK})
    table.insert(px, {17, 21 + dy, C_GOLD_MID})

    -- Espada ligeiramente mais brilhante no reflexo
    for y = 6, 16 do
        local x = 18
        table.insert(px, {x - 1, y + dy, C_BLADE_DARK})
        table.insert(px, {x,     y + dy, C_BLADE_LIGHT})
        table.insert(px, {x + 1, y + dy, C_BLADE_SPEC})
    end
    table.insert(px, {18, 5 + dy, C_BLADE_SPEC})

    drawPixels(img3, px)
end

--------------------------------------------------------------------------------
-- FRAME 4: IDLE 4 (Retorno Suave à Base)
--------------------------------------------------------------------------------
local img4 = spr.cels[4].image
do
    local px = {}
    for dx = -4, 4 do
        table.insert(px, {11 + dx, 30, rgba(20, 22, 34, 90)})
    end

    for y = 17, 27 do
        table.insert(px, {6, y, C_CLOTH_OUTLINE})
        table.insert(px, {7, y, (y < 23) and C_CLOTH_MID or C_CLOTH_DARK})
        table.insert(px, {8, y, (y < 21) and C_CLOTH_LIGHT or C_CLOTH_MID})
    end

    table.insert(px, {9, 23, C_STEEL_DARK})
    table.insert(px, {10, 23, C_STEEL_MID})
    table.insert(px, {9, 24, C_LEATHER_DARK})
    table.insert(px, {10, 24, C_LEATHER_MID})
    table.insert(px, {8, 25, C_LEATHER_DARK})
    table.insert(px, {9, 25, C_LEATHER_MID})
    table.insert(px, {10, 25, C_LEATHER_LIGHT})
    table.insert(px, {8, 26, C_LEATHER_DARK})
    table.insert(px, {9, 26, C_LEATHER_LIGHT})
    table.insert(px, {10, 26, C_LEATHER_MID})
    table.insert(px, {8, 27, C_LEATHER_DARK})
    table.insert(px, {9, 27, C_LEATHER_MID})
    table.insert(px, {10, 27, C_LEATHER_DARK})

    table.insert(px, {12, 23, C_STEEL_MID})
    table.insert(px, {13, 23, C_STEEL_LIGHT})
    table.insert(px, {12, 24, C_LEATHER_MID})
    table.insert(px, {13, 24, C_LEATHER_LIGHT})
    table.insert(px, {12, 25, C_LEATHER_MID})
    table.insert(px, {13, 25, C_LEATHER_LIGHT})
    table.insert(px, {14, 25, C_LEATHER_DARK})
    table.insert(px, {12, 26, C_LEATHER_MID})
    table.insert(px, {13, 26, C_LEATHER_LIGHT})
    table.insert(px, {14, 26, C_LEATHER_DARK})
    table.insert(px, {12, 27, C_LEATHER_DARK})
    table.insert(px, {13, 27, C_LEATHER_MID})
    table.insert(px, {14, 27, C_LEATHER_DARK})

    for x = 9, 14 do
        table.insert(px, {x, 21, C_LEATHER_DARK})
        table.insert(px, {x, 22, C_LEATHER_MID})
    end
    table.insert(px, {11, 21, C_GOLD_LIGHT})
    table.insert(px, {12, 21, C_GOLD_SPEC})
    table.insert(px, {11, 22, C_GOLD_DARK})
    table.insert(px, {12, 22, C_GOLD_MID})

    for y = 16, 20 do
        for x = 8, 14 do
            local c = C_STEEL_MID
            if x <= 9 then c = C_STEEL_DARK
            elseif x == 10 or x == 11 then c = C_STEEL_LIGHT
            elseif x == 12 and y <= 18 then c = C_STEEL_SPEC
            elseif x >= 13 then c = C_STEEL_MID
            end
            table.insert(px, {x, y, c})
        end
    end
    table.insert(px, {7, 16, C_STEEL_OUTLINE})
    table.insert(px, {7, 17, C_STEEL_OUTLINE})
    table.insert(px, {7, 18, C_STEEL_OUTLINE})
    table.insert(px, {15, 17, C_STEEL_OUTLINE})
    table.insert(px, {15, 18, C_STEEL_OUTLINE})

    table.insert(px, {7, 14, C_STEEL_LIGHT})
    table.insert(px, {8, 14, C_STEEL_SPEC})
    table.insert(px, {6, 15, C_STEEL_OUTLINE})
    table.insert(px, {7, 15, C_STEEL_LIGHT})
    table.insert(px, {8, 15, C_STEEL_MID})
    table.insert(px, {6, 16, C_STEEL_DARK})

    table.insert(px, {14, 15, C_STEEL_MID})
    table.insert(px, {15, 15, C_STEEL_LIGHT})
    table.insert(px, {16, 15, C_STEEL_OUTLINE})
    table.insert(px, {14, 16, C_STEEL_DARK})
    table.insert(px, {15, 16, C_STEEL_MID})
    table.insert(px, {16, 16, C_STEEL_OUTLINE})

    for y = 6, 12 do
        table.insert(px, {7, y, C_HAIR_DARK})
        table.insert(px, {8, y, C_HAIR_MID})
    end
    for y = 8, 13 do
        for x = 9, 14 do
            local c = C_SKIN_MID
            if x <= 10 then c = C_SKIN_SHADOW
            elseif x >= 13 and y <= 10 then c = C_SKIN_LIGHT
            end
            table.insert(px, {x, y, c})
        end
    end
    table.insert(px, {11, 10, C_EYE})
    table.insert(px, {11, 11, C_EYE})
    table.insert(px, {14, 10, C_EYE})
    table.insert(px, {14, 11, C_EYE})
    table.insert(px, {11, 10, C_EYE_SPEC})
    table.insert(px, {14, 10, C_EYE_SPEC})

    for x = 8, 15 do
        table.insert(px, {x, 7, C_BANDANA_DARK})
        table.insert(px, {x, 8, (x > 11) and C_BANDANA or C_BANDANA_DARK})
    end
    table.insert(px, {6, 8, C_BANDANA})
    table.insert(px, {5, 9, C_BANDANA})
    table.insert(px, {4, 10, C_BANDANA_DARK})

    table.insert(px, {9, 5, C_HAIR_MID})
    table.insert(px, {10, 4, C_HAIR_LIGHT})
    table.insert(px, {11, 4, C_HAIR_LIGHT})
    table.insert(px, {12, 4, C_HAIR_LIGHT})
    table.insert(px, {13, 5, C_HAIR_MID})
    table.insert(px, {14, 5, C_HAIR_DARK})
    for x = 9, 14 do
        table.insert(px, {x, 6, (x <= 12) and C_HAIR_LIGHT or C_HAIR_MID})
    end
    table.insert(px, {10, 7, C_HAIR_LIGHT})
    table.insert(px, {10, 8, C_HAIR_MID})
    table.insert(px, {13, 8, C_HAIR_MID})

    table.insert(px, {15, 17, C_STEEL_MID})
    table.insert(px, {16, 18, C_LEATHER_MID})
    table.insert(px, {17, 18, C_LEATHER_LIGHT})
    table.insert(px, {17, 19, C_LEATHER_DARK})

    table.insert(px, {16, 17, C_GOLD_DARK})
    table.insert(px, {17, 17, C_GOLD_LIGHT})
    table.insert(px, {18, 17, C_GOLD_SPEC})
    table.insert(px, {19, 17, C_GOLD_MID})
    table.insert(px, {17, 20, C_LEATHER_DARK})
    table.insert(px, {17, 21, C_GOLD_MID})

    for y = 6, 16 do
        local x = 18
        table.insert(px, {x - 1, y, C_BLADE_DARK})
        table.insert(px, {x,     y, C_BLADE_LIGHT})
        table.insert(px, {x + 1, y, C_BLADE_SPEC})
    end
    table.insert(px, {18, 5, C_BLADE_SPEC})

    drawPixels(img4, px)
end

--------------------------------------------------------------------------------
-- FRAME 5: SLASH 1 (Windup / Carga para trás com tensão corporal)
--------------------------------------------------------------------------------
local img5 = spr.cels[5].image
do
    local px = {}
    for dx = -4, 4 do
        table.insert(px, {10 + dx, 30, rgba(20, 22, 34, 90)})
    end

    -- Capa esticando para trás
    for y = 17, 27 do
        table.insert(px, {3, y, C_CLOTH_OUTLINE})
        table.insert(px, {4, y, C_CLOTH_DARK})
        table.insert(px, {5, y, C_CLOTH_MID})
    end

    -- Pernas em base de impulso (agachado e firme)
    -- Perna esquerda fincada
    table.insert(px, {6, 24, C_STEEL_DARK})
    table.insert(px, {7, 24, C_STEEL_MID})
    table.insert(px, {6, 25, C_LEATHER_DARK})
    table.insert(px, {7, 25, C_LEATHER_MID})
    table.insert(px, {6, 26, C_LEATHER_MID})
    table.insert(px, {7, 26, C_LEATHER_LIGHT})
    table.insert(px, {6, 27, C_LEATHER_DARK})
    table.insert(px, {7, 27, C_LEATHER_MID})
    -- Perna direita flexionada
    table.insert(px, {11, 24, C_STEEL_MID})
    table.insert(px, {12, 24, C_STEEL_LIGHT})
    table.insert(px, {11, 25, C_LEATHER_MID})
    table.insert(px, {12, 25, C_LEATHER_LIGHT})
    table.insert(px, {11, 26, C_LEATHER_MID})
    table.insert(px, {12, 26, C_LEATHER_LIGHT})
    table.insert(px, {11, 27, C_LEATHER_DARK})
    table.insert(px, {12, 27, C_LEATHER_MID})

    -- Cintura inclinada para trás
    for x = 7, 12 do
        table.insert(px, {x, 22, C_LEATHER_DARK})
        table.insert(px, {x, 23, C_LEATHER_MID})
    end
    table.insert(px, {9, 22, C_GOLD_LIGHT})
    table.insert(px, {10, 22, C_GOLD_SPEC})

    -- Tronco recuado
    for y = 17, 21 do
        for x = 7, 12 do
            local c = C_STEEL_MID
            if x <= 8 then c = C_STEEL_DARK
            elseif x >= 11 then c = C_STEEL_LIGHT
            end
            table.insert(px, {x, y, c})
        end
    end
    table.insert(px, {6, 17, C_STEEL_OUTLINE})
    table.insert(px, {13, 17, C_STEEL_OUTLINE})

    -- Ombreira e Cabeça focada no alvo
    table.insert(px, {6, 15, C_STEEL_LIGHT})
    table.insert(px, {7, 15, C_STEEL_SPEC})
    table.insert(px, {12, 16, C_STEEL_MID})
    table.insert(px, {13, 16, C_STEEL_LIGHT})

    for y = 9, 14 do
        for x = 8, 13 do
            local c = C_SKIN_MID
            if x >= 11 then c = C_SKIN_LIGHT end
            table.insert(px, {x, y, c})
        end
    end
    -- Olhos cerrados em foco
    table.insert(px, {11, 11, C_EYE})
    table.insert(px, {13, 11, C_EYE})
    table.insert(px, {11, 11, C_EYE_SPEC})
    table.insert(px, {13, 11, C_EYE_SPEC})

    -- Bandana
    for x = 7, 14 do
        table.insert(px, {x, 8, C_BANDANA_DARK})
        table.insert(px, {x, 9, (x > 10) and C_BANDANA or C_BANDANA_DARK})
    end

    -- Cabelo
    for x = 8, 13 do
        table.insert(px, {x, 6, C_HAIR_MID})
        table.insert(px, {x, 7, C_HAIR_LIGHT})
    end

    -- Espada puxada bem para trás (diagonal alta esquerda)
    -- Mãos juntas segurando o cabo
    table.insert(px, {5, 18, C_LEATHER_MID})
    table.insert(px, {6, 18, C_LEATHER_LIGHT})
    table.insert(px, {4, 19, C_GOLD_DARK})
    table.insert(px, {5, 19, C_GOLD_LIGHT})
    table.insert(px, {6, 19, C_GOLD_SPEC})
    -- Lâmina inclinada para trás preparando o golpe fatal
    local bladePts = {
        {4, 17}, {3, 16}, {3, 15}, {2, 14}, {2, 13}, {1, 12}, {1, 11}, {0, 10}, {0, 9}
    }
    for _, pt in ipairs(bladePts) do
        table.insert(px, {pt[1],     pt[2], C_BLADE_DARK})
        table.insert(px, {pt[1] + 1, pt[2], C_BLADE_LIGHT})
        table.insert(px, {pt[1] + 2, pt[2], C_BLADE_SPEC})
    end

    drawPixels(img5, px)
end

--------------------------------------------------------------------------------
-- FRAME 6: SLASH 2 (Swing / Golpe Ativo com Arco Curvo Cortante)
--------------------------------------------------------------------------------
local img6 = spr.cels[6].image
do
    local px = {}
    -- Sombra avançada
    for dx = -5, 5 do
        table.insert(px, {13 + dx, 30, rgba(20, 22, 34, 90)})
    end

    -- Capa chicoteando para trás violentamente
    for y = 17, 25 do
        table.insert(px, {3, y, C_CLOTH_OUTLINE})
        table.insert(px, {4, y, C_CLOTH_DARK})
        table.insert(px, {5, y, C_CLOTH_MID})
        table.insert(px, {6, y, C_CLOTH_LIGHT})
    end

    -- Pernas em estocada frontal profunda (lunge heroico)
    -- Perna traseira esticada
    table.insert(px, {7, 26, C_LEATHER_DARK})
    table.insert(px, {8, 26, C_LEATHER_MID})
    table.insert(px, {9, 26, C_LEATHER_MID})
    table.insert(px, {7, 27, C_LEATHER_DARK})
    table.insert(px, {8, 27, C_LEATHER_MID})
    -- Perna dianteira dobrada absorvendo o impacto
    table.insert(px, {14, 25, C_STEEL_MID})
    table.insert(px, {15, 25, C_STEEL_LIGHT})
    table.insert(px, {14, 26, C_LEATHER_MID})
    table.insert(px, {15, 26, C_LEATHER_LIGHT})
    table.insert(px, {15, 27, C_LEATHER_DARK})
    table.insert(px, {16, 27, C_LEATHER_MID})

    -- Tronco avançado inclinado para a frente
    for y = 18, 22 do
        for x = 9, 15 do
            local c = C_STEEL_MID
            if x <= 10 then c = C_STEEL_DARK
            elseif x >= 13 then c = C_STEEL_SPEC
            end
            table.insert(px, {x, y, c})
        end
    end
    table.insert(px, {12, 23, C_GOLD_SPEC})
    table.insert(px, {13, 23, C_GOLD_LIGHT})

    -- Ombreiras e Cabeça inclinadas no ataque
    table.insert(px, {10, 16, C_STEEL_LIGHT})
    table.insert(px, {15, 16, C_STEEL_SPEC})

    for y = 10, 15 do
        for x = 11, 16 do
            local c = (x >= 14) and C_SKIN_LIGHT or C_SKIN_MID
            table.insert(px, {x, y, c})
        end
    end
    table.insert(px, {14, 12, C_EYE})
    table.insert(px, {15, 12, C_EYE})
    table.insert(px, {15, 12, C_EYE_SPEC})

    for x = 10, 17 do
        table.insert(px, {x, 9, C_BANDANA_DARK})
        table.insert(px, {x, 10, C_BANDANA})
    end
    for x = 10, 16 do
        table.insert(px, {x, 7, C_HAIR_MID})
        table.insert(px, {x, 8, C_HAIR_LIGHT})
    end

    -- Braços projetados para a frente com a espada em arco horizontal rasgando o ar
    table.insert(px, {16, 18, C_LEATHER_MID})
    table.insert(px, {17, 18, C_LEATHER_LIGHT})
    table.insert(px, {18, 18, C_GOLD_SPEC})

    -- Espada estendida horizontalmente
    for x = 19, 23 do
        table.insert(px, {x, 17, C_BLADE_DARK})
        table.insert(px, {x, 18, C_BLADE_SPEC})
        table.insert(px, {x, 19, C_BLADE_LIGHT})
    end

    -- ARCO DE SLASH CURVO VFX (Crescent Arc luminoso de corte)
    local arcPoints = {
        -- Parte superior do arco
        {x=14, y=4,  c=C_SLASH_DARK},
        {x=15, y=4,  c=C_SLASH_MID},
        {x=16, y=5,  c=C_SLASH_LIGHT},
        {x=17, y=6,  c=C_SLASH_LIGHT},
        {x=18, y=7,  c=C_SLASH_SPEC},
        {x=19, y=8,  c=C_SLASH_SPEC},
        {x=20, y=10, c=C_SLASH_SPEC},
        {x=21, y=12, c=C_SLASH_SPEC},
        {x=22, y=14, c=C_SLASH_SPEC},
        {x=23, y=16, c=C_SLASH_SPEC},
        -- Centro de explosão cortante
        {x=23, y=17, c=C_SLASH_SPEC},
        {x=23, y=18, c=C_SLASH_SPEC},
        {x=22, y=19, c=C_SLASH_SPEC},
        {x=21, y=21, c=C_SLASH_LIGHT},
        {x=20, y=23, c=C_SLASH_MID},
        {x=19, y=25, c=C_SLASH_DARK},
        -- Espessura do rastro luminoso (inner glow)
        {x=17, y=7,  c=C_SLASH_MID},
        {x=18, y=8,  c=C_SLASH_LIGHT},
        {x=19, y=10, c=C_SLASH_LIGHT},
        {x=20, y=12, c=C_SLASH_LIGHT},
        {x=21, y=14, c=C_SLASH_LIGHT},
        {x=21, y=16, c=C_SLASH_SPEC},
        {x=22, y=18, c=C_SLASH_SPEC},
        {x=20, y=20, c=C_SLASH_MID},
        {x=19, y=22, c=C_SLASH_DARK},
    }
    for _, pt in ipairs(arcPoints) do
        table.insert(px, {pt.x, pt.y, pt.c})
    end

    drawPixels(img6, px)
end

--------------------------------------------------------------------------------
-- FRAME 7: SLASH 3 (Follow-through / Extensão Máxima do Golpe e Dissipação)
--------------------------------------------------------------------------------
local img7 = spr.cels[7].image
do
    local px = {}
    for dx = -5, 5 do
        table.insert(px, {13 + dx, 30, rgba(20, 22, 34, 90)})
    end

    -- Capa assentando
    for y = 18, 26 do
        table.insert(px, {4, y, C_CLOTH_OUTLINE})
        table.insert(px, {5, y, C_CLOTH_DARK})
        table.insert(px, {6, y, C_CLOTH_MID})
    end

    -- Pernas firmes
    table.insert(px, {8, 25, C_LEATHER_DARK})
    table.insert(px, {9, 25, C_LEATHER_MID})
    table.insert(px, {8, 26, C_LEATHER_MID})
    table.insert(px, {9, 26, C_LEATHER_LIGHT})
    table.insert(px, {8, 27, C_LEATHER_DARK})
    table.insert(px, {9, 27, C_LEATHER_MID})

    table.insert(px, {13, 24, C_STEEL_MID})
    table.insert(px, {14, 24, C_STEEL_LIGHT})
    table.insert(px, {13, 25, C_LEATHER_MID})
    table.insert(px, {14, 25, C_LEATHER_LIGHT})
    table.insert(px, {14, 26, C_LEATHER_DARK})
    table.insert(px, {15, 26, C_LEATHER_MID})
    table.insert(px, {14, 27, C_LEATHER_DARK})
    table.insert(px, {15, 27, C_LEATHER_MID})

    -- Tronco
    for y = 17, 21 do
        for x = 9, 14 do
            local c = C_STEEL_MID
            if x <= 10 then c = C_STEEL_DARK
            elseif x >= 12 then c = C_STEEL_LIGHT
            end
            table.insert(px, {x, y, c})
        end
    end
    table.insert(px, {11, 22, C_GOLD_LIGHT})
    table.insert(px, {12, 22, C_GOLD_MID})

    -- Cabeça
    for y = 9, 14 do
        for x = 10, 15 do
            local c = (x >= 13) and C_SKIN_LIGHT or C_SKIN_MID
            table.insert(px, {x, y, c})
        end
    end
    table.insert(px, {13, 11, C_EYE})
    table.insert(px, {14, 11, C_EYE})
    table.insert(px, {14, 11, C_EYE_SPEC})

    for x = 9, 16 do
        table.insert(px, {x, 8, C_BANDANA_DARK})
        table.insert(px, {x, 9, C_BANDANA})
    end
    for x = 9, 15 do
        table.insert(px, {x, 6, C_HAIR_MID})
        table.insert(px, {x, 7, C_HAIR_LIGHT})
    end

    -- Espada completando o arco para baixo à direita
    table.insert(px, {15, 19, C_LEATHER_MID})
    table.insert(px, {16, 20, C_GOLD_MID})
    table.insert(px, {17, 21, C_BLADE_LIGHT})
    table.insert(px, {18, 22, C_BLADE_SPEC})
    table.insert(px, {19, 23, C_BLADE_SPEC})
    table.insert(px, {20, 24, C_BLADE_LIGHT})
    table.insert(px, {21, 25, C_BLADE_DARK})

    -- Partículas de faíscas / dissipação do golpe cortante
    local sparks = {
        {21, 10, C_SLASH_LIGHT},
        {22, 12, C_SLASH_SPEC},
        {23, 15, C_SLASH_LIGHT},
        {22, 18, C_SLASH_MID},
        {20, 8,  C_SLASH_DARK},
        {23, 21, C_SLASH_MID},
    }
    for _, sp in ipairs(sparks) do
        table.insert(px, {sp[1], sp[2], sp[3]})
    end

    drawPixels(img7, px)
end

--------------------------------------------------------------------------------
-- FRAME 8: SLASH 4 (Recuperação / Transição Suave de Volta ao Idle)
--------------------------------------------------------------------------------
local img8 = spr.cels[8].image
do
    local px = {}
    for dx = -4, 4 do
        table.insert(px, {11 + dx, 30, rgba(20, 22, 34, 90)})
    end

    for y = 17, 27 do
        table.insert(px, {5, y, C_CLOTH_OUTLINE})
        table.insert(px, {6, y, (y < 23) and C_CLOTH_MID or C_CLOTH_DARK})
        table.insert(px, {7, y, (y < 21) and C_CLOTH_LIGHT or C_CLOTH_MID})
    end

    -- Pernas voltando à postura ereta
    table.insert(px, {8, 23, C_STEEL_DARK})
    table.insert(px, {9, 23, C_STEEL_MID})
    table.insert(px, {8, 24, C_LEATHER_DARK})
    table.insert(px, {9, 24, C_LEATHER_MID})
    table.insert(px, {8, 25, C_LEATHER_MID})
    table.insert(px, {9, 25, C_LEATHER_LIGHT})
    table.insert(px, {8, 26, C_LEATHER_DARK})
    table.insert(px, {9, 26, C_LEATHER_MID})
    table.insert(px, {8, 27, C_LEATHER_DARK})
    table.insert(px, {9, 27, C_LEATHER_MID})

    table.insert(px, {12, 23, C_STEEL_MID})
    table.insert(px, {13, 23, C_STEEL_LIGHT})
    table.insert(px, {12, 24, C_LEATHER_MID})
    table.insert(px, {13, 24, C_LEATHER_LIGHT})
    table.insert(px, {12, 25, C_LEATHER_MID})
    table.insert(px, {13, 25, C_LEATHER_LIGHT})
    table.insert(px, {13, 26, C_LEATHER_DARK})
    table.insert(px, {14, 26, C_LEATHER_MID})
    table.insert(px, {13, 27, C_LEATHER_DARK})
    table.insert(px, {14, 27, C_LEATHER_MID})

    -- Tronco
    for y = 16, 20 do
        for x = 8, 14 do
            local c = C_STEEL_MID
            if x <= 9 then c = C_STEEL_DARK
            elseif x == 10 or x == 11 then c = C_STEEL_LIGHT
            elseif x == 12 and y <= 18 then c = C_STEEL_SPEC
            elseif x >= 13 then c = C_STEEL_MID
            end
            table.insert(px, {x, y, c})
        end
    end
    table.insert(px, {11, 21, C_GOLD_LIGHT})
    table.insert(px, {12, 21, C_GOLD_SPEC})
    table.insert(px, {11, 22, C_GOLD_DARK})
    table.insert(px, {12, 22, C_GOLD_MID})

    table.insert(px, {7, 14, C_STEEL_LIGHT})
    table.insert(px, {8, 14, C_STEEL_SPEC})
    table.insert(px, {14, 15, C_STEEL_MID})
    table.insert(px, {15, 15, C_STEEL_LIGHT})

    for y = 6, 12 do
        table.insert(px, {7, y, C_HAIR_DARK})
        table.insert(px, {8, y, C_HAIR_MID})
    end
    for y = 8, 13 do
        for x = 9, 14 do
            local c = C_SKIN_MID
            if x <= 10 then c = C_SKIN_SHADOW
            elseif x >= 13 and y <= 10 then c = C_SKIN_LIGHT
            end
            table.insert(px, {x, y, c})
        end
    end
    table.insert(px, {11, 10, C_EYE})
    table.insert(px, {11, 11, C_EYE})
    table.insert(px, {14, 10, C_EYE})
    table.insert(px, {14, 11, C_EYE})
    table.insert(px, {11, 10, C_EYE_SPEC})
    table.insert(px, {14, 10, C_EYE_SPEC})

    for x = 8, 15 do
        table.insert(px, {x, 7, C_BANDANA_DARK})
        table.insert(px, {x, 8, (x > 11) and C_BANDANA or C_BANDANA_DARK})
    end
    table.insert(px, {6, 8, C_BANDANA})
    table.insert(px, {5, 9, C_BANDANA})

    table.insert(px, {9, 5, C_HAIR_MID})
    table.insert(px, {10, 4, C_HAIR_LIGHT})
    table.insert(px, {11, 4, C_HAIR_LIGHT})
    table.insert(px, {12, 4, C_HAIR_LIGHT})
    table.insert(px, {13, 5, C_HAIR_MID})
    table.insert(px, {14, 5, C_HAIR_DARK})
    for x = 9, 14 do
        table.insert(px, {x, 6, (x <= 12) and C_HAIR_LIGHT or C_HAIR_MID})
    end

    -- Espada sendo recolhida em direção à guarda
    table.insert(px, {15, 18, C_LEATHER_MID})
    table.insert(px, {16, 18, C_LEATHER_LIGHT})
    table.insert(px, {17, 18, C_GOLD_LIGHT})
    table.insert(px, {18, 18, C_GOLD_SPEC})
    for y = 8, 17 do
        table.insert(px, {17, y, C_BLADE_DARK})
        table.insert(px, {18, y, C_BLADE_LIGHT})
        table.insert(px, {19, y, C_BLADE_SPEC})
    end
    table.insert(px, {18, 7, C_BLADE_SPEC})

    drawPixels(img8, px)
end

--------------------------------------------------------------------------------
-- EXPORTAR ARQUIVO NATIVO .ASEPRITE
--------------------------------------------------------------------------------
spr:saveAs("c:\\Users\\igorm\\OneDrive\\Documents\\GitHub\\MyriadTalesWeb\\src\\assets\\characters\\warrior.aseprite")

print("Warrior .aseprite criado com sucesso!")
